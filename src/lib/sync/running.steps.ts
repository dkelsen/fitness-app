import { DataTable, Given, Then, When } from 'quickpickle';
import { get } from 'svelte/store';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { expect, vi } from 'vitest';
import { autoSync, type SyncingStore, type SyncStatus } from './auto-sync.js';
import { keepData, type AskedBefore } from './keep-data.js';
import { openStore } from './store.js';
import { fakeTimers, type FakeTimers } from '../testing/fake-timers.js';
import {
	fakePage,
	fakeServer,
	pagingServer,
	type FakeServer
} from '../testing/fake-sync-server.js';
import {
	RECORD_TYPES,
	deviceOf,
	idOf,
	listOf,
	statusOf,
	syncsByItself,
	type DeviceWorld as World
} from '../testing/device-world.js';
import { OWNER_EMAIL, type Fetch } from '../testing/sync-world.js';

const DAY = 24 * 60 * 60 * 1000;

interface App {
	server: FakeServer;
	timers: FakeTimers;
	page: ReturnType<typeof fakePage>;
	device: SyncingStore;
	signedIn: boolean;
}

const app = (world: World) => world.app as App;

function synced(store: SyncingStore): Promise<void> {
	return new Promise((resolve) => {
		const unsubscribe = store.syncState.subscribe((state) => {
			if (state === 'syncing') return;
			queueMicrotask(() => unsubscribe());
			resolve();
		});
	});
}

async function launch(world: World, signedIn = true) {
	const server = fakeServer();
	const timers = fakeTimers();
	const page = fakePage();
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: RECORD_TYPES,
		fetch: (url, init) => server.fetch(url, init)
	});
	const running = { server, timers, page, signedIn } as App;
	running.device = autoSync(store, {
		signedIn: () => running.signedIn,
		timers,
		window: page.window,
		document: page.document
	});
	world.app = running;
	await synced(running.device);
}

const valuesOf = (text: string) => listOf(text).map((value) => value.replace(/^"|"$/g, ''));

const msOf = (text: string) => Number(text.replaceAll(',', ''));

async function pass(world: World, ms: number) {
	await app(world).timers.advance(ms);
	await synced(app(world).device);
}

When('the app launches on a Device', (world: World) => launch(world));

Given('the app runs on a Device', (world: World) => launch(world));

Given('the app runs on a Device, signed out', (world: World) => launch(world, false));

Then(/^the server (?:still )?has (\d+) requests?$/, (world: World, count: string) => {
	expect(app(world).server.requests).toHaveLength(Number(count));
});

Then('the sync state is {string}', (world: World, state: string) => {
	expect(get(app(world).device.syncState)).toBe(state);
});

Given(
	'the Owner names {string} {string}, {string}, {string} and {string}, {int} ms apart',
	async (world: World, label: string, ...rest: unknown[]) => {
		const gap = rest.pop() as number;
		for (const name of rest as string[]) {
			await app(world).device.write('exercise', idOf(world, label), { name });
			await pass(world, gap);
		}
	}
);

Given('the Owner names {string} {string}', async (world: World, label: string, name: string) => {
	await app(world).device.write('exercise', idOf(world, label), { name });
});

Given('the Owner deletes the Exercise {string}', async (world: World, label: string) => {
	await app(world).device.remove('exercise', idOf(world, label));
});

When(/^([\d,]+) ms (?:more )?pass(?:es)?$/, async (world: World, ms: string) => {
	await pass(world, msOf(ms));
});

Then('request {int} sent the values {}', (world: World, index: number, values: string) => {
	expect(app(world).server.requests[index - 1].changes.map((change) => change.value)).toEqual(
		valuesOf(values)
	);
});

Then(
	'request {int} sent changes to the fields {}',
	(world: World, index: number, fields: string) => {
		expect(app(world).server.requests[index - 1].changes.map((change) => change.field)).toEqual(
			valuesOf(fields)
		);
	}
);

async function happen(world: World, what: string) {
	const { page, device } = app(world);
	if (what === 'the app is hidden') page.show('hidden');
	else if (what === 'the app shows again') page.show('visible');
	else if (what === 'the connection returns') page.goOnline();
	else {
		const ms = /^([\d,]+) ms pass(?:es)?$/.exec(what);
		if (!ms) throw new Error(`Nothing happens as "${what}"`);
		await app(world).timers.advance(msOf(ms[1]));
	}
	await synced(device);
}

When(
	/^(the app is hidden|the app shows again|the connection returns)$/,
	(world: World, what: string) => happen(world, what)
);

When(
	'these things happen, the server has these requests:',
	async (world: World, table: DataTable) => {
		const seen: [string, number][] = [];
		for (const { 'what happens': what } of table.hashes()) {
			await happen(world, what);
			seen.push([what, app(world).server.requests.length]);
		}
		world.seen = seen;
		world.expected = table.hashes().map((row) => [row['what happens'], Number(row.requests)]);
	}
);

Then('the server had those requests after each thing', (world: World) => {
	expect(world.seen).toEqual(world.expected);
});

When(
	'2,000 ms pass, the connection returns, and the Owner asks for a sync',
	async (world: World) => {
		const { timers, page, device } = app(world);
		await timers.advance(2000);
		page.goOnline();
		await device.sync();
	}
);

Given('the Owner asks for a sync', async (world: World) => {
	world.result = await app(world).device.sync();
});

Given('the Owner asks for a sync, and the server holds back its answer', async (world: World) => {
	const { server, device } = app(world);
	const before = server.requests.length;
	server.hold();
	world.running = device.sync();
	await vi.waitFor(() => expect(server.requests).toHaveLength(before + 1));
});

When(
	'the Owner names {string} {string}, asks for a sync {int} times, and the server answers',
	async (world: World, label: string, name: string, times: number) => {
		const { server, device } = app(world);
		await device.write('exercise', idOf(world, label), { name });
		const asked = Array.from({ length: times }, () => device.sync());
		server.release();
		await Promise.all([world.running, ...asked]);
	}
);

When('the Owner signs in and asks for a sync', async (world: World) => {
	app(world).signedIn = true;
	await app(world).device.sync();
});

Given(/^the server answers every request with (\d+)$/, (world: World, status: string) => {
	app(world).server.status = Number(status);
});

Given('the server cannot be reached', (world: World) => {
	app(world).server.down = true;
});

Given('the answer cannot be read', (world: World) => {
	app(world).server.garbled = true;
});

When(
	'the Owner names {string} {string} and asks for a sync',
	async (world: World, label: string, name: string) => {
		await app(world).device.write('exercise', idOf(world, label), { name });
		await app(world).device.sync();
	}
);

When('the server works again and the Owner asks for a sync', async (world: World) => {
	app(world).server.status = 200;
	await app(world).device.sync();
});

Then('the sync ends with no error, in the state {string}', (world: World, state: string) => {
	expect(world.result).toBeUndefined();
	expect(get(app(world).device.syncState)).toBe(state);
});

Then(
	'after the server works again and the connection returns, the last request sent the values {}',
	async (world: World, values: string) => {
		const { server, page, device } = app(world);
		server.status = 200;
		server.down = false;
		server.garbled = false;
		page.goOnline();
		await synced(device);
		expect(server.requests.at(-1)?.changes.map((change) => change.value)).toEqual(valuesOf(values));
	}
);

Given(
	/^(?:the allowed email is "([^"]*)", and )?the phone syncs by itself(, signed out)?, and has (?:synced|tried to sync) once$/,
	async (world: World, allowedEmail: string | undefined, signedOut: string | undefined) => {
		const phone = await deviceOf(world, 'phone');
		const cookie = await world.server.signIn(OWNER_EMAIL);
		phone.reach = world.server.fetchAs(cookie, allowedEmail ? { allowedEmail } : {});
		phone.signedIn = !signedOut;
		await syncsByItself(phone).sync();
	}
);

When(
	'{int} days after sign-in the phone adds {string} and syncs',
	async (world: World, days: number, name: string) => {
		const { store } = world.devices.phone;
		vi.useFakeTimers({ toFake: ['Date'] });
		try {
			vi.setSystemTime(Date.now() + days * DAY);
			await store.write('exercise', idOf(world, name), { name });
			await store.sync();
		} finally {
			vi.useRealTimers();
		}
	}
);

Then("the {device}'s sync state is {string}", (world: World, device: string, state: string) => {
	expect(get(world.devices[device].syncing!.syncState)).toBe(state);
});

Then(
	'after the Devices sync in this order: laptop, the laptop does not show {string}',
	async (world: World, label: string) => {
		const laptop = await deviceOf(world, 'laptop');
		await laptop.store.sync();
		expect(
			(await laptop.store.read('exercise')).find((record) => record.id === idOf(world, label))
		).toBeUndefined();
	}
);

async function signInAgain(world: World) {
	world.devices.phone.reach = world.server.fetchAs(await world.server.signIn(OWNER_EMAIL));
}

const FIXES: Record<string, (world: World) => void | Promise<void>> = {
	'the Owner signs in again on the phone': signInAgain,
	"the allowed email is the Owner's again": (world) => {
		world.devices.phone.reach = world.server.ownerFetch;
	},
	'the Owner signs in on the phone': (world) => {
		world.devices.phone.signedIn = true;
	},
	'the server is back': (world) => {
		world.devices.phone.reach = world.server.ownerFetch;
	}
};

Then(
	/^after (the Owner signs in again on the phone|the allowed email is the Owner's again|the Owner signs in on the phone|the server is back) and the Devices sync in this order: (.+), the phone's sync state is "([^"]*)"$/,
	async (world: World, fix: string, order: string, state: string) => {
		await FIXES[fix](world);
		for (const name of listOf(order)) await (await deviceOf(world, name)).store.sync();
		expect(get(world.devices.phone.syncing!.syncState)).toBe(state);
	}
);

const FAILURES: Record<string, Fetch> = {
	'a network error': () => Promise.reject(new TypeError('fetch failed')),
	'the status 502': () => Promise.resolve(new Response(null, { status: 502 }))
};

Given(
	/^the phone gets (a network error|the status 502) from the server$/,
	(world: World, failure: string) => {
		world.devices.phone.reach = FAILURES[failure];
	}
);

Given(
	'the phone adds {string}, {string} and deletes {string}',
	async (world: World, first: string, second: string, deleted: string) => {
		const { store } = world.devices.phone;
		await store.write('exercise', idOf(world, first), { name: first });
		await store.write('exercise', idOf(world, second), { name: second });
		await store.remove('exercise', idOf(world, deleted));
	}
);

Given("the phone's next answer is held back", async (world: World) => {
	const phone = await deviceOf(world, 'phone');
	let answer = () => {};
	const held = new Promise<void>((resolve) => (answer = resolve));
	world.answer = answer;
	phone.reach = async (input, init) => {
		await held;
		return world.server.ownerFetch(input, init);
	};
});

When('the phone starts a sync', (world: World) => {
	world.running = world.devices.phone.store.sync();
});

Then(
	"once the answer comes, the phone's sync status is:",
	async (world: World, table: DataTable) => {
		(world.answer as () => void)();
		await world.running;
		const expected = statusOf(table);
		await vi.waitFor(() => expect(world.devices.phone.status).toEqual(expected));
	}
);

When(
	'the phone adds a change with a value of 66,560 characters, and {string}',
	async (world: World, name: string) => {
		const { store } = world.devices.phone;
		await store.write('exercise', idOf(world, 'too long'), { name: 'x'.repeat(65 * 1024) });
		await store.write('exercise', idOf(world, name), { name });
	}
);

Given(
	/^the (phone|laptop)'s sync status counts (\d+) changes? waiting$/,
	async (world: World, device: string, waiting: string) => {
		await vi.waitFor(() => expect(world.devices[device].status?.waiting).toBe(Number(waiting)));
	}
);

Given(
	'a server that answers {int} pages of {int} changes, and holds back page {int}',
	(world: World, pages: number, perPage: number, held: number) => {
		const server = pagingServer(pages, perPage);
		world.paging = server;
		world.held = { page: held, ...server.hold(held - 1) };
	}
);

When('the app launches on a Device that syncs with it', async (world: World) => {
	const server = world.paging as ReturnType<typeof pagingServer>;
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: RECORD_TYPES,
		fetch: (url, init) => server.fetch(url, init)
	});
	const device = autoSync(store, { signedIn: () => true, timers: fakeTimers() });
	const seen: SyncStatus[] = [];
	device.status.subscribe((status) => seen.push(status));
	world.seen = seen;
	world.syncingDevice = device;
});

interface HeldPage {
	page: number;
	reached: Promise<void>;
	release: () => void;
}

function held(world: World, page: number) {
	const heldPage = world.held as HeldPage;
	expect(heldPage.page).toBe(page);
	return heldPage;
}

Then(
	'while page {int} is held back, the status says syncing, with {int} changes pulled',
	async (world: World, page: number, pulled: number) => {
		await held(world, page).reached;
		const seen = world.seen as SyncStatus[];
		await vi.waitFor(() => expect(seen.at(-1)).toMatchObject({ state: 'syncing', pulled }));
	}
);

Then(
	'the status said syncing with {int} and with {int} changes pulled',
	(world: World, ...counts: number[]) => {
		const seen = world.seen as SyncStatus[];
		expect(seen.filter((s) => s.state === 'syncing').map((s) => s.pulled ?? 0)).toEqual(
			expect.arrayContaining(counts)
		);
	}
);

Then(
	'once page {int} comes, the status is idle, with no count of changes pulled',
	async (world: World, page: number) => {
		const device = world.syncingDevice as SyncingStore;
		held(world, page).release();
		await synced(device);
		expect(get(device.status).pulled).toBeUndefined();
		expect(get(device.status).state).toBe('idle');
		device.close();
	}
);

function browserStorage({ grants }: { grants: boolean }) {
	const storage = {
		asks: 0,
		kept: false,
		persisted() {
			return Promise.resolve(storage.kept);
		},
		persist() {
			storage.asks++;
			storage.kept ||= grants;
			return Promise.resolve(storage.kept);
		}
	};
	return storage;
}

function memory(): AskedBefore {
	let asked = false;
	return { get: () => asked, set: () => void (asked = true) };
}

Given(
	/^a browser that (agrees|refuses|already keeps the data)(?: to keep the data)?$/,
	(world: World, browser: string) => {
		const storage = browserStorage({ grants: browser !== 'refuses' });
		storage.kept = browser === 'already keeps the data';
		world.storage = storage;
		world.asked = memory();
	}
);

Given(
	/^a browser with (no storage manager|a storage manager that can't ask)$/,
	(world: World, browser: string) => {
		world.storage = browser === 'no storage manager' ? undefined : {};
		world.asked = memory();
	}
);

async function launchKeeping(world: World) {
	return keepData(world.storage as Parameters<typeof keepData>[0], world.asked as AskedBefore);
}

When(/^the app launch(?:es|ed) for the first time$/, async (world: World) => {
	world.result = await launchKeeping(world);
});

When('the app launches twice more', async (world: World) => {
	world.seen = [await launchKeeping(world), await launchKeeping(world)];
});

Then(
	/^(?:each time )?the app says the browser keeps the data: (yes|no)$/,
	(world: World, kept: string) => {
		const said = (world.seen as unknown[] | undefined) ?? [world.result];
		expect(said.length).toBeGreaterThan(0);
		for (const answer of said) expect(answer).toBe(kept === 'yes');
	}
);

Then(/^the app asked the browser (\d+) times?$/, (world: World, asks: string) => {
	expect((world.storage as { asks: number }).asks).toBe(Number(asks));
});

Then('the app says nothing about keeping the data', (world: World) => {
	expect(world.result).toBeUndefined();
});

Given('the launch syncs have finished', async (world: World) => {
	for (const device of Object.values(world.devices)) {
		if (device.syncing) await synced(device.syncing);
	}
});
