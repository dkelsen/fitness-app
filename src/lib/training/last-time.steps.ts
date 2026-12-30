import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	asLastTime,
	daysLater,
	givenCycleWith,
	nextDay,
	openNextDay,
	planIn,
	shownAsLastTime,
	trainNextDay,
	type LastTimeWorld as World
} from '../testing/last-time-world.js';
import { openLogging } from '../testing/logging-world.js';
import { endCycle, givenSkipped } from '../testing/training-world.js';
import { quoted } from '#lib/testing/quoted.js';

const MONDAY_TO_THURSDAY = 3;

const setAt = (weight: number, count: number) => `${weight} × ${count}`;

Given(
	'{string} was logged at {int}–{int} reps as {float} × {float} on Monday, and at {int}–{int} reps as {float} × {float} on Thursday',
	async (world: World, exercise: string, ...cells: number[]) => {
		const [from, to, weight, count, otherFrom, otherTo, otherWeight, otherCount] = cells;
		await givenCycleWith(world, [exercise]);
		await trainNextDay(world, { exercise, from, to, texts: [setAt(weight, count)] });
		daysLater(world, MONDAY_TO_THURSDAY);
		await trainNextDay(world, {
			exercise,
			from: otherFrom,
			to: otherTo,
			texts: [setAt(otherWeight, otherCount)]
		});
	}
);

Given(
	'last time {string} had Set 1 at {float} × {float} and Set 3 at {float} × {float}, and Set 2 was not logged',
	async (world: World, exercise: string, ...cells: number[]) => {
		const [weight, count, thirdWeight, thirdCount] = cells;
		await givenCycleWith(world, [exercise]);
		const texts = [setAt(weight, count), '–', setAt(thirdWeight, thirdCount)];
		await trainNextDay(world, { exercise, texts });
	}
);

Given(
	'{string} was logged at {int}–{int} reps as {float} × {float} on Monday, and planned at {int}–{int} reps but not logged on Thursday',
	async (world: World, exercise: string, ...cells: number[]) => {
		const [from, to, weight, count, plannedFrom, plannedTo] = cells;
		await givenCycleWith(world, [exercise, 'Push-Up']);
		await trainNextDay(world, { exercise, from, to, texts: [setAt(weight, count)] });
		daysLater(world, MONDAY_TO_THURSDAY);
		const { name } = await nextDay(world);
		await planIn(world, name, exercise, { from: plannedFrom, to: plannedTo });
		await trainNextDay(world, { exercise: 'Push-Up', texts: ['BW × 15'] });
	}
);

Given(
	'{string} was logged at {int}–{int} reps as {float} × {float} when {string} planned {int}–{int} reps',
	async (
		world: World,
		exercise: string,
		from: number,
		to: number,
		weight: number,
		count: number,
		day: string,
		...planned: number[]
	) => {
		if (planned[0] !== from || planned[1] !== to) throw new Error('the two ranges differ');
		await givenCycleWith(world, [exercise]);
		const trained = await trainNextDay(world, {
			exercise,
			from,
			to,
			texts: [setAt(weight, count)]
		});
		if (trained !== day) throw new Error(`${exercise} was logged in ${trained}, not ${day}`);
	}
);

Given(
	'the Owner then changed {string} to {int}–{int} reps and logged {string} as {float} × {float}',
	async (
		world: World,
		day: string,
		from: number,
		to: number,
		exercise: string,
		weight: number,
		count: number
	) => {
		daysLater(world, 1);
		for (let next = await nextDay(world); next.name !== day; next = await nextDay(world))
			await givenSkipped(world, next.day);
		await trainNextDay(world, { exercise, from, to, texts: [setAt(weight, count)] });
	}
);

Given(
	'{string} was logged at {int}–{int} reps as {float} × {float} in an ended Cycle of {string}',
	async (world: World, exercise: string, ...cells: [number, number, number, number, string]) => {
		const [from, to, weight, count, program] = cells;
		await givenCycleWith(world, [exercise], program);
		await trainNextDay(world, { exercise, from, to, texts: [setAt(weight, count)] });
		const ended = await endCycle(world);
		if (!ended.ok) throw new Error(`could not end the Cycle: ${ended.problem}`);
	}
);

When(
	'the Owner opens a Workout Day that plans {string} at {int}–{int} reps',
	async (world: World, exercise: string, from: number, to: number) => {
		await openNextDay(world, exercise, { from, to });
	}
);

When(
	'the Owner opens another Workout Day that plans {string} at {int}–{int} reps',
	async (world: World, exercise: string, from: number, to: number) => {
		const opened = await openNextDay(world, exercise, { from, to });
		if (opened === 'Push') throw new Error('Push is not another Workout Day');
	}
);

When(
	'the Owner opens a Workout Day that plans {int} Sets of {string}',
	async (world: World, sets: number, exercise: string) => {
		await openNextDay(world, exercise, { sets });
	}
);

When(
	'the Owner opens {string} in a new Cycle of {string}, which plans {string} at {int}–{int} reps',
	async (
		world: World,
		day: string,
		program: string,
		exercise: string,
		from: number,
		to: number
	) => {
		await givenCycleWith(world, [exercise], program, ['Upper', 'Lower']);
		await planIn(world, day, exercise, { from, to });
		const next = await nextDay(world);
		if (next.name !== day) throw new Error(`the next Cycle Day is ${next.name}, not ${day}`);
		await openLogging(world, next.day);
	}
);

Then(
	'the box of Set {int} shows {string} as last time',
	async (world: World, number: number, text: string) => {
		expect((await shownAsLastTime(world))[number - 1]).toEqual(asLastTime(text));
	}
);

Then(/^the boxes show, as last time: (.+)$/, async (world: World, texts: string) => {
	const expected = quoted(texts).map(asLastTime);
	expect(await shownAsLastTime(world)).toEqual(expected);
});
