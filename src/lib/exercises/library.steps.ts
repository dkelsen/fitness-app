import { IDBKeyRange } from 'fake-indexeddb';
import { AfterAll, DataTable, Given, Then, When, defineParameterType } from 'quickpickle';
import { get } from 'svelte/store';
import { expect } from 'vitest';
import {
	closeSyncWorld,
	library,
	timedFrom,
	muscles,
	openLibrary,
	ordinals,
	shownAs,
	draftFrom,
	type ExerciseWorld as World
} from '../testing/exercise-world.js';
import { recordTypes, safetyRules } from '#lib/device-records.js';
import { openStore } from '#lib/sync/store.js';
import { isProgramWorld, programCommand, programOffers } from '../testing/program-world.js';
import { EXERCISE, exerciseLibrary, nameTaken, type Exercise } from './exercises.js';
import { exerciseSources } from '#lib/training/sources.js';

defineParameterType({
	name: 'ordinal',
	regexp: /first|second|third|fourth/,
	transformer: (ordinal: string) => ordinals[ordinal]
});

defineParameterType({ name: 'device', regexp: /phone|laptop|tablet/ });

defineParameterType({
	name: 'action',
	regexp: /add|create|start|save|rename|edit|delete|archive|restore|Undo|join|split|duplicate|step/
});

defineParameterType({ name: 'command', regexp: /deletes|archives|restores/ });

defineParameterType({ name: 'item action', regexp: /Delete|Archive|Restore/ });

AfterAll(closeSyncWorld);

const COMMANDS = { deletes: 'delete', archives: 'archive', restores: 'restore' } as const;
const COMMAND_OF = { delete: 'remove', archive: 'archive', restore: 'restore' } as const;

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

let next = 0;
const nextId = () => `0193b3a0-0000-7000-8000-${String(++next).padStart(12, '0')}`;

const COLUMNS: Record<string, (exercise: Exercise) => unknown> = {
	Exercise: ({ id }) => id,
	name: ({ name }) => name,
	'shown as': ({ name }) => name,
	'stored as': ({ storedName }) => storedName,
	'primary Muscle': ({ primaryMuscle }) => primaryMuscle,
	'secondary Muscles': ({ secondaryMuscles }) => secondaryMuscles,
	'Logged as': ({ timed }) => timed,
	Archived: ({ archived }) => archived
};

const CELLS: Record<string, (cell: string) => unknown> = {
	Exercise: (cell) => ordinals[cell],
	name: (cell) => cell,
	'shown as': (cell) => cell,
	'stored as': (cell) => cell || undefined,
	'primary Muscle': (cell) => cell || undefined,
	'secondary Muscles': muscles,
	'Logged as': timedFrom,
	Archived: (cell) => cell === 'yes'
};

function pick(exercise: Exercise, columns: string[]) {
	return Object.fromEntries(columns.map((column) => [column, COLUMNS[column](exercise)]));
}

function expected(row: Record<string, string>) {
	return Object.fromEntries(
		Object.entries(row).map(([column, cell]) => [column, CELLS[column](cell)])
	);
}

export function expectExercises(list: Exercise[], table: DataTable) {
	const rows = table.hashes();
	const columns = Object.keys(rows[0]);
	expect(list.map((exercise) => pick(exercise, columns))).toEqual(rows.map(expected));
}

export async function idOf(world: World, name: string) {
	return world.ids?.get(name) ?? (await shownAs(world, name)).id;
}

Given('an empty library', (world: World) => openLibrary(world));

Given('the library holds:', async (world: World, table: DataTable) => {
	const exercises = await library(world);
	for (const row of table.hashes()) {
		const id = nextId();
		world.ids ??= new Map();
		world.ids.set(row.name, id);
		await world.store.write(EXERCISE.name, id, {
			name: row.name,
			primaryMuscle: row['primary Muscle'] || undefined,
			secondaryMuscles: muscles(row['secondary Muscles']),
			timed: timedFrom(row['Logged as'] ?? 'weight × reps'),
			archived: false
		});
		if (row.Archived === 'yes') {
			world.referred.add(id);
			expect(await exercises.archive(id)).toEqual({ ok: true });
		}
	}
});

Given('{string} is used', async (world: World, name: string) => {
	world.referred.add(await idOf(world, name));
});

Given('{string} has logged Sets', async (world: World, name: string) => {
	world.logged.add(await idOf(world, name));
});

When('nothing uses {string} any more', async (world: World, name: string) => {
	world.referred.delete(await idOf(world, name));
});

When('the Owner adds an Exercise:', async (world: World, table: DataTable) => {
	world.action = 'add';
	world.result = await (await library(world)).add(draftFrom(table.rowsHash()));
});

When('the Owner edits {string} to:', async (world: World, name: string, table: DataTable) => {
	const progress = world.store.progress;
	world.stopWatching = progress.subscribe(() => {});
	await expect.poll(() => get(progress).waiting).toBeGreaterThan(0);
	await settle();
	world.waiting = get(progress).waiting;
	world.action = 'edit';
	world.result = await world.exercises.edit(await idOf(world, name), draftFrom(table.rowsHash()));
});

When(
	'the Owner {command} {string}',
	async (world: World, command: keyof typeof COMMANDS, name: string) => {
		if (isProgramWorld(world)) return programCommand(world, command, name);
		const id = await idOf(world, name);
		const exercise = await world.exercises.find(id);
		world.offered = exercise && {
			name: exercise.name,
			action: world.exercises.actionFor(exercise)
		};
		world.action = COMMANDS[command];
		world.before = await world.store.read(EXERCISE.name);
		world.result = await world.exercises[COMMAND_OF[world.action as keyof typeof COMMAND_OF]](id);
	}
);

Then(
	'{string} offered {item action} before the {action}',
	(world: World, name: string, offered: string, action: string) => {
		expect({ offered: world.offered, action: world.action }).toEqual({
			offered: { name, action: offered.toLowerCase() },
			action
		});
	}
);

Given('{string} is deleted on this Device', async (world: World, name: string) => {
	await world.store.remove(EXERCISE.name, await idOf(world, name));
});

When(
	'the Owner saves the open Exercise with the name {string}',
	async (world: World, name: string) => {
		world.action = 'edit';
		world.result = await world.exercises.edit(world.shown.id, { ...world.draft, name });
	}
);

Then('the edit adds {int} changes to sync', async (world: World, sent: number) => {
	const progress = world.store.progress;
	await expect.poll(() => get(progress).waiting).toBe(world.waiting + sent);
	await settle();
	expect(get(progress).waiting).toBe(world.waiting + sent);
	world.stopWatching();
});

When('the Owner deletes an Exercise that is not on this Device yet', async (world: World) => {
	world.action = 'delete';
	world.result = await world.exercises.remove(nextId());
});

Then('nothing is written', async (world: World) => {
	expect(await world.store.read(EXERCISE.name)).toEqual(world.before);
});

Then('the {action} is saved', (world: World, action: string) => {
	expect({ action: world.action, result: world.result }).toMatchObject({
		action,
		result: { ok: true }
	});
});

Then('the {action} is refused: {string}', (world: World, action: string, problem: string) => {
	expect({ action: world.action, result: world.result }).toMatchObject({
		action,
		result: { ok: false, problem }
	});
});

Then('the {action} is refused because the name is taken', async (world: World, action: string) => {
	const shown = (await world.exercises.list()).map((exercise) => exercise.name);
	expect(world.action).toBe(action);
	expect(world.result).toEqual({ ok: false, problem: expect.any(String) as string });
	const { problem } = world.result as { problem: string };
	expect(shown.map(nameTaken), 'the problem names an Exercise the library shows').toContain(
		problem
	);
});

Then('the list shows, in this order:', async (world: World, table: DataTable) => {
	expectExercises(await world.exercises.list(), table);
});

Then('the list is empty', async (world: World) => {
	expect(await world.exercises.list()).toEqual([]);
});

Then('{string} offers {item action}', async (world: World, name: string, action: string) => {
	const offered = isProgramWorld(world)
		? await programOffers(world, name)
		: world.exercises.actionFor(await shownAs(world, name));
	expect(offered).toBe(action.toLowerCase());
});

Given("the app's library, where nothing uses an Exercise yet", async (world: World) => {
	await openLibrary(world);
	world.store.close();
	world.store = await openStore({
		indexedDB: world.indexedDB,
		IDBKeyRange,
		recordTypes: recordTypes.map((type) => ({ ...type, starting: [] })),
		fetch: () => Promise.reject(new Error('offline')),
		safetyRules
	});
	world.exercises = exerciseLibrary(world.store, exerciseSources(world.store));
});

Then('{string} counts as having logged Sets', async (world: World, name: string) => {
	expect(await world.exercises.hasLoggedSets(await idOf(world, name))).toBe(true);
});

Then('{string} counts as having no logged Sets', async (world: World, name: string) => {
	expect(await world.exercises.hasLoggedSets(await idOf(world, name))).toBe(false);
});

Then('nothing uses {string}', async (world: World, name: string) => {
	expect(await world.exercises.find(await idOf(world, name))).toMatchObject({ referred: false });
});
