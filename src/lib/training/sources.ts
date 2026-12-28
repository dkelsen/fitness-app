import type { ProgramSources } from '#lib/programs/programs.js';
import { readCycles } from './records.js';
import { runningCycle } from './state.js';

export const programSources: ProgramSources = {
	// PLACEHOLDER(Set): answers "no" until Sets can be logged.
	loggedProgramIds: () => Promise.resolve(new Set()),
	async runningProgramIds(read, programs) {
		const running = runningCycle(await readCycles(read), programs);
		return new Set(running ? [running.programId] : []);
	}
};
