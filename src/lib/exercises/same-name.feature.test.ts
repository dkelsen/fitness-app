import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { afterAll, beforeAll, expect } from 'vitest';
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

const feature = await loadFeature('src/lib/exercises/same-name.feature');

const [FIRST, SECOND, THIRD, FOURTH] = [
	'0193b3a0-0000-7000-8000-0000000000f4',
	'0193b3a0-0000-7000-8000-0000000000f3',
	'0193b3a0-0000-7000-8000-0000000000f2',
	'0193b3a0-0000-7000-8000-0000000000f1'
];

const plank = { primaryMuscle: 'abs', secondaryMuscles: [], timed: true, archived: false };

type Library = ReturnType<typeof exerciseLibrary>;
type Made = Awaited<ReturnType<typeof library>>;

async function library(referred: ReadonlySet<string> = new Set()) {
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: [{ ...EXERCISE, starting: [] }],
		fetch: () => Promise.reject(new Error('offline')),
		safetyRules: { exercise: exerciseSafetyRule((id) => referred.has(id)) }
	});
	return { store, exercises: exerciseLibrary(store, { isReferredTo: (id) => referred.has(id) }) };
}

function addNamed(store: Store, id: string, name: string, fields: object = {}) {
	return store.write(EXERCISE.name, id, { name, ...plank, ...fields });
}

async function twoPlanks() {
	const made = await library();
	await addNamed(made.store, FIRST, 'Plank');
	await addNamed(made.store, SECOND, 'Plank');
	return made;
}

async function plankAndObliquePlank() {
	const made = await library();
	await addNamed(made.store, FIRST, 'Plank');
	await addNamed(made.store, SECOND, 'Plank', { secondaryMuscles: ['obliques'] });
	return made;
}

async function othersThan(exercises: Library, id: string) {
	return (await exercises.list()).filter((exercise) => exercise.id !== id);
}

function openOneStore(indexedDB: IDBFactory, safetyRules = {}) {
	return openStore({
		indexedDB,
		IDBKeyRange,
		recordTypes: [{ ...EXERCISE, starting: [] }],
		fetch: () => Promise.reject(new Error('offline')),
		safetyRules
	});
}

async function storedNames(indexedDB: IDBFactory, safetyRules = {}) {
	const store = await openOneStore(indexedDB, safetyRules);
	const names = (await store.read(EXERCISE.name)).map((record) => record.name);
	store.close();
	return names;
}

const refusedAsTaken = { ok: false, problem: NAME_TAKEN };

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({ recordTypes: [EXERCISE] });
});

afterAll(async () => {
	await world?.close();
});

const at = (time: string) => Date.parse(`2030-03-17T${time}Z`);

const alias = (name: string) => `${name} ${crypto.randomUUID().slice(0, 8)}`;

async function deviceAt(time: string) {
	const store = await world.device({
		now: () => at(time),
		safetyRules: { [EXERCISE.name]: exerciseSafetyRule(isReferredTo) }
	});
	return { store, exercises: exerciseLibrary(store) };
}

type Device = Awaited<ReturnType<typeof deviceAt>>;

const draftNamed = (name: string): ExerciseDraft => ({
	name,
	primaryMuscle: 'abs',
	secondaryMuscles: [],
	timed: true
});

async function addsOffline(device: Device, name: string) {
	const added = await device.exercises.add(draftNamed(name));
	if (!added.ok) throw new Error(`could not add ${name}`);
	return added.id;
}

async function syncBoth(phone: Device, laptop: Device) {
	await phone.store.sync();
	await laptop.store.sync();
	await phone.store.sync();
}

async function namesOn(devices: Device[], ids: string[]) {
	return Promise.all(
		devices.map(async ({ exercises }) => {
			const list = await exercises.list();
			return ids.map((id) => list.find((exercise) => exercise.id === id)?.name);
		})
	);
}

describeFeature(feature, ({ Scenario, ScenarioOutline }) => {
	Scenario(
		'Each later Exercise with the same name gets the next number',
		({ Given, When, Then, And }) => {
			let made: Made;
			let list: Exercise[];
			Given('an empty library', async () => {
				made = await library();
			});
			When('"Plank", "plank", "Plank" and "Side Plank" are added in this order', async () => {
				await addNamed(made.store, FIRST, 'Plank');
				await addNamed(made.store, SECOND, 'plank');
				await addNamed(made.store, THIRD, 'Plank');
				await addNamed(made.store, FOURTH, 'Side Plank');
				list = await made.exercises.list();
			});
			Then('the list shows "Plank", "plank (2)", "Plank (3)" and "Side Plank"', () => {
				expect(list.map(({ id, name }) => ({ id, name }))).toEqual([
					{ id: FIRST, name: 'Plank' },
					{ id: SECOND, name: 'plank (2)' },
					{ id: THIRD, name: 'Plank (3)' },
					{ id: FOURTH, name: 'Side Plank' }
				]);
			});
			And('the stored names are still "Plank", "plank", "Plank" and "Side Plank"', () => {
				expect(list.map(({ id, storedName }) => ({ id, storedName }))).toEqual([
					{ id: FIRST, storedName: undefined },
					{ id: SECOND, storedName: 'plank' },
					{ id: THIRD, storedName: 'Plank' },
					{ id: FOURTH, storedName: undefined }
				]);
			});
		}
	);

	Scenario(
		'The number goes by when the name was set, not by when the Exercise was added',
		({ Given, When, And, Then }) => {
			let made: Made;
			Given('a first "Plank" and then a second "Plank" are added', async () => {
				made = await twoPlanks();
			});
			When('the first is renamed to "Side Plank" and back to "Plank"', async () => {
				await made.store.write(EXERCISE.name, FIRST, { name: 'Side Plank' });
				await made.store.write(EXERCISE.name, FIRST, { name: 'Plank' });
			});
			And('the second is changed to not timed', async () => {
				await made.store.write(EXERCISE.name, SECOND, { timed: false });
			});
			Then('the list shows the second as "Plank" and then the first as "Plank (2)"', async () => {
				expect((await made.exercises.list()).map(({ id, name }) => ({ id, name }))).toEqual([
					{ id: SECOND, name: 'Plank' },
					{ id: FIRST, name: 'Plank (2)' }
				]);
			});
		}
	);

	Scenario('The number is only shown, never stored', ({ Given, When, Then, And }) => {
		const indexedDB = new IDBFactory();
		const sameNameRule = { exercise: exerciseSafetyRule(() => false) };
		let withRule: unknown[];
		let withoutRule: unknown[];
		Given('two Exercises are added as "Plank"', async () => {
			const store = await openOneStore(indexedDB, sameNameRule);
			await addNamed(store, FIRST, 'Plank');
			await addNamed(store, SECOND, 'Plank');
			store.close();
		});
		When('the records are read with the same-name rule and without it', async () => {
			withRule = await storedNames(indexedDB, sameNameRule);
			withoutRule = await storedNames(indexedDB);
		});
		Then('with the rule they read "Plank (2)" and "Plank"', () => {
			expect(withRule).toEqual(['Plank (2)', 'Plank']);
		});
		And('without the rule they read "Plank" and "Plank"', () => {
			expect(withoutRule).toEqual(['Plank', 'Plank']);
		});
	});

	Scenario('Renaming one of two "Plank" removes the "(2)"', ({ Given, When, Then, And }) => {
		let made: Made;
		let renamed: unknown;
		Given('two Exercises are added as "Plank"', async () => {
			made = await twoPlanks();
		});
		When('the first is renamed to "RKC Plank"', async () => {
			renamed = await made.exercises.edit(FIRST, {
				...plank,
				name: 'RKC Plank',
				primaryMuscle: 'abs'
			});
		});
		Then('the rename is saved', () => {
			expect(renamed).toEqual({ ok: true });
		});
		And('the list shows "Plank" and "RKC Plank", both stored as shown', async () => {
			expect(
				(await made.exercises.list()).map(({ id, name, storedName }) => ({ id, name, storedName }))
			).toEqual([
				{ id: SECOND, name: 'Plank', storedName: undefined },
				{ id: FIRST, name: 'RKC Plank', storedName: undefined }
			]);
		});
	});

	Scenario("Archived Exercises count, hidden deleted ones don't", ({ Given, When, Then }) => {
		const [unused, archived, used, fourth] = [FIRST, SECOND, THIRD, FOURTH];
		let made: Made;
		Given(
			'four Exercises are added as "Plank": an unused one, an Archived one, a used one and a fourth',
			async () => {
				made = await library(new Set([used]));
				await addNamed(made.store, unused, 'Plank');
				await addNamed(made.store, archived, 'Plank', { archived: true });
				await addNamed(made.store, used, 'Plank');
				await addNamed(made.store, fourth, 'Plank');
			}
		);
		When('the used one and the unused one are deleted', async () => {
			await made.store.remove(EXERCISE.name, used);
			await made.store.remove(EXERCISE.name, unused);
		});
		Then(
			'the list shows the Archived one as "Plank", the used one as Archived "Plank (2)" and the fourth as "Plank (3)"',
			async () => {
				expect(
					(await made.exercises.list()).map(({ id, name, archived }) => ({ id, name, archived }))
				).toEqual([
					{ id: archived, name: 'Plank', archived: true },
					{ id: used, name: 'Plank (2)', archived: true },
					{ id: fourth, name: 'Plank (3)', archived: false }
				]);
			}
		);
	});

	Scenario('Exercises with no name stay as they are', ({ Given, When, Then }) => {
		let made: Made;
		Given('an empty library', async () => {
			made = await library();
		});
		When('two Exercises are added with no name', async () => {
			await made.store.write(EXERCISE.name, FIRST, { timed: true });
			await made.store.write(EXERCISE.name, SECOND, { timed: true });
		});
		Then('the list shows two empty names with no stored name', async () => {
			expect(
				(await made.exercises.list()).map(({ name, storedName }) => [name, storedName])
			).toEqual([
				['', undefined],
				['', undefined]
			]);
		});
	});

	Scenario(
		'Editing "Plank (2)" starts from its stored name, which is taken',
		({ Given, When, Then, And }) => {
			let made: Made;
			let shown: Exercise | undefined;
			let start: ExerciseDraft;
			Given('"Plank" and a second "Plank" with the secondary Muscle "obliques"', async () => {
				made = await plankAndObliquePlank();
			});
			When('the Owner opens "Plank (2)" to edit it', async () => {
				shown = await made.exercises.find(SECOND);
				start = draftOf(shown!);
			});
			Then('the list shows it as "Plank (2)", stored as "Plank"', () => {
				expect(shown).toMatchObject({ name: 'Plank (2)', storedName: 'Plank' });
			});
			And(
				'the edit starts from "Plank", primary Muscle "abs", secondary Muscle "obliques", timed',
				() => {
					expect(start).toEqual({
						name: 'Plank',
						primaryMuscle: 'abs',
						secondaryMuscles: ['obliques'],
						timed: true
					});
				}
			);
			And('the name "Plank" is taken', async () => {
				expect(draftProblem(start, await othersThan(made.exercises, SECOND))).toBe(NAME_TAKEN);
			});
		}
	);

	Scenario('Saving "Plank (2)" with its stored name is refused', ({ Given, When, Then, And }) => {
		let made: Made;
		let saved: unknown;
		Given('"Plank" and a second "Plank" with the secondary Muscle "obliques"', async () => {
			made = await plankAndObliquePlank();
		});
		When('the Owner saves "Plank (2)" as not timed and keeps the name "Plank"', async () => {
			const start = draftOf((await made.exercises.find(SECOND))!);
			saved = await made.exercises.edit(SECOND, { ...start, timed: false });
		});
		Then('the save is refused because the name is taken', () => {
			expect(saved).toEqual(refusedAsTaken);
		});
		And('"Plank (2)" is still timed', async () => {
			expect(await made.exercises.find(SECOND)).toMatchObject({ name: 'Plank (2)', timed: true });
		});
	});

	Scenario('Renaming "Plank (2)" to a free name saves it', ({ Given, When, Then, And }) => {
		let made: Made;
		let draft: ExerciseDraft;
		let others: Exercise[];
		let saved: unknown;
		Given('"Plank" and a second "Plank" with the secondary Muscle "obliques"', async () => {
			made = await plankAndObliquePlank();
		});
		When('the Owner renames "Plank (2)" to "Weighted Plank"', async () => {
			draft = { ...draftOf((await made.exercises.find(SECOND))!), name: 'Weighted Plank' };
			others = await othersThan(made.exercises, SECOND);
			saved = await made.exercises.edit(SECOND, draft);
		});
		Then('the name "Weighted Plank" is free', () => {
			expect(draftProblem(draft, others)).toBeUndefined();
		});
		And('the rename is saved', () => {
			expect(saved).toEqual({ ok: true });
		});
		And('the second is "Weighted Plank" with the secondary Muscle "obliques"', async () => {
			expect(await made.exercises.find(SECOND)).toEqual({
				...plank,
				id: SECOND,
				name: 'Weighted Plank',
				secondaryMuscles: ['obliques']
			});
		});
		And('the first is "Plank" with no stored name', async () => {
			expect(await made.exercises.find(FIRST)).toEqual({ ...plank, id: FIRST, name: 'Plank' });
			expect(await made.exercises.find(FIRST)).not.toHaveProperty('storedName');
		});
	});

	ScenarioOutline(
		'Adding the shown name "Plank (2)" is refused in any case and with extra spaces',
		({ Given, When, Then, And }, { name }) => {
			let made: Made;
			let added: unknown;
			Given('two Exercises are added as "Plank"', async () => {
				made = await twoPlanks();
			});
			When('the Owner adds <name>', async () => {
				added = await made.exercises.add({
					...plank,
					primaryMuscle: 'abs',
					name: JSON.parse(String(name)) as string
				});
			});
			Then('the add is refused because the name is taken', () => {
				expect(added).toEqual(refusedAsTaken);
			});
			And('"plank (2)" names the second "Plank"', async () => {
				expect(sameName('plank (2)', await made.exercises.list())).toMatchObject({ id: SECOND });
			});
		}
	);

	Scenario(
		'Renaming another Exercise to the shown name "Plank (2)" is refused',
		({ Given, When, Then }) => {
			let made: Made;
			let renamed: unknown;
			Given('two Exercises are added as "Plank"', async () => {
				made = await twoPlanks();
			});
			When('the Owner renames the first to "Plank (2)"', async () => {
				const start = draftOf((await made.exercises.find(FIRST))!);
				renamed = await made.exercises.edit(FIRST, { ...start, name: 'Plank (2)' });
			});
			Then('the rename is refused because the name is taken', () => {
				expect(renamed).toEqual(refusedAsTaken);
			});
		}
	);

	Scenario('Saving "Plank (2)" under its shown name is refused', ({ Given, When, Then, And }) => {
		let made: Made;
		let shown: Exercise;
		let others: Exercise[];
		let draft: ExerciseDraft;
		let saved: unknown;
		Given('two Exercises are added as "Plank"', async () => {
			made = await twoPlanks();
		});
		When('the Owner saves "Plank (2)" with the name "Plank (2)"', async () => {
			shown = (await made.exercises.find(SECOND))!;
			others = await othersThan(made.exercises, SECOND);
			draft = { ...draftOf(shown), name: 'Plank (2)' };
			saved = await made.exercises.edit(SECOND, draft);
		});
		Then('the name "Plank (2)" is taken by "Plank (2)" itself', () => {
			expect(draftProblem(draft, others, shown)).toBe(NAME_TAKEN);
			expect(sameName('Plank (2)', others, shown)).toBe(shown);
		});
		And('the save is refused because the name is taken', () => {
			expect(saved).toEqual(refusedAsTaken);
		});
		And('"Plank (2)" is still shown as "Plank (2)", stored as "Plank"', async () => {
			expect(await made.exercises.find(SECOND)).toMatchObject({
				name: 'Plank (2)',
				storedName: 'Plank'
			});
		});
	});

	Scenario(
		'The plain "Plank" clashes only with the other "Plank"',
		({ Given, When, Then, And }) => {
			let made: Made;
			let shown: Exercise;
			let others: Exercise[];
			Given('two Exercises are added as "Plank"', async () => {
				made = await twoPlanks();
			});
			When('the Owner edits the first "Plank"', async () => {
				shown = (await made.exercises.find(FIRST))!;
				others = await othersThan(made.exercises, FIRST);
			});
			Then('the name "Plank" is taken by the second', () => {
				expect(sameName('Plank', others, shown)).toMatchObject({ id: SECOND });
			});
			And('the name "Side Plank" is free', () => {
				expect(sameName('Side Plank', others, shown)).toBeUndefined();
			});
		}
	);

	Scenario('Two Devices add "Plank" offline', ({ Given, And, When, Then }) => {
		const name = alias('Plank');
		let phone: Device;
		let laptop: Device;
		let phones: string;
		let laptops: string;
		Given('the laptop adds "Plank" offline at 10:00:05', async () => {
			laptop = await deviceAt('10:00:05');
			laptops = await addsOffline(laptop, name);
		});
		And('the phone adds "Plank" offline at 10:00:00', async () => {
			phone = await deviceAt('10:00:00');
			phones = await addsOffline(phone, name);
		});
		When('both Devices sync', () => syncBoth(phone, laptop));
		Then('both Devices show the phone\'s as "Plank" and the laptop\'s as "Plank (2)"', async () => {
			expect(await namesOn([phone, laptop], [phones, laptops])).toEqual([
				[name, `${name} (2)`],
				[name, `${name} (2)`]
			]);
		});
	});

	Scenario('Renaming one removes the "(2)" on both Devices', ({ Given, When, And, Then }) => {
		const name = alias('Plank');
		const weighted = alias('Weighted Plank');
		let phone: Device;
		let laptop: Device;
		let phones: string;
		let laptops: string;
		let renamed: unknown;
		Given(
			'the laptop shows its "Plank" as "Plank (2)" after both Devices added "Plank" offline',
			async () => {
				phone = await deviceAt('10:00:00');
				laptop = await deviceAt('10:00:05');
				laptops = await addsOffline(laptop, name);
				phones = await addsOffline(phone, name);
				await syncBoth(phone, laptop);
				expect((await laptop.exercises.find(laptops))?.name).toBe(`${name} (2)`);
			}
		);
		When('the laptop renames "Plank (2)" to "Weighted Plank"', async () => {
			renamed = await laptop.exercises.edit(laptops, draftNamed(weighted));
		});
		And('both Devices sync', () => syncBoth(phone, laptop));
		Then('the rename is saved', () => {
			expect(renamed).toEqual({ ok: true });
		});
		And(
			'both Devices show the phone\'s as "Plank" and the laptop\'s as "Weighted Plank"',
			async () => {
				expect(await namesOn([phone, laptop], [phones, laptops])).toEqual([
					[name, weighted],
					[name, weighted]
				]);
			}
		);
	});
});
