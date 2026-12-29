import { PROGRAM } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { stored } from './cycle-days.js';
import {
	LIFTING_SESSION,
	liftingSessions,
	PLANNED_EXERCISE,
	SET,
	setArrived,
	type LoggingPlace
} from './records.js';
import { readSessions } from './running.js';
import { NO_SUCH_SET, NOT_RUNNING, readDayToLog, readWhyNot, refused } from './sessions.js';
import { sessionInProgress } from './state.js';
import type { TrainingStore } from './training.js';

const NOT_LOGGED = 'This Set is not logged any more.';
const LOGGED_AGAIN = 'This Set was logged again.';
const NEWER_SESSION = 'A newer Lifting Session has started.';
const FINISHED = 'This Lifting Session is finished.';

export interface SetPlace {
	prescriptionId: string;
	number: number;
}

export interface ClearedSet {
	plannedExerciseId: string;
	number: number;
	setIds: string[];
}

export type ClearResult = { ok: true; cleared: ClearedSet } | { ok: false; problem: string };

export type UndoResult = { ok: true } | { ok: false; problem: string; final?: true };

export function clearSet(
	store: TrainingStore,
	place: LoggingPlace,
	{ prescriptionId, number }: SetPlace
): Promise<ClearResult> {
	return stored(async () => {
		const [found, sets] = await store.snapshot((read) =>
			Promise.all([readDayToLog(read, place), read(SET.name)])
		);
		if (!found) return refused(await store.snapshot((read) => readWhyNot(read, place)));
		const row = found.rows.find((one) => one.prescriptionId === prescriptionId);
		const setIds = sets
			.filter((set) => set.plannedExerciseId === row?.id && set.number === number)
			.map(({ id }) => id);
		if (!row || !setIds.length) return refused(NOT_LOGGED);
		await store.removeMany(setIds.map((id) => ({ recordType: SET.name, id })));
		return { ok: true, cleared: { plannedExerciseId: row.id, number, setIds } };
	});
}

async function readRefusal(
	read: ReadRecords,
	{ plannedExerciseId, number }: ClearedSet
): Promise<string | undefined> {
	const programs = await read(PROGRAM.name);
	const [planned, sessions, sets, { cycles, session, finished }] = await Promise.all([
		read(PLANNED_EXERCISE.name),
		read(LIFTING_SESSION.name).then(liftingSessions),
		read(SET.name),
		readSessions(read, programs)
	]);
	const parentId = planned.find(({ id }) => id === plannedExerciseId)?.parentId;
	const own = sessions.find(({ id }) => id === parentId);
	if (!own) return NO_SUCH_SET;
	if (own.finished) return FINISHED;
	if (sessionInProgress(cycles, programs, [own]) !== own) return NOT_RUNNING;
	const others = [...finished, ...(session ? [session] : [])].filter(({ id }) => id !== own.id);
	if (sessionInProgress(cycles, programs, [...others, own]) !== own) return NEWER_SESSION;
	const again = sets.some(
		(set) => set.plannedExerciseId === plannedExerciseId && set.number === number && setArrived(set)
	);
	return again ? LOGGED_AGAIN : undefined;
}

export function canUndoClear(store: TrainingStore, cleared: ClearedSet): Promise<UndoResult> {
	return stored(async () => {
		const problem = await store.snapshot((read) => readRefusal(read, cleared));
		return problem ? { ok: false, problem, final: true } : { ok: true };
	});
}

export function undoClear(store: TrainingStore, cleared: ClearedSet): Promise<UndoResult> {
	return stored(async () => {
		const allowed = await canUndoClear(store, cleared);
		if (!allowed.ok) return allowed;
		await store.writeMany(
			cleared.setIds.map((id) => ({ recordType: SET.name, id, fields: { deleted: false } }))
		);
		return { ok: true };
	});
}
