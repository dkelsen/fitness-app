import { readPlans } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { startableOf, type StartableProgram } from './cycles.js';
import { readPlansOf, readRunning } from './running.js';
import type { CycleDay } from './state.js';

export interface RunningCycle {
	id: string;
	programId: string;
	program: string;
	currentWeek: number;
	weeks: CycleDay[][];
	inProgress: { week: number; day: number; name: string } | undefined;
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
	const { cycle, plan, days, currentWeek, session } = running;
	const held = await readPlansOf(read, days);
	const shown = days.map(({ week, day, name, state }, at): CycleDay => ({
		week,
		day,
		name,
		exercises: held[at].length,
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
			),
			inProgress: session && { week: session.week, day: session.day, name: session.name }
		},
		startable
	};
}
