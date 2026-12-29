import type { ExerciseSources, LoggedSet } from '#lib/exercises/exercises.js';
import { PROGRAM, type ProgramSources } from '#lib/programs/programs.js';
import type { ReadRecords, Store } from '#lib/sync/store.js';
import { readCycles, readLogged, readPlannedIn, readSkips } from './records.js';
import { runningCycle, sessionInProgress, shownSkips } from './state.js';

export const programSources: ProgramSources = {
	async loggedProgramIds(read) {
		const { sessions } = await readLogged(read);
		return new Set(sessions.map((session) => session.programId));
	},
	async runningProgramIds(read, programs) {
		const running = runningCycle(await readCycles(read), programs);
		return new Set(running ? [running.programId] : []);
	}
};

async function readLoggedExercises(read: ReadRecords): Promise<LoggedSet[]> {
	const { planned } = await readLogged(read);
	return planned.map((record) => ({ exerciseId: String(record.exerciseId) }));
}

export function exerciseSources(store: Pick<Store, 'snapshot'>): ExerciseSources {
	return { loggedSets: () => store.snapshot(readLoggedExercises) };
}

export async function trainedExerciseIds(read: ReadRecords): Promise<ReadonlySet<string>> {
	const [programs, cycles, skips, { planned, sessions }] = await Promise.all([
		read(PROGRAM.name),
		readCycles(read),
		readSkips(read),
		readLogged(read)
	]);
	const session = sessionInProgress(runningCycle(cycles, programs), sessions);
	const copies = new Set(shownSkips(skips).map((skip) => skip.id));
	if (session) copies.add(session.id);
	const shown = await readPlannedIn(read, copies);
	return new Set([...planned, ...shown].map((record) => String(record.exerciseId)));
}
