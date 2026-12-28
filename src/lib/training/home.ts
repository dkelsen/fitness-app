import { readPlans } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { startableOf, type StartableProgram } from './cycles.js';
import { readCycles } from './records.js';
import { cycleWeeks, runningCycle, type CycleDay } from './state.js';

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
	const running = runningCycle(await readCycles(read), plans);
	const plan = plans.find(({ id }) => id === running?.programId);
	if (!running || !plan) return { cycle: undefined, startable };
	const weeks = cycleWeeks(running, plan.rotation);
	const next = weeks.flat().find((day) => day.state === 'next');
	return {
		cycle: {
			id: running.id,
			programId: plan.id,
			program: plan.name,
			currentWeek: next?.week ?? 1,
			weeks
		},
		startable
	};
}
