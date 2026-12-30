import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { deviceSafetyRules } from '#lib/device-records.js';
import { catalogueId } from '#lib/testing/exercise-catalogue.js';
import { sourcesOf, TEST_RECORD_TYPES } from '#lib/testing/program-world.js';
import { createSyncWorld, type SyncWorld } from '#lib/testing/sync-world.js';
import { programLibrary } from './programs.js';

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({ recordTypes: TEST_RECORD_TYPES });
});

afterAll(() => world.close());

let time = Date.parse('2026-12-20T10:00:00Z');

async function device() {
	const store = await world.device({
		now: () => (time += 1000),
		safetyRules: deviceSafetyRules(sourcesOf(new Set()))
	});
	return { store, programs: programLibrary(store) };
}

async function threeDevices(name: string) {
	const devices = [await device(), await device(), await device()];
	const [phone] = devices;
	const created = await phone.programs.create({ name, perWeek: 3 });
	if (!created.ok) throw new Error(created.problem);
	await syncAll(devices);
	return { devices, programId: created.id };
}

type Device = Awaited<ReturnType<typeof device>>;

async function syncAll(devices: Device[]) {
	for (const { store } of [...devices, ...devices]) await store.sync();
}

function onEvery(devices: Device[], names: (programs: Device['programs']) => Promise<string[]>) {
	return Promise.all(devices.map(({ programs }) => names(programs)));
}

describe('a drop between rows that Devices added with the same sort key', () => {
	it('puts a Prescription between them on every Device', async () => {
		const { devices, programId } = await threeDevices('Prescriptions');
		const [day] = await devices[0].programs.workoutDays(programId);
		for (const [at, name] of ['Plank', 'Squat', 'Push-Up'].entries())
			await devices[at].programs.addPrescriptions(day, [catalogueId(name)]);
		await syncAll(devices);
		const shown = () =>
			onEvery(devices, async (programs) =>
				(await programs.prescriptions(day.id)).map((row) => row.exercise)
			);
		expect(await shown()).toEqual(Array(3).fill(['Plank', 'Squat', 'Push-Up']));

		const held = await devices[0].programs.prescriptions(day.id);
		const drag = devices[0].programs.dragPrescription(held, held[2].id);
		drag.moveTo(1);
		expect(await drag.drop()).toEqual({ ok: true });
		await syncAll(devices);

		expect(await shown()).toEqual(Array(3).fill(['Plank', 'Push-Up', 'Squat']));
	});

	it('puts a Workout Day between them on every Device', async () => {
		const { devices, programId } = await threeDevices('Workout Days');
		for (const [at, name] of ['Pull', 'Legs', 'Arms'].entries())
			await devices[at].programs.addWorkoutDay(programId, name);
		await syncAll(devices);
		const shown = () =>
			onEvery(devices, async (programs) =>
				(await programs.workoutDays(programId)).map((day) => day.name)
			);
		const [before] = await shown();
		const [first, second, third, fourth] = before;
		expect(await shown()).toEqual(Array(3).fill(before));

		const days = await devices[0].programs.workoutDays(programId);
		expect(await devices[0].programs.moveWorkoutDay(days[3].id, 'left')).toEqual({ ok: true });
		await syncAll(devices);

		expect(await shown()).toEqual(Array(3).fill([first, second, fourth, third]));
	});
});
