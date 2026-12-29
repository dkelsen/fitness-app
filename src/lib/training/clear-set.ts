import { PROGRAM } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { stored } from './cycle-days.js';
import { readNewerNotes } from './newer-notes.js';
import {
	LIFTING_SESSION,
	liftingSessions,
	PLANNED_EXERCISE,
	SET,
	setArrived,
	type LoggingPlace
} from './records.js';
import { NOT_RUNNING, readRefusal, readTrained } from './running.js';
import { CANT_LOG, NO_SUCH_SET, readDayToLog, refused } from './sessions.js';
import { isFinished, sessionInProgress } from './state.js';
import type { TrainingStore } from './training.js';

const NOT_LOGGED = 'This Set is not logged any more.';
const LOGGED_AGAIN = 'This Set was logged again.';
const NEWER_SESSION = 'A newer Lifting Session has started.';
const FINISHED = 'This Lifting Session is finished.';

export interface SetPlace {
	prescriptionId: string;
	exerciseId: string;
	number: number;
}

export interface ClearedSet {
	plannedExerciseId: string;
	number: number;
	setIds: string[];
	finishedCycle: boolean;
}

export type ClearResult = { ok: true; cleared: ClearedSet } | { ok: false; problem: string };

export type UndoResult = { ok: true } | { ok: false; problem: string; final?: true };

export function clearSet(
	store: TrainingStore,
	place: LoggingPlace,
	{ prescriptionId, exerciseId, number }: SetPlace
): Promise<ClearResult> {
	return stored(async () => {
		const [found, sets, trained] = await store.snapshot((read) =>
			Promise.all([
				readDayToLog(read, place),
				read(SET.name),
				read(PROGRAM.name).then((programs) => readTrained(read, programs))
			])
		);
		if (!found)
			return refused(await store.snapshot((read) => readRefusal(read, place.cycleId, CANT_LOG)));
		const row = found.rows.find(
			(one) => one.prescriptionId === prescriptionId && one.exerciseId === exerciseId
		);
		const setIds = sets
			.filter((set) => set.plannedExerciseId === row?.id && set.number === number)
			.map(({ id }) => id);
		if (!row || !setIds.length) return refused(NOT_LOGGED);
		await store.removeMany(setIds.map((id) => ({ recordType: SET.name, id })));
		const finishedCycle = isFinished(found.running.cycle, { ...trained, session: undefined });
		return { ok: true, cleared: { plannedExerciseId: row.id, number, setIds, finishedCycle } };
	});
}

async function readWhyNotUndo(
	read: ReadRecords,
	{ plannedExerciseId, number, finishedCycle }: ClearedSet
): Promise<string | undefined> {
	const programs = await read(PROGRAM.name);
	const [planned, sessions, sets, trained] = await Promise.all([
		read(PLANNED_EXERCISE.name),
		read(LIFTING_SESSION.name).then(liftingSessions),
		read(SET.name),
		readTrained(read, programs)
	]);
	const { cycles, session, finished } = trained;
	const parentId = planned.find(({ id }) => id === plannedExerciseId)?.parentId;
	const own = sessions.find(({ id }) => id === parentId);
	if (!own) return NO_SUCH_SET;
	if (own.finished) return FINISHED;
	if (sessionInProgress(cycles, programs, [own]) !== own) return NOT_RUNNING;
	const cycle = cycles.find(({ id }) => id === own.cycleId);
	if (cycle && !finishedCycle && isFinished(cycle, trained)) return NOT_RUNNING;
	const others = [...finished, ...(session ? [session] : [])].filter(({ id }) => id !== own.id);
	if (sessionInProgress(cycles, programs, [...others, own]) !== own) return NEWER_SESSION;
	const again = sets.some(
		(set) => set.plannedExerciseId === plannedExerciseId && set.number === number && setArrived(set)
	);
	return again ? LOGGED_AGAIN : undefined;
}

export function canUndoClear(store: TrainingStore, cleared: ClearedSet): Promise<UndoResult> {
	return stored(async () => {
		const problem = await store.snapshot((read) => readWhyNotUndo(read, cleared));
		return problem ? { ok: false, problem, final: true } : { ok: true };
	});
}

export function undoClear(store: TrainingStore, cleared: ClearedSet): Promise<UndoResult> {
	return stored(async () => {
		const allowed = await canUndoClear(store, cleared);
		if (!allowed.ok) return allowed;
		const notes = await store.snapshot((read) => readNewerNotes(read, cleared.plannedExerciseId));
		await store.writeMany([
			...cleared.setIds.map((id) => ({ recordType: SET.name, id, fields: { deleted: false } })),
			...notes
		]);
		return { ok: true };
	});
}
