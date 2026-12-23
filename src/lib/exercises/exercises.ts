import { derived, type Readable } from 'svelte/store';
import type { ClockOf, RecordType, SafetyRule, Shown, Store } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import { isMuscle, type MuscleKey } from './muscles.js';
import { STARTERS_WITH_RETIRED_DELETED } from './starters.js';

export const EXERCISE: RecordType = {
	name: 'exercise',
	fields: ['name', 'primaryMuscle', 'secondaryMuscles', 'timed', 'archived'],
	starting: STARTERS_WITH_RETIRED_DELETED
};

export interface Exercise {
	id: string;
	name: string;
	primaryMuscle: MuscleKey | undefined;
	secondaryMuscles: MuscleKey[];
	timed: boolean;
	archived: boolean;
	storedName?: string;
}

export interface ExerciseDraft {
	name: string;
	primaryMuscle: MuscleKey | undefined;
	secondaryMuscles: MuscleKey[];
	timed: boolean;
}

export type AddResult = { ok: true; id: string } | { ok: false; problem: string };
export type CommandResult = { ok: true } | { ok: false; problem: string };

export type ExerciseStore = Pick<Store, 'write' | 'remove' | 'read' | 'live'>;

export function isReferredTo(id: string): boolean {
	void id;
	return false;
}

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

function numberSameNames(records: Shown[], clockOf: ClockOf): Shown[] {
	const sameName = new Map<string, Shown[]>();
	for (const record of records) {
		if (typeof record.name !== 'string' || !record.name) continue;
		const key = nameKey(record.name);
		sameName.set(key, [...(sameName.get(key) ?? []), record]);
	}
	const numbered = new Map<Shown, Shown>();
	for (const group of sameName.values()) {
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

export type ExerciseAction = 'delete' | 'archive' | 'restore';

const REFERRED = 'Something refers to this Exercise, so it can be archived but not deleted.';
const NOT_REFERRED = 'Nothing refers to this Exercise, so delete it instead.';
const ARCHIVED = 'This Exercise is Archived. Restore it first.';
const NOT_ARCHIVED = 'This Exercise is not Archived.';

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

function storedNameOf(exercise: Exercise): string {
	return exercise.storedName ?? exercise.name;
}

export function draftOf(exercise: Exercise): ExerciseDraft {
	return {
		name: storedNameOf(exercise),
		primaryMuscle: exercise.primaryMuscle,
		secondaryMuscles: [...exercise.secondaryMuscles],
		timed: exercise.timed
	};
}

export function normalizeName(name: string): string {
	return name.trim().replace(/\s+/g, ' ');
}

export function nameTaken(name: string): string {
	return `${name} already exists. Choose another name.`;
}

function nameKey(name: string): string {
	return normalizeName(name).toLowerCase();
}

function shownAs(exercise: Exercise, key: string): boolean {
	return exercise.storedName !== undefined && nameKey(exercise.name) === key;
}

export function sameName(
	name: string,
	exercises: readonly Exercise[],
	editing?: Exercise
): Exercise | undefined {
	const key = nameKey(name);
	if (editing && shownAs(editing, key)) return editing;
	return exercises.find(
		(exercise) =>
			exercise.id !== editing?.id &&
			(nameKey(storedNameOf(exercise)) === key || shownAs(exercise, key))
	);
}

export function draftProblem(
	draft: ExerciseDraft,
	exercises: readonly Exercise[],
	editing?: Exercise
): string | undefined {
	if (!normalizeName(draft.name)) return 'Name the Exercise.';
	const clash = sameName(draft.name, exercises, editing);
	if (clash) return nameTaken(clash.name);
	if (!isMuscle(draft.primaryMuscle)) return 'Pick a primary Muscle.';
	if (!draft.secondaryMuscles.every(isMuscle)) return 'Pick secondary Muscles from the list.';
	if (draft.secondaryMuscles.includes(draft.primaryMuscle)) {
		return "The primary Muscle can't also be a secondary Muscle.";
	}
	return undefined;
}

function fieldsOf(draft: ExerciseDraft) {
	return {
		name: normalizeName(draft.name),
		primaryMuscle: draft.primaryMuscle,
		secondaryMuscles: [...new Set(draft.secondaryMuscles)],
		timed: draft.timed
	};
}

function sameSet(a: readonly MuscleKey[], b: readonly MuscleKey[]): boolean {
	return a.length === b.length && a.every((muscle) => b.includes(muscle));
}

function byName(a: Exercise, b: Exercise): number {
	return a.name.localeCompare(b.name, 'en');
}

function exercisesOf(records: Shown[]): Exercise[] {
	return records.map(toExercise).sort(byName);
}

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

export function nameContains(list: readonly Exercise[], query: string): Exercise[] {
	const key = nameKey(query);
	return list.filter((exercise) => nameKey(exercise.name).includes(key));
}

export interface LoggedSet {
	exerciseId: string;
}

export interface ExerciseSources {
	loggedSets?: () => Promise<readonly LoggedSet[]>;
	isReferredTo?: (id: string) => boolean;
}

const noSets = (): Promise<readonly LoggedSet[]> => Promise.resolve([]);

export const LOGGED_AS_FIXED = "Logged as can't change: this Exercise has logged Sets.";

export function exerciseLibrary(
	store: ExerciseStore,
	{ loggedSets = noSets, isReferredTo: referred = isReferredTo }: ExerciseSources = {}
) {
	async function list(): Promise<Exercise[]> {
		return exercisesOf(await store.read(EXERCISE.name));
	}

	async function find(id: string): Promise<Exercise | undefined> {
		return (await list()).find((exercise) => exercise.id === id);
	}

	async function hasLoggedSets(id: string): Promise<boolean> {
		return (await loggedSets()).some((set) => set.exerciseId === id);
	}

	return {
		list,
		hasLoggedSets,

		live(): Readable<Exercise[] | undefined> {
			return derived(store.live(EXERCISE.name), (records) => records && exercisesOf(records));
		},

		find,

		async add(draft: ExerciseDraft): Promise<AddResult> {
			const problem = draftProblem(draft, await list());
			if (problem) return { ok: false, problem };
			const id = newId();
			await store.write(EXERCISE.name, id, { ...fieldsOf(draft), archived: false });
			return { ok: true, id };
		},

		async edit(id: string, draft: ExerciseDraft): Promise<CommandResult> {
			const all = await list();
			const before = all.find((exercise) => exercise.id === id);
			if (!before) return { ok: false, problem: 'This Exercise is not on this Device.' };
			if (before.archived) return { ok: false, problem: ARCHIVED };
			const problem = draftProblem(draft, all, before);
			if (problem) return { ok: false, problem };
			if (draft.timed !== before.timed && (await hasLoggedSets(id))) {
				return { ok: false, problem: LOGGED_AS_FIXED };
			}
			const after = fieldsOf(draft);
			const changed: Record<string, unknown> = {};
			if (after.name !== storedNameOf(before)) changed.name = after.name;
			if (after.primaryMuscle !== before.primaryMuscle) changed.primaryMuscle = after.primaryMuscle;
			if (!sameSet(after.secondaryMuscles, before.secondaryMuscles)) {
				changed.secondaryMuscles = after.secondaryMuscles;
			}
			if (after.timed !== before.timed) changed.timed = after.timed;
			if (Object.keys(changed).length) await store.write(EXERCISE.name, id, changed);
			return { ok: true };
		},

		actionFor(exercise: Exercise): ExerciseAction {
			if (exercise.archived) return 'restore';
			return referred(exercise.id) ? 'archive' : 'delete';
		},

		async remove(id: string): Promise<CommandResult> {
			if ((await find(id))?.archived) return { ok: false, problem: ARCHIVED };
			if (referred(id)) return { ok: false, problem: REFERRED };
			await store.remove(EXERCISE.name, id);
			return { ok: true };
		},

		async archive(id: string): Promise<CommandResult> {
			if (!referred(id)) return { ok: false, problem: NOT_REFERRED };
			await store.write(EXERCISE.name, id, { archived: true });
			return { ok: true };
		},

		async undoRestore(id: string): Promise<CommandResult> {
			await store.write(EXERCISE.name, id, { archived: true });
			return { ok: true };
		},

		async restore(id: string): Promise<CommandResult> {
			const exercise = await find(id);
			if (exercise && !exercise.archived) return { ok: false, problem: NOT_ARCHIVED };
			await store.write(EXERCISE.name, id, { archived: false, deleted: false });
			return { ok: true };
		}
	};
}

export type ExerciseLibrary = ReturnType<typeof exerciseLibrary>;
