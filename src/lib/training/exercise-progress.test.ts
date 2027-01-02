import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { catalogueId } from '#lib/testing/exercise-catalogue.js';
import {
	givenCycleWith,
	logTexts,
	openNextDay,
	trainNextDay,
	type LastTimeWorld
} from '#lib/testing/last-time-world.js';
import { mustFinish, mustLog, openLogging } from '#lib/testing/logging-world.js';
import { mustSwap, type SwapWorld } from '#lib/testing/swap-world.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const MINUTE = 60_000;

async function givenTraining(exercises: readonly string[]) {
	const world = {} as SwapWorld;
	await givenCycleWith(world, exercises);
	return world;
}

const progressOf = (world: LastTimeWorld, exercise: string) =>
	world.training.exerciseProgress(catalogueId(exercise), 'Europe/Amsterdam').read();

async function shownDays(world: LastTimeWorld, exercise: string) {
	const shown = await progressOf(world, exercise);
	return (shown?.days ?? []).map(({ sessions }) =>
		sessions.map(({ name, boxes }) => ({ name, texts: boxes.map((box) => box.text) }))
	);
}

async function logLater(world: LastTimeWorld, number: number, weight: string, count: string) {
	world.time += MINUTE;
	await mustLog(world, { exercise: 'Cable Fly', number, weight, count });
}

describe('the heaviest Set', () => {
	it.each([
		['more weight', 'Cable Fly', ['55 × 12', '60 × 5'], '60 × 5'],
		['more reps at equal weight', 'Cable Fly', ['60 × 5', '60 × 4'], '60 × 5'],
		['no weight as 0 kg', 'Cable Fly', ['BW × 20', '2.5 × 3'], '2.5 × 3'],
		['the longest time of a Timed Exercise', 'Plank', ['10 × 60', 'BW × 90'], 'BW × 90 s'],
		['more weight at equal time', 'Plank', ['10 × 60', '5 × 60'], '10 × 60 s']
	])('is the one with %s', async (_, exercise, texts, heaviest) => {
		const world = await givenTraining([exercise]);
		await trainNextDay(world, { exercise, texts });
		const shown = await progressOf(world, exercise);
		expect([shown?.latest, shown?.best]).toEqual([heaviest, heaviest]);
	});
});

describe('the Sets of a day', () => {
	it('count for the Exercise they were logged with, also after a Swap', async () => {
		const world = await givenTraining(['Cable Fly']);
		await openNextDay(world, 'Cable Fly');
		await logTexts(world, 'Cable Fly', ['20 × 8']);
		await mustSwap(world, 'Cable Fly', 'Push-Up');
		await logTexts(world, 'Push-Up', ['BW × 12']);
		await mustFinish(world);
		expect(await shownDays(world, 'Cable Fly')).toEqual([[{ name: undefined, texts: ['20 × 8'] }]]);
		expect(await shownDays(world, 'Push-Up')).toEqual([[{ name: undefined, texts: ['BW × 12'] }]]);
	});

	it('count a corrected Set with its new numbers only', async () => {
		const world = await givenTraining(['Cable Fly']);
		await openNextDay(world, 'Cable Fly');
		await logLater(world, 1, '100', '8');
		await logLater(world, 1, '10', '8');
		await mustFinish(world);
		const shown = await progressOf(world, 'Cable Fly');
		expect([shown?.latest, shown?.best]).toEqual(['10 × 8', '10 × 8']);
		expect(await shownDays(world, 'Cable Fly')).toEqual([[{ name: undefined, texts: ['10 × 8'] }]]);
	});

	it('are in the order in which they were logged, also after one is changed', async () => {
		const world = await givenTraining(['Cable Fly']);
		await openNextDay(world, 'Cable Fly');
		await logLater(world, 2, '20', '8');
		await logLater(world, 1, '25', '6');
		await logLater(world, 2, '20', '9');
		await mustFinish(world);
		expect(await shownDays(world, 'Cable Fly')).toEqual([
			[{ name: undefined, texts: ['20 × 9', '25 × 6'] }]
		]);
	});

	it('are in the order in which they were logged after a Swap away and back', async () => {
		const world = await givenTraining(['Cable Fly']);
		await openNextDay(world, 'Cable Fly');
		await logLater(world, 2, '20', '8');
		await mustSwap(world, 'Cable Fly', 'Push-Up');
		await mustSwap(world, 'Push-Up', 'Cable Fly');
		await logLater(world, 1, '25', '6');
		await mustFinish(world);
		expect(await shownDays(world, 'Cable Fly')).toEqual([
			[{ name: undefined, texts: ['20 × 8', '25 × 6'] }]
		]);
	});

	it('are numbered once when a Lifting Session holds the Exercise twice', async () => {
		const world = await givenTraining(['Cable Fly', 'Cable Fly']);
		await openNextDay(world, 'Cable Fly');
		await logTexts(world, 'Cable Fly', ['20 × 8']);
		await mustFinish(world);
		const shown = await progressOf(world, 'Cable Fly');
		const numbers = shown?.days[0].sessions[0].boxes.map((box) => box.number);
		expect(numbers).toEqual([1]);
	});

	it('name the Workout Days only with two or more Lifting Sessions', async () => {
		const world = await givenTraining(['Cable Fly']);
		await trainNextDay(world, { texts: ['20 × 8'] });
		world.time += 60 * MINUTE;
		await openLogging(world, 2);
		await logTexts(world, 'Cable Fly', ['15 × 10']);
		await mustFinish(world);
		expect(await shownDays(world, 'Cable Fly')).toEqual([
			[
				{ name: 'Push', texts: ['20 × 8'] },
				{ name: 'Pull', texts: ['15 × 10'] }
			]
		]);
	});

	it('show the year of a day in another year', async () => {
		const world = await givenTraining(['Cable Fly']);
		await trainNextDay(world, { texts: ['20 × 8'] });
		const date = async () => (await progressOf(world, 'Cable Fly'))?.days[0].date;
		expect(await date()).toBe('Mon 18 March');
		world.time = Date.parse('2031-01-02T10:00:00Z');
		expect(await date()).toBe('Mon 18 March 2030');
	});
});

it('has no Progress for an Exercise without a finished Set', async () => {
	const world = await givenTraining(['Cable Fly']);
	await openNextDay(world, 'Cable Fly');
	await logTexts(world, 'Cable Fly', ['20 × 8']);
	expect(await progressOf(world, 'Cable Fly')).toBeNull();
});

it('charts 3 months back from the last Set, also from a month end', async () => {
	const world = await givenTraining(['Cable Fly']);
	for (const day of ['2031-02-27', '2031-02-28', '2031-05-31']) {
		world.time = Date.parse(`${day}T10:00:00Z`);
		await trainNextDay(world, { texts: ['20 × 8'] });
	}
	const shown = await progressOf(world, 'Cable Fly');
	expect(shown?.chart.points.map(({ day }) => day)).toEqual(['2031-02-28', '2031-05-31']);
	expect(shown?.days).toHaveLength(3);
});

describe('the chart of a lift', () => {
	const chartOf = async (days: readonly string[]) => {
		const world = await givenTraining(['Cable Fly']);
		for (const text of days) {
			world.time += 24 * 60 * MINUTE;
			await trainNextDay(world, { texts: [text] });
		}
		const chart = (await progressOf(world, 'Cable Fly'))?.chart;
		return { name: chart?.name, values: chart?.points.map(({ value }) => value) };
	};

	it('plots the reps of a lift that never had weight', async () => {
		expect(await chartOf(['BW × 8', 'BW × 12'])).toEqual({ name: 'Most reps', values: [8, 12] });
	});

	it('stays by weight when the last day has none', async () => {
		expect(await chartOf(['10 × 6', 'BW × 12'])).toEqual({
			name: 'Heaviest Set (kg)',
			values: [10, 0]
		});
	});
});
