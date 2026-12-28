import { derived, type Readable } from 'svelte/store';
import type { ClockOf, RecordType, SafetyRule, Shown, Store } from '#lib/sync/store.js';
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
	note?: string;
	referred?: boolean;
	storedName?: string;
}

export interface ExerciseDraft {
	name: string;
	primaryMuscle: MuscleKey | undefined;
	secondaryMuscles: MuscleKey[];
	timed: boolean;
	note?: string;
}

export type AddResult = { ok: true; id: string } | { ok: false; problem: string };
export type CommandResult = { ok: true } | { ok: false; problem: string };

export type ExerciseStore = Pick<Store, 'write' | 'remove' | 'read' | 'live'>;

export type ReadRecords = (recordType: string) => Promise<Shown[]>;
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
const ARCHIVED = 'This Exercise is Archived. Restore it first.';
const NOT_ARCHIVED = 'This Exercise is not Archived.';
const NOT_HERE = 'This Exercise is not on this Device.';

function toExercise(record: Shown): Exercise {
	const secondary = Array.isArray(record.secondaryMuscles) ? record.secondaryMuscles : [];
	const exercise: Exercise = {
		id: record.id,
		name: typeof record.name === 'string' ? record.name : '',
		primaryMuscle: isMuscle(record.primaryMuscle) ? record.primaryMuscle : undefined,
		secondaryMuscles: secondary.filter(isMuscle),
		timed: record.timed === true,
		archived: record.archived === true,
		referred: record.referred === true
	};
	if (typeof record.note === 'string' && record.note) exercise.note = record.note;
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

export function draftOf(exercise: Exercise): ExerciseDraft {
	return {
		name: storedNameOf(exercise),
		primaryMuscle: exercise.primaryMuscle,
		secondaryMuscles: [...exercise.secondaryMuscles],
		timed: exercise.timed,
		...(exercise.note && { note: exercise.note })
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

function noteChange(note: string, before: Exercise): { note?: string } {
	const after = note.trim();
	return after === (before.note ?? '') ? {} : { note: after };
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
}

const noSets = (): Promise<readonly LoggedSet[]> => Promise.resolve([]);

export function loggedAs(timed: boolean): string {
	return timed ? 'Seconds held' : 'Weight × reps';
}

export const SAVE_FAILED = 'This Device could not save it. Try again.';

async function written(write: () => Promise<unknown>): Promise<boolean> {
	try {
		await write();
		return true;
	} catch {
		return false;
	}
}

export const LOGGED_AS_FIXED = "Logged as can't change: this Exercise has logged Sets.";

export function exerciseLibrary(
	store: ExerciseStore,
	{ loggedSets = noSets }: ExerciseSources = {}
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

		async add(draft: Omit<ExerciseDraft, 'note'>): Promise<AddResult> {
			const problem = draftProblem(draft, await list());
			if (problem) return { ok: false, problem };
			const id = newId();
			const added = await written(() =>
				store.write(EXERCISE.name, id, { ...fieldsOf(draft), archived: false })
			);
			return added ? { ok: true, id } : { ok: false, problem: SAVE_FAILED };
		},

		async edit(id: string, draft: ExerciseDraft): Promise<CommandResult> {
			const all = await list();
			const before = all.find((exercise) => exercise.id === id);
			if (!before) return { ok: false, problem: NOT_HERE };
			if (before.archived) return { ok: false, problem: ARCHIVED };
			const problem = draftProblem(draft, all, before);
			if (problem) return { ok: false, problem };
			if (draft.timed !== before.timed && (await hasLoggedSets(id))) {
				return { ok: false, problem: LOGGED_AS_FIXED };
			}
			const after = fieldsOf(draft);
			if (sameSet(after.secondaryMuscles, before.secondaryMuscles)) {
				after.secondaryMuscles = before.secondaryMuscles;
			}
			const changes = { ...after, ...noteChange(draft.note ?? before.note ?? '', before) };
			const edited = await written(() => store.write(EXERCISE.name, id, changes));
			return edited ? { ok: true } : { ok: false, problem: SAVE_FAILED };
		},

		async saveNote(id: string, note: string): Promise<CommandResult> {
			const before = await find(id);
			if (!before) return { ok: false, problem: NOT_HERE };
			if (before.archived) return { ok: false, problem: ARCHIVED };
			const saved = await written(() => store.write(EXERCISE.name, id, noteChange(note, before)));
			return saved ? { ok: true } : { ok: false, problem: SAVE_FAILED };
		},

		actionFor(exercise: Exercise): ExerciseAction {
			if (exercise.archived) return 'restore';
			return exercise.referred ? 'archive' : 'delete';
		},

		async remove(id: string): Promise<CommandResult> {
			const exercise = await find(id);
			if (exercise?.archived) return { ok: false, problem: ARCHIVED };
			if (exercise?.referred) return { ok: false, problem: REFERRED };
			await store.remove(EXERCISE.name, id);
			return { ok: true };
		},

		async archive(id: string): Promise<CommandResult> {
			if (!(await find(id))?.referred) return { ok: false, problem: NOT_REFERRED };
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
