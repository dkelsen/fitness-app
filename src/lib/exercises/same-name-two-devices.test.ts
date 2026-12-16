// The same Exercise name added offline on two Devices, through the Exercise module, with one
// server between them: both are kept, and the later one shows as "Name (2)" on both.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSyncWorld, type SyncWorld } from '../testing/sync-world.js';
import {
	EXERCISE,
	exerciseLibrary,
	exerciseSafetyRule,
	isReferredTo,
	type ExerciseDraft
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

/** A Device whose wall clock is fixed at `time`, with the app's safety rule of Exercises. */
async function device(time: number) {
	const store = await world.device({
		now: () => time,
		safetyRules: { [EXERCISE.name]: exerciseSafetyRule(isReferredTo) }
	});
	return { store, exercises: exerciseLibrary(store) };
}

/**
 * A phone and a laptop that each add `name` offline. The laptop's clock is 5 s ahead, so
 * its Exercise is the later one, though the phone added its own last.
 */
async function sameNameOnBoth(name: string) {
	const phone = await device(PHONE_TIME);
	const laptop = await device(LAPTOP_TIME);
	const draft: ExerciseDraft = { name, primaryMuscle: 'abs', secondaryMuscles: [], timed: true };
	const onLaptop = await laptop.exercises.add(draft);
	const onPhone = await phone.exercises.add(draft);
	if (!onLaptop.ok || !onPhone.ok) throw new Error('could not add');
	const syncAll = async () => {
		await phone.store.sync();
		await laptop.store.sync();
		await phone.store.sync();
	};
	await syncAll();
	return { phone, laptop, earlier: onPhone.id, later: onLaptop.id, draft, syncAll };
}

/** The names each Device shows for `ids`, in that order. */
async function namesOn(
	devices: { exercises: ReturnType<typeof exerciseLibrary> }[],
	ids: string[]
): Promise<(string | undefined)[][]> {
	return Promise.all(
		devices.map(async ({ exercises }) => {
			const list = await exercises.list();
			return ids.map((id) => list.find((exercise) => exercise.id === id)?.name);
		})
	);
}

// Each test adds its own name, since the server's log is shared by the whole file.
const unique = (name: string) => `${name} ${crypto.randomUUID().slice(0, 8)}`;

describe('the same name added offline on two Devices', () => {
	it('keeps both, and shows the later one as "Name (2)" on both Devices', async () => {
		const name = unique('Plank');
		const { phone, laptop, earlier, later } = await sameNameOnBoth(name);

		expect(await namesOn([phone, laptop], [earlier, later])).toEqual([
			[name, `${name} (2)`],
			[name, `${name} (2)`]
		]);
	});

	it('shows both plain on both Devices once one of them is renamed', async () => {
		const name = unique('Plank');
		const { phone, laptop, earlier, later, draft, syncAll } = await sameNameOnBoth(name);
		const renamed = unique('Weighted Plank');
		expect((await laptop.exercises.find(later))?.name).toBe(`${name} (2)`);

		expect(await laptop.exercises.edit(later, { ...draft, name: renamed })).toEqual({ ok: true });
		await syncAll();

		expect(await namesOn([phone, laptop], [earlier, later])).toEqual([
			[name, renamed],
			[name, renamed]
		]);
	});
});
