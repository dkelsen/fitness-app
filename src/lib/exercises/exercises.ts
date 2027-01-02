import { derived, type Readable } from 'svelte/store';
import { orSaveFailed, refused, save, type CommandResult } from '#lib/commands.js';
import type {
	ClockOf,
	ReadRecords,
	RecordType,
	SafetyRule,
	Shown,
	Store
} from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import { isMuscle, type MuscleKey } from './muscles.js';
import { STARTERS_WITH_RETIRED_DELETED } from './starters.js';

export const EXERCISE: RecordType = {
	name: 'exercise',
	fields: ['name', 'primaryMuscle', 'secondaryMuscles', 'timed', 'archived', 'note'],
	starting: STARTERS_WITH_RETIRED_DELETED
};

export interface Exercise {
	id: string;
	name: string;
	primaryMuscle: MuscleKey | undefined;
	secondaryMuscles: MuscleKey[];
	timed: boolean;
	archived: boolean;
	note: string;
	referred?: boolean;
	storedName?: string;
}

export interface ExerciseDraft {
	name: string;
	primaryMuscle: MuscleKey | undefined;
	secondaryMuscles: MuscleKey[];
	timed: boolean;
}

export interface ExerciseEdit extends ExerciseDraft {
	note?: string;
}

export type AddResult = { ok: true; id: string } | { ok: false; problem: string };

export type ExerciseStore = Pick<Store, 'write' | 'remove' | 'read' | 'live'>;

export type ReferredIds = (read: ReadRecords) => Promise<ReadonlySet<string>>;

export function exerciseSafetyRule(referredIds: ReferredIds): SafetyRule {
	return async (records, clockOf, read) => {
		const referred = await referredIds(read);
		const marked = records.map((record) => ({ ...record, referred: referred.has(record.id) }));
		return librarySafetyRule((id) => referred.has(id))(marked, clockOf, read);
	};
}

export function librarySafetyRule(referred: (id: string) => boolean): SafetyRule {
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
const NOT_HERE = 'This Exercise is not on this Device.';
export const ARCHIVED = 'This Exercise is Archived. Restore it first.';
const NOT_ARCHIVED = 'This Exercise is not Archived.';

export function noteOf(record: Shown | undefined): string {
	return typeof record?.note === 'string' ? record.note : '';
}

function toExercise(record: Shown): Exercise {
	const secondary = Array.isArray(record.secondaryMuscles) ? record.secondaryMuscles : [];
	const exercise: Exercise = {
		id: record.id,
		name: typeof record.name === 'string' ? record.name : '',
		primaryMuscle: isMuscle(record.primaryMuscle) ? record.primaryMuscle : undefined,
		secondaryMuscles: secondary.filter(isMuscle),
		timed: record.timed === true,
		archived: record.archived === true,
		note: noteOf(record),
		referred: record.referred === true
	};
	if (typeof record.storedName === 'string') exercise.storedName = record.storedName;
	return exercise;
}

export interface Named {
	id: string;
	name: string;
	storedName?: string;
}

function storedNameOf(exercise: Named): string {
	return exercise.storedName ?? exercise.name;
}

export function draftOf(exercise: Exercise): ExerciseEdit {
	return {
		name: storedNameOf(exercise),
		primaryMuscle: exercise.primaryMuscle,
		secondaryMuscles: [...exercise.secondaryMuscles],
		timed: exercise.timed,
		note: exercise.note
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

function shownAs(exercise: Named, key: string): boolean {
	return exercise.storedName !== undefined && nameKey(exercise.name) === key;
}

export function sameName<T extends Named>(
	name: string,
	exercises: readonly T[],
	editing?: T
): T | undefined {
	const key = nameKey(name);
	if (editing && shownAs(editing, key)) return editing;
	return exercises.find(
		(exercise) =>
			exercise.id !== editing?.id &&
			(nameKey(storedNameOf(exercise)) === key || shownAs(exercise, key))
	);
}

export function nameProblem(
	name: string,
	exercises: readonly Exercise[],
	editing?: Exercise
): string | undefined {
	if (!normalizeName(name)) return 'Name the Exercise.';
	const clash = sameName(name, exercises, editing);
	return clash && nameTaken(clash.name);
}

export function draftProblem(
	draft: ExerciseDraft,
	exercises: readonly Exercise[],
	editing?: Exercise
): string | undefined {
	const problem = nameProblem(draft.name, exercises, editing);
	if (problem) return problem;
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

export function changedNote(
	before: Pick<Exercise, 'note'>,
	typed: string | undefined
): { note?: string } {
	const note = typed?.trim();
	return note === undefined || note === before.note ? {} : { note };
}

function sameSet(a: readonly MuscleKey[], b: readonly MuscleKey[]): boolean {
	return a.length === b.length && a.every((muscle) => b.includes(muscle));
}

const NAME_ORDER = new Intl.Collator('en');
const LETTERS_ONLY = new Intl.Collator('en', { sensitivity: 'base' });
const PLAIN_LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const AFTER_ANY_NAME = '\uFFFF';

function byName(a: Exercise, b: Exercise): number {
	return NAME_ORDER.compare(a.name, b.name);
}

function exercisesOf(records: Shown[]): Exercise[] {
	return records.map(toExercise).sort(byName);
}

export const NUMBER_GROUP = '#';
const IN_NUMBER_GROUP = /^[\p{Nd}#]/u;

function headerOf(name: string): string {
	const [first = ''] = name;
	const plain = PLAIN_LETTERS.find(
		(letter) =>
			LETTERS_ONLY.compare(first, letter) >= 0 &&
			LETTERS_ONLY.compare(first, letter + AFTER_ANY_NAME) < 0
	);
	if (plain) return plain;
	const unaccented = first.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
	return (unaccented || first).toUpperCase();
}

export function byFirstLetter(list: readonly Exercise[]): [string, Exercise[]][] {
	const groups = new Map<string, Exercise[]>();
	const numbers: Exercise[] = [];
	for (const exercise of list) {
		if (IN_NUMBER_GROUP.test(exercise.name)) {
			numbers.push(exercise);
			continue;
		}
		const letter = headerOf(exercise.name);
		const group = groups.get(letter);
		if (group) group.push(exercise);
		else groups.set(letter, [exercise]);
	}
	if (numbers.length) groups.set(NUMBER_GROUP, numbers);
	return [...groups];
}

export function nameContains(list: readonly Exercise[], query: string): Exercise[] {
	const key = nameKey(query);
	return list.filter((exercise) => nameKey(exercise.name).includes(key));
}

export interface ExerciseSources {
	loggedExerciseIds: () => Promise<ReadonlySet<string>>;
}

export function loggedAs(timed: boolean): string {
	return timed ? 'Seconds held' : 'Weight × reps';
}

export const LOGGED_AS_FIXED = "Logged as can't change: this Exercise has logged Sets.";

export function exerciseLibrary(store: ExerciseStore, { loggedExerciseIds }: ExerciseSources) {
	async function list(): Promise<Exercise[]> {
		return exercisesOf(await store.read(EXERCISE.name));
	}

	async function find(id: string): Promise<Exercise | undefined> {
		return (await list()).find((exercise) => exercise.id === id);
	}

	async function hasLoggedSets(id: string): Promise<boolean> {
		return (await loggedExerciseIds()).has(id);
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
			if (problem) return refused(problem);
			const id = newId();
			const added = await save(() =>
				store.write(EXERCISE.name, id, { ...fieldsOf(draft), archived: false })
			);
			return added.ok ? { ok: true, id } : added;
		},

		async edit(id: string, draft: ExerciseEdit): Promise<CommandResult> {
			const all = await list();
			const before = all.find((exercise) => exercise.id === id);
			if (!before) return refused(NOT_HERE);
			if (before.archived) return refused(ARCHIVED);
			const problem = draftProblem(draft, all, before);
			if (problem) return refused(problem);
			if (draft.timed !== before.timed && (await hasLoggedSets(id))) {
				return refused(LOGGED_AS_FIXED);
			}
			const after = fieldsOf(draft);
			if (sameSet(after.secondaryMuscles, before.secondaryMuscles)) {
				after.secondaryMuscles = before.secondaryMuscles;
			}
			const changed = { ...after, ...changedNote(before, draft.note) };
			return save(() => store.write(EXERCISE.name, id, changed));
		},

		saveNote(id: string, typed: string): Promise<CommandResult> {
			return orSaveFailed(async () => {
				const before = await find(id);
				if (!before) return refused(NOT_HERE);
				if (before.archived) return refused(ARCHIVED);
				const changed = changedNote(before, typed);
				if ('note' in changed) await store.write(EXERCISE.name, id, changed);
				return { ok: true };
			});
		},

		actionFor(exercise: Exercise): ExerciseAction {
			if (exercise.archived) return 'restore';
			return exercise.referred ? 'archive' : 'delete';
		},

		async remove(id: string): Promise<CommandResult> {
			const exercise = await find(id);
			if (exercise?.archived) return refused(ARCHIVED);
			if (exercise?.referred) return refused(REFERRED);
			await store.remove(EXERCISE.name, id);
			return { ok: true };
		},

		async archive(id: string): Promise<CommandResult> {
			if (!(await find(id))?.referred) return refused(NOT_REFERRED);
			await store.write(EXERCISE.name, id, { archived: true });
			return { ok: true };
		},

		async undoRestore(id: string): Promise<CommandResult> {
			await store.write(EXERCISE.name, id, { archived: true });
			return { ok: true };
		},

		async restore(id: string): Promise<CommandResult> {
			const exercise = await find(id);
			if (exercise && !exercise.archived) return refused(NOT_ARCHIVED);
			await store.write(EXERCISE.name, id, { archived: false, deleted: false });
			return { ok: true };
		}
	};
}

export type ExerciseLibrary = ReturnType<typeof exerciseLibrary>;
