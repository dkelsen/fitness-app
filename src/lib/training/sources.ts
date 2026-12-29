import type { ExerciseSources, LoggedSet } from '#lib/exercises/exercises.js';
import { PROGRAM, type ProgramSources } from '#lib/programs/programs.js';
import type { ReadRecords, Store } from '#lib/sync/store.js';
import { readLogged, readPlannedIn, readSkips } from './records.js';
import { inProgressIn, readSessions, readTrained } from './running.js';
import { planArrived, shownCopies } from './swapped-rows.js';
import { resultsOf, runningCycle, shownSkips } from './state.js';

export const programSources: ProgramSources = {
	async loggedProgramIds(read) {
		return (await readLogged(read)).programIds;
	},
	async runningPrograms(read, programs) {
		const trained = await readTrained(read, programs);
		const running = runningCycle(programs, trained);
		return new Map(running ? [[running.programId, inProgressIn(trained)]] : []);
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
	const [{ session, finished }, skips, { planned }] = await Promise.all([
		read(PROGRAM.name).then((programs) => readSessions(read, programs)),
		readSkips(read),
		readLogged(read)
	]);
	const copies = new Set([...shownSkips(skips), ...resultsOf(finished)].map((copy) => copy.id));
	if (session) copies.add(session.id);
	const copied = await readPlannedIn(read, copies);
	const shown = [
		...shownCopies(copied.filter(planArrived)),
		...copied.filter((record) => !planArrived(record))
	];
	return new Set([...planned, ...shown].map((record) => String(record.exerciseId)));
}
