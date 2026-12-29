import { PROGRAM, type CommandResult } from '#lib/programs/programs.js';
import type { ReadRecords, RecordWrite } from '#lib/sync/store.js';
import { stored } from './cycle-days.js';
import {
	LIFTING_SESSION,
	liftingSessions,
	PLANNED_EXERCISE,
	readLogged,
	SET,
	setsIn,
	type CycleDayPlace
} from './records.js';
import { readCycleAndSession } from './running.js';
import { CANT_LOG, readDayToLog, refused } from './sessions.js';
import { samePlace, sessionInProgress } from './state.js';
import type { TrainingStore } from './training.js';

const NOT_LOGGED = 'This Set is not logged any more.';
const CANT_UNDO = "This Set can't come back, because its Lifting Session is over.";

export interface SetPlace {
	prescriptionId: string;
	number: number;
}

export interface ClearedSet {
	plannedExerciseId: string;
	setIds: string[];
}

export type ClearResult = { ok: true; cleared: ClearedSet } | { ok: false; problem: string };

export function clearSet(
	store: TrainingStore,
	place: CycleDayPlace,
	{ prescriptionId, number }: SetPlace
): Promise<ClearResult> {
	return stored(async () => {
		const [found, sets] = await store.snapshot((read) =>
			Promise.all([readDayToLog(read, place), read(SET.name)])
		);
		if (!found) return refused(CANT_LOG);
		const row = found.rows.find((one) => one.prescriptionId === prescriptionId);
		const setIds = sets
			.filter((set) => set.plannedExerciseId === row?.id && set.number === number)
			.map(({ id }) => id);
		if (!row || !setIds.length) return refused(NOT_LOGGED);
		await store.removeMany(setIds.map((id) => ({ recordType: SET.name, id })));
		return { ok: true, cleared: { plannedExerciseId: row.id, setIds } };
	});
}

async function readSetsToMove(
	read: ReadRecords,
	plannedExerciseId: string
): Promise<RecordWrite[] | null> {
	const [planned, sessions, logged, { cycle, session, finished }] = await Promise.all([
		read(PLANNED_EXERCISE.name),
		read(LIFTING_SESSION.name).then(liftingSessions),
		readLogged(read),
		read(PROGRAM.name).then((programs) => readCycleAndSession(read, programs))
	]);
	const parentId = planned.find(({ id }) => id === plannedExerciseId)?.parentId;
	const old = sessions.find(({ id }) => id === parentId);
	if (!old) return null;
	const others = session && !samePlace(session, old) ? [...finished, session] : finished;
	if (sessionInProgress(cycle, [...others, old]) !== old) return null;
	if (!session || session.id === old.id) return [];
	const moves = setsIn(logged, session.id).map((set): RecordWrite | undefined => {
		const from = planned.find(({ id }) => id === set.plannedExerciseId);
		const to = planned.find(
			(one) =>
				one.parentId === old.id &&
				one.prescriptionId === from?.prescriptionId &&
				one.exerciseId === from?.exerciseId &&
				Number(set.number) <= Number(one.sets)
		);
		return to && { recordType: SET.name, id: set.id, fields: { plannedExerciseId: to.id } };
	});
	return moves.every((move) => move !== undefined) ? moves : null;
}

export function undoClear(
	store: TrainingStore,
	{ plannedExerciseId, setIds }: ClearedSet
): Promise<CommandResult> {
	return stored(async () => {
		const moves = await store.snapshot((read) => readSetsToMove(read, plannedExerciseId));
		if (!moves) return refused(CANT_UNDO);
		const back = setIds.map((id) => ({ recordType: SET.name, id, fields: { deleted: false } }));
		await store.writeMany([...back, ...moves]);
		return { ok: true };
	});
}
