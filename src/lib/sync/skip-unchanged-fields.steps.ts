import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { EXERCISE } from '#lib/exercises/exercises.js';
import type { MuscleKey } from '#lib/exercises/muscles.js';
import { changeLog, changesSince } from '../testing/change-log.js';
import { library, type ExerciseWorld } from '../testing/exercise-world.js';
import type { Change } from './protocol.js';

type World = ExerciseWorld & { changesBefore: Change[] };

const muscle = (name: string) => name.replace(/ /g, '-') as MuscleKey;

async function addExercise(world: World, name: string, secondaryMuscles: MuscleKey[] = []) {
	await library(world);
	const id = crypto.randomUUID();
	world.ids ??= new Map();
	world.ids.set(name, id);
	await world.store.write(EXERCISE.name, id, {
		name,
		primaryMuscle: 'chest',
		secondaryMuscles,
		timed: false,
		archived: false
	});
	return id;
}

async function keepChangeLog(world: World) {
	world.changesBefore = await changeLog(world.indexedDB);
}

Given(
	'the Workout Day {string} holds {string}, and {string} was deleted, so it shows as Archived',
	async (world: World, workoutDay: string, name: string) => {
		// Workout Days don't exist yet: #147 replaces this stub with real Prescriptions.
		void workoutDay;
		const id = await addExercise(world, name);
		world.referred.add(id);
		await world.store.remove(EXERCISE.name, id);
		await keepChangeLog(world);
	}
);

Given(
	'an Exercise with the secondary Muscles {string} and {string}',
	async (world: World, first: string, second: string) => {
		await addExercise(world, 'Close-Grip Bench Press', [muscle(first), muscle(second)]);
		await keepChangeLog(world);
	}
);

When(
	'the Owner saves it with the secondary Muscles {string} and {string}',
	async (world: World, first: string, second: string) => {
		world.action = 'edit';
		world.result = await world.exercises.edit(world.ids.get('Close-Grip Bench Press')!, {
			name: 'Close-Grip Bench Press',
			primaryMuscle: 'chest',
			secondaryMuscles: [muscle(first), muscle(second)],
			timed: false
		});
	}
);

const written = async (world: World) =>
	(await changesSince(world.indexedDB, world.changesBefore)).map(({ recordId, field, value }) => ({
		recordId,
		field,
		value
	}));

Then(
	'the {action} wrote {int} change(s), setting {string} to not deleted',
	async (world: World, action: string, count: number, name: string) => {
		expect({ action: world.action, result: world.result }).toEqual({
			action,
			result: { ok: true }
		});
		const changes = await written(world);
		expect(changes).toHaveLength(count);
		expect(changes).toContainEqual({
			recordId: world.ids.get(name),
			field: 'deleted',
			value: false
		});
	}
);

Then('no change was written to its archived field', async (world: World) => {
	expect((await written(world)).filter(({ field }) => field === 'archived')).toEqual([]);
});

Then('the {action} wrote {int} change(s)', async (world: World, action: string, count: number) => {
	expect({ action: world.action, result: world.result }).toEqual({ action, result: { ok: true } });
	expect(await written(world)).toHaveLength(count);
});
