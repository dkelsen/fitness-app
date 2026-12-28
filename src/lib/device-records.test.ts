import { get } from 'svelte/store';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSyncWorld, type SyncWorld } from './testing/sync-world.js';
import { recordTypes, schemaVersion } from './device-records.js';
import type { Store } from './sync/store.js';
import { newId } from './sync/uuid.js';

const oldApp = {
	recordTypes: [
		{ name: 'note', fields: ['text'] },
		{ name: 'exercise', fields: ['name', 'primaryMuscle', 'secondaryMuscles', 'timed', 'archived'] }
	],
	schemaVersion: 3,
	appVersion: 'before-53'
};
const thisApp = { recordTypes, schemaVersion, appVersion: 'after-53' };

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld();
});

afterAll(async () => {
	await world?.close();
});

const names = async (device: Store) =>
	(await device.read('exercise')).map((record) => record.name).sort();

describe('a Device whose log holds old note changes', () => {
	it('still opens and syncs after the update, and keeps the notes only in its log', async () => {
		const laptop = await world.device(oldApp);
		const phone = await world.device(oldApp);
		const prefix = newId();
		await laptop.write('note', newId(), { text: 'synced note' });
		await laptop.write('exercise', newId(), { name: `${prefix} Squat`, primaryMuscle: 'quads' });
		await laptop.sync();
		await phone.sync();
		await phone.write('note', newId(), { text: 'waiting note' });

		const updatedPhone = await world.update(phone, thisApp);

		await expect(updatedPhone.read('note')).rejects.toThrow('Unknown record type note');
		expect(await names(updatedPhone)).toContain(`${prefix} Squat`);
		await updatedPhone.write('exercise', newId(), {
			name: `${prefix} Bench Press`,
			primaryMuscle: 'chest'
		});
		await updatedPhone.sync();
		expect(get(updatedPhone.progress).waiting).toBe(0);

		const updatedLaptop = await world.update(laptop, thisApp);
		await updatedLaptop.sync();
		const newDevice = await world.device(thisApp);
		await newDevice.sync();

		for (const device of [updatedLaptop, newDevice]) {
			expect((await names(device)).filter((name) => String(name).startsWith(prefix))).toEqual([
				`${prefix} Bench Press`,
				`${prefix} Squat`
			]);
		}
	});
});

describe('the schema version', () => {
	it('goes up with every change to the record types: raise schemaVersion, then update this list', () => {
		const shape = recordTypes.map(({ name, fields }) => ({ name, fields }));

		expect({ schemaVersion, recordTypes: shape }).toEqual({
			schemaVersion: 7,
			recordTypes: [
				{
					name: 'exercise',
					fields: ['name', 'primaryMuscle', 'secondaryMuscles', 'timed', 'archived', 'note']
				},
				{ name: 'program', fields: ['name', 'perWeek', 'sortKey', 'archived'] },
				{ name: 'workoutDay', fields: ['programId', 'name', 'sortKey'] },
				{
					name: 'prescription',
					fields: [
						'workoutDayId',
						'exerciseId',
						'sets',
						'from',
						'to',
						'note',
						'sortKey',
						'supersetId'
					]
				}
			]
		});
	});
});
