// The Exercise module (#51): the Exercise record type and the commands and reads pages use.
// Pages call this module. They never write an Exercise's raw fields themselves.
import { derived, type Readable } from 'svelte/store';
import type { ClockOf, RecordType, SafetyRule, Shown, Store } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import { isMuscle, type MuscleKey } from './muscles.js';
import { STARTER_EXERCISES } from './starters.js';

/** The Exercise record type, as registered with the Sync Engine, with the starter Exercises. */
export const EXERCISE: RecordType = {
	name: 'exercise',
	fields: ['name', 'primaryMuscle', 'secondaryMuscles', 'timed', 'archived'],
	starting: STARTER_EXERCISES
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
	/**
	 * The name as stored, set only when it differs from `name`: when another shown Exercise
	 * has the same name, and the "(2)" rule shows this one as "Name (2)".
	 */
	storedName?: string;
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

/**
 * The safety rules of Exercises, for the Device store. Both change only what is shown.
 *
 * - Deleted but used: a deleted Exercise that something refers to shows as Archived, so
 *   nothing points at a missing Exercise. This happens when one Device deletes an Exercise
 *   that another started to use offline. Restore brings it back. The other deleted
 *   Exercises stay hidden.
 * - "(2)": two Devices may add the same name offline. Among the shown Exercises (Archived
 *   ones and the deleted ones kept above too), the one whose name was set later shows as
 *   "Name (2)", the next as "Name (3)". `storedName` keeps the name as stored.
 */
export function exerciseSafetyRule(referred: (id: string) => boolean): SafetyRule {
	return (records, clockOf) =>
		numberSameNames(
			records.flatMap((record) => {
				if (record.deleted !== true) return [record];
				if (!referred(record.id)) return [];
				const { deleted, ...kept } = record;
				void deleted;
				return [{ ...kept, archived: true }];
			}),
			clockOf
		);
}

/** The "(2)" rule: see `exerciseSafetyRule`. Keeps the order of `records`. */
function numberSameNames(records: Shown[], clockOf: ClockOf): Shown[] {
	const sameName = new Map<string, Shown[]>();
	for (const record of records) {
		if (typeof record.name !== 'string' || !record.name) continue;
		const key = nameKey(record.name);
		sameName.set(key, [...(sameName.get(key) ?? []), record]);
	}
	const numbered = new Map<Shown, Shown>();
	for (const group of sameName.values()) {
		// Clocks are unique, so the order is the same on every Device.
		const byClock = group
			.map((record) => ({ record, clock: clockOf(record.id, 'name') ?? '' }))
			.sort((a, b) => (a.clock < b.clock ? -1 : 1));
		byClock.slice(1).forEach(({ record }, index) => {
			const name = record.name as string;
			numbered.set(record, { ...record, name: `${name} (${index + 2})`, storedName: name });
		});
	}
	return records.map((record) => numbered.get(record) ?? record);
}

/** The one action an Exercise page offers besides Edit, or instead of it when Archived. */
export type ExerciseAction = 'delete' | 'archive' | 'restore';

const REFERRED = 'Something refers to this Exercise, so it can be archived but not deleted.';
const NOT_REFERRED = 'Nothing refers to this Exercise, so delete it instead.';
const ARCHIVED = 'This Exercise is archived. Restore it first.';
const NOT_ARCHIVED = 'This Exercise is not archived.';

/** An Exercise as pages see it, from the record the store shows. */
function toExercise(record: Shown): Exercise {
	const secondary = Array.isArray(record.secondaryMuscles) ? record.secondaryMuscles : [];
	const exercise: Exercise = {
		id: record.id,
		name: typeof record.name === 'string' ? record.name : '',
		primaryMuscle: isMuscle(record.primaryMuscle) ? record.primaryMuscle : undefined,
		secondaryMuscles: secondary.filter(isMuscle),
		timed: record.timed === true,
		archived: record.archived === true
	};
	if (typeof record.storedName === 'string') exercise.storedName = record.storedName;
	return exercise;
}

/** The name of `exercise` as stored, without the "(2)" the safety rule may show. */
function storedNameOf(exercise: Exercise): string {
	return exercise.storedName ?? exercise.name;
}

/** The draft the edit sheet starts from: the stored name, so a "(2)" name shows its clash. */
export function draftOf(exercise: Exercise): ExerciseDraft {
	return {
		name: storedNameOf(exercise),
		primaryMuscle: exercise.primaryMuscle,
		secondaryMuscles: [...exercise.secondaryMuscles],
		timed: exercise.timed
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

/** Whether the "(2)" rule shows `exercise` as `key`: such a name is only shown, never saved. */
function shownAs(exercise: Exercise, key: string): boolean {
	return exercise.storedName !== undefined && nameKey(exercise.name) === key;
}

/**
 * The Exercise in `exercises` that already has `name`, ignoring case and extra spaces: as
 * stored, or as the "(2)" rule shows it. Pass the shown Exercises: Archived ones count,
 * deleted ones that are hidden don't. When editing, pass the other Exercises and `editing`:
 * its stored name is its own, but a "(2)" name it shows is still taken.
 */
export function sameName(
	name: string,
	exercises: readonly Exercise[],
	editing?: Exercise
): Exercise | undefined {
	const key = nameKey(name);
	if (editing && shownAs(editing, key)) return editing;
	return exercises.find(
		(exercise) => nameKey(storedNameOf(exercise)) === key || shownAs(exercise, key)
	);
}

/**
 * Why `draft` can't be saved, among `exercises`, or undefined when it can. When editing,
 * pass the other Exercises and `editing`, as for `sameName`.
 */
export function draftProblem(
	draft: ExerciseDraft,
	exercises: readonly Exercise[],
	editing?: Exercise
): string | undefined {
	if (!normalizeName(draft.name)) return 'Name the Exercise.';
	if (sameName(draft.name, exercises, editing)) return NAME_TAKEN;
	if (!isMuscle(draft.primaryMuscle)) return 'Pick a primary Muscle.';
	if (!draft.secondaryMuscles.every(isMuscle)) return 'Pick secondary Muscles from the list.';
	if (draft.secondaryMuscles.includes(draft.primaryMuscle)) {
		return "The primary Muscle can't also be a secondary Muscle.";
	}
	return undefined;
}

/** The fields `draft` stores: the name normalized, each secondary Muscle once. */
function fieldsOf(draft: ExerciseDraft) {
	return {
		name: normalizeName(draft.name),
		primaryMuscle: draft.primaryMuscle,
		secondaryMuscles: [...new Set(draft.secondaryMuscles)],
		timed: draft.timed
	};
}

/** Whether two lists hold the same Muscles, in any order. */
function sameSet(a: readonly MuscleKey[], b: readonly MuscleKey[]): boolean {
	return a.length === b.length && a.every((muscle) => b.includes(muscle));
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

/** A logged Set, as far as the Exercise module needs it. */
export interface LoggedSet {
	exerciseId: string;
}

/** Where the Exercise module finds the logged Sets on the Device. */
export interface ExerciseSources {
	/**
	 * Every logged Set. Sets come in Slice 4, so for now there are none; unit tests pass
	 * made-up ones.
	 */
	loggedSets?: () => Promise<readonly LoggedSet[]>;
	/** Whether something refers to an Exercise. Default `isReferredTo`; unit tests pass made-up references. */
	isReferredTo?: (id: string) => boolean;
}

const noSets = (): Promise<readonly LoggedSet[]> => Promise.resolve([]);

/** Logged as is fixed once an Exercise has logged Sets, so old Sets always fit. */
export const LOGGED_AS_FIXED = "Logged as can't change: this Exercise has logged Sets.";

export function exerciseLibrary(
	store: ExerciseStore,
	{ loggedSets = noSets, isReferredTo: referred = isReferredTo }: ExerciseSources = {}
) {
	/** Every shown Exercise, Archived ones too, A–Z. */
	async function list(): Promise<Exercise[]> {
		return exercisesOf(await store.read(EXERCISE.name));
	}

	/** The shown Exercise `id`, or undefined. */
	async function find(id: string): Promise<Exercise | undefined> {
		return (await list()).find((exercise) => exercise.id === id);
	}

	/** Whether the Exercise `id` has logged Sets. */
	async function hasLoggedSets(id: string): Promise<boolean> {
		return (await loggedSets()).some((set) => set.exerciseId === id);
	}

	return {
		list,
		hasLoggedSets,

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
			await store.write(EXERCISE.name, id, { ...fieldsOf(draft), archived: false });
			return { ok: true, id };
		},

		/** Edits the Exercise `id`. An Archived Exercise is edited after restoring it. */
		async edit(id: string, draft: ExerciseDraft): Promise<CommandResult> {
			const all = await list();
			const before = all.find((exercise) => exercise.id === id);
			if (!before) return { ok: false, problem: 'This Exercise is not on this Device.' };
			if (before.archived) return { ok: false, problem: ARCHIVED };
			// Its own name, in another case, is no clash.
			const others = all.filter((exercise) => exercise.id !== id);
			const problem = draftProblem(draft, others, before);
			if (problem) return { ok: false, problem };
			if (draft.timed !== before.timed && (await hasLoggedSets(id))) {
				return { ok: false, problem: LOGGED_AS_FIXED };
			}
			// Only the fields that changed, so an edit of other fields on another Device stays.
			const after = fieldsOf(draft);
			const changed: Record<string, unknown> = {};
			if (after.name !== storedNameOf(before)) changed.name = after.name;
			if (after.primaryMuscle !== before.primaryMuscle) changed.primaryMuscle = after.primaryMuscle;
			if (!sameSet(after.secondaryMuscles, before.secondaryMuscles)) {
				// One field: the whole list, so a later change replaces it whole.
				changed.secondaryMuscles = after.secondaryMuscles;
			}
			if (after.timed !== before.timed) changed.timed = after.timed;
			if (Object.keys(changed).length) await store.write(EXERCISE.name, id, changed);
			return { ok: true };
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

		/**
		 * Restores an Archived Exercise: `archived = false` and `deleted = false`, so it also
		 * undoes a delete. Refuses a shown Exercise that is not Archived.
		 */
		async restore(id: string): Promise<CommandResult> {
			const exercise = await find(id);
			if (exercise && !exercise.archived) return { ok: false, problem: NOT_ARCHIVED };
			await store.write(EXERCISE.name, id, { archived: false, deleted: false });
			return { ok: true };
		}
	};
}

export type ExerciseLibrary = ReturnType<typeof exerciseLibrary>;
