import { derived, type Readable } from 'svelte/store';
import {
	exerciseSafetyRule,
	nameTaken,
	normalizeName,
	sameName
} from '#lib/exercises/exercises.js';
import { keyBetween } from '#lib/sync/sort-key.js';
import type { RecordType, SafetyRule, Shown, Store } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';

export const PROGRAM: RecordType = {
	name: 'program',
	fields: ['name', 'perWeek', 'sortKey', 'archived']
};

export const WORKOUT_DAY: RecordType = {
	name: 'workoutDay',
	fields: ['programId', 'name', 'sortKey']
};

export interface Program {
	id: string;
	name: string;
	perWeek: number;
	archived: boolean;
	workoutDays: number;
	cycleRunning: boolean;
	storedName?: string;
}

export interface WorkoutDay {
	id: string;
	name: string;
}

export interface ProgramDraft {
	name: string;
	perWeek: number | undefined;
}

export interface DraftProblems {
	name?: string;
	perWeek?: string;
}

export type ProgramAction = 'delete' | 'archive' | 'restore';

export type CreateResult = { ok: true; id: string } | { ok: false; problem: string };
export type CommandResult = { ok: true } | { ok: false; problem: string };

export type ProgramStore = Pick<Store, 'write' | 'writeMany' | 'remove' | 'read' | 'live'>;

export interface ProgramSources {
	hasLoggedData?: (id: string) => boolean;
	isCycleRunning?: (id: string) => boolean;
}

export const SAVE_FAILED = 'This Device could not save it. Try again.';
export const FIRST_WORKOUT_DAY = 'Day 1';
export const MAX_PER_WEEK = 7;

const NOT_HERE = 'This Program is not on this Device.';
const NOTHING_LOGGED = 'Nothing is logged against this Program. Delete it instead.';

const archivedProblem = (name: string) => `${name} is archived. Restore it to make changes.`;
const loggedProblem = (name: string) => `${name} has logged Sets. Archive it instead.`;
const notArchivedProblem = (name: string) => `${name} is not Archived.`;

const saved = { ok: true } as const;
const refused = (problem: string) => ({ ok: false, problem }) as const;

export function programSafetyRule(hasLoggedData: (id: string) => boolean): SafetyRule {
	return exerciseSafetyRule(hasLoggedData);
}

export function daysLine(program: Program): string {
	const days = program.workoutDays;
	return `${days} Workout Day${days === 1 ? '' : 's'} · ${program.perWeek} per week`;
}

export function programCount(count: number): string {
	return `${count} Program${count === 1 ? '' : 's'}`;
}

export function factsLine(program: Program): string {
	return program.cycleRunning ? `Cycle running · ${daysLine(program)}` : daysLine(program);
}

export function draftProblems(
	draft: ProgramDraft,
	programs: readonly Program[],
	editing?: Program
): DraftProblems {
	const problems: DraftProblems = {};
	const clash = sameName(draft.name, programs, editing);
	if (!normalizeName(draft.name)) problems.name = 'Enter a name.';
	else if (clash) problems.name = nameTaken(clash.name);
	const { perWeek } = draft;
	if (
		perWeek === undefined ||
		!Number.isInteger(perWeek) ||
		perWeek < 1 ||
		perWeek > MAX_PER_WEEK
	) {
		problems.perWeek = `Enter 1 to ${MAX_PER_WEEK} Workout Days.`;
	}
	return problems;
}

function draftProblem(draft: ProgramDraft, programs: readonly Program[], editing?: Program) {
	const problems = draftProblems(draft, programs, editing);
	return problems.name ?? problems.perWeek;
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');

function byPlace(a: Shown, b: Shown): number {
	const [keyA, keyB] = [text(a.sortKey), text(b.sortKey)];
	if (keyA !== keyB) return keyA < keyB ? -1 : 1;
	return a.id < b.id ? -1 : 1;
}

function daysOf(days: Shown[], programId: string): WorkoutDay[] {
	return days
		.filter((day) => day.programId === programId)
		.sort(byPlace)
		.map((day) => ({ id: day.id, name: text(day.name) }));
}

export function programLibrary(store: ProgramStore, sources: ProgramSources = {}) {
	const hasLoggedData = sources.hasLoggedData ?? (() => false);
	const isCycleRunning = sources.isCycleRunning ?? (() => false);

	function programsOf(records: Shown[], days: Shown[]): Program[] {
		const count = new Map<string, number>();
		for (const day of days)
			count.set(text(day.programId), (count.get(text(day.programId)) ?? 0) + 1);
		return [...records].sort(byPlace).map((record) => {
			const program: Program = {
				id: record.id,
				name: text(record.name),
				perWeek: typeof record.perWeek === 'number' ? record.perWeek : 0,
				archived: record.archived === true,
				workoutDays: count.get(record.id) ?? 0,
				cycleRunning: isCycleRunning(record.id)
			};
			if (typeof record.storedName === 'string') program.storedName = record.storedName;
			return program;
		});
	}

	async function records() {
		return Promise.all([store.read(PROGRAM.name), store.read(WORKOUT_DAY.name)]);
	}

	async function list(): Promise<Program[]> {
		return programsOf(...(await records()));
	}

	async function find(id: string): Promise<Program | undefined> {
		return (await list()).find((program) => program.id === id);
	}

	return {
		list,
		find,

		live(): Readable<Program[] | undefined> {
			return derived(
				[store.live(PROGRAM.name), store.live(WORKOUT_DAY.name)],
				([programs, days]) => programs && days && programsOf(programs, days)
			);
		},

		async workoutDays(programId: string): Promise<WorkoutDay[]> {
			return daysOf(await store.read(WORKOUT_DAY.name), programId);
		},

		liveWorkoutDays(programId: string): Readable<WorkoutDay[] | undefined> {
			return derived(store.live(WORKOUT_DAY.name), (days) => days && daysOf(days, programId));
		},

		async create(draft: ProgramDraft): Promise<CreateResult> {
			const [programs, days] = await records();
			const problem = draftProblem(draft, programsOf(programs, days));
			if (problem) return refused(problem);
			const last = programs
				.map((record) => text(record.sortKey))
				.sort()
				.at(-1);
			const id = newId();
			try {
				await store.writeMany([
					{
						recordType: PROGRAM.name,
						id,
						fields: {
							name: normalizeName(draft.name),
							perWeek: draft.perWeek,
							sortKey: keyBetween(last || undefined, undefined),
							archived: false
						}
					},
					{
						recordType: WORKOUT_DAY.name,
						id: newId(),
						fields: {
							programId: id,
							name: FIRST_WORKOUT_DAY,
							sortKey: keyBetween(undefined, undefined)
						}
					}
				]);
			} catch {
				return refused(SAVE_FAILED);
			}
			return { ok: true, id };
		},

		async edit(id: string, draft: ProgramDraft): Promise<CommandResult> {
			const all = await list();
			const before = all.find((program) => program.id === id);
			if (!before) return refused(NOT_HERE);
			if (before.archived) return refused(archivedProblem(before.name));
			const problem = draftProblem(draft, all, before);
			if (problem) return refused(problem);
			await store.write(PROGRAM.name, id, {
				name: normalizeName(draft.name),
				perWeek: draft.perWeek
			});
			return saved;
		},

		actionFor(program: Program): ProgramAction {
			if (program.archived) return 'restore';
			return hasLoggedData(program.id) ? 'archive' : 'delete';
		},

		async remove(id: string): Promise<CommandResult> {
			const program = await find(id);
			if (program?.archived) return refused(archivedProblem(program.name));
			if (program && hasLoggedData(id)) return refused(loggedProblem(program.name));
			await store.remove(PROGRAM.name, id);
			return saved;
		},

		async archive(id: string): Promise<CommandResult> {
			if (!hasLoggedData(id)) return refused(NOTHING_LOGGED);
			await store.write(PROGRAM.name, id, { archived: true });
			return saved;
		},

		async undoRestore(id: string): Promise<CommandResult> {
			await store.write(PROGRAM.name, id, { archived: true });
			return saved;
		},

		async restore(id: string): Promise<CommandResult> {
			const program = await find(id);
			if (program && !program.archived) return refused(notArchivedProblem(program.name));
			await store.write(PROGRAM.name, id, { archived: false, deleted: false });
			return saved;
		}
	};
}

export type ProgramLibrary = ReturnType<typeof programLibrary>;
