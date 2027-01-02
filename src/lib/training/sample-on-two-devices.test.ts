import { afterEach, beforeEach, expect, it } from 'vitest';
import { catalogueId } from '#lib/testing/exercise-catalogue.js';
import type { SyncWorld } from '#lib/testing/sync-world.js';
import { createTrainingSyncWorld, openTrainingDevice } from '#lib/testing/two-devices-world.js';

let world: SyncWorld;

beforeEach(async () => {
	world = await createTrainingSyncWorld();
});

afterEach(async () => {
	await world?.close();
});

type Device = Awaited<ReturnType<typeof openTrainingDevice>>;

async function openWithOldCycle() {
	const [phone, laptop] = [await openTrainingDevice(world), await openTrainingDevice(world)];
	phone.clock.time = Date.parse('2025-12-31T12:00:00Z');
	laptop.clock.time = Date.parse('2026-12-31T12:00:00Z');
	const created = await phone.programs.create({ name: 'Push Pull Legs', perWeek: 2 });
	if (!created.ok) throw new Error(created.problem);
	const [push] = await phone.programs.workoutDays(created.id);
	await phone.programs.addPrescriptions(push, [catalogueId('Cable Fly')]);
	const started = await phone.training.start({ programId: created.id, weeks: 2 });
	if (!started.ok) throw new Error(started.problem);
	return [phone, laptop] as const;
}

async function loads({ training }: Device) {
	expect(await training.loadSample()).toEqual({ ok: true });
}

async function syncsAll(phone: Device, laptop: Device) {
	for (const { store } of [phone, laptop, phone]) await store.sync();
}

async function expectOldCycleRunsOn(devices: readonly Device[]) {
	for (const { training } of devices)
		expect((await training.home.read()).cycle).toMatchObject({ program: 'Push Pull Legs' });
}

it('a Cycle that has not synced yet goes on after the other Device loads the sample', async () => {
	const [phone, laptop] = await openWithOldCycle();

	await loads(laptop);
	await syncsAll(phone, laptop);

	await expectOldCycleRunsOn([phone, laptop]);
});

it('the Cycle goes on when both Devices load the sample before they sync', async () => {
	const [phone, laptop] = await openWithOldCycle();

	await loads(phone);
	await loads(laptop);
	await syncsAll(phone, laptop);

	await expectOldCycleRunsOn([phone, laptop]);
});
