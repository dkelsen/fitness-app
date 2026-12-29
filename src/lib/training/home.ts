import { readPlans } from '#lib/programs/programs.js';
import type { InProgress } from '#lib/problem/finish-first.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { startableOf, type StartableProgram } from './cycles.js';
import { readLastCycle, readPlansOf } from './running.js';
import type { CycleDay } from './state.js';

export interface RunningCycle {
	id: string;
	programId: string;
	program: string;
	currentWeek: number;
	weeks: CycleDay[][];
	inProgress: InProgress | undefined;
}

export interface FinishedCycle {
	program: string;
	pick: string | undefined;
}

export interface Home {
	cycle: RunningCycle | undefined;
	finished: FinishedCycle | undefined;
	startable: StartableProgram[];
}

export async function readHome(read: ReadRecords): Promise<Home> {
	const plans = await readPlans(read);
	const startable = startableOf(plans);
	const { running, finished } = await readLastCycle(read, plans);
	if (!running) {
		const pick = startable.find(({ id }) => id === finished?.id)?.id;
		return {
			cycle: undefined,
			finished: finished && { program: finished.name, pick },
			startable
		};
	}
	const { cycle, plan, days, currentWeek, inProgress } = running;
	const held = await readPlansOf(read, days);
	const shown = days.map(({ week, day, name, state, closedBy }, at): CycleDay => ({
		week,
		day,
		name,
		exercises: held[at].length,
		state,
		redoOf: closedBy
	}));
	return {
		cycle: {
			id: cycle.id,
			programId: plan.id,
			program: plan.name,
			currentWeek: inProgress?.week ?? currentWeek,
			weeks: Array.from({ length: cycle.weeks }, (_, at) =>
				shown.filter((day) => day.week === at + 1)
			),
			inProgress
		},
		finished: undefined,
		startable
	};
}
