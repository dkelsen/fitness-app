import type { ProgramSources } from './programs.js';

const none = () => Promise.resolve(new Set<string>());

export const programSources: ProgramSources = {
	// PLACEHOLDER(Set): answers "no" until Sets can be logged.
	loggedProgramIds: none,
	// PLACEHOLDER(Cycle): answers "no" until a Cycle can run.
	runningProgramIds: none
};
