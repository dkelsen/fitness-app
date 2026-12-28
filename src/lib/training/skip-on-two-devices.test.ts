import { afterAll, beforeAll, expect, it } from 'vitest';
import { recordTypes, safetyRules, schemaVersion } from '#lib/device-records.js';
import { EXERCISE } from '#lib/exercises/exercises.js';
import { planOf, programLibrary } from '#lib/programs/programs.js';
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

it('two Devices that skipped a Cycle Day offline show one copy, and one Undo opens it on both', async () => {
	const [phone, laptop] = [await openDevice(), await openDevice()];
	const created = await phone.programs.create({ name: 'Push Pull Legs', perWeek: 2 });
	if (!created.ok) throw new Error(created.problem);
	const [push] = await phone.programs.workoutDays(created.id);
	await phone.programs.addPrescriptions(push, [catalogueId('Cable Fly')]);
	const started = await phone.training.start({ programId: created.id, weeks: 2 });
	if (!started.ok) throw new Error(started.problem);
	await phone.store.sync();
	await laptop.store.sync();
	const place = { cycleId: started.id, week: 1, day: 1 };

	expect(await phone.training.skip(place)).toEqual({ ok: true });
	const [fly] = await laptop.programs.prescriptions(push.id);
	await laptop.programs.editPrescription(fly.id, { sets: 5, from: 4, to: 6 });
	await laptop.programs.renameWorkoutDay(push.id, 'Push A');
	expect(await laptop.training.skip(place)).toEqual({ ok: true });
	const shown = async ({ training }: typeof phone) => {
		const page = await training.cycleDay(place).read();
		return [page?.state, page?.name, page?.exercises.map(planOf)];
	};
	const own = [await shown(phone), await shown(laptop)];
	expect(own).toEqual([
		['skipped', 'Day 1', ['3 × 8–12']],
		['skipped', 'Push A', ['5 × 4–6']]
	]);

	for (const { store } of [phone, laptop, phone]) await store.sync();
	expect(own).toContainEqual(await shown(phone));
	expect(await shown(laptop)).toEqual(await shown(phone));

	expect(await laptop.training.undoSkip(place)).toEqual({ ok: true });
	for (const { store } of [laptop, phone]) await store.sync();
	for (const device of [phone, laptop])
		expect(await shown(device)).toEqual(['next', 'Push A', ['5 × 4–6']]);
});
