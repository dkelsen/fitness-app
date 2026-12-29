import { afterAll, beforeAll, expect, it } from 'vitest';
import { recordTypes, safetyRules, schemaVersion } from '#lib/device-records.js';
import { EXERCISE } from '#lib/exercises/exercises.js';
import { programLibrary } from '#lib/programs/programs.js';
import { catalogueId, TEST_EXERCISES } from '#lib/testing/exercise-catalogue.js';
import { createSyncWorld, type SyncWorld } from '#lib/testing/sync-world.js';
import type { CycleDayPlace } from './records.js';
import { trainingLog } from './training.js';

const BENCH = 'Barbell Bench Press';
const DUMBBELL = 'Dumbbell Bench Press';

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
	const planned = async (place: CycleDayPlace, name: string) => {
		const page = await training.logging(place).read();
		const found = page?.exercises.find(({ exercise }) => exercise === name);
		if (!found) throw new Error(`the plan does not hold ${name}`);
		return found;
	};
	const swapOf = async (place: CycleDayPlace, [from, to]: [string, string]) => {
		const { id, exerciseId } = await planned(place, from);
		return { prescriptionId: id, from: exerciseId, to: catalogueId(to) };
	};
	return {
		store,
		programs: programLibrary(store),
		training,
		swapOf,
		async swap(place: CycleDayPlace, names: [string, string], time: number) {
			clock.time = time;
			expect(await training.swap(place, await swapOf(place, names))).toEqual({ ok: true });
		},
		async log(place: CycleDayPlace, name: string, number: number) {
			const { boxes } = await planned(place, name);
			const set = { ...boxes[number - 1].place, weight: `${number}0`, count: '8' };
			expect(await training.log(place, set)).toEqual({ ok: true });
		},
		async shown(place: CycleDayPlace) {
			const page = await training.logging(place).read();
			return page?.exercises.map(({ exercise, boxes }) => [
				exercise,
				boxes.map(({ logged }) => logged?.weight)
			]);
		}
	};
}

async function bothOnBench() {
	const [phone, laptop] = [await openDevice(), await openDevice()];
	const created = await phone.programs.create({ name: 'Push', perWeek: 1 });
	if (!created.ok) throw new Error(created.problem);
	const [push] = await phone.programs.workoutDays(created.id);
	await phone.programs.addPrescriptions(push, [catalogueId(BENCH)]);
	const started = await phone.training.start({ programId: created.id, weeks: 2 });
	if (!started.ok) throw new Error(started.problem);
	const place = { cycleId: started.id, week: 1, day: 1 };
	const sync = async () => {
		await phone.store.sync();
		await laptop.store.sync();
		await phone.store.sync();
	};
	return { phone, laptop, place, sync };
}

it('two Devices that made the same Swap offline show it once, with the Sets of both', async () => {
	const { phone, laptop, place, sync } = await bothOnBench();
	await phone.log(place, BENCH, 1);
	await sync();
	await phone.swap(place, [BENCH, DUMBBELL], 2000);
	await phone.log(place, DUMBBELL, 1);
	await laptop.swap(place, [BENCH, DUMBBELL], 3000);
	await laptop.log(place, DUMBBELL, 2);
	await sync();

	const both = [[DUMBBELL, ['10', '20', undefined]]];
	expect(await phone.shown(place)).toEqual(both);
	expect(await laptop.shown(place)).toEqual(both);
});

it('two Devices that made different Swaps offline agree on the later one, and lose no Set', async () => {
	const { phone, laptop, place, sync } = await bothOnBench();
	await phone.log(place, BENCH, 1);
	await sync();
	await laptop.swap(place, [BENCH, 'Dips'], 3000);
	await phone.swap(place, [BENCH, DUMBBELL], 2000);
	await phone.log(place, DUMBBELL, 2);
	await sync();

	const later = [['Dips', [undefined, undefined, undefined]]];
	expect(await phone.shown(place)).toEqual(later);
	expect(await laptop.shown(place)).toEqual(later);
	await laptop.swap(place, ['Dips', DUMBBELL], 4000);
	expect(await laptop.shown(place)).toEqual([[DUMBBELL, [undefined, '20', undefined]]]);
});

it('two Devices that swapped before the first Set agree on the later Swap', async () => {
	const { phone, laptop, place, sync } = await bothOnBench();
	await sync();
	await phone.swap(place, [BENCH, DUMBBELL], 3000);
	await laptop.swap(place, [BENCH, 'Dips'], 2000);
	await sync();

	const later = [[DUMBBELL, [undefined, undefined, undefined]]];
	expect(await phone.shown(place)).toEqual(later);
	expect(await laptop.shown(place)).toEqual(later);
});

it('a Swap that arrives after the finish keeps the logged Sets of the old Exercise in sight', async () => {
	const { phone, laptop, place, sync } = await bothOnBench();
	await phone.log(place, BENCH, 1);
	await sync();
	await laptop.swap(place, [BENCH, DUMBBELL], 3000);
	await phone.log(place, BENCH, 2);
	await phone.log(place, BENCH, 3);
	const page = await phone.training.logging(place).read();
	expect(await phone.training.finish(place, page?.sessionId)).toEqual({ ok: true });
	await sync();

	for (const { training } of [phone, laptop]) {
		const { results = [] } = (await training.cycleDay(place).read()) ?? {};
		const texts = (boxes: { text: string }[]) => boxes.map(({ text }) => text);
		expect(results.map(({ exercise, boxes }) => [exercise, ...texts(boxes)])).toEqual([
			[DUMBBELL, '–', '–', '–']
		]);
		expect(results[0].swappedOut.map(({ exercise, boxes }) => [exercise, ...texts(boxes)])).toEqual(
			[[BENCH, '10 × 8', '20 × 8', '30 × 8']]
		);
	}
});

it.each([1, 2, 3, 4, 5, 6])(
	'two Swaps at the same time show the same Exercise before and after the first Set (%i)',
	async () => {
		const { phone, laptop, place, sync } = await bothOnBench();
		await phone.swap(place, [BENCH, 'Push-Up'], 9000);
		await sync();
		await phone.swap(place, ['Push-Up', DUMBBELL], 2000);
		await laptop.swap(place, ['Push-Up', 'Dips'], 2000);
		await sync();

		const [[name]] = (await phone.shown(place)) ?? [];
		expect((await laptop.shown(place))?.[0][0]).toBe(name);
		await phone.log(place, String(name), 1);
		await sync();
		const logged = [[name, ['10', undefined, undefined]]];
		expect(await phone.shown(place)).toEqual(logged);
		expect(await laptop.shown(place)).toEqual(logged);

		const other = name === 'Dips' ? DUMBBELL : 'Dips';
		await phone.swap(place, [String(name), other], 2000);
		expect((await phone.shown(place))?.[0][0]).toBe(other);
		await phone.swap(place, [other, String(name)], 2000);
		expect(await phone.shown(place)).toEqual(logged);
	}
);

it('Undo of a Swap in the Workout Day keeps a later change from another Device', async () => {
	const { phone, laptop, place, sync } = await bothOnBench();
	await sync();
	const swap = await phone.swapOf(place, [BENCH, DUMBBELL]);
	const plan = { sets: 4, from: 8, to: 10 };
	const done = await phone.training.swapAndUpdate(place, swap, plan);
	if (!done.ok) throw new Error(done.problem);
	await sync();
	const newer = { sets: 5, from: 8, to: 10 };
	expect(await laptop.programs.editPrescription(swap.prescriptionId, newer)).toEqual({ ok: true });
	await sync();

	expect(await phone.training.undoSwapAndUpdate(place, done.swapped)).toEqual({
		ok: false,
		problem: 'Day 1 was changed in the meantime.',
		final: true
	});
	const shown = [[DUMBBELL, Array(5).fill(undefined)]];
	expect(await phone.shown(place)).toEqual(shown);
	expect(await laptop.shown(place)).toEqual(shown);
});
