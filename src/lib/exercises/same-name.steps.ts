import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { AfterAll, DataTable, Given, Then, When, defineParameterType } from 'quickpickle';
import { expect } from 'vitest';
import { openStore, type Store } from '#lib/sync/store.js';
import { createSyncWorld, type SyncWorld } from '../testing/sync-world.js';
import {
	EXERCISE,
	NAME_TAKEN,
	draftOf,
	draftProblem,
	exerciseLibrary,
	exerciseSafetyRule,
	isReferredTo,
	sameName,
	type Exercise,
	type ExerciseDraft
} from './exercises.js';

const [FIRST, SECOND, THIRD, FOURTH] = [
	'0193b3a0-0000-7000-8000-0000000000f4',
	'0193b3a0-0000-7000-8000-0000000000f3',
	'0193b3a0-0000-7000-8000-0000000000f2',
	'0193b3a0-0000-7000-8000-0000000000f1'
];

const ordinals: Record<string, string> = {
	first: FIRST,
	second: SECOND,
	third: THIRD,
	fourth: FOURTH
};

defineParameterType({
	name: 'ordinal',
	regexp: /first|second|third|fourth/,
	transformer: (ordinal: string) => ordinals[ordinal]
});

defineParameterType({ name: 'device', regexp: /phone|laptop/ });

defineParameterType({
	name: 'action',
	regexp: /add|save|rename/
});

const plank = { primaryMuscle: 'abs', secondaryMuscles: [], timed: true, archived: false };

type Library = ReturnType<typeof exerciseLibrary>;

interface Device {
	store: Store;
	exercises: Library;
	added: string;
}

interface World {
	store: Store;
	exercises: Library;
	indexedDB: IDBFactory;
	shown: Exercise;
	others: Exercise[];
	draft: ExerciseDraft;
	action: string;
	result: unknown;
	withRule: unknown[];
	withoutRule: unknown[];
	devices: Record<string, Device>;
	aliases: Map<string, string>;
}

const refusedAsTaken = { ok: false, problem: NAME_TAKEN };

function openOneStore(indexedDB: IDBFactory, safetyRules = {}) {
	return openStore({
		indexedDB,
		IDBKeyRange,
		recordTypes: [{ ...EXERCISE, starting: [] }],
		fetch: () => Promise.reject(new Error('offline')),
		safetyRules
	});
}

async function openLibrary(world: World, referred: ReadonlySet<string> = new Set()) {
	world.indexedDB = new IDBFactory();
	world.store = await openOneStore(world.indexedDB, {
		exercise: exerciseSafetyRule((id) => referred.has(id))
	});
	world.exercises = exerciseLibrary(world.store, { isReferredTo: (id) => referred.has(id) });
}

function addNamed(store: Store, id: string, name: string, fields: object = {}) {
	return store.write(EXERCISE.name, id, { name, ...plank, ...fields });
}

async function shownAs(world: World, name: string) {
	const shown = (await world.exercises.list()).find((exercise) => exercise.name === name);
	if (!shown) throw new Error(`no Exercise is shown as ${name}`);
	return shown;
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

const sameNameRule = { exercise: exerciseSafetyRule(() => false) };

let syncWorld: SyncWorld | undefined;

AfterAll(async () => {
	await syncWorld?.close();
	syncWorld = undefined;
});

const at = (time: string) => Date.parse(`2030-03-17T${time}Z`);

function alias(world: World, name: string): string {
	world.aliases ??= new Map();
	const numbered = /^(.*) \((\d+)\)$/.exec(name);
	if (numbered) return `${alias(world, numbered[1])} (${numbered[2]})`;
	if (!world.aliases.has(name)) {
		world.aliases.set(name, `${name} ${crypto.randomUUID().slice(0, 8)}`);
	}
	return world.aliases.get(name)!;
}

const draftNamed = (name: string): ExerciseDraft => ({
	name,
	primaryMuscle: 'abs',
	secondaryMuscles: [],
	timed: true
});

async function addsOffline(world: World, device: string, name: string, time: string) {
	syncWorld ??= await createSyncWorld({ recordTypes: [EXERCISE] });
	const store = await syncWorld.device({
		now: () => at(time),
		safetyRules: { [EXERCISE.name]: exerciseSafetyRule(isReferredTo) }
	});
	const exercises = exerciseLibrary(store);
	const added = await exercises.add(draftNamed(alias(world, name)));
	if (!added.ok) throw new Error(`could not add ${name}`);
	world.devices ??= {};
	world.devices[device] = { store, exercises, added: added.id };
}

async function bothSync(world: World) {
	const { phone, laptop } = world.devices;
	await phone.store.sync();
	await laptop.store.sync();
	await phone.store.sync();
}

Given('an empty library', (world: World) => openLibrary(world));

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
		await openLibrary(world, new Set([THIRD]));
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
	'the laptop shows its {string} as {string} after both Devices added {string} offline',
	async (world: World, name: string, shown: string) => {
		await addsOffline(world, 'laptop', name, '10:00:05');
		await addsOffline(world, 'phone', name, '10:00:00');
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
	save(world, 'rename', shown, { name })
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
		const { exercises } = world.devices[device];
		const { id } = (await exercises.list()).find(
			(exercise) => exercise.name === alias(world, shown)
		)!;
		world.action = 'rename';
		world.result = await exercises.edit(id, draftNamed(alias(world, name)));
	}
);

Then('the list shows, in this order:', async (world: World, table: DataTable) => {
	const rows = table.hashes();
	const listed = (await world.exercises.list()).map(({ id, name, storedName, archived }) => ({
		id,
		name,
		storedName,
		...('Archived' in rows[0] ? { archived } : {})
	}));
	expect(listed).toEqual(
		rows.map((row) => ({
			id: ordinals[row.Exercise],
			name: row['shown as'],
			storedName: row['stored as'] || undefined,
			...('Archived' in row ? { archived: row.Archived === 'yes' } : {})
		}))
	);
});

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

Then('the {action} is saved', (world: World, action: string) => {
	expect({ action: world.action, result: world.result }).toEqual({ action, result: { ok: true } });
});

Then('the {action} is refused because the name is taken', (world: World, action: string) => {
	expect({ action: world.action, result: world.result }).toEqual({
		action,
		result: refusedAsTaken
	});
});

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
			timed: true
		});
	}
);

Then('the name {string} is taken', (world: World, name: string) => {
	expect(draftProblem({ ...world.draft, name }, world.others)).toBe(NAME_TAKEN);
});

Then('the name {string} is free', (world: World, name: string) => {
	expect(draftProblem({ ...world.draft, name }, world.others)).toBeUndefined();
});

Then(
	'the name {string} is taken by {string} itself',
	(world: World, name: string, shown: string) => {
		expect(world.shown.name).toBe(shown);
		expect(draftProblem({ ...world.draft, name }, world.others, world.shown)).toBe(NAME_TAKEN);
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
			secondaryMuscles: [muscle]
		});
	}
);

Then('the first is {string} with no stored name', async (world: World, name: string) => {
	expect(await world.exercises.find(FIRST)).toEqual({ ...plank, id: FIRST, name });
	expect(await world.exercises.find(FIRST)).not.toHaveProperty('storedName');
});

Then(
	"both Devices show the phone's as {string} and the laptop's as {string}",
	async (world: World, phones: string, laptops: string) => {
		const { phone, laptop } = world.devices;
		const ids = [phone.added, laptop.added];
		const names = await Promise.all(
			[phone, laptop].map(async ({ exercises }) => {
				const list = await exercises.list();
				return ids.map((id) => list.find((exercise) => exercise.id === id)?.name);
			})
		);
		const expected = [alias(world, phones), alias(world, laptops)];
		expect(names).toEqual([expected, expected]);
	}
);
