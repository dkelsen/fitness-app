// The Exercise module (#51): the Exercise record type and the commands and reads pages use.
// Pages call this module. They never write an Exercise's raw fields themselves.
import { derived, type Readable } from 'svelte/store';
import type { RecordType, Shown, Store } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import { isMuscle, type MuscleKey } from './muscles.js';

/** The Exercise record type, as registered with the Sync Engine. */
export const EXERCISE: RecordType = {
	name: 'exercise',
	fields: ['name', 'primaryMuscle', 'secondaryMuscles', 'timed', 'archived']
};

export interface Exercise {
	id: string;
	name: string;
	/** Undefined only while a synced record has not got all its fields yet. */
	primaryMuscle: MuscleKey | undefined;
	/** An unordered set, stored as one field. */
	secondaryMuscles: MuscleKey[];
	/** Logged as: false = weight × reps, true = seconds held (a Timed Exercise). */
	timed: boolean;
	archived: boolean;
}

/** What the add sheet gives to `add`. */
export interface ExerciseDraft {
	name: string;
	primaryMuscle: MuscleKey | undefined;
	secondaryMuscles: MuscleKey[];
	timed: boolean;
}

export type AddResult = { ok: true; id: string } | { ok: false; problem: string };
export type CommandResult = { ok: true } | { ok: false; problem: string };

/** The parts of the Device store the module uses. */
export type ExerciseStore = Pick<Store, 'write' | 'remove' | 'read' | 'live'>;

/**
 * Whether something (a Program, a logged Set) refers to the Exercise `id`. Nothing can in
 * this slice: Slices 3 and 4 plug in their records. So every Exercise shows Delete.
 */
export function isReferredTo(id: string): boolean {
	void id;
	return false;
}

/** The one action an Exercise page offers besides Edit, or instead of it when Archived. */
export type ExerciseAction = 'delete' | 'archive' | 'restore';

export interface LibraryOptions {
	/** For tests: made-up references, in place of `isReferredTo`. */
	isReferredTo?: (id: string) => boolean;
}

const REFERRED = 'Something refers to this Exercise, so it can be archived but not deleted.';
const NOT_REFERRED = 'Nothing refers to this Exercise, so delete it instead.';
const ARCHIVED = 'This Exercise is archived. Restore it first.';

/** An Exercise as pages see it, from the record the store shows. */
function toExercise(record: Shown): Exercise {
	const secondary = Array.isArray(record.secondaryMuscles) ? record.secondaryMuscles : [];
	return {
		id: record.id,
		name: typeof record.name === 'string' ? record.name : '',
		primaryMuscle: isMuscle(record.primaryMuscle) ? record.primaryMuscle : undefined,
		secondaryMuscles: secondary.filter(isMuscle),
		timed: record.timed === true,
		archived: record.archived === true
	};
}

/** A name as it is stored: trimmed, with each run of spaces turned into one. */
export function normalizeName(name: string): string {
	return name.trim().replace(/\s+/g, ' ');
}

/** What blocks saving a name that another Exercise already has. */
export const NAME_TAKEN = 'Another Exercise already has this name. Names must be unique.';

/** The key two names are compared by: the stored form, ignoring case. */
function nameKey(name: string): string {
	return normalizeName(name).toLowerCase();
}

/**
 * The Exercise in `exercises` that already has `name`, ignoring case and extra spaces.
 * Pass the shown Exercises: Archived ones count, deleted ones that are hidden don't.
 */
export function sameName(name: string, exercises: readonly Exercise[]): Exercise | undefined {
	const key = nameKey(name);
	return exercises.find((exercise) => nameKey(exercise.name) === key);
}

/** Why `draft` can't be saved, among `exercises`, or undefined when it can. */
export function draftProblem(
	draft: ExerciseDraft,
	exercises: readonly Exercise[]
): string | undefined {
	if (!normalizeName(draft.name)) return 'Name the Exercise.';
	if (sameName(draft.name, exercises)) return NAME_TAKEN;
	if (!isMuscle(draft.primaryMuscle)) return 'Pick a primary Muscle.';
	if (!draft.secondaryMuscles.every(isMuscle)) return 'Pick secondary Muscles from the list.';
	if (draft.secondaryMuscles.includes(draft.primaryMuscle)) {
		return "The primary Muscle can't also be a secondary Muscle.";
	}
	return undefined;
}

/** A–Z by name, ignoring case. */
function byName(a: Exercise, b: Exercise): number {
	return a.name.localeCompare(b.name, 'en');
}

/**
 * The shown records as Exercises, A–Z. The store reads in id order and sort is stable, so
 * two Exercises with the same name keep id order.
 */
function exercisesOf(records: Shown[]): Exercise[] {
	return records.map(toExercise).sort(byName);
}

/** `list` grouped under the upper-case first letter of each name, keeping its order. */
export function byFirstLetter(list: readonly Exercise[]): [string, Exercise[]][] {
	const groups: [string, Exercise[]][] = [];
	for (const exercise of list) {
		const letter = exercise.name.charAt(0).toUpperCase();
		const last = groups.at(-1);
		if (last?.[0] === letter) last[1].push(exercise);
		else groups.push([letter, [exercise]]);
	}
	return groups;
}

/** The Exercises in `list` whose name contains `query`, ignoring case and extra spaces. */
export function nameContains(list: readonly Exercise[], query: string): Exercise[] {
	const key = nameKey(query);
	return list.filter((exercise) => nameKey(exercise.name).includes(key));
}

export function exerciseLibrary(store: ExerciseStore, options: LibraryOptions = {}) {
	const referred = options.isReferredTo ?? isReferredTo;

	/** Every shown Exercise, Archived ones too, A–Z. */
	async function list(): Promise<Exercise[]> {
		return exercisesOf(await store.read(EXERCISE.name));
	}

	/** The shown Exercise `id`, or undefined. */
	async function find(id: string): Promise<Exercise | undefined> {
		return (await list()).find((exercise) => exercise.id === id);
	}

	return {
		list,

		/** `list()` as a Svelte store that updates when an Exercise changes. */
		live(): Readable<Exercise[] | undefined> {
			return derived(store.live(EXERCISE.name), (records) => records && exercisesOf(records));
		},

		find,

		/** Adds an Exercise. */
		async add(draft: ExerciseDraft): Promise<AddResult> {
			const problem = draftProblem(draft, await list());
			if (problem) return { ok: false, problem };
			const id = newId();
			await store.write(EXERCISE.name, id, {
				name: normalizeName(draft.name),
				primaryMuscle: draft.primaryMuscle,
				secondaryMuscles: [...new Set(draft.secondaryMuscles)],
				timed: draft.timed,
				archived: false
			});
			return { ok: true, id };
		},

		/**
		 * Restore for an Archived Exercise; else Delete when nothing refers to it, Archive when
		 * something does. An Archived Exercise stays Archived whatever refers to it.
		 */
		actionFor(exercise: Exercise): ExerciseAction {
			if (exercise.archived) return 'restore';
			return referred(exercise.id) ? 'archive' : 'delete';
		},

		/** Deletes an Exercise nothing refers to. It shows nowhere after, and frees its name. */
		async remove(id: string): Promise<CommandResult> {
			if ((await find(id))?.archived) return { ok: false, problem: ARCHIVED };
			if (referred(id)) return { ok: false, problem: REFERRED };
			await store.remove(EXERCISE.name, id);
			return { ok: true };
		},

		/** Archives an Exercise something refers to: hidden from picking, kept, restorable. */
		async archive(id: string): Promise<CommandResult> {
			if (!referred(id)) return { ok: false, problem: NOT_REFERRED };
			await store.write(EXERCISE.name, id, { archived: true });
			return { ok: true };
		},

		/** Restores an Exercise: `archived = false` and `deleted = false`, so it also undeletes. */
		async restore(id: string): Promise<void> {
			await store.write(EXERCISE.name, id, { archived: false, deleted: false });
		}
	};
}

export type ExerciseLibrary = ReturnType<typeof exerciseLibrary>;
