import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSyncWorld, type SyncWorld } from '../testing/sync-world.js';
import {
	EXERCISE,
	exerciseLibrary,
	exerciseSafetyRule,
	type ExerciseDraft,
	type ExerciseLibrary
} from './exercises.js';

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({ recordTypes: [{ ...EXERCISE, starting: [] }] });
});

afterAll(async () => {
	await world?.close();
});

async function device() {
	const referred = new Set<string>();
	const isReferredTo = (id: string) => referred.has(id);
	const store = await world.device({
		safetyRules: { [EXERCISE.name]: exerciseSafetyRule(isReferredTo) }
	});
	return { referred, store, exercises: exerciseLibrary(store, { isReferredTo }) };
}

async function phoneAndLaptop() {
	const phone = await device();
	const laptop = await device();
	const start: ExerciseDraft = {
		name: `Belt Squat ${crypto.randomUUID().slice(0, 8)}`,
		primaryMuscle: 'quads',
		secondaryMuscles: [],
		timed: false
	};
	const added = await phone.exercises.add(start);
	if (!added.ok) throw new Error(added.problem);
	await phone.store.sync();
	await laptop.store.sync();
	return {
		phone,
		laptop,
		id: added.id,
		name: start.name,
		reconnect: async () => {
			await phone.store.sync();
			await laptop.store.sync();
			await phone.store.sync();
		}
	};
}

const both = (devices: ExerciseLibrary[], id: string) =>
	Promise.all(devices.map((exercises) => exercises.find(id)));

describe('deleting an Exercise on one Device while the other uses it offline', () => {
	it('shows it Archived on both, and Restore brings it back on both', async () => {
		const { phone, laptop, id, name, reconnect } = await phoneAndLaptop();

		laptop.referred.add(id);
		expect(await phone.exercises.remove(id)).toEqual({ ok: true });
		await reconnect();
		phone.referred.add(id);

		for (const library of [phone.exercises, laptop.exercises]) {
			const exercise = await library.find(id);
			expect(exercise).toMatchObject({ name, archived: true });
			expect(library.actionFor(exercise!)).toBe('restore');
		}

		await phone.exercises.restore(id);
		await reconnect();

		for (const exercise of await both([phone.exercises, laptop.exercises], id)) {
			expect(exercise).toMatchObject({ name, archived: false });
		}
	});

	it('keeps it hidden on both when nothing refers to it', async () => {
		const { phone, laptop, id, reconnect } = await phoneAndLaptop();

		await phone.exercises.remove(id);
		await reconnect();

		expect(await both([phone.exercises, laptop.exercises], id)).toEqual([undefined, undefined]);
	});
});
