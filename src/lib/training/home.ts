import { readPlans } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { startableOf, type StartableProgram } from './cycles.js';
import { readPlannedIn } from './records.js';
import { readRunning } from './running.js';
import type { CycleDay } from './state.js';

export interface RunningCycle {
	id: string;
	programId: string;
	program: string;
	currentWeek: number;
	weeks: CycleDay[][];
}

export interface Home {
	cycle: RunningCycle | undefined;
	startable: StartableProgram[];
}

export async function readHome(read: ReadRecords): Promise<Home> {
	const plans = await readPlans(read);
	const startable = startableOf(plans);
	const running = await readRunning(read, plans);
	if (!running) return { cycle: undefined, startable };
	const { cycle, plan, days, currentWeek } = running;
	const skipped = new Set(days.flatMap(({ skip }) => skip?.id ?? []));
	const planned = await readPlannedIn(read, skipped);
	const shown = days.map(({ week, day, state, skip, workoutDay }): CycleDay => ({
		week,
		day,
		name: (skip ?? workoutDay)?.name ?? '',
		exercises: skip
			? planned.filter((record) => record.parentId === skip.id).length
			: (workoutDay?.exercises ?? 0),
		state
	}));
	return {
		cycle: {
			id: cycle.id,
			programId: plan.id,
			program: plan.name,
			currentWeek,
			weeks: Array.from({ length: cycle.weeks }, (_, at) =>
				shown.filter((day) => day.week === at + 1)
			)
		},
		startable
	};
}
