import { readPlans } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { startableOf, type StartableProgram } from './cycles.js';
import { inProgressOf, readLastCycle, readPlansOf, type InProgress } from './running.js';
import { samePlace, type CycleDay } from './state.js';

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
	const { cycle, plan, days, currentWeek, session } = running;
	const held = await readPlansOf(read, days);
	const shown = days.map(({ week, day, name, state }, at): CycleDay => ({
		week,
		day,
		name,
		exercises: held[at].length,
		state
	}));
	const trainedDay =
		session && days.find(({ week, day }) => samePlace(session, { cycleId: cycle.id, week, day }));
	return {
		cycle: {
			id: cycle.id,
			programId: plan.id,
			program: plan.name,
			currentWeek: session?.week ?? currentWeek,
			weeks: Array.from({ length: cycle.weeks }, (_, at) =>
				shown.filter((day) => day.week === at + 1)
			),
			inProgress: session && inProgressOf(session, trainedDay?.closedBy)
		},
		finished: undefined,
		startable
	};
}
