import { After, DataTable, Given, Then, When } from 'quickpickle';
import { expect, vi } from 'vitest';
import type { Change, LoggedChange, SyncRequest, SyncResponse } from '../../sync/protocol.js';
import { RESTORE_NUMBER_SQL } from '../../testing/restore-number.js';
import {
	cellValue,
	deviceOf,
	listOf,
	newServer,
	server,
	type DeviceWorld as World
} from '../../testing/device-world.js';
import { OWNER_EMAIL, type Fetch } from '../../testing/sync-world.js';

const PHONE = '0193b3a0-0000-7000-8000-000000000001';
const LAPTOP = '0193b3a0-0000-7000-8000-000000000002';
const DEVICES: Record<string, string> = { phone: PHONE, laptop: LAPTOP };
const DAY = 24 * 60 * 60 * 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

After(() => {
	vi.useRealTimers();
	return Promise.resolve();
});

let counter = Math.floor(Math.random() * 2 ** 32);

function change(deviceId: string, field: string, value: unknown): Change {
	counter += 1;
	const n = counter.toString(16).padStart(12, '0');
	return {
		changeId: `0193b3a0-0000-7000-8000-${n}`,
		deviceId,
		recordType: 'note',
		recordId: '0193b3a0-0000-7000-9000-000000000001',
		field,
		value,
		clock: `${String(1_800_000_000_000 + (counter % 1_000_000)).padStart(15, '0')}:0000:${deviceId}`
	};
}

async function post(fetch: Fetch, body: string) {
	return fetch('/api/sync', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body
	});
}

async function send(world: World, request: SyncRequest | string, fetch?: Fetch) {
	const sync = await server(world);
	const body = typeof request === 'string' ? request : JSON.stringify(request);
	const response = await post(fetch ?? (world.fetch as Fetch) ?? sync.ownerFetch, body);
	world.response = response;
	return response;
}

async function answer(world: World, request: SyncRequest, fetch?: Fetch): Promise<SyncResponse> {
	const response = await send(world, request, fetch);
	expect(response.status).toBe(200);
	const body = (await response.json()) as SyncResponse;
	answers(world).push(body);
	return body;
}

function answers(world: World): SyncResponse[] {
	world.answers ??= [];
	return world.answers as SyncResponse[];
}

async function pullAll(world: World, since = 0) {
	const sync = await server(world);
	const changes: LoggedChange[] = [];
	for (;;) {
		const response = await post(
			sync.ownerFetch,
			JSON.stringify({ deviceId: LAPTOP, since, changes: [] })
		);
		const page = (await response.json()) as SyncResponse;
		changes.push(...page.changes);
		since = page.nextSeq;
		if (!page.more) return { changes, nextSeq: since };
	}
}

function withoutSeq(logged: LoggedChange): Change {
	const { seq, ...rest } = logged;
	expect(seq).toBeGreaterThan(0);
	return rest;
}

const named = (world: World): Map<string, Change> => {
	world.changes ??= new Map();
	return world.changes as Map<string, Change>;
};

async function storedAny(world: World, changes: Change[]) {
	const ids = new Set((await pullAll(world)).changes.map((c) => c.changeId));
	return changes.some((c) => ids.has(c.changeId));
}

const since = (world: World) => (world.start as number | undefined) ?? 0;

Given('the laptop has read the log to its end', async (world: World) => {
	world.start = (await pullAll(world)).nextSeq;
});

Given(
	'the phone made the change {string}, name {string}, and the change {string}, deleted true',
	(world: World, first: string, name: string, second: string) => {
		named(world).set(first, change(PHONE, 'name', name));
		named(world).set(second, change(PHONE, 'deleted', true));
	}
);

When('the phone sends the batches {}', async (world: World, batches: string) => {
	for (const batch of batches.split('; ')) {
		const labels = listOf(batch.replaceAll('"', ''));
		await answer(world, {
			deviceId: PHONE,
			since: since(world),
			changes: labels.map((label) => named(world).get(label)!)
		});
	}
});

Then(
	'the laptop pulls the changes {string} since the end it read',
	async (world: World, labels: string) => {
		const pulled = await answer(world, { deviceId: LAPTOP, since: since(world), changes: [] });
		expect(pulled.changes.map((c) => c.changeId)).toEqual(
			listOf(labels).map((label) => named(world).get(label)!.changeId)
		);
	}
);

Given("the phone's connection drops on the answer to its next sync", async (world: World) => {
	const phone = await deviceOf(world, 'phone');
	let loseAnswer = true;
	phone.reach = async (input, init) => {
		const response = await world.server.ownerFetch(input, init);
		if (!loseAnswer) return response;
		loseAnswer = false;
		throw new TypeError('The connection dropped');
	};
});

When('the {device} tries to sync', async (world: World, device: string) => {
	world.failure = await world.devices[device].store.sync().then(
		() => undefined,
		(error: unknown) => error
	);
});

Then('the sync failed with {string}', (world: World, message: string) => {
	expect(world.failure).toBeInstanceOf(Error);
	expect((world.failure as Error).message).toContain(message);
});

Then('the sync failed with a SyncError, status {int}', (world: World, status: number) => {
	expect(world.failure).toMatchObject({ name: 'SyncError', status });
});

Given('a Device with no Auth Session', async (world: World) => {
	world.fetch = (await server(world)).fetchAs('');
});

Given('the {device} has no Auth Session', async (world: World, device: string) => {
	(await deviceOf(world, device)).reach = world.server.fetchAs('');
});

Given('the Owner signed in on the Device {int} days ago', async (world: World, days: number) => {
	const sync = await server(world);
	const signedInAt = Date.now();
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(signedInAt);
	world.fetch = sync.fetchAs(await sync.signIn(OWNER_EMAIL));
	vi.setSystemTime(signedInAt + days * DAY);
});

Given(
	'{string} signed in on the Device, and then the allowed email changed to {string}',
	async (world: World, email: string, allowedEmail: string) => {
		const sync = await server(world);
		world.fetch = sync.fetchAs(await sync.signIn(email), { allowedEmail });
	}
);

Given(
	'{string} signed in on the Device, and the allowed email is set as {string}',
	async (world: World, email: string, allowedEmail: string) => {
		const sync = await server(world);
		world.fetch = sync.fetchAs(await sync.signIn(email), {
			allowedEmail: allowedEmail.replaceAll('\\n', '\n')
		});
	}
);

When('the Device sends the change name {string}', async (world: World, name: string) => {
	world.sent = [change(PHONE, 'name', name)];
	await send(world, { deviceId: PHONE, since: 0, changes: world.sent as Change[] });
});

When('the Device sends no changes', async (world: World) => {
	await send(world, { deviceId: PHONE, since: 0, changes: [] });
});

Then('the server answers {int}', (world: World, status: number) => {
	expect((world.response as Response).status).toBe(status);
});

Then('the server has not stored the change', async (world: World) => {
	vi.useRealTimers();
	expect(await storedAny(world, world.sent as Change[])).toBe(false);
});

When(
	/^the (phone|laptop) sends the changes:$/,
	async (world: World, device: string, table: DataTable) => {
		const sent = table.hashes().map(({ change: label, field, value }) => {
			const made = change(DEVICES[device], field, cellValue(value));
			named(world).set(label, made);
			return made;
		});
		const body = await answer(world, {
			deviceId: DEVICES[device],
			since: since(world),
			changes: sent
		});
		world.answered ??= {};
		(world.answered as Record<string, SyncResponse>)[device] = body;
	}
);

When('the laptop asks for the changes since the end it read', async (world: World) => {
	world.pulled = await answer(world, { deviceId: LAPTOP, since: since(world), changes: [] });
});

Then('the server answered the phone with the changes {string}', (world: World, labels: string) => {
	const phone = (world.answered as Record<string, SyncResponse>).phone;
	expect(phone.changes.map(withoutSeq)).toEqual(
		listOf(labels).map((label) => named(world).get(label))
	);
});

Then(
	'the laptop got the changes {string}, with rising seq numbers after the end it read',
	(world: World, labels: string) => {
		const pulled = world.pulled as SyncResponse;
		expect(pulled.changes.map(withoutSeq)).toEqual(
			listOf(labels).map((label) => named(world).get(label))
		);
		const seqs = pulled.changes.map((c) => c.seq);
		expect(seqs).toEqual([...seqs].sort((a, b) => a - b));
		expect(seqs.every((seq) => seq > since(world))).toBe(true);
	}
);

Then(
	"the laptop's answer ends at the seq of {string}, with no more",
	(world: World, label: string) => {
		const pulled = world.pulled as SyncResponse;
		const last = pulled.changes.find((c) => c.changeId === named(world).get(label)!.changeId);
		expect(pulled.nextSeq).toBe(last?.seq);
		expect(pulled.more).toBe(false);
	}
);

Then(
	'asking for the changes since the seq of {string} gives {string} and {string}',
	async (world: World, from: string, ...labels: string[]) => {
		const pulled = world.pulled as SyncResponse;
		const seq = pulled.changes.find((c) => c.changeId === named(world).get(from)!.changeId)!.seq;
		const later = await answer(world, { deviceId: LAPTOP, since: seq, changes: [] });
		expect(later.changes.map((c) => c.value)).toEqual(
			labels.map((label) => named(world).get(label)!.value)
		);
	}
);

Given(
	'the phone sent {int} changes in batches of {int}',
	async (world: World, count: number, size: number) => {
		const sent = Array.from({ length: count }, (_, i) => change(PHONE, 'name', `change ${i}`));
		for (let i = 0; i < sent.length; i += size) {
			await answer(world, {
				deviceId: PHONE,
				since: since(world),
				changes: sent.slice(i, i + size)
			});
		}
		world.sent = sent;
		world.answers = [];
	}
);

When(
	'the laptop asks for the changes since the end it read, and then since the end of that answer',
	async (world: World) => {
		const first = await answer(world, { deviceId: LAPTOP, since: since(world), changes: [] });
		await answer(world, { deviceId: LAPTOP, since: first.nextSeq, changes: [] });
	}
);

Then(
	'the first answer has {int} changes and more, and ends at the seq of its last change',
	(world: World, count: number) => {
		const [first] = answers(world);
		expect(first.changes).toHaveLength(count);
		expect(first.more).toBe(true);
		expect(first.nextSeq).toBe(first.changes[count - 1].seq);
	}
);

Then('the second answer has no more', (world: World) => {
	expect(answers(world)[1].more).toBe(false);
});

Then(
	'the two answers hold the {int} changes in the order they were sent',
	(world: World, count: number) => {
		const [first, second] = answers(world);
		const all = [...first.changes, ...second.changes].map(withoutSeq);
		expect(all).toHaveLength(count);
		expect(all).toEqual(world.sent);
	}
);

Then(
	'asking for the changes since the seq of the first of them gives {int} changes and no more',
	async (world: World, count: number) => {
		const [first] = answers(world);
		const lastFull = await answer(world, {
			deviceId: LAPTOP,
			since: first.changes[0].seq,
			changes: []
		});
		expect(lastFull.changes).toHaveLength(count);
		expect(lastFull.more).toBe(false);
	}
);

Given('a new server', async (world: World) => {
	await newServer(world);
});

Given('a new server with no sync meta row', async (world: World) => {
	await newServer(world);
	await world.server.sql('delete from sync_meta');
});

Given('the sync meta row is gone', async (world: World) => {
	await world.server.sql('delete from sync_meta');
});

Given(
	'the phone sends no changes, and then the change name {string}',
	async (world: World, name: string) => {
		const first = await answer(world, { deviceId: PHONE, since: 0, changes: [] });
		await answer(world, {
			deviceId: PHONE,
			since: first.nextSeq,
			changes: [change(PHONE, 'name', name)]
		});
	}
);

Given('the phone sends no changes', async (world: World) => {
	await answer(world, { deviceId: PHONE, since: 0, changes: [] });
});

Given('the phone sends no changes twice', async (world: World) => {
	const first = await answer(world, { deviceId: PHONE, since: 0, changes: [] });
	await answer(world, { deviceId: PHONE, since: first.nextSeq, changes: [] });
});

Then('both answers carried the restore number {int}', (world: World, restoreNumber: number) => {
	expect(answers(world).map((body) => body.restoreNumber)).toEqual([restoreNumber, restoreNumber]);
});

When('a backup restore runs', async (world: World) => {
	world.raised = await world.server.sql(RESTORE_NUMBER_SQL);
});

Then('the restore set the restore number to {int}', (world: World, restoreNumber: number) => {
	expect(world.raised).toEqual([{ restore_number: restoreNumber }]);
});

Then(
	'the next answer to the phone carries the restore number {int}',
	async (world: World, restoreNumber: number) => {
		const last = answers(world).at(-1);
		const after = await answer(world, { deviceId: PHONE, since: last?.nextSeq ?? 0, changes: [] });
		expect(after.restoreNumber).toBe(restoreNumber);
	}
);

When(
	'the phone sends no changes, then the change name {string}, then no changes to a restarted server, then no changes after a backup restore',
	async (world: World, name: string) => {
		const first = await answer(world, { deviceId: PHONE, since: 0, changes: [] });
		await answer(world, {
			deviceId: PHONE,
			since: first.nextSeq,
			changes: [change(PHONE, 'name', name)]
		});
		const restarted = world.server.fetchAs(world.server.ownerCookie);
		await answer(world, { deviceId: PHONE, since: 0, changes: [] }, restarted);
		await world.server.sql(RESTORE_NUMBER_SQL);
		await answer(world, { deviceId: PHONE, since: 0, changes: [] });
	}
);

Then('the four answers carry the same change log ID, which is a UUID', (world: World) => {
	const ids = answers(world).map((body) => body.changeLogId);
	expect(ids).toHaveLength(4);
	expect(ids[0]).toMatch(UUID);
	expect(ids).toEqual([ids[0], ids[0], ids[0], ids[0]]);
});

Then(
	'both new answers carry the same change log ID, which is not the one before',
	(world: World) => {
		const [before, first, again] = answers(world).map((body) => body.changeLogId);
		expect(first).not.toBe(before);
		expect(again).toBe(first);
	}
);

Given("the phone knows the server's change log ID", async (world: World) => {
	world.changeLogId = (
		await answer(world, { deviceId: PHONE, since: since(world), changes: [] })
	).changeLogId;
	world.answers = [];
});

When(
	'the phone sends {string} for the change log ID {string}',
	async (world: World, name: string, changeLogId: string) => {
		await answer(world, {
			deviceId: PHONE,
			since: since(world),
			changeLogId,
			changes: [change(PHONE, 'name', name)]
		});
	}
);

When(
	"the phone sends {string} for the server's change log ID",
	async (world: World, name: string) => {
		const sent = change(PHONE, 'name', name);
		named(world).set(name, sent);
		await answer(world, {
			deviceId: PHONE,
			since: since(world),
			changeLogId: world.changeLogId as string,
			changes: [sent]
		});
	}
);

Then("the first answer carries the server's change log ID and no changes", (world: World) => {
	const [first] = answers(world);
	expect(first.changeLogId).toBe(world.changeLogId);
	expect(first.changes).toEqual([]);
});

Then('the second answer holds only {string}', (world: World, name: string) => {
	expect(answers(world)[1].changes.map(withoutSeq)).toEqual([named(world).get(name)]);
});

const FRESH_START: Record<string, boolean | undefined> = {
	allowed: true,
	'not allowed': false,
	'not set': undefined
};

When(
	'the phone syncs with a server where a fresh start is {}',
	async (world: World, setUp: string) => {
		const sync = await server(world);
		const fetch = sync.fetchAs(sync.ownerCookie, { freshStart: FRESH_START[setUp] });
		await answer(world, { deviceId: PHONE, since: 0, changes: [] }, fetch);
	}
);

Then('the answer says that a fresh start is {}', (world: World, allowed: string) => {
	expect(answers(world)[0].freshStart).toBe(allowed === 'allowed');
});

const BAD_CHANGES: Record<string, (c: Change) => unknown> = {
	'a change_id that is not a UUID: "not-a-uuid"': (c) => ({ ...c, changeId: 'not-a-uuid' }),
	'a change_id in capitals': (c) => ({ ...c, changeId: c.changeId.toUpperCase() }),
	'a change_id with "id:" before it': (c) => ({ ...c, changeId: `id:${c.changeId}` }),
	'a record_id in a list': (c) => ({ ...c, recordId: [c.recordId] }),
	'a device_id that is not a UUID: "1234"': (c) => ({ ...c, deviceId: '1234' }),
	'a record_id that is not a UUID: one digit too long': (c) => ({
		...c,
		recordId: `${c.recordId}0`
	}),
	'a record_id that is the number 7': (c) => ({ ...c, recordId: 7 }),
	'an empty record_type': (c) => ({ ...c, recordType: '' }),
	'a record_type of 65 characters': (c) => ({ ...c, recordType: 'r'.repeat(65) }),
	'a record_type that is a list: ["note"]': (c) => ({ ...c, recordType: ['note'] }),
	'an empty field': (c) => ({ ...c, field: '' }),
	'a field of 65 characters': (c) => ({ ...c, field: 'f'.repeat(65) }),
	'a field that is null': (c) => ({ ...c, field: null }),
	'a clock that is a date: "2026-12-13T10:00:00Z"': (c) => ({
		...c,
		clock: '2026-12-13T10:00:00Z'
	}),
	'a clock with no device id': (c) => ({ ...c, clock: c.clock.slice(0, 21) }),
	'a clock in a list': (c) => ({ ...c, clock: [c.clock] }),
	'a clock of another Device': (c) => ({ ...c, clock: c.clock.replace(PHONE, LAPTOP) }),
	'no clock': (c) => ({ ...c, clock: undefined }),
	'a value of 65,537 bytes: "x" 65,535 times': (c) => ({ ...c, value: 'x'.repeat(65_535) }),
	'a value of 65,538 bytes in UTF-8: "é" 32,768 times': (c) => ({
		...c,
		value: 'é'.repeat(32_768)
	}),
	'a value with a NUL character: "Bench\\u00005x5"': (c) => ({ ...c, value: 'Bench\u00005x5' }),
	'a value with a lone surrogate: "Bench \\ud83d"': (c) => ({ ...c, value: 'Bench \ud83d' }),
	'a NUL character deep in a value': (c) => ({ ...c, value: { sets: [{ note: 'a\u0000' }] } }),
	'a lone surrogate deep in a value': (c) => ({ ...c, value: [1, ['\udc00']] }),
	'a NUL character in a key of a value': (c) => ({ ...c, value: { 'a\u0000': 1 } }),
	'a lone surrogate in a key of a value': (c) => ({ ...c, value: { '\ud800': 1 } }),
	'a record_type with a NUL character': (c) => ({ ...c, recordType: 'no\u0000te' }),
	'a field with a lone surrogate': (c) => ({ ...c, field: 'text\ud800' }),
	'a change that is the text "text=Bench"': () => 'text=Bench',
	'a change that is null': () => null
};

When(
	'the phone sends a good change, then a change with {}, then another good change',
	async (world: World, bad: string) => {
		const spoil = BAD_CHANGES[bad];
		if (!spoil) throw new Error(`No bad change is named ${bad}`);
		const good = [change(PHONE, 'name', 'good before'), change(PHONE, 'name', 'good after')];
		const spoiled = change(PHONE, 'name', 'bad');
		world.sent = [...good, spoiled];
		await send(world, {
			deviceId: PHONE,
			since: 0,
			changes: [good[0], spoil(spoiled), good[1]] as Change[]
		});
	}
);

const COUNT_WORDS: Record<string, number> = { two: 2, three: 3 };

Then(
	/^the server has stored none of the (two|three|\d+) changes$/,
	async (world: World, count: string) => {
		const sent = world.sent as Change[];
		expect(sent).toHaveLength(COUNT_WORDS[count] ?? Number(count));
		expect(await storedAny(world, sent)).toBe(false);
	}
);

When(
	'the phone sends a change with a record_type and a field of {int} characters, and a value of 65,536 bytes',
	async (world: World, length: number) => {
		const longest = {
			...change(PHONE, 'f'.repeat(length), 'x'.repeat(64 * 1024 - 2)),
			recordType: 'r'.repeat(length)
		};
		expect(new TextEncoder().encode(JSON.stringify(longest.value))).toHaveLength(65_536);
		world.sent = [longest];
		await answer(world, { deviceId: PHONE, since: since(world), changes: [longest] });
	}
);

When(/^the phone sends a change with the value (\{.+\})$/, async (world: World, value: string) => {
	const unusual = change(PHONE, 'name', JSON.parse(value));
	world.sent = [unusual];
	await answer(world, { deviceId: PHONE, since: since(world), changes: [unusual] });
});

Then('the server stores the change as it was sent', (world: World) => {
	const [sent] = world.sent as Change[];
	const body = answers(world).at(-1)!;
	expect(body.changes.find((c) => c.changeId === sent.changeId)).toMatchObject(sent);
});

When('the phone sends a batch of {int} changes', async (world: World, count: number) => {
	world.sent = Array.from({ length: count }, (_, i) => change(PHONE, 'name', `change ${i}`));
	await send(world, { deviceId: PHONE, since: 0, changes: world.sent as Change[] });
});

When(
	'the phone sends a good change, then a change whose value is nested 20,000 lists deep',
	async (world: World) => {
		const good = change(PHONE, 'name', 'good');
		const bad = change(PHONE, 'name', null);
		const deep = '['.repeat(20_000) + ']'.repeat(20_000);
		const badText = JSON.stringify(bad).replace('"value":null', `"value":${deep}`);
		world.sent = [good, bad];
		await send(
			world,
			`{"deviceId":"${PHONE}","since":0,"changes":[${JSON.stringify(good)},${badText}]}`
		);
	}
);

When('the phone sends the request {}', async (world: World, body: string) => {
	await send(world, body);
});
