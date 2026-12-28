import { SAVE_FAILED } from '#lib/exercises/exercises.js';
import { readPlans, type ProgramPlan } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import { CYCLE } from './records.js';
import type { TrainingStore } from './training.js';

export const STARTING_CYCLE_WEEKS = 10;
export const MAX_CYCLE_WEEKS = 52;

export interface CycleDraft {
	programId: string | undefined;
	weeks: number | undefined;
}

export interface CycleProblems {
	program?: string;
	weeks?: string;
}

export type StartResult =
	{ ok: true; id: string } | { ok: false; problem: string; problems?: CycleProblems };

export interface StartableProgram {
	id: string;
	name: string;
	perWeek: number;
}

export function startableOf(plans: readonly ProgramPlan[]): StartableProgram[] {
	return plans
		.filter((plan) => !plan.archived && plan.rotation.some((day) => day.exercises > 0))
		.map(({ id, name, perWeek }) => ({ id, name, perWeek }));
}

export async function readStartable(read: ReadRecords): Promise<StartableProgram[]> {
	return startableOf(await readPlans(read));
}

export function startProblems({ programId, weeks }: CycleDraft): CycleProblems {
	const problems: CycleProblems = {};
	if (!programId) problems.program = 'Pick a Program';
	if (!weeks || weeks < 1 || !Number.isInteger(weeks))
		problems.weeks = 'Enter the number of Cycle Weeks';
	else if (weeks > MAX_CYCLE_WEEKS) problems.weeks = `Use ${MAX_CYCLE_WEEKS} Cycle Weeks or fewer`;
	return problems;
}

export async function startCycle(
	store: TrainingStore,
	now: () => number,
	draft: CycleDraft
): Promise<StartResult> {
	const problems = startProblems(draft);
	const problem = problems.program ?? problems.weeks;
	if (problem) return { ok: false, problem, problems };
	try {
		const startable = await store.snapshot(readStartable);
		const program = startable.find(({ id }) => id === draft.programId);
		if (!program) return { ok: false, problem: "This Program can't start a Cycle." };
		const id = newId();
		await store.write(CYCLE.name, id, {
			programId: program.id,
			weeks: draft.weeks,
			perWeek: program.perWeek,
			startedAt: now()
		});
		return { ok: true, id };
	} catch {
		return { ok: false, problem: SAVE_FAILED };
	}
}
