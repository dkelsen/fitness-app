import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { expect } from 'vitest';
import { openStore, type Store } from '#lib/sync/store.js';
import {
	EXERCISE,
	exerciseLibrary,
	exerciseSafetyRule,
	type Exercise,
	type ExerciseDraft,
	type ExerciseLibrary
} from '../exercises/exercises.js';
import type { MuscleKey } from '../exercises/muscles.js';
import { createSyncWorld, type SyncWorld } from './sync-world.js';

export const [FIRST, SECOND, THIRD, FOURTH] = [
	'0193b3a0-0000-7000-8000-0000000000f4',
	'0193b3a0-0000-7000-8000-0000000000f3',
	'0193b3a0-0000-7000-8000-0000000000f2',
	'0193b3a0-0000-7000-8000-0000000000f1'
];

export const ordinals: Record<string, string> = {
	first: FIRST,
	second: SECOND,
	third: THIRD,
	fourth: FOURTH
};

export interface Device {
	store: Store;
	exercises: ExerciseLibrary;
	referred: Set<string>;
	added: string;
}

export interface ExerciseWorld {
	store: Store;
	exercises: ExerciseLibrary;
	indexedDB: IDBFactory;
	referred: Set<string>;
	logged: Set<string>;
	shown: Exercise;
	others: Exercise[];
	draft: ExerciseDraft;
	action: string;
	offered: { name: string; action: string } | undefined;
	result: unknown;
	waiting: number;
	ids: Map<string, string>;
	before: unknown[];
	stopWatching: () => void;
	withRule: unknown[];
	withoutRule: unknown[];
	devices: Record<string, Device>;
	aliases: Map<string, string>;
}

export function openOneStore(indexedDB: IDBFactory, safetyRules = {}, starters = false) {
	return openStore({
		indexedDB,
		IDBKeyRange,
		recordTypes: [starters ? EXERCISE : { ...EXERCISE, starting: [] }],
		fetch: () => Promise.reject(new Error('offline')),
		safetyRules
	});
}

export async function openLibrary(world: ExerciseWorld, { starters = false } = {}) {
	world.referred ??= new Set();
	world.logged ??= new Set();
	const referred = (id: string) => world.referred.has(id);
	world.indexedDB = new IDBFactory();
	world.store = await openOneStore(
		world.indexedDB,
		{ exercise: exerciseSafetyRule(referred) },
		starters
	);
	world.exercises = exerciseLibrary(world.store, {
		isReferredTo: referred,
		loggedSets: () => Promise.resolve([...world.logged].map((exerciseId) => ({ exerciseId })))
	});
}

export async function library(world: ExerciseWorld) {
	if (!world.exercises) await openLibrary(world);
	return world.exercises;
}

export async function shownAs(world: ExerciseWorld, name: string): Promise<Exercise> {
	const shown = (await (await library(world)).list()).find((exercise) => exercise.name === name);
	if (!shown) throw new Error(`no Exercise is shown as ${name}`);
	return shown;
}

export const muscles = (cell = '') =>
	cell
		.split(',')
		.map((muscle) => muscle.trim())
		.filter(Boolean) as MuscleKey[];

const LOGGED_AS: Record<string, boolean> = { 'weight × reps': false, 'seconds held': true };

export function loggedAs(cell: string): boolean {
	if (!(cell in LOGGED_AS)) throw new Error(`Logged as is "weight × reps" or "seconds held"`);
	return LOGGED_AS[cell];
}

export const text = (cell: string): string =>
	cell.startsWith('"') ? (JSON.parse(cell) as string) : cell;

export function draftFrom(fields: Record<string, string>): ExerciseDraft {
	return {
		name: text(fields.name),
		primaryMuscle: (fields['primary Muscle'] || undefined) as MuscleKey | undefined,
		secondaryMuscles: muscles(fields['secondary Muscles']),
		timed: loggedAs(fields['Logged as'])
	};
}

let syncWorld: Promise<SyncWorld> | undefined;

export function sharedSyncWorld(): Promise<SyncWorld> {
	syncWorld ??= createSyncWorld({ recordTypes: [EXERCISE] });
	return syncWorld;
}

export async function closeSyncWorld() {
	const closing = syncWorld;
	syncWorld = undefined;
	await (await closing)?.close();
}

export const at = (time: string) => Date.parse(`2030-03-17T${time}Z`);

export function alias(world: ExerciseWorld, name: string): string {
	world.aliases ??= new Map();
	const numbered = /^(.*) \((\d+)\)$/.exec(name);
	if (numbered) return `${alias(world, numbered[1])} (${numbered[2]})`;
	if (!world.aliases.has(name)) {
		world.aliases.set(name, `${name} ${crypto.randomUUID().slice(0, 8)}`);
	}
	return world.aliases.get(name)!;
}

export async function device(world: ExerciseWorld, name: string, time: string) {
	const referred = new Set<string>();
	const isReferredTo = (id: string) => referred.has(id);
	const store = await (
		await sharedSyncWorld()
	).device({
		now: () => at(time),
		safetyRules: { [EXERCISE.name]: exerciseSafetyRule(isReferredTo) }
	});
	world.devices ??= {};
	world.devices[name] = {
		store,
		exercises: exerciseLibrary(store, { isReferredTo }),
		referred,
		added: ''
	};
	return world.devices[name];
}

export async function bothSync(world: ExerciseWorld) {
	const { phone, laptop } = world.devices;
	await phone.store.sync();
	await laptop.store.sync();
	await phone.store.sync();
}

export const namesOf = (list: readonly Exercise[]) => list.map((exercise) => exercise.name);

export const listOf = (text: string) => (text ? text.split(', ') : []);

export const NAME_IS_TAKEN: unknown = expect.stringMatching(
	/ already exists\. Choose another name\.$/
);
