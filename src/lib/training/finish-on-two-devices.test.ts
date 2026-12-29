import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { catalogueId } from '#lib/testing/exercise-catalogue.js';
import type { SyncWorld } from '#lib/testing/sync-world.js';
import { createTrainingSyncWorld, openTrainingDevice } from '#lib/testing/two-devices-world.js';
import type { CycleDayPlace } from './records.js';

let world: SyncWorld;

beforeAll(async () => {
	world = await createTrainingSyncWorld();
});

afterAll(async () => {
	await world?.close();
});

type Device = Awaited<ReturnType<typeof openTrainingDevice>>;

async function must(result: Promise<{ ok: true } | { ok: false; problem: string }>) {
	const done = await result;
	if (!done.ok) throw new Error(done.problem);
}

async function bothSync() {
	for (const { store } of [phone, laptop, phone]) await store.sync();
}

async function finishes({ training }: Device) {
	const page = async () => (await training.logging(lastDay).read())!;
	const [box] = (await page()).exercises[0].boxes;
	await must(training.log(lastDay, { ...box.place, weight: '20', count: '12' }));
	await must(training.finish(lastDay, (await page()).sessionId));
}

const homes = () => Promise.all([phone, laptop].map(({ training }) => training.home.read()));

let phone: Device;
let laptop: Device;
let programId: string;
let lastDay: CycleDayPlace;

beforeEach(async () => {
	[phone, laptop] = [await openTrainingDevice(world), await openTrainingDevice(world)];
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
		await must(laptop.training.skipCycleDay(lastDay));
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
