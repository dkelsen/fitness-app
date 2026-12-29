import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { Store } from '#lib/sync/store.js';
import {
	givenLoggingPage,
	logAll,
	loggingPage,
	mustFinish,
	mustLog,
	openRedo,
	type LoggingWorld as World
} from '../testing/logging-world.js';
import { givenCycleInWeek, openCycleDay, prescriptionIn } from '../testing/training-world.js';
import { loggedSet, readLogged } from './records.js';

async function givenOpen(world: World, number: number, name: string, exercise: string) {
	await givenLoggingPage(world, name, [exercise]);
	if (world.loggingDay !== number) throw new Error(`${name} is Cycle Day ${world.loggingDay}`);
}

async function loggedOn(world: World, day: number, exercise: string) {
	const { results = [] } = await openCycleDay(world, day);
	const shown = results.find((one) => one.exercise === exercise);
	return shown?.boxes.filter((box) => box.logged).map((box) => box.text);
}

async function sessionsWithSet(store: Store, weight: number, count: number) {
	const { sets, planned, sessions } = await store.snapshot(readLogged);
	const found = sets.map(loggedSet).filter((set) => set.weight === weight && set.count === count);
	const parents = found.map(
		(set) => planned.find(({ id }) => id === set.plannedExerciseId)?.parentId
	);
	return sessions.filter(({ id }) => parents.includes(id));
}

Given(
	'Cycle Day {int}, {string}, was done with {string} at {float} × {float}',
	async (
		world: World,
		number: number,
		name: string,
		exercise: string,
		weight: number,
		count: number
	) => {
		await givenOpen(world, number, name, exercise);
		await mustLog(world, { exercise, number: 1, weight: String(weight), count: String(count) });
		await mustFinish(world);
	}
);

Given(
	'Cycle Day {int}, {string}, was done with {int} Sets of {string}, and {string} now holds {int} Sets of {string}',
	async (
		world: World,
		number: number,
		name: string,
		done: number,
		exercise: string,
		day: string,
		sets: number,
		held: string
	) => {
		await givenOpen(world, number, name, exercise);
		const [{ boxes }] = (await loggingPage(world)).exercises;
		if (boxes.length !== done) throw new Error(`${name} plans ${boxes.length} Sets`);
		await logAll(world);
		await mustFinish(world);
		const { id, from, to } = await prescriptionIn(world, day, held);
		const edited = await world.programs.editPrescription(id, { sets, from, to });
		if (!edited.ok) throw new Error(`could not edit ${held}: ${edited.problem}`);
	}
);

Given(
	'a running Cycle in Cycle Week {int}, where Cycle Day {int} of Cycle Week {int} is skipped',
	async (world: World, current: number, day: number, week: number) => {
		await givenCycleInWeek(world, 'Push Pull Legs', current);
		const { state } = await openCycleDay(world, day, week);
		if (state !== 'skipped') throw new Error(`Cycle Day ${day} of Cycle Week ${week} is ${state}`);
	}
);

When('the Owner redoes Cycle Day {int}', async (world: World, day: number) => {
	await openRedo(world, day);
});

When(
	'the Owner redoes Cycle Day {int} with {string} at {float} × {float} and finishes',
	async (world: World, day: number, exercise: string, weight: number, count: number) => {
		await openRedo(world, day);
		await mustLog(world, { exercise, number: 1, weight: String(weight), count: String(count) });
		await mustFinish(world);
	}
);

When(
	'the Owner redoes Cycle Day {int} of Cycle Week {int} and finishes',
	async (world: World, day: number, week: number) => {
		await openRedo(world, day, week);
		await mustLog(world, { exercise: 'Cable Fly', number: 1 });
		await mustFinish(world);
	}
);

When(
	'the Owner opens a redo of Cycle Day {int} and leaves without a Set',
	async (world: World, day: number) => {
		await openRedo(world, day);
		world.leave();
	}
);

Then(
	'Cycle Day {int} shows {string} with {string}',
	async (world: World, day: number, exercise: string, text: string) => {
		expect(await loggedOn(world, day, exercise)).toEqual([text]);
	}
);

Then(
	'the Set {float} × {float} is still saved in its own Lifting Session',
	async (world: World, weight: number, count: number) => {
		const devices = world.devices ? Object.values(world.devices) : [world];
		for (const { store } of devices) {
			const kept = await sessionsWithSet(store, weight, count);
			expect(kept).toHaveLength(1);
			const { sessions } = await store.snapshot(readLogged);
			const others = sessions.filter(({ id }) => id !== kept[0].id);
			expect(others.some(({ startedAt }) => startedAt > kept[0].startedAt)).toBe(true);
		}
	}
);

Then(
	'Cycle Day {int} of Cycle Week {int} is done',
	async (world: World, day: number, week: number) => {
		expect((await openCycleDay(world, day, week)).state).toBe('done');
	}
);

Then(
	'Cycle Day {int} is done and shows {string} with {string}',
	async (world: World, day: number, exercise: string, text: string) => {
		expect((await openCycleDay(world, day)).state).toBe('done');
		expect(await loggedOn(world, day, exercise)).toEqual([text]);
	}
);
