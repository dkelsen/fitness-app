import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { Change, SyncRequest } from '#lib/sync/protocol.js';
import { openStore, type RecordType, type StartingRecord, type Store } from '#lib/sync/store.js';
import type { Fetch } from '../testing/sync-world.js';
import { EXERCISE, exerciseLibrary } from './exercises.js';
import { nothingLogged } from '#lib/testing/nothing-logged.js';

interface World {
	indexedDB: IDBFactory;
	store: Store;
	id: string;
	rename: string;
	fetch: Fetch;
	logBefore: Change[];
}

const offline: Fetch = () => Promise.reject(new Error('offline'));

const shippedInAnEarlierVersion: StartingRecord[] = readFileSync(
	resolve(import.meta.dirname, 'starters.shipped.jsonl'),
	'utf8'
)
	.split('\n')
	.filter(Boolean)
	.map((line) => JSON.parse(line) as StartingRecord);

function open(world: World, recordType: RecordType, appVersion: string) {
	return openStore({
		indexedDB: world.indexedDB,
		IDBKeyRange,
		recordTypes: [recordType],
		appVersion,
		fetch: (input, init) => world.fetch(input, init)
	});
}

async function shownNames(store: Store): Promise<string[]> {
	return (await exerciseLibrary(store, nothingLogged).list()).map((exercise) => exercise.name);
}

async function changesTheDeviceSends(world: World): Promise<Change[]> {
	const sent: Change[] = [];
	const refusingServer: Fetch = (_input, init) => {
		sent.push(...(JSON.parse(init?.body as string) as SyncRequest).changes);
		return Promise.resolve(new Response(null, { status: 503 }));
	};
	world.fetch = refusingServer;
	await world.store.sync().catch(() => undefined);
	world.fetch = offline;
	return sent;
}

async function deviceOnAnEarlierVersion(world: World, starter: string) {
	world.indexedDB = new IDBFactory();
	world.fetch = offline;
	world.store = await open(world, { ...EXERCISE, starting: shippedInAnEarlierVersion }, 'earlier');
	const shipped = shippedInAnEarlierVersion.find((record) => record.fields.name === starter);
	if (!shipped) throw new Error(`no starter ${starter} shipped`);
	world.id = shipped.id;
	if (!(await shownNames(world.store)).includes(starter)) {
		throw new Error(`the Device doesn't show ${starter}`);
	}
}

Given(
	'a Device that shows the starter {string}, with no change to it in the log',
	async (world: World, starter: string) => {
		await deviceOnAnEarlierVersion(world, starter);
		world.logBefore = await changesTheDeviceSends(world);
		if (world.logBefore.some((change) => change.recordId === world.id)) {
			throw new Error(`the log has a change to ${starter}`);
		}
	}
);

Given(
	'a Device where the Owner renamed the starter {string} to {string}',
	async (world: World, starter: string, rename: string) => {
		await deviceOnAnEarlierVersion(world, starter);
		const shown = await exerciseLibrary(world.store, nothingLogged).find(world.id);
		const result = await exerciseLibrary(world.store, nothingLogged).edit(world.id, {
			name: rename,
			primaryMuscle: shown!.primaryMuscle,
			secondaryMuscles: shown!.secondaryMuscles,
			timed: shown!.timed
		});
		if (!result.ok) throw new Error(`the rename was refused: ${result.problem}`);
		world.rename = rename;
		world.logBefore = await changesTheDeviceSends(world);
	}
);

When('the Device updates to this version and rebuilds its data', async (world: World) => {
	world.store.close();
	world.store = await open(world, EXERCISE, 'this version');
});

Then("the library doesn't show {string}", async (world: World, name: string) => {
	expect(await shownNames(world.store)).not.toContain(name);
});

Then('the rebuild wrote {int} changes', async (world: World, count: number) => {
	expect((await changesTheDeviceSends(world)).length - world.logBefore.length).toBe(count);
});

Then('the rename is still in the log', async (world: World) => {
	expect(await changesTheDeviceSends(world)).toContainEqual(
		expect.objectContaining({ recordId: world.id, field: 'name', value: world.rename })
	);
});
