import { AfterAll, DataTable, Given, Then, When } from 'quickpickle';
import { get } from 'svelte/store';
import { expect, vi } from 'vitest';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { autoSync } from './auto-sync.js';
import { CLOCK_PATTERN, formatClock } from './clock.js';
import {
	MAX_REQUEST_BYTES,
	type LoggedChange,
	type SyncRequest,
	type SyncResponse
} from './protocol.js';
import { openStore, type Store } from './store.js';
import { newId } from './uuid.js';
import {
	RECORD_TYPES,
	ROW_FIELDS,
	ROW_TYPE,
	cellValue,
	deviceOf,
	fieldsOf,
	idOf,
	listOf,
	newServer,
	nextId,
	recordsOf,
	server,
	statusOf,
	syncsByItself,
	type DeviceWorld as World,
	type SyncDevice
} from '../testing/device-world.js';
import { createSyncWorld, type Backup, type SyncWorld } from '../testing/sync-world.js';

type Rows = Record<string, string[]>;

const rows = (world: World): Rows => {
	world.rows ??= {};
	return world.rows as Rows;
};

const rowValue = (label: string, i: number, field: string) => `${label} ${i} ${field}`;

async function writeRows(store: Store, count: number, label: string) {
	const ids = Array.from({ length: count }, () => nextId());
	for (const [i, id] of ids.entries()) {
		await store.write(
			'row',
			id,
			Object.fromEntries(ROW_FIELDS.map((field) => [field, rowValue(label, i, field)]))
		);
	}
	return ids;
}

async function showsAllRows(store: Store, ids: string[], label: string) {
	const shown = new Map((await store.read('row')).map((record) => [record.id, record]));
	return ids.every((id, i) =>
		ROW_FIELDS.every((field) => shown.get(id)?.[field] === rowValue(label, i, field))
	);
}

async function synced(world: World, name: string) {
	const device = await deviceOf(world, name);
	if (name === 'new Device') await device.store.sync();
	return device;
}

interface Logged {
	server: SyncWorld;
	ids: string[];
}

let logged: Promise<Logged> | undefined;

async function serverWithLog(count: number, label: string): Promise<Logged> {
	const created = await createSyncWorld({ recordTypes: [ROW_TYPE] });
	const writer = await created.device();
	const ids = await writeRows(writer, count, label);
	await writer.sync();
	return { server: created, ids };
}

AfterAll(async () => {
	const closing = logged;
	logged = undefined;
	await (await closing)?.server.close();
});

Given(
	'the server log holds 3,500 changes: {int} records of 10 fields, {string}',
	async (world: World, count: number, label: string) => {
		logged ??= serverWithLog(count, label);
		const log = await logged;
		world.server = log.server;
		world.recordTypes = [ROW_TYPE];
		rows(world)[label] = log.ids;
	}
);

Given(
	'the {device} writes {int} records of 10 fields, {string}',
	async (world: World, device: string, count: number, label: string) => {
		rows(world)[label] = await writeRows((await deviceOf(world, device)).store, count, label);
	}
);

const big = (i: number, field: string) => `${i} ${field} `.padEnd(60_000, 'x');

Given(
	'the phone writes {int} records of 10 fields, each value 60,000 characters long',
	async (world: World, count: number) => {
		const { store } = await deviceOf(world, 'phone');
		const ids = Array.from({ length: count }, () => nextId());
		for (const [i, id] of ids.entries()) {
			await store.write('row', id, Object.fromEntries(ROW_FIELDS.map((f) => [f, big(i, f)])));
		}
		world.bigIds = ids;
	}
);

Then(
	/^(the phone|the laptop|the tablet|a new Device) shows all (\d+) "([^"]*)" records$/,
	async (world: World, who: string, count: string, label: string) => {
		const ids = rows(world)[label];
		expect(ids).toHaveLength(Number(count));
		const device = await synced(world, who.replace(/^(the|a) /, ''));
		expect(await showsAllRows(device.store, ids, label)).toBe(true);
	}
);

Then('the laptop shows the 3 records with their 60,000-character values', async (world: World) => {
	const ids = world.bigIds as string[];
	const shown = new Map((await world.devices.laptop.store.read('row')).map((r) => [r.id, r]));
	expect(ids).toHaveLength(3);
	expect(ids.every((id, i) => ROW_FIELDS.every((f) => shown.get(id)?.[f] === big(i, f)))).toBe(
		true
	);
});

Then('the phone sent more than one request', (world: World) => {
	expect(world.devices.phone.exchanges.length).toBeGreaterThan(1);
});

Then('each request body is at most 400 KB, under the server limit of 512 KB', (world: World) => {
	for (const { request } of world.devices.phone.exchanges) {
		const body = new TextEncoder().encode(JSON.stringify(request));
		expect(body.length).toBeLessThan(512 * 1024);
		expect(body.length).toBeLessThanOrEqual(MAX_REQUEST_BYTES);
		expect(MAX_REQUEST_BYTES).toBe(400 * 1024);
	}
});

Then("the phone's requests carried {int} changes in all", (world: World, count: number) => {
	expect(world.devices.phone.exchanges.flatMap((e) => e.request.changes)).toHaveLength(count);
});

Given("the {device}'s requests are counted from here", (world: World, device: string) => {
	world.devices[device].exchanges.length = 0;
});

Then('when the phone syncs again, its last request sends no changes', async (world: World) => {
	const phone = world.devices.phone;
	await phone.store.sync();
	expect(phone.exchanges.at(-1)?.request.changes).toEqual([]);
});

Given('the server is backed up', async (world: World) => {
	world.backup = await (await server(world)).backup();
});

Given('the server is restored from the backup', async (world: World) => {
	await world.server.restore(world.backup as Backup);
});

Given(
	"the server will be restored from the backup right after it answers the phone's next request",
	(world: World) => {
		const phone = world.devices.phone;
		let restoreAfterNext: (() => Promise<void>) | undefined = () =>
			world.server.restore(world.backup as Backup);
		phone.reach = async (input, init) => {
			const response = await world.server.ownerFetch(input, init);
			const restore = restoreAfterNext;
			restoreAfterNext = undefined;
			await restore?.();
			return response;
		};
	}
);

Given(
	'the phone can reach the server for only {int} more request',
	(world: World, count: number) => {
		let reach = count;
		world.devices.phone.reach = (input, init) => {
			if (reach <= 0) return Promise.reject(new TypeError('Offline'));
			reach -= 1;
			return world.server.ownerFetch(input, init);
		};
	}
);

function rowsOf(world: World, table: DataTable) {
	return table.hashes().map(({ record, ...fields }) => ({
		id: idOf(world, record),
		...fieldsOf(Object.fromEntries(Object.entries(fields).filter(([, cell]) => cell !== '')))
	}));
}

async function exercisesOn(world: World, name: string) {
	const device = await synced(world, name);
	return recordsOf(device.store, 'exercise', [...world.ids.values()]);
}

Then(
	'the phone, the laptop and a new Device show the Exercises, in this order:',
	async (world: World, table: DataTable) => {
		const expected = rowsOf(world, table);
		for (const device of ['phone', 'laptop', 'new Device']) {
			expect(await exercisesOn(world, device)).toEqual(expected);
		}
	}
);

Then(
	'after the phone reaches the server again and syncs, the phone and a new Device show the Exercises, in this order:',
	async (world: World, table: DataTable) => {
		const phone = world.devices.phone;
		phone.reach = world.server.ownerFetch;
		await phone.store.sync();
		const expected = rowsOf(world, table);
		for (const device of ['phone', 'new Device']) {
			expect(await exercisesOn(world, device)).toEqual(expected);
		}
	}
);

Then(
	/^the (phone|laptop)'s requests asked for the changes since (.+)$/,
	(world: World, device: string, list: string) => {
		const { exchanges } = world.devices[device];
		const expected = listOf(list).map((item) => {
			const answer = /^the end of answer (\d+)$/.exec(item);
			return answer ? exchanges[Number(answer[1]) - 1].response?.nextSeq : Number(item);
		});
		expect(exchanges.map((exchange) => exchange.request.since)).toEqual(expected);
	}
);

Then(
	/^the (phone|laptop)'s request (\d+) asked for the changes since (0|the end of answer \d+)$/,
	(world: World, device: string, index: string, since: string) => {
		const { exchanges } = world.devices[device];
		const answer = /answer (\d+)$/.exec(since)?.[1];
		const expected = answer ? exchanges[Number(answer) - 1].response?.nextSeq : 0;
		expect(exchanges[Number(index) - 1].request.since).toBe(expected);
	}
);

Then("the phone's request {int} sent no changes", (world: World, index: number) => {
	expect(world.devices.phone.exchanges[index - 1].request.changes).toEqual([]);
});

Then(
	"the phone's request {int} sent again the log of answer {int}, which holds {string} and {string}",
	(world: World, request: number, answer: number, ...labels: string[]) => {
		const { exchanges } = world.devices.phone;
		const log =
			exchanges[answer - 1].response?.changes.map((change) => ({ ...change, seq: undefined })) ??
			[];
		const byId = (x: { changeId: string }, y: { changeId: string }) =>
			x.changeId.localeCompare(y.changeId);
		expect([...exchanges[request - 1].request.changes].sort(byId)).toEqual(log.sort(byId));
		expect(log.map((change) => change.recordId)).toEqual(
			expect.arrayContaining(labels.map((label) => idOf(world, label)))
		);
	}
);

Then('the last answer to the phone says there is no more', (world: World) => {
	expect(world.devices.phone.exchanges.at(-1)?.response?.more).toBe(false);
});

Then('the answers to the laptop carried {} changes', (world: World, counts: string) => {
	expect(world.devices.laptop.exchanges.map((e) => e.response!.changes.length)).toEqual(
		listOf(counts).map(Number)
	);
});

Then('the answers to the laptop said there is more: {}', (world: World, list: string) => {
	expect(world.devices.laptop.exchanges.map((e) => e.response!.more)).toEqual(
		listOf(list).map(cellValue)
	);
});

Then(
	"the laptop's requests asked first for the changes since 0, and then since the end of the answer before",
	(world: World) => {
		const { exchanges } = world.devices.laptop;
		const pages = exchanges.map((e) => e.response!);
		expect(exchanges.map((e) => e.request.since)).toEqual([
			0,
			...pages.slice(0, -1).map((page) => page.nextSeq)
		]);
	}
);

Given(
	"the {device}'s connection drops on its request {int}",
	async (world: World, device: string, drop: number) => {
		const dropping = await deviceOf(world, device);
		let requests = 0;
		dropping.reach = async (input, init) => {
			requests += 1;
			if (requests === drop) throw new TypeError('The connection dropped');
			return world.server.ownerFetch(input, init);
		};
	}
);

Given(
	'the laptop tries to sync, which fails with {string} before it has all {int} {string} records',
	async (world: World, message: string, count: number, label: string) => {
		const laptop = world.devices.laptop;
		await expect(laptop.store.sync()).rejects.toThrow(message);
		world.beforeStop = laptop.exchanges.map((e) => e.response!);
		expect(rows(world)[label]).toHaveLength(count);
		expect(await showsAllRows(laptop.store, rows(world)[label], label)).toBe(false);
	}
);

Then(
	'the laptop got {int} answers before the stop, the second ending later than the first',
	(world: World, count: number) => {
		const beforeStop = world.beforeStop as SyncResponse[];
		expect(beforeStop).toHaveLength(count);
		expect(beforeStop[1].nextSeq).toBeGreaterThan(beforeStop[0].nextSeq);
	}
);

Given('the {device} watches its count of pulled changes', async (world: World, device: string) => {
	const watched = await deviceOf(world, device);
	const counts: (number | undefined)[] = [];
	world.counts = counts;
	world.stopWatching = watched.store.pulling.subscribe((count) => counts.push(count));
});

Then("the laptop's count of pulled changes went: {}", (world: World, list: string) => {
	(world.stopWatching as () => void)();
	expect(world.counts).toEqual(
		listOf(list).map((item) => (item === 'none' ? undefined : Number(item)))
	);
});

Then('the laptop sent {int} different changes', (world: World, count: number) => {
	const sent = world.devices.laptop.exchanges.flatMap((e) =>
		e.request.changes.map((c) => c.changeId)
	);
	expect(new Set(sent).size).toBe(count);
});

Given('a new server that allows a fresh start', async (world: World) => {
	await newServer(world, { freshStart: true });
});

Given('the server starts a new change log', async (world: World) => {
	world.lastBefore = Object.fromEntries(
		Object.entries(world.devices ?? {}).map(([name, device]) => [
			name,
			{ count: device.exchanges.length, nextSeq: device.exchanges.at(-1)?.response?.nextSeq }
		])
	);
	await world.server.resetLog();
});

Then(
	/^of "([^"]*)", "([^"]*)" and "([^"]*)", (the phone|a new Device) shows only "([^"]*)"$/,
	async (world: World, a: string, b: string, c: string, who: string, only: string) => {
		const device = await synced(world, who.replace(/^(the|a) /, ''));
		const ids = [a, b, c].map((label) => idOf(world, label));
		expect(await recordsOf(device.store, 'exercise', ids)).toEqual([
			{ id: idOf(world, only), name: only }
		]);
	}
);

Then(
	"the phone's last request asked for the changes since 0, and sent only {string}",
	(world: World, label: string) => {
		const last = world.devices.phone.exchanges.at(-1)!;
		expect(last.request.since).toBe(0);
		expect(last.request.changes.map((change) => change.recordId)).toEqual([idOf(world, label)]);
	}
);

Given('the {device} syncs by itself', async (world: World, device: string) => {
	syncsByItself(await deviceOf(world, device));
});

Then("the {device}'s sync status is:", async (world: World, device: string, table: DataTable) => {
	const watched = world.devices[device];
	const expected = statusOf(table);
	await vi.waitFor(() => expect(watched.status).toEqual(expected));
});

Then(
	"since the new change log, the phone's requests asked twice for the changes since the end it had before",
	(world: World) => {
		const { count, nextSeq } = (
			world.lastBefore as Record<string, { count: number; nextSeq: number }>
		).phone;
		expect(nextSeq).toBeGreaterThan(0);
		expect(world.devices.phone.exchanges.slice(count).map((e) => e.request.since)).toEqual([
			nextSeq,
			nextSeq
		]);
	}
);

Then('a new Device shows no Exercises', async (world: World) => {
	const device = await synced(world, 'new Device');
	expect(await device.store.read('exercise')).toEqual([]);
});

const OTHER_DEVICE = '0193b3a0-0000-7000-8000-000000000002';
const NOW = 1_800_000_000_000;

function fakeServer(pulled: LoggedChange[]) {
	const sent: SyncRequest[] = [];
	const fetch = (_url: string, init?: RequestInit) => {
		const request = JSON.parse(init?.body as string) as SyncRequest;
		sent.push(request);
		const answer: SyncResponse = {
			changes: request.since === 0 ? pulled : [],
			nextSeq: pulled.length,
			more: false,
			restoreNumber: 0,
			changeLogId: '0193b3a0-0000-7000-8000-0000000010a0',
			freshStart: false
		};
		return Promise.resolve(Response.json(answer));
	};
	return { fetch, sent };
}

const noTimers = {
	setTimeout: () => undefined,
	clearTimeout: () => {},
	setInterval: () => undefined,
	clearInterval: () => {}
};

async function answeredBy(world: World, label: string, deviceId: string, clock: string) {
	const server = fakeServer([
		{
			seq: 1,
			changeId: newId(NOW),
			deviceId,
			recordType: 'exercise',
			recordId: idOf(world, label),
			field: 'name',
			value: 'from the server',
			clock
		}
	]);
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: RECORD_TYPES,
		fetch: server.fetch,
		now: () => NOW
	});
	const syncing = autoSync(store, { signedIn: () => true, timers: noTimers });
	world.devices = { Device: { store: syncing, syncing } as unknown as SyncDevice };
	world.sent = server.sent;
}

Given(
	'a server that answers with a change to {string} whose clock is {string}',
	(world: World, label: string, clock: string) => answeredBy(world, label, OTHER_DEVICE, clock)
);

Given(
	'a server that answers with a change to {string} by one Device, with the clock of another Device',
	(world: World, label: string) =>
		answeredBy(world, label, OTHER_DEVICE, formatClock(NOW, 0, newId(NOW)))
);

When('the Device syncs with that server', (world: World) => world.devices.Device.store.sync());

Then("the Device's sync state is {string}", (world: World, state: string) => {
	expect(get(world.devices.Device.syncing!.syncState)).toBe(state);
});

Then('the Device shows no Exercises', async (world: World) => {
	expect(await world.devices.Device.store.read('exercise')).toEqual([]);
});

Then(
	'after the Device names {string} {string}, it shows only that name',
	async (world: World, label: string, name: string) => {
		const { store } = world.devices.Device;
		await store.write('exercise', idOf(world, label), { name });
		expect(await store.read('exercise')).toEqual([{ id: idOf(world, label), name }]);
	}
);

When(
	'the Device adds {string} and {string}, and syncs',
	async (world: World, first: string, second: string) => {
		const { store } = world.devices.Device;
		await store.write('exercise', newId(NOW), { name: first });
		await store.write('exercise', newId(NOW), { name: second });
		await store.sync();
	}
);

Then(
	'the Device sent {int} changes, each with a well-formed clock',
	(world: World, count: number) => {
		const clocks = (world.sent as SyncRequest[]).at(-1)?.changes.map((change) => change.clock);
		expect(clocks).toHaveLength(count);
		for (const made of clocks ?? []) expect(made).toMatch(CLOCK_PATTERN);
	}
);

Then(
	'after the Device syncs again, its requests asked for the changes since {}',
	async (world: World, list: string) => {
		await world.devices.Device.store.sync();
		expect((world.sent as SyncRequest[]).map((request) => request.since)).toEqual(
			listOf(list).map(Number)
		);
	}
);
