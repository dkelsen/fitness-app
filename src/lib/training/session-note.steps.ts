import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	asLastTime,
	daysLater,
	givenCycleWith,
	logTexts,
	openNextDay,
	shownAsLastTime,
	trainNextDay
} from '../testing/last-time-world.js';
import { loggingPage, mustFinish, openLogging } from '../testing/logging-world.js';
import { mustWriteNote, notesOn } from '../testing/note-world.js';
import { givenPlanOfToday, mustSwap, type SwapWorld } from '../testing/swap-world.js';
import { givenSkipped } from '../testing/training-world.js';

interface World extends SwapWorld {
	range: { from: number; to: number };
	monday: string;
	noteAfterSwap: string;
	noted: string;
}

const RANGE = { from: 8, to: 10 };

async function trainWithNote(
	world: World,
	exercise: string,
	text: string,
	note: string,
	range = RANGE
) {
	await givenCycleWith(world, [exercise]);
	await openNextDay(world, exercise, range);
	await logTexts(world, exercise, [text]);
	await mustWriteNote(world, exercise, note);
	await mustFinish(world);
	daysLater(world, 1);
	world.range = range;
}

async function writeBeforeFirstSet(world: World, note: string, exercise: string, day: number) {
	await givenPlanOfToday(world, [exercise]);
	if (world.loggingDay !== day) throw new Error(`today is Cycle Day ${world.loggingDay}`);
	await mustWriteNote(world, exercise, note);
	world.leave();
}

Given(
	'{string} was logged at {int} × {int} with the Lifting Session Note {string}',
	async (world: World, exercise: string, weight: number, count: number, note: string) => {
		await trainWithNote(world, exercise, `${weight} × ${count}`, note);
	}
);

Given(
	'{string} was logged with the Lifting Session Note {string}, and then again at the same range without a note',
	async (world: World, exercise: string, note: string) => {
		await trainWithNote(world, exercise, '20 × 9', note);
		await trainNextDay(world, { exercise, texts: ['22 × 8'], ...world.range });
	}
);

Given(
	'{string} was logged at {int}–{int} reps with the Lifting Session Note {string} on Monday, and at {int}–{int} reps without a note on Tuesday',
	async (
		world: World,
		exercise: string,
		from: number,
		to: number,
		note: string,
		otherFrom: number,
		otherTo: number
	) => {
		world.monday = '20 × 9';
		await trainWithNote(world, exercise, world.monday, note, { from, to });
		await trainNextDay(world, { exercise, texts: ['15 × 14'], from: otherFrom, to: otherTo });
	}
);

Given(
	'the Owner wrote the Lifting Session Note {string} for {string} on Cycle Day {int}, and left before the first Set',
	writeBeforeFirstSet
);

Given(
	'the Owner wrote the Lifting Session Note {string} for {string} on Cycle Day {int}, {string}, with no Set, and skipped Cycle Day {int}',
	async (
		world: World,
		note: string,
		exercise: string,
		day: number,
		name: string,
		skipped: number
	) => {
		await writeBeforeFirstSet(world, note, exercise, day);
		const page = await loggingPage(world);
		if (page.name !== name) throw new Error(`Cycle Day ${day} is ${page.name}, not ${name}`);
		await givenSkipped(world, skipped);
	}
);

Given(
	'{string} has the Lifting Session Note {string} and was swapped to {string}',
	async (world: World, from: string, note: string, to: string) => {
		await givenPlanOfToday(world, [from]);
		await mustWriteNote(world, from, note);
		await mustSwap(world, from, to);
		world.noted = from;
		world.noteAfterSwap = (await notesOn(world, to)).today;
	}
);

When(
	'the Owner opens the next Workout Day that plans {string}',
	async (world: World, exercise: string) => {
		await openNextDay(world, exercise, world.range);
	}
);

When(
	'the Owner opens the next Workout Day that plans {string} at that range',
	async (world: World, exercise: string) => {
		await openNextDay(world, exercise, world.range);
	}
);

When('the Owner opens Cycle Day {int} again', async (world: World, day: number) => {
	await openLogging(world, day);
});

When(
	'the Owner swaps {string} back to {string}',
	async (world: World, from: string, to: string) => {
		await mustSwap(world, from, to);
	}
);

Then(
	"{string} shows {string} as last time and {string} as last session's note",
	async (world: World, exercise: string, text: string, note: string) => {
		expect((await shownAsLastTime(world, exercise))[0]).toEqual(asLastTime(text));
		expect((await notesOn(world, exercise)).last).toBe(note);
	}
);

Then('{string} has no Lifting Session Note for today', async (world: World, exercise: string) => {
	expect((await notesOn(world, exercise)).today).toBe('');
});

Then("{string} shows no last session's note", async (world: World, exercise: string) => {
	expect((await notesOn(world, exercise)).last).toBe('');
});

Then(
	"{string} shows Monday's numbers as last time and no last session's note",
	async (world: World, exercise: string) => {
		expect((await shownAsLastTime(world, exercise))[0]).toEqual(asLastTime(world.monday));
		expect((await notesOn(world, exercise)).last).toBe('');
	}
);

Then(
	'{string} has the Lifting Session Note {string}',
	async (world: World, exercise: string, note: string) => {
		expect((await notesOn(world, exercise)).today).toBe(note);
	}
);

Then('{string} has no Lifting Session Note', async (world: World, exercise: string) => {
	await openLogging(world, world.cycleDay.day);
	expect((await notesOn(world, exercise)).today).toBe('');
});

Then('{string} never had it', async (world: World, exercise: string) => {
	expect(world.noteAfterSwap).toBe('');
	await mustSwap(world, world.noted, exercise);
	expect((await notesOn(world, exercise)).today).toBe('');
});
