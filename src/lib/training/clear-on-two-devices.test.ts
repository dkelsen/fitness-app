import { afterAll, beforeAll, expect, it } from 'vitest';
import { recordTypes, safetyRules, schemaVersion } from '#lib/device-records.js';
import { EXERCISE } from '#lib/exercises/exercises.js';
import { programLibrary } from '#lib/programs/programs.js';
import { catalogueId, TEST_EXERCISES } from '#lib/testing/exercise-catalogue.js';
import { createSyncWorld, type SyncWorld } from '#lib/testing/sync-world.js';
import { trainingLog } from './training.js';

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({
		recordTypes: recordTypes.map((type) =>
			type.name === EXERCISE.name ? { ...type, starting: TEST_EXERCISES } : type
		),
		safetyRules
	});
});

afterAll(async () => {
	await world?.close();
});

async function openDevice() {
	const store = await world.device({ schemaVersion });
	return {
		store,
		programs: programLibrary(store),
		training: trainingLog(store, { now: () => 1000 })
	};
}

it('an Undo that comes too late keeps every Set of the newer Lifting Session on both Devices', async () => {
	const [phone, laptop] = [await openDevice(), await openDevice()];
	const created = await phone.programs.create({ name: 'Push Pull Legs', perWeek: 1 });
	if (!created.ok) throw new Error(created.problem);
	const [push] = await phone.programs.workoutDays(created.id);
	await phone.programs.addPrescriptions(push, [catalogueId('Cable Fly')]);
	const started = await phone.training.start({ programId: created.id, weeks: 2 });
	if (!started.ok) throw new Error(started.problem);
	const place = { cycleId: started.id, week: 1, day: 1 };
	const [{ id: prescriptionId }] = await phone.programs.prescriptions(push.id);
	const log = async ({ training }: typeof phone, number: number, count: string) =>
		expect(await training.log(place, { prescriptionId, number, weight: '20', count })).toEqual({
			ok: true
		});
	const bothSync = async () => {
		for (const { store } of [phone, laptop, phone]) await store.sync();
	};

	await log(phone, 1, '12');
	const cleared = await phone.training.clear(place, { prescriptionId, number: 1 });
	if (!cleared.ok) throw new Error(cleared.problem);
	await log(phone, 1, '11');
	await log(phone, 2, '10');
	await bothSync();
	await log(laptop, 3, '9');
	expect(await phone.training.undoClear(cleared.cleared)).toEqual({
		ok: false,
		problem: 'A newer Lifting Session has started.',
		final: true
	});
	await bothSync();
	for (const { training } of [phone, laptop]) {
		const page = await training.logging(place).read();
		expect(page?.exercises[0].boxes.map((box) => box.text)).toEqual([
			'20 × 11',
			'20 × 10',
			'20 × 9'
		]);
	}
});
