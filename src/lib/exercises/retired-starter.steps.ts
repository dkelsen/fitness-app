import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { DeviceDb, type StoredChange } from '#lib/sync/database.js';
import { openStore, type RecordType, type StartingRecord, type Store } from '#lib/sync/store.js';
import { EXERCISE, exerciseLibrary } from './exercises.js';

interface World {
	indexedDB: IDBFactory;
	store: Store;
	id: string;
	rename: string;
	logBefore: StoredChange[];
}

const DB_NAME = 'retired-starter';

const shippedInAnEarlierVersion: StartingRecord[] = readFileSync(
	resolve(import.meta.dirname, 'starters.shipped.jsonl'),
	'utf8'
)
	.split('\n')
	.filter(Boolean)
	.map((line) => JSON.parse(line) as StartingRecord);

function open(world: World, recordType: RecordType, appVersion: string) {
	return openStore({
		name: DB_NAME,
		indexedDB: world.indexedDB,
		IDBKeyRange,
		recordTypes: [recordType],
		appVersion,
		fetch: () => Promise.reject(new Error('offline'))
	});
}

async function shownNames(store: Store): Promise<string[]> {
	return (await exerciseLibrary(store).list()).map((exercise) => exercise.name);
}

async function changeLog(world: World): Promise<StoredChange[]> {
	const db = new DeviceDb({
		name: DB_NAME,
		recordTypes: [EXERCISE],
		schemaVersion: 1,
		indexedDB: world.indexedDB,
		IDBKeyRange
	});
	try {
		return await db.changes.toArray();
	} finally {
		db.close();
	}
}

async function deviceOnAnEarlierVersion(world: World, starter: string) {
	world.indexedDB = new IDBFactory();
	world.store = await open(
		world,
		{ ...EXERCISE, starting: shippedInAnEarlierVersion },
		'earlier'
	);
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
		world.logBefore = await changeLog(world);
		if (world.logBefore.some((change) => change.recordId === world.id)) {
			throw new Error(`the log has a change to ${starter}`);
		}
	}
);

Given(
	'a Device where the Owner renamed the starter {string} to {string}',
	async (world: World, starter: string, rename: string) => {
		await deviceOnAnEarlierVersion(world, starter);
		const shown = await exerciseLibrary(world.store).find(world.id);
		const result = await exerciseLibrary(world.store).edit(world.id, {
			name: rename,
			primaryMuscle: shown!.primaryMuscle,
			secondaryMuscles: shown!.secondaryMuscles,
			timed: shown!.timed
		});
		if (!result.ok) throw new Error(`the rename was refused: ${result.problem}`);
		world.rename = rename;
		world.logBefore = await changeLog(world);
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
	expect((await changeLog(world)).length - world.logBefore.length).toBe(count);
});

Then('the rename is still in the log', async (world: World) => {
	expect(await changeLog(world)).toContainEqual(
		expect.objectContaining({ recordId: world.id, field: 'name', value: world.rename })
	);
});
