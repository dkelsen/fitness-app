import type { ExerciseSources } from '#lib/exercises/exercises.js';
import { PROGRAM, type ProgramSources } from '#lib/programs/programs.js';
import type { ReadRecords, Store } from '#lib/sync/store.js';
import { readLogged, readCopiesIn, readSkips } from './records.js';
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

async function readLoggedExerciseIds(read: ReadRecords): Promise<ReadonlySet<string>> {
	const { copies } = await readLogged(read);
	return new Set(copies.map((record) => String(record.exerciseId)));
}

export function exerciseSources(store: Pick<Store, 'snapshot'>): ExerciseSources {
	return { loggedExerciseIds: () => store.snapshot(readLoggedExerciseIds) };
}

export async function trainedExerciseIds(read: ReadRecords): Promise<ReadonlySet<string>> {
	const [{ session, finished }, skips, { copies }] = await Promise.all([
		read(PROGRAM.name).then((programs) => readSessions(read, programs)),
		readSkips(read),
		readLogged(read)
	]);
	const parentIds = new Set([...shownSkips(skips), ...resultsOf(finished)].map((copy) => copy.id));
	if (session) parentIds.add(session.id);
	const copied = await readCopiesIn(read, parentIds);
	const shown = [
		...shownCopies(copied.filter(planArrived)),
		...copied.filter((record) => !planArrived(record))
	];
	return new Set([...copies, ...shown].map((record) => String(record.exerciseId)));
}
