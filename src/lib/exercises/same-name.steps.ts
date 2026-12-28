import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { Store } from '#lib/sync/store.js';
import {
	FIRST,
	FOURTH,
	SECOND,
	THIRD,
	alias,
	bothSync,
	device,
	openLibrary,
	openOneStore,
	shownAs,
	type ExerciseWorld as World
} from '../testing/exercise-world.js';
import {
	isProgramWorld,
	renameProgram,
	renameWorkoutDay,
	shownOnDevice
} from '../testing/program-world.js';
import type { IDBFactory } from 'fake-indexeddb';
import {
	EXERCISE,
	draftOf,
	draftProblem,
	nameTaken,
	librarySafetyRule,
	sameName,
	type ExerciseDraft
} from './exercises.js';

const plank = { primaryMuscle: 'abs', secondaryMuscles: [], timed: true, archived: false };

function addNamed(store: Store, id: string, name: string, fields: object = {}) {
	return store.write(EXERCISE.name, id, { name, ...plank, ...fields });
}

async function startEditing(world: World, id: string) {
	world.shown = (await world.exercises.find(id))!;
	world.others = (await world.exercises.list()).filter((exercise) => exercise.id !== id);
	world.draft = draftOf(world.shown);
}

async function save(world: World, action: string, shown: string, changes: Partial<ExerciseDraft>) {
	const { id } = await shownAs(world, shown);
	await startEditing(world, id);
	world.draft = { ...world.draft, ...changes };
	world.action = action;
	world.result = await world.exercises.edit(id, world.draft);
}

async function storedNames(indexedDB: IDBFactory, safetyRules = {}) {
	const store = await openOneStore(indexedDB, safetyRules);
	const names = (await store.read(EXERCISE.name)).map((record) => record.name);
	store.close();
	return names;
}

const sameNameRule = { exercise: librarySafetyRule(() => false) };

const draftNamed = (name: string): ExerciseDraft => ({
	name,
	primaryMuscle: 'abs',
	secondaryMuscles: [],
	timed: true
});

async function addsOffline(world: World, name: string, plain: string, time: string) {
	const added = await device(world, name, time);
	const result = await added.exercises.add(draftNamed(alias(world, plain)));
	if (!result.ok) throw new Error(`could not add ${plain}`);
	added.added = result.id;
}

Given('two Exercises are added as {string}', async (world: World, name: string) => {
	await openLibrary(world);
	await addNamed(world.store, FIRST, name);
	await addNamed(world.store, SECOND, name);
});

Given(
	'a first {string} and then a second {string} are added',
	async (world: World, first: string, second: string) => {
		await openLibrary(world);
		await addNamed(world.store, FIRST, first);
		await addNamed(world.store, SECOND, second);
	}
);

Given(
	'four Exercises are added as {string}: an unused first, an Archived second, a used third and a fourth',
	async (world: World, name: string) => {
		world.referred = new Set([THIRD]);
		await openLibrary(world);
		await addNamed(world.store, FIRST, name);
		await addNamed(world.store, SECOND, name, { archived: true });
		await addNamed(world.store, THIRD, name);
		await addNamed(world.store, FOURTH, name);
	}
);

Given(
	'{string} and a second {string} with the secondary Muscle {string}',
	async (world: World, first: string, second: string, muscle: string) => {
		await openLibrary(world);
		await addNamed(world.store, FIRST, first);
		await addNamed(world.store, SECOND, second, { secondaryMuscles: [muscle] });
	}
);

Given(
	'the {device} adds {string} offline at {word}',
	(world: World, device: string, name: string, time: string) =>
		addsOffline(world, device, name, time)
);

Given(
	'the phone added {string} offline at {word} and the laptop at {word}, so the laptop shows {string}',
	async (world: World, name: string, phoneTime: string, laptopTime: string, shown: string) => {
		await addsOffline(world, 'laptop', name, laptopTime);
		await addsOffline(world, 'phone', name, phoneTime);
		await bothSync(world);
		const { laptop } = world.devices;
		expect((await laptop.exercises.find(laptop.added))?.name).toBe(alias(world, shown));
	}
);

When(
	'{string}, {string}, {string} and {string} are added in this order',
	async (world: World, ...names: string[]) => {
		const ids = [FIRST, SECOND, THIRD, FOURTH];
		for (const [index, name] of names.entries()) await addNamed(world.store, ids[index], name);
	}
);

When(
	'the first is renamed to {string} and back to {string}',
	async (world: World, other: string, back: string) => {
		await world.store.write(EXERCISE.name, FIRST, { name: other });
		await world.store.write(EXERCISE.name, FIRST, { name: back });
	}
);

When('the second is changed to not timed', (world: World) =>
	world.store.write(EXERCISE.name, SECOND, { timed: false })
);

When('the records are read with the same-name rule and without it', async (world: World) => {
	world.store.close();
	world.withRule = await storedNames(world.indexedDB, sameNameRule);
	world.withoutRule = await storedNames(world.indexedDB);
});

When('the {ordinal} and the {ordinal} are deleted', async (world: World, ...ids: string[]) => {
	for (const id of ids) await world.store.remove(EXERCISE.name, id);
});

When('two Exercises are added with no name', async (world: World) => {
	await world.store.write(EXERCISE.name, FIRST, { timed: true });
	await world.store.write(EXERCISE.name, SECOND, { timed: true });
});

When('the Owner opens {string} to edit it', async (world: World, name: string) => {
	await startEditing(world, (await shownAs(world, name)).id);
});

When(
	'the Owner saves {string} as not timed and keeps the name {string}',
	(world: World, shown: string, name: string) => save(world, 'save', shown, { name, timed: false })
);

When('the Owner renames {string} to {string}', (world: World, shown: string, name: string) =>
	isProgramWorld(world)
		? renameWorkoutDay(world, shown, name)
		: save(world, 'rename', shown, { name })
);

When(
	'the Owner saves {string} with the name {string}',
	(world: World, shown: string, name: string) => save(world, 'save', shown, { name })
);

When('the Owner adds {string}', async (world: World, name: string) => {
	world.action = 'add';
	world.result = await world.exercises.add({ ...plank, primaryMuscle: 'abs', name });
});

When('both Devices sync', (world: World) => bothSync(world));

When(
	'the {device} renames {string} to {string}',
	async (world: World, device: string, shown: string, name: string) => {
		if (isProgramWorld(world)) return renameProgram(world, device, shown, name);
		const { exercises } = world.devices[device];
		const { id } = (await exercises.list()).find(
			(exercise) => exercise.name === alias(world, shown)
		)!;
		world.action = 'rename';
		world.result = await exercises.edit(id, draftNamed(alias(world, name)));
	}
);

Then(
	'the stored names are still {string}, {string}, {string} and {string}',
	async (world: World, ...names: string[]) => {
		const store = await openOneStore(world.indexedDB);
		const records = await store.read(EXERCISE.name);
		store.close();
		const stored = [FIRST, SECOND, THIRD, FOURTH].map(
			(id) => records.find((record) => record.id === id)?.name
		);
		expect(stored).toEqual(names);
	}
);

Then(
	/^(with|without) the rule they read "([^"]*)" and "([^"]*)"$/,
	(world: World, rule: string, ...names: string[]) => {
		expect(rule === 'with' ? world.withRule : world.withoutRule).toEqual(names);
	}
);

Then('the list shows two empty names with no stored name', async (world: World) => {
	expect((await world.exercises.list()).map(({ name, storedName }) => [name, storedName])).toEqual([
		['', undefined],
		['', undefined]
	]);
});

Then(
	'the edit starts from {string}, primary Muscle {string}, secondary Muscle {string}, timed',
	(world: World, name: string, primaryMuscle: string, secondary: string) => {
		expect(world.draft).toEqual({
			name,
			primaryMuscle,
			secondaryMuscles: [secondary],
			timed: true,
			note: ''
		});
	}
);

Then('the name {string} is taken', (world: World, name: string) => {
	expect(draftProblem({ ...world.draft, name }, world.others)).toBe(nameTaken(name));
});

Then('the name {string} is free', (world: World, name: string) => {
	expect(draftProblem({ ...world.draft, name }, world.others)).toBeUndefined();
});

Then(
	'the name {string} is taken by {string} itself',
	(world: World, name: string, shown: string) => {
		expect(world.shown.name).toBe(shown);
		expect(draftProblem({ ...world.draft, name }, world.others, world.shown)).toBe(
			nameTaken(shown)
		);
		expect(sameName(name, world.others, world.shown)).toBe(world.shown);
	}
);

Then('the name {string} clashes with the {ordinal}', (world: World, name: string, id: string) => {
	expect(sameName(name, world.others, world.shown)).toMatchObject({ id });
});

Then('the name {string} clashes with nothing', (world: World, name: string) => {
	expect(sameName(name, world.others, world.shown)).toBeUndefined();
});

Then('the second is still {string} and timed', async (world: World, name: string) => {
	expect(await world.exercises.find(SECOND)).toMatchObject({ name, timed: true });
});

Then(
	'the {ordinal} is (still )shown as {string}, stored as {string}',
	async (world: World, id: string, name: string, storedName: string) => {
		expect(world.shown).toMatchObject({ id, name, storedName });
		expect(await world.exercises.find(id)).toMatchObject({ name, storedName });
	}
);

Then('{string} names the second Exercise', async (world: World, name: string) => {
	expect(sameName(name, await world.exercises.list())).toMatchObject({ id: SECOND });
});

Then(
	'the second is {string} with the secondary Muscle {string}',
	async (world: World, name: string, muscle: string) => {
		expect(await world.exercises.find(SECOND)).toEqual({
			...plank,
			id: SECOND,
			name,
			secondaryMuscles: [muscle],
			note: '',
			referred: false
		});
	}
);

Then('the first is {string} with no stored name', async (world: World, name: string) => {
	expect(await world.exercises.find(FIRST)).toEqual({
		...plank,
		id: FIRST,
		name,
		note: '',
		referred: false
	});
	expect(await world.exercises.find(FIRST)).not.toHaveProperty('storedName');
});

Then(
	"both Devices show the phone's as {string} and the laptop's as {string}",
	async (world: World, phones: string, laptops: string) => {
		const { phone, laptop } = world.devices;
		const ids = [phone.added, laptop.added];
		const names = await Promise.all(
			[phone, laptop].map(async (shownOn) => {
				const list = await shownOnDevice(shownOn);
				return ids.map((id) => list.find((exercise) => exercise.id === id)?.name);
			})
		);
		const expected = [alias(world, phones), alias(world, laptops)];
		expect(names).toEqual([expected, expected]);
	}
);
