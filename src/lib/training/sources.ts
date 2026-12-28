import type { ProgramSources } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { readCycles, readPlannedIn, readSkips } from './records.js';
import { runningCycle, shownSkips } from './state.js';

export const programSources: ProgramSources = {
	// PLACEHOLDER(Set): answers "no" until Sets can be logged.
	loggedProgramIds: () => Promise.resolve(new Set()),
	async runningProgramIds(read, programs) {
		const running = runningCycle(await readCycles(read), programs);
		return new Set(running ? [running.programId] : []);
	}
};

export async function skippedExerciseIds(read: ReadRecords): Promise<ReadonlySet<string>> {
	const shown = new Set(shownSkips(await readSkips(read)).map((skip) => skip.id));
	const planned = await readPlannedIn(read, shown);
	return new Set(planned.map((record) => String(record.exerciseId)));
}
