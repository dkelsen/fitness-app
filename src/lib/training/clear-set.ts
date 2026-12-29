import { orSaveFailed, refused, type Refused, type UndoResult } from '#lib/commands.js';
import { PROGRAM } from '#lib/programs/programs.js';
import type { ReadRecords, Shown } from '#lib/sync/store.js';
import { readDayInCycle } from './cycle-days.js';
import { readRowOf } from './joined.js';
import {
	LIFTING_SESSION,
	liftingSessions,
	loggedSets,
	PRESCRIPTION_COPY,
	readLogged,
	SET,
	setsIn,
	type Cycle,
	type LiftingSession,
	type LoggingPlace
} from './records.js';
import { NOT_RUNNING, readTrained } from './running.js';
import { NO_SUCH_SET, NOT_LOGGED, readShownSet } from './open-day.js';
import type { SetPlace } from './set-boxes.js';
import {
	planNumbers,
	planArrived,
	sameNumbers,
	shownCopies,
	shownRows,
	swapTime
} from './swapped-rows.js';
import { isFinished, sessionInProgress, type Trained } from './state.js';
import type { TrainingStore } from './training.js';

const SWAPPED = 'An Exercise was swapped in the meantime.';
const LOGGED_AGAIN = 'This Set was logged again.';
const NEWER_SESSION = 'A newer Lifting Session has started.';
const FINISHED = 'This Lifting Session is finished.';

export interface ClearedSet {
	prescriptionCopyId: string;
	number: number;
	setIds: string[];
	cycleClosedBy?: string[];
}

export type ClearResult = { ok: true; cleared: ClearedSet } | Refused;

const closersOf = ({ id }: Cycle, { skips, finished }: Trained) =>
	[...skips, ...finished].filter(({ cycleId }) => cycleId === id).map((closer) => closer.id);

async function readSets(read: ReadRecords, rowId: string, number: number): Promise<Shown[]> {
	const [rowOf, sets] = await Promise.all([readRowOf(read, [rowId]), read(SET.name)]);
	return sets
		.filter((set) => rowOf.has(String(set.prescriptionCopyId)) && set.number === number)
		.sort((a, b) => (Number(b.savedAt) || 0) - (Number(a.savedAt) || 0));
}

export function clearSet(
	store: TrainingStore,
	place: LoggingPlace,
	set: SetPlace
): Promise<ClearResult> {
	return orSaveFailed(async () => {
		const [{ shown: found, sets }, trained, logged] = await store.snapshot((read) =>
			Promise.all([
				readShownSet(read, place, set).then(async (shown) => ({
					shown,
					sets: shown.ok && shown.row ? await readSets(read, shown.row.id, set.number) : []
				})),
				read(PROGRAM.name).then((programs) => readTrained(read, programs)),
				readLogged(read)
			])
		);
		if (!found.ok) return found;
		const { row, current } = found;
		if (!row) return refused(NO_SUCH_SET);
		if (!current) return refused(NOT_LOGGED);
		const { number } = set;
		const setIds = sets.map(({ id }) => id);
		const shownIn = sets.find(({ id }) => id === current.id)?.prescriptionCopyId;
		const inShownRow = (set: Shown) => Number(set.prescriptionCopyId === shownIn);
		const shownLast = [...sets].sort((a, b) => inShownRow(a) - inShownRow(b));
		await store.removeMany(shownLast.map(({ id }) => ({ recordType: SET.name, id })));
		const keepsSet = (session: LiftingSession) =>
			setsIn(logged, session.id).some(({ id }) => !setIds.includes(id));
		const { session, finished } = trained;
		const left = {
			...trained,
			session: session && keepsSet(session) ? session : undefined,
			finished: finished.filter(keepsSet)
		};
		const { cycle } = found.running;
		const cycleClosedBy = isFinished(cycle, left) ? closersOf(cycle, left) : undefined;
		return { ok: true, cleared: { prescriptionCopyId: row.id, number, setIds, cycleClosedBy } };
	});
}

async function readNewerSwap(read: ReadRecords, own: LiftingSession) {
	const [today, copies] = await Promise.all([
		readDayInCycle(read, own),
		read(PRESCRIPTION_COPY.name)
	]);
	if (!today || today.page.inProgress) return false;
	const kept = new Map(shownRows(today.rowsToday).map((row) => [row.id, row]));
	const copied = copies.filter((row) => row.parentId === own.id && planArrived(row));
	return shownCopies(copied).some((row) => {
		const now = kept.get(String(row.prescriptionId));
		if (!now || swapTime(now) <= swapTime(row)) return false;
		return now.exerciseId !== row.exerciseId || (now.chosen && !sameNumbers(now, planNumbers(row)));
	});
}

async function readWhyNotUndo(
	read: ReadRecords,
	{ prescriptionCopyId, number, cycleClosedBy }: ClearedSet
): Promise<string | undefined> {
	const programs = await read(PROGRAM.name);
	const [copies, sessions, sets, trained] = await Promise.all([
		read(PRESCRIPTION_COPY.name),
		read(LIFTING_SESSION.name).then(liftingSessions),
		read(SET.name),
		readTrained(read, programs)
	]);
	const { cycles, session, finished } = trained;
	const parentId = copies.find(({ id }) => id === prescriptionCopyId)?.parentId;
	const own = sessions.find(({ id }) => id === parentId);
	if (!own) return NO_SUCH_SET;
	if (own.finishedAt !== undefined) return FINISHED;
	if (sessionInProgress(cycles, programs, [own]) !== own) return NOT_RUNNING;
	const cycle = cycles.find(({ id }) => id === own.cycleId);
	if (cycle && isFinished(cycle, trained)) {
		const closers = closersOf(cycle, trained);
		if (!cycleClosedBy?.every((id) => closers.includes(id))) return NOT_RUNNING;
	}
	const others = [...finished, ...(session ? [session] : [])].filter(({ id }) => id !== own.id);
	if (sessionInProgress(cycles, programs, [...others, own]) !== own) return NEWER_SESSION;
	if (await readNewerSwap(read, own)) return SWAPPED;
	const again = loggedSets(sets).some(
		(set) => set.prescriptionCopyId === prescriptionCopyId && set.number === number
	);
	return again ? LOGGED_AGAIN : undefined;
}

export function canUndoClear(store: TrainingStore, cleared: ClearedSet): Promise<UndoResult> {
	return orSaveFailed(async () => {
		const problem = await store.snapshot((read) => readWhyNotUndo(read, cleared));
		return problem ? { ...refused(problem), final: true } : { ok: true };
	});
}

export function undoClear(store: TrainingStore, cleared: ClearedSet): Promise<UndoResult> {
	return orSaveFailed(async () => {
		const allowed = await canUndoClear(store, cleared);
		if (!allowed.ok) return allowed;
		await store.writeMany(
			cleared.setIds.map((id) => ({ recordType: SET.name, id, fields: { deleted: false } }))
		);
		return { ok: true };
	});
}
