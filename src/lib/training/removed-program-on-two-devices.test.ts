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

async function bothOpen(weeks: number) {
	const [phone, laptop] = [await openDevice(), await openDevice()];
	const bothSync = async () => {
		for (const { store } of [phone, laptop, phone]) await store.sync();
	};
	const created = await phone.programs.create({ name: 'Push Pull Legs', perWeek: 1 });
	if (!created.ok) throw new Error(created.problem);
	const [push] = await phone.programs.workoutDays(created.id);
	await phone.programs.addPrescriptions(push, [catalogueId('Cable Fly')]);
	const started = await phone.training.start({ programId: created.id, weeks });
	if (!started.ok) throw new Error(started.problem);
	await bothSync();
	const place = { cycleId: started.id, week: 1, day: 1 };
	const [fly] = await laptop.programs.prescriptions(push.id);
	const set = {
		prescriptionId: fly.id,
		exerciseId: fly.exerciseId,
		number: 1,
		weight: '20',
		count: '12'
	};
	return { phone, laptop, bothSync, programId: created.id, place, set };
}

it('a Program deleted on the phone while the laptop logs a Set is Archived on both, and Restore brings back its Cycle with the Set', async () => {
	const { phone, laptop, bothSync, programId, place, set } = await bothOpen(2);
	const devices = [phone, laptop];
	expect(await phone.programs.remove(programId)).toEqual({ ok: true });
	expect(await laptop.training.log(place, set)).toEqual({ ok: true });
	await bothSync();

	for (const { programs, training } of devices) {
		expect((await programs.list()).find(({ id }) => id === programId)).toMatchObject({
			archived: true,
			cycleRunning: false
		});
		expect(await training.home.read()).toMatchObject({ cycle: undefined, finished: undefined });
		expect(await training.inProgress.read()).toBeNull();
		expect(await training.endedEarly.read()).toEqual([]);
	}

	expect(await phone.programs.restore(programId)).toEqual({ ok: true });
	await bothSync();
	for (const { training } of devices) {
		expect((await training.home.read()).cycle).toMatchObject({ id: place.cycleId, currentWeek: 1 });
		expect(await training.inProgress.read()).toMatchObject({ ...place, name: 'Day 1' });
		const logging = await training.logging(place).read();
		expect(logging?.exercises[0].boxes.map((box) => box.text)).toEqual(['20 × 12', '–', '–']);
	}
});

it('a Program deleted on the phone while the laptop logs the last Cycle Day does not finish its Cycle, which ends early when another starts', async () => {
	const { phone, laptop, bothSync, programId, place, set } = await bothOpen(1);
	const other = await phone.programs.create({ name: 'Upper Lower', perWeek: 1 });
	if (!other.ok) throw new Error(other.problem);
	const [upper] = await phone.programs.workoutDays(other.id);
	await phone.programs.addPrescriptions(upper, [catalogueId('Cable Fly')]);
	expect(await phone.programs.remove(programId)).toEqual({ ok: true });
	expect(await laptop.training.log(place, set)).toEqual({ ok: true });
	await bothSync();
	for (const { training } of [phone, laptop])
		expect(await training.home.read()).toMatchObject({ cycle: undefined, finished: undefined });

	const second = await phone.training.start({ programId: other.id, weeks: 1 });
	if (!second.ok) throw new Error(second.problem);
	expect(await phone.programs.restore(programId)).toEqual({ ok: true });
	await bothSync();
	for (const { training } of [phone, laptop]) {
		expect((await training.home.read()).cycle).toMatchObject({ id: second.id });
		expect(await training.endedEarly.read()).toContainEqual({
			id: place.cycleId,
			programId,
			week: 1
		});
	}
});
