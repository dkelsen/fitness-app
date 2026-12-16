// Edits to one Exercise made offline on two Devices, through the Exercise module, with one
// server between them.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSyncWorld, type SyncWorld } from '../testing/sync-world.js';
import {
	EXERCISE,
	exerciseLibrary,
	type ExerciseDraft,
	type ExerciseLibrary
} from './exercises.js';

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({ recordTypes: [EXERCISE] });
});

afterAll(async () => {
	await world?.close();
});

const PHONE_TIME = 1_900_000_000_000;
const LAPTOP_TIME = PHONE_TIME + 5_000;

/**
 * A phone and a laptop that both have one new Exercise. Their wall clocks are fixed, the
 * laptop's 5 s ahead, so the laptop's change is the later one.
 */
async function phoneAndLaptop(start: ExerciseDraft) {
	const phoneStore = await world.device({ now: () => PHONE_TIME });
	const laptopStore = await world.device({ now: () => LAPTOP_TIME });
	const phone = exerciseLibrary(phoneStore);
	const laptop = exerciseLibrary(laptopStore);
	const added = await phone.add(start);
	if (!added.ok) throw new Error(added.problem);
	await phoneStore.sync();
	await laptopStore.sync();
	return {
		phone,
		laptop,
		id: added.id,
		/** Both come back online: the phone syncs first, then the laptop, then the phone. */
		reconnect: async () => {
			await phoneStore.sync();
			await laptopStore.sync();
			await phoneStore.sync();
		}
	};
}

const both = (devices: ExerciseLibrary[], id: string) =>
	Promise.all(devices.map((device) => device.find(id)));

// Each test adds its own name, since the server's log is shared by the whole file.
const unique = (name: string) => `${name} ${crypto.randomUUID().slice(0, 8)}`;

describe('editing one Exercise offline on two Devices', () => {
	it('keeps the later list of secondary Muscles whole on both, never a mix', async () => {
		const start: ExerciseDraft = {
			name: unique('Hip Thrust'),
			primaryMuscle: 'glutes',
			secondaryMuscles: ['hamstrings'],
			timed: false
		};
		const { phone, laptop, id, reconnect } = await phoneAndLaptop(start);

		await phone.edit(id, { ...start, secondaryMuscles: ['hamstrings', 'adductors'] });
		await laptop.edit(id, { ...start, secondaryMuscles: ['quads'] });
		await reconnect();

		for (const exercise of await both([phone, laptop], id)) {
			expect(exercise?.secondaryMuscles).toEqual(['quads']);
		}
	});

	it('keeps the later list even when the earlier one reaches the server last', async () => {
		const start: ExerciseDraft = {
			name: unique('Hip Thrust'),
			primaryMuscle: 'glutes',
			secondaryMuscles: [],
			timed: false
		};
		const { phone, laptop, id, reconnect } = await phoneAndLaptop(start);

		await laptop.edit(id, { ...start, secondaryMuscles: ['quads', 'abductors'] });
		await phone.edit(id, { ...start, secondaryMuscles: ['hamstrings'] });
		await reconnect();

		for (const exercise of await both([phone, laptop], id)) {
			expect(exercise?.secondaryMuscles).toEqual(['quads', 'abductors']);
		}
	});

	it('keeps both edits on both when the Devices changed different things', async () => {
		const start: ExerciseDraft = {
			name: unique('Hip Thrust'),
			primaryMuscle: 'glutes',
			secondaryMuscles: [],
			timed: false
		};
		const { phone, laptop, id, reconnect } = await phoneAndLaptop(start);
		const renamed = unique('Barbell Hip Thrust');

		await phone.edit(id, { ...start, name: renamed, timed: true });
		await laptop.edit(id, { ...start, secondaryMuscles: ['hamstrings'] });
		await reconnect();

		for (const exercise of await both([phone, laptop], id)) {
			expect(exercise).toEqual({
				id,
				name: renamed,
				primaryMuscle: 'glutes',
				secondaryMuscles: ['hamstrings'],
				timed: true,
				archived: false
			});
		}
	});
});
