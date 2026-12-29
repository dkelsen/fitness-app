import { get } from 'svelte/store';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSyncWorld, type SyncWorld } from './testing/sync-world.js';
import { recordTypes, safetyRules, schemaVersion } from './device-records.js';
import { planOf, programLibrary } from './programs/programs.js';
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
const thisApp = { recordTypes, schemaVersion, safetyRules, appVersion: 'after-53' };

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

describe('a Prescription from an old app that still writes a note', () => {
	it('syncs with its note, and an edit in this app leaves the note as it was', async () => {
		const oldPhone = await world.device({ ...thisApp, appVersion: 'before-197' });
		const laptop = await world.device(thisApp);
		const onPhone = programLibrary(oldPhone);
		const onLaptop = programLibrary(laptop);
		const created = await onPhone.create({ name: `Push Pull Legs ${newId()}`, perWeek: 4 });
		if (!created.ok) throw new Error(created.problem);
		const [day] = await onPhone.workoutDays(created.id);
		const id = newId();
		const plan = { workoutDayId: day.id, exerciseId: newId(), sortKey: 'a0', supersetId: '' };
		await oldPhone.write('prescription', id, { ...plan, sets: 3, from: 8, to: 12, note: 'Slow' });
		await oldPhone.sync();
		await laptop.sync();
		expect((await onLaptop.prescriptions(day.id)).map(planOf)).toEqual(['3 × 8–12']);

		expect(await onLaptop.editPrescription(id, { sets: 4, from: 6, to: 8 })).toEqual({ ok: true });
		await laptop.sync();
		await oldPhone.sync();

		for (const device of [laptop, oldPhone]) {
			const held = (await device.read('prescription')).find((record) => record.id === id);
			expect(held).toMatchObject({ sets: 4, from: 6, to: 8, note: 'Slow' });
			expect(get(device.progress).waiting).toBe(0);
		}
	});
});

describe('the schema version', () => {
	it('goes up with every change to the record types: raise schemaVersion, then update this list', () => {
		const shape = recordTypes.map(({ name, fields }) => ({ name, fields }));

		expect({ schemaVersion, recordTypes: shape }).toEqual({
			schemaVersion: 14,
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
				},
				{
					name: 'cycle',
					fields: ['programId', 'weeks', 'perWeek', 'startedAt', 'endedEarlyInWeek']
				},
				{
					name: 'skippedCycleDay',
					fields: ['cycleId', 'week', 'day', 'workoutDayId', 'name']
				},
				{
					name: 'prescriptionCopy',
					fields: [
						'parentId',
						'prescriptionId',
						'exerciseId',
						'sets',
						'from',
						'to',
						'sortKey',
						'supersetId',
						'swappedInAt',
						'sessionNote',
						'notedAt'
					]
				},
				{
					name: 'liftingSession',
					fields: [
						'cycleId',
						'week',
						'day',
						'programId',
						'workoutDayId',
						'name',
						'startedAt',
						'finishedAt'
					]
				},
				{ name: 'set', fields: ['prescriptionCopyId', 'number', 'weight', 'count', 'savedAt'] }
			]
		});
	});
});
