import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { deviceSafetyRules, recordTypes, schemaVersion } from '#lib/device-records.js';
import { EXERCISE } from '#lib/exercises/exercises.js';
import { programLibrary } from '#lib/programs/programs.js';
import { catalogueId, TEST_EXERCISES } from '#lib/testing/exercise-catalogue.js';
import { createSyncWorld, type SyncWorld } from '#lib/testing/sync-world.js';
import type { CycleDayPlace } from './records.js';
import { programSources } from './sources.js';
import { trainingLog } from './training.js';

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({
		recordTypes: recordTypes.map((type) =>
			type.name === EXERCISE.name ? { ...type, starting: TEST_EXERCISES } : type
		),
		safetyRules: deviceSafetyRules(programSources)
	});
});

afterAll(async () => {
	await world?.close();
});

async function openDevice() {
	const clock = { time: 1000 };
	const store = await world.device({ schemaVersion });
	const training = trainingLog(store, { now: () => clock.time });
	return { clock, store, programs: programLibrary(store), training };
}

type Device = Awaited<ReturnType<typeof openDevice>>;

async function must(result: Promise<{ ok: true } | { ok: false; problem: string }>) {
	const done = await result;
	if (!done.ok) throw new Error(done.problem);
}

async function bothSync() {
	for (const { store } of [phone, laptop, phone]) await store.sync();
}

async function finishes({ training, programs }: Device) {
	const [day] = await programs.workoutDays(programId);
	const [{ id, exerciseId }] = await programs.prescriptions(day.id);
	await must(
		training.log(lastDay, { prescriptionId: id, exerciseId, number: 1, weight: '20', count: '12' })
	);
	await must(training.finish(lastDay));
}

const homes = () => Promise.all([phone, laptop].map(({ training }) => training.home.read()));

let phone: Device;
let laptop: Device;
let programId: string;
let lastDay: CycleDayPlace;

beforeEach(async () => {
	[phone, laptop] = [await openDevice(), await openDevice()];
	const created = await phone.programs.create({ name: 'Push Pull Legs', perWeek: 1 });
	if (!created.ok) throw new Error(created.problem);
	programId = created.id;
	const [day] = await phone.programs.workoutDays(programId);
	await must(phone.programs.addPrescriptions(day, [catalogueId('Cable Fly')]));
	const started = await phone.training.start({ programId, weeks: 1 });
	if (!started.ok) throw new Error(started.problem);
	lastDay = { cycleId: started.id, week: 1, day: 1 };
	await bothSync();
});

describe('the phone finishes the last Cycle Day offline', () => {
	it('while the laptop skips it: the Cycle is finished on both, also after Undo of the skip', async () => {
		await finishes(phone);
		await must(laptop.training.skip(lastDay));
		await bothSync();
		const both = [{ finished: { pick: programId } }, { finished: { pick: programId } }];
		expect(await homes()).toMatchObject(both);
		await must(laptop.training.undoSkip(lastDay));
		await bothSync();
		expect(await homes()).toMatchObject(both);
	});

	it('while the laptop starts another Cycle: that one runs, and the first did not end early', async () => {
		await finishes(phone);
		laptop.clock.time = 5000;
		const second = await laptop.training.start({ programId, weeks: 3 });
		if (!second.ok) throw new Error(second.problem);
		await bothSync();
		const both = [{ cycle: { id: second.id } }, { cycle: { id: second.id } }];
		expect(await homes()).toMatchObject(both);
		for (const { training } of [phone, laptop])
			expect(await training.endedEarly.read()).toEqual([]);
	});
});
