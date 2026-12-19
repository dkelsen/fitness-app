import { After, AfterAll, DataTable, Given, Then, When, defineParameterType } from 'quickpickle';
import { get } from 'svelte/store';
import { IDBFactory } from 'fake-indexeddb';
import { expect, vi } from 'vitest';
import { keyBetween } from './sort-key.js';
import type { RecordType, Shown } from './store.js';
import {
	EXERCISE_TYPE,
	PROGRAM_TYPE,
	at,
	cellValue,
	closeSharedServer,
	deviceOf,
	fieldsOf,
	idOf,
	listOf,
	newServer,
	offlineStore,
	recordOf,
	recordsOf,
	update,
	type DeviceWorld as World
} from '../testing/device-world.js';
import { newId } from './uuid.js';

defineParameterType({ name: 'timed', regexp: /timed|not timed/ });

AfterAll(closeSharedServer);

After(async (world: World) => {
	await world.ownServer?.close();
});

const isTimed = (timed: string) => timed === 'timed';

const exercise = (world: World, device: string) => world.devices[device].store;

async function syncInOrder(world: World, order: string) {
	for (const name of listOf(order)) await (await deviceOf(world, name)).store.sync();
}

async function shows(world: World, device: string, label: string) {
	return recordOf((await deviceOf(world, device)).store, 'exercise', idOf(world, label));
}

async function showsAll(world: World, device: string, recordType = 'exercise') {
	const ids = [...(world.ids ?? new Map()).values()];
	return recordsOf((await deviceOf(world, device)).store, recordType, ids);
}

function rowsOf(world: World, table: DataTable) {
	return table.hashes().map(({ record, ...fields }) => ({
		id: idOf(world, record),
		...fieldsOf(Object.fromEntries(Object.entries(fields).filter(([, cell]) => cell !== '')))
	}));
}

function writesOf(cell: string): Record<string, unknown> {
	return Object.fromEntries(
		cell.split(', ').map((pair) => {
			const [field, value] = pair.split(': ');
			return [field, cellValue(value)];
		})
	);
}

async function hasSynced(world: World, from: string, to: string, name: string, timed: boolean) {
	const source = await deviceOf(world, from);
	await source.store.write('exercise', idOf(world, name), { name, timed });
	await source.store.sync();
	await (await deviceOf(world, to)).store.sync();
}

Given('the clocks read:', async (world: World, table: DataTable) => {
	for (const [name, time] of table.raw()) (await deviceOf(world, name)).now = at(time);
});

Given(
	'the {device} has {string}, {timed}, synced to the {device}',
	(world: World, from: string, name: string, timed: string, to: string) =>
		hasSynced(world, from, to, name, isTimed(timed))
);

Given('a Device with no connection', async (world: World) => {
	world.devices = { Device: { store: await offlineStore({}) } as World['devices'][string] };
});

Given(
	'a Device with no connection whose clock stands still at {word}',
	async (world: World, time: string) => {
		world.indexedDB = new IDBFactory();
		world.devices = {
			Device: {
				store: await offlineStore({ indexedDB: world.indexedDB as never, now: () => at(time) })
			} as World['devices'][string]
		};
		world.stoodStill = at(time);
	}
);

Given(
	'the ids of {string} and {string} were made in this order',
	(world: World, first: string, second: string) => {
		world.ids = new Map([
			[first, newId(1_800_000_000_000)],
			[second, newId(1_800_000_000_001)]
		]);
	}
);

Given(
	'the Device names {string} {string} and then {string}, and shows {string}',
	async (world: World, label: string, first: string, second: string, shown: string) => {
		const { store } = world.devices.Device;
		await store.write('exercise', idOf(world, label), { name: first });
		await store.write('exercise', idOf(world, label), { name: second });
		expect(await store.read('exercise')).toEqual([{ id: idOf(world, label), name: shown }]);
	}
);

Given(
	'the laptop watches a live list of Exercises, which does not show {string}',
	async (world: World, label: string) => {
		const laptop = await deviceOf(world, 'laptop');
		const seen: (Shown[] | undefined)[] = [];
		world.seen = seen;
		world.stopWatching = laptop.store.live('exercise').subscribe((records) => seen.push(records));
		await vi.waitFor(() => expect(seen.at(-1)).toBeDefined());
		expect(seen.at(-1)?.find((record) => record.id === idOf(world, label))).toBeUndefined();
	}
);

Given(
	'the {device} deletes {string} and no longer shows it',
	async (world: World, device: string, label: string) => {
		const { store } = await deviceOf(world, device);
		await store.remove('exercise', idOf(world, label));
		expect(await recordOf(store, 'exercise', idOf(world, label))).toBeUndefined();
	}
);

Given(
	'the {device} has the list {string} synced to the {device}',
	async (world: World, from: string, list: string, to: string) => {
		const source = await deviceOf(world, from);
		let position: string | undefined;
		for (const name of listOf(list)) {
			position = keyBetween(position, undefined);
			await source.store.write('entry', idOf(world, name), {
				list: idOf(world, 'the list'),
				position,
				name
			});
		}
		await source.store.sync();
		await (await deviceOf(world, to)).store.sync();
	}
);

async function listOn(world: World, device: string): Promise<Shown[]> {
	const { store } = await deviceOf(world, device);
	const entries = (await store.read('entry')).filter(
		(record) => record.list === idOf(world, 'the list')
	);
	return entries.sort((a, b) =>
		a.position === b.position
			? a.id < b.id
				? -1
				: 1
			: (a.position as string) < (b.position as string)
				? -1
				: 1
	);
}

async function positionOf(world: World, device: string, name: string) {
	return (await listOn(world, device)).find((entry) => entry.name === name)?.position as string;
}

async function putEntry(world: World, device: string, name: string, position: string) {
	await world.devices[device].store.write('entry', idOf(world, name), {
		list: idOf(world, 'the list'),
		position,
		name
	});
}

When(
	'the {device} puts {string} between {string} and {string}, and {string} after {string}',
	async (
		world: World,
		device: string,
		added: string,
		before: string,
		after: string,
		last: string,
		end: string
	) => {
		const between = keyBetween(
			await positionOf(world, device, before),
			await positionOf(world, device, after)
		);
		const atEnd = keyBetween(await positionOf(world, device, end), undefined);
		await putEntry(world, device, added, between);
		await putEntry(world, device, last, atEnd);
	}
);

When(
	'the {device} moves {string} to the top, and puts {string} between {string} and {string}',
	async (
		world: World,
		device: string,
		moved: string,
		added: string,
		before: string,
		after: string
	) => {
		const [first] = await listOn(world, device);
		await putEntry(world, device, moved, keyBetween(undefined, first.position as string));
		const between = keyBetween(
			await positionOf(world, device, before),
			await positionOf(world, device, after)
		);
		await putEntry(world, device, added, between);
	}
);

When('the {device} adds {string}', async (world: World, device: string, name: string) => {
	await (await deviceOf(world, device)).store.write('exercise', idOf(world, name), { name });
});

When(
	'the {device} adds {string}, {timed}',
	async (world: World, device: string, name: string, timed: string) => {
		await (
			await deviceOf(world, device)
		).store.write('exercise', idOf(world, name), {
			name,
			timed: isTimed(timed)
		});
	}
);

When(
	'the {device} names {string} {string}',
	async (world: World, device: string, label: string, name: string) => {
		await (await deviceOf(world, device)).store.write('exercise', idOf(world, label), { name });
	}
);

When(
	'the {device} marks {string} as {timed}',
	async (world: World, device: string, label: string, timed: string) => {
		await (
			await deviceOf(world, device)
		).store.write('exercise', idOf(world, label), {
			timed: isTimed(timed)
		});
	}
);

When('the {device} brings back {string}', async (world: World, device: string, label: string) => {
	await exercise(world, device).write('exercise', idOf(world, label), { deleted: false });
});

When('the Devices sync in this order: {}', (world: World, order: string) =>
	syncInOrder(world, order)
);

When('the Devices sync again in this order: {}', async (world: World, order: string) => {
	world.before = await Promise.all(
		listOf(order).map(async (name) => (await deviceOf(world, name)).store.read('exercise'))
	);
	await syncInOrder(world, order);
});

When(
	'the {device} names {string} {string}, {string} and {string}, one minute apart, and the Devices sync in this order after each: {}',
	async (world: World, device: string, label: string, ...rest: string[]) => {
		const order = rest.pop()!;
		const changer = world.devices[device];
		world.seen = [];
		for (const name of rest) {
			changer.now! += 60_000;
			await changer.store.write('exercise', idOf(world, label), { name });
			await syncInOrder(world, order);
			world.seen.push([
				(await shows(world, 'laptop', label))?.name,
				(await shows(world, 'phone', label))?.name
			]);
		}
		world.names = rest;
	}
);

When(
	'the phone adds {int} Exercises named {string} in the same millisecond',
	async (world: World, count: number, name: string) => {
		const phone = await deviceOf(world, 'phone');
		const ids = Array.from({ length: count }, () => newId());
		vi.useFakeTimers({ toFake: ['Date'] });
		try {
			for (const id of ids) await phone.store.write('exercise', id, { name });
		} finally {
			vi.useRealTimers();
		}
		world.made = ids;
	}
);

When('the Device writes, in this order:', async (world: World, table: DataTable) => {
	const { store } = world.devices.Device;
	for (const { record, fields } of table.hashes()) {
		const [type, label] = record.split(' ');
		await store.write(type.toLowerCase(), idOf(world, label), writesOf(fields));
	}
});

When(
	'the app opens again on the Device and it names {string} {string}',
	async (world: World, label: string, name: string) => {
		world.devices.Device.store.close();
		const store = await offlineStore({
			indexedDB: world.indexedDB as never,
			now: () => world.stoodStill as number
		});
		world.devices.Device.store = store;
		await store.write('exercise', idOf(world, label), { name });
	}
);

When(
	'the Device names {string} at these clock times, and reads it after each:',
	async (world: World, label: string, table: DataTable) => {
		let now = 0;
		world.devices.Device.store.close();
		const store = await offlineStore({ now: () => now });
		world.devices.Device.store = store;
		world.seen = [];
		world.names = [];
		for (const { clock, name } of table.hashes()) {
			now = Date.parse(clock);
			await store.write('exercise', idOf(world, label), { name });
			world.seen.push(await store.read('exercise'));
			(world.names as string[]).push(name);
		}
	}
);

When('the {device} updates to app {word}', (world: World, device: string, version: string) =>
	update(world, device, { appVersion: version, recordTypes: world.newer as RecordType[] })
);

Given('the {device} runs app {word}', async (world: World, device: string, version: string) => {
	await deviceOf(world, device, { appVersion: version });
});

const KNOWS: Record<string, RecordType[]> = {
	'Exercises and Programs': [EXERCISE_TYPE, PROGRAM_TYPE],
	'only Exercises': [EXERCISE_TYPE],
	'the name and timed of an Exercise': [EXERCISE_TYPE],
	'only the name of an Exercise': [{ name: 'exercise', fields: ['name'] }]
};

Given(
	/^the (phone|laptop) (?:runs app (v\d), which )?knows (Exercises and Programs|only Exercises|the name and timed of an Exercise|only the name of an Exercise)$/,
	async (world: World, device: string, version: string | undefined, knows: string) => {
		if (device === 'laptop') world.newer = KNOWS[knows];
		await deviceOf(world, device, {
			recordTypes: KNOWS[knows],
			...(version ? { appVersion: version } : {})
		});
	}
);

Given(
	'the {device} adds the Program {string}',
	async (world: World, device: string, name: string) => {
		await world.devices[device].store.write('program', idOf(world, name), { name });
	}
);

Given(
	'the app ships the starting Exercises {string}, not timed, and {string}, timed',
	async (world: World, first: string, second: string) => {
		const ids = ['0193b3a0-0000-7000-8000-00000000b001', '0193b3a0-0000-7000-8000-00000000b002'];
		world.ids = new Map([
			[first, ids[0]],
			[second, ids[1]]
		]);
		world.recordTypes = [
			{
				...EXERCISE_TYPE,
				starting: [
					{ id: ids[0], fields: { name: first, timed: false } },
					{ id: ids[1], fields: { name: second, timed: true } }
				]
			}
		];
		await newServer(world, { recordTypes: world.recordTypes });
	}
);

When('a new phone syncs', async (world: World) => {
	const phone = await deviceOf(world, 'phone');
	world.waitingBefore = get(phone.store.progress).waiting;
	await phone.store.sync();
});

Then('the phone had {int} changes waiting before the sync', (world: World, waiting: number) => {
	expect(world.waitingBefore).toBe(waiting);
});

Then('the phone sent no change', (world: World) => {
	expect(world.devices.phone.exchanges.flatMap((exchange) => exchange.request.changes)).toEqual([]);
});

Then(
	/^(both Devices|the phone|the laptop|the tablet|the new Device) shows? "([^"]*)" as:$/,
	async (world: World, who: string, label: string, table: DataTable) => {
		const devices = who === 'both Devices' ? ['phone', 'laptop'] : [who.replace('the ', '')];
		const expected = { id: idOf(world, label), ...fieldsOf(table.rowsHash()) };
		for (const device of devices) expect(await shows(world, device, label)).toEqual(expected);
	}
);

Then(
	/^(both Devices|the laptop) shows? "([^"]*)" named "([^"]*)"$/,
	async (world: World, who: string, label: string, name: string) => {
		const devices = who === 'both Devices' ? ['phone', 'laptop'] : ['laptop'];
		for (const device of devices) expect((await shows(world, device, label))?.name).toBe(name);
	}
);

Then(
	/^(the Device|the phone) shows the (Exercises|Sets), in this order:$/,
	async (world: World, who: string, type: string, table: DataTable) => {
		const device = who === 'the Device' ? 'Device' : 'phone';
		const recordType = type === 'Sets' ? 'set' : 'exercise';
		expect(await showsAll(world, device, recordType)).toEqual(rowsOf(world, table));
	}
);

Then('the {device} does not show {string}', async (world: World, device: string, label: string) => {
	expect(await shows(world, device, label)).toBeUndefined();
});

Then(
	'the {device} pulled these changes to {string}, in this order:',
	(world: World, device: string, label: string, table: DataTable) => {
		const pulled = world.devices[device].exchanges
			.flatMap((exchange) => exchange.response?.changes ?? [])
			.filter((change) => change.recordId === idOf(world, label));
		expect(pulled.map((change) => [change.field, change.value])).toEqual(
			table.hashes().map(({ field, value }) => [field, cellValue(value)])
		);
	}
);

Then(
	"the {device}'s requests carried {} changes",
	(world: World, device: string, counts: string) => {
		expect(world.devices[device].exchanges.map((e) => e.request.changes.length)).toEqual(
			listOf(counts).map(Number)
		);
	}
);

Then("the phone's second request asks for the changes after the first answer", (world: World) => {
	const [first, second] = world.devices.phone.exchanges;
	expect(second.request.since).toBe(first.response?.nextSeq);
});

Then('the second answer to the phone has no changes', (world: World) => {
	expect(world.devices.phone.exchanges[1].response?.changes).toEqual([]);
});

Then('both Devices show the same Exercises as before', async (world: World) => {
	expect([
		await world.devices.phone.store.read('exercise'),
		await world.devices.laptop.store.read('exercise')
	]).toEqual(world.before);
});

Then(
	"the laptop's live list shows {string} as:",
	async (world: World, label: string, table: DataTable) => {
		const seen = world.seen as (Shown[] | undefined)[];
		const expected = { id: idOf(world, label), ...fieldsOf(table.rowsHash()) };
		try {
			await vi.waitFor(() =>
				expect(seen.at(-1)?.find((record) => record.id === idOf(world, label))).toEqual(expected)
			);
		} finally {
			(world.stopWatching as () => void)();
		}
	}
);

Then(
	'the phone sent the {int} changes in one request, in the order they were made',
	(world: World, count: number) => {
		const changes = world.devices.phone.exchanges[0].request.changes;
		expect(changes.map((change) => change.recordId)).toEqual(world.made);
		expect(changes).toHaveLength(count);
	}
);

Then(
	'the ids of the {int} changes all start with the same millisecond',
	(world: World, count: number) => {
		const changes = world.devices.phone.exchanges[0].request.changes;
		expect(changes).toHaveLength(count);
		expect(new Set(changes.map((change) => change.changeId.slice(0, 13))).size).toBe(1);
	}
);

Then('after each sync both Devices showed that name', (world: World) => {
	expect(world.seen).toEqual((world.names as string[]).map((name) => [name, name]));
});

Then(
	'after each write the Device showed only {string} with that name',
	(world: World, label: string) => {
		expect(world.seen).toEqual(
			(world.names as string[]).map((name) => [{ id: idOf(world, label), name }])
		);
	}
);

Then('both Devices show the list {string}', async (world: World, list: string) => {
	const names = async (device: string) => (await listOn(world, device)).map((e) => e.name);
	expect([await names('phone'), await names('laptop')]).toEqual([listOf(list), listOf(list)]);
});

Then("the phone can't show Programs: {string}", async (world: World, message: string) => {
	await expect(world.devices.phone.store.read('program')).rejects.toThrow(message);
});

Then(
	'after the phone updates to app {word}, it shows the Program {string} as:',
	async (world: World, version: string, name: string, table: DataTable) => {
		await update(world, 'phone', { appVersion: version, recordTypes: world.newer as RecordType[] });
		expect(await recordOf(world.devices.phone.store, 'program', idOf(world, name))).toEqual({
			id: idOf(world, name),
			...fieldsOf(table.rowsHash())
		});
	}
);

Then(
	'after the phone updates to schema version {int}, it shows the Program {string} as:',
	async (world: World, schemaVersion: number, name: string, table: DataTable) => {
		await update(world, 'phone', { schemaVersion, recordTypes: world.newer as RecordType[] });
		expect(await recordOf(world.devices.phone.store, 'program', idOf(world, name))).toEqual({
			id: idOf(world, name),
			...fieldsOf(table.rowsHash())
		});
	}
);

Then(
	'after the phone updates to app {word}, it shows {string} as:',
	async (world: World, version: string, label: string, table: DataTable) => {
		await update(world, 'phone', { appVersion: version, recordTypes: world.newer as RecordType[] });
		expect(await shows(world, 'phone', label)).toEqual({
			id: idOf(world, label),
			...fieldsOf(table.rowsHash())
		});
	}
);

Then(
	'after the Devices sync in this order: {}, the laptop shows {string} as:',
	async (world: World, order: string, label: string, table: DataTable) => {
		await syncInOrder(world, order);
		expect(await shows(world, 'laptop', label)).toEqual({
			id: idOf(world, label),
			...fieldsOf(table.rowsHash())
		});
	}
);
