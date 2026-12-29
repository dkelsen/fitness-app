import { afterAll, beforeAll, expect, it } from 'vitest';
import { recordTypes, safetyRules, schemaVersion } from '#lib/device-records.js';
import { EXERCISE } from '#lib/exercises/exercises.js';
import { programLibrary } from '#lib/programs/programs.js';
import { catalogueId, TEST_EXERCISES } from '#lib/testing/exercise-catalogue.js';
import { createSyncWorld, type SyncWorld } from '#lib/testing/sync-world.js';
import type { CycleDayPlace } from './records.js';
import { trainingLog } from './training.js';

const FLY = catalogueId('Cable Fly');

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
	const clock = { time: 1000 };
	const training = trainingLog(store, { now: () => clock.time });
	return {
		store,
		programs: programLibrary(store),
		training,
		async write(place: CycleDayPlace, note: string, time: number) {
			clock.time = time;
			expect(await training.saveSessionNote(place, FLY, note)).toEqual({ ok: true });
		},
		async log(place: CycleDayPlace, number: number) {
			const page = await training.logging(place).read();
			const set = { prescriptionId: page!.exercises[0].id, exerciseId: FLY, number };
			const logged = await training.log(place, { ...set, weight: '20', count: '12' });
			expect(logged).toEqual({ ok: true });
		},
		async note(place: CycleDayPlace) {
			return (await training.logging(place).read())?.exercises[0].sessionNote;
		}
	};
}

async function bothOnFly() {
	const [phone, laptop] = [await openDevice(), await openDevice()];
	const created = await phone.programs.create({ name: 'Push', perWeek: 1 });
	if (!created.ok) throw new Error(created.problem);
	const [push] = await phone.programs.workoutDays(created.id);
	await phone.programs.addPrescriptions(push, [FLY]);
	const started = await phone.training.start({ programId: created.id, weeks: 2 });
	if (!started.ok) throw new Error(started.problem);
	const place = { cycleId: started.id, week: 1, day: 1 };
	const sync = async () => {
		await phone.store.sync();
		await laptop.store.sync();
		await phone.store.sync();
	};
	await sync();
	return { phone, laptop, place, sync };
}

it('a note from before the first Set moves into a Lifting Session on the other Device', async () => {
	const { phone, laptop, place, sync } = await bothOnFly();
	await phone.write(place, 'Left shoulder tight', 2000);
	await sync();

	await laptop.log(place, 1);
	await sync();

	expect(await phone.note(place)).toBe('Left shoulder tight');
	expect(await laptop.note(place)).toBe('Left shoulder tight');
});

it('of two notes that were written offline before the first Set, both show the later one', async () => {
	const { phone, laptop, place, sync } = await bothOnFly();
	await phone.write(place, 'Earlier', 2000);
	await laptop.write(place, 'Later', 3000);

	await sync();

	expect(await phone.note(place)).toBe('Later');
	expect(await laptop.note(place)).toBe('Later');
});

it('of two notes that were written offline in one Lifting Session, both show the later one', async () => {
	const { phone, laptop, place, sync } = await bothOnFly();
	await phone.log(place, 1);
	await sync();
	await laptop.write(place, 'Earlier', 4000);
	await phone.write(place, 'Later', 5000);

	await sync();

	expect(await phone.note(place)).toBe('Later');
	expect(await laptop.note(place)).toBe('Later');
});
