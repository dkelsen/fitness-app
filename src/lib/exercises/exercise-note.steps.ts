import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { library, shownAs, type ExerciseWorld as World } from '../testing/exercise-world.js';
import {
	givenLoggingPage,
	loggingPage,
	openLogging,
	type LoggingWorld
} from '../testing/logging-world.js';
import {
	givenRotation,
	holds,
	openTraining,
	runningCycle,
	startCycle
} from '../testing/training-world.js';
import { draftOf } from './exercises.js';

async function saveNote(world: World, note: string) {
	world.action = 'edit';
	world.result = await world.exercises.edit(world.shown.id, { ...draftOf(world.shown), note });
}

async function addWithNote(world: World, name: string, note: string) {
	const added = await (
		await library(world)
	).add({ name, primaryMuscle: 'chest', secondaryMuscles: [], timed: false });
	expect(added).toMatchObject({ ok: true });
	world.shown = await shownAs(world, name);
	await saveNote(world, note);
	expect(world.result).toEqual({ ok: true });
	world.shown = await shownAs(world, name);
	expect(world.shown.note).toBe(note);
}

Given('{string} with the Exercise Note {string}', addWithNote);

Given(
	'the Archived {string} with the Exercise Note {string}',
	async (world: World, name: string, note: string) => {
		await addWithNote(world, name, note);
		world.referred.add(world.shown.id);
		expect(await world.exercises.archive(world.shown.id)).toEqual({ ok: true });
	}
);

Given(
	'the starter Exercise {string} with no Exercise Note',
	async (world: LoggingWorld, name: string) => {
		await openTraining(world);
		world.shown = await shownAs(world, name);
		if (world.shown.note) throw new Error(`${name} has the Exercise Note ${world.shown.note}`);
	}
);

When('the Owner saves its Exercise Note as {string}', saveNote);

When(
	'the Owner adds the Exercise Note {string} while logging {string}',
	async (world: LoggingWorld, note: string, day: string) => {
		await givenLoggingPage(world, day, [world.shown.name]);
		const [{ exerciseId }] = (await loggingPage(world)).exercises;
		world.result = await world.exercises.saveNote(exerciseId, note);
	}
);

Then(
	'the Exercise page of {string} shows {string}',
	async (world: LoggingWorld, name: string, note: string) => {
		expect(world.result).toEqual({ ok: true });
		expect((await shownAs(world, name)).note).toBe(note);
	}
);

Then(
	'{string} in {string} shows {string} while logging {string}',
	async (world: LoggingWorld, day: string, program: string, note: string, exercise: string) => {
		await givenRotation(world, program);
		await holds(world, day, [exercise]);
		const started = await startCycle(world, program, 10);
		if (!started.ok) throw new Error(`could not start a Cycle: ${started.problem}`);
		const { weeks } = await runningCycle(world);
		const first = weeks[0].find((one) => one.name === day);
		if (!first) throw new Error(`Cycle Week 1 has no ${day}`);
		await openLogging(world, first.day);
		const shown = (await loggingPage(world)).exercises.find((one) => one.exercise === exercise);
		expect(shown?.exerciseNote).toBe(note);
	}
);

Then('{string} has no Exercise Note', async (world: World, name: string) => {
	expect(world.result).toEqual({ ok: true });
	expect((await shownAs(world, name)).note).toBe('');
});
