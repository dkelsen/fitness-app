import type { ProgramPlan } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { readCycles, readSkips, type Cycle } from './records.js';
import { currentWeekOf, placedDays, runningCycle, type PlacedDay } from './state.js';

export interface Running {
	cycle: Cycle;
	plan: ProgramPlan;
	days: PlacedDay[];
	currentWeek: number;
}

export async function readRunning(
	read: ReadRecords,
	plans: readonly ProgramPlan[]
): Promise<Running | undefined> {
	const [cycles, skips] = await Promise.all([readCycles(read), readSkips(read)]);
	const cycle = runningCycle(cycles, plans);
	const plan = plans.find(({ id }) => id === cycle?.programId);
	if (!cycle || !plan) return undefined;
	const days = placedDays(cycle, plan.rotation, skips);
	return { cycle, plan, days, currentWeek: currentWeekOf(cycle, days) };
}
