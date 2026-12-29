import { noteOf } from '#lib/exercises/exercises.js';
import type { CommandResult } from '#lib/programs/programs.js';
import { PROGRAM, rangeOf } from '#lib/programs/programs.js';
import { finishFirst, type FinishFirst } from '#lib/problem/finish-first.js';
import type { ReadRecords, RecordWrite } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import {
	copyOfPlan,
	readDayInCycle,
	stored,
	type CycleDayPage,
	type DayInCycle,
	type Refused
} from './cycle-days.js';
import { noteOn } from './day-notes.js';
import { readJoined } from './joined.js';
import { readLastTime } from './last-time.js';
import {
	LIFTING_SESSION,
	PLANNED_EXERCISE,
	readLogged,
	SET,
	setsIn,
	type CycleDayPlace,
	type LoggedSet,
	type LoggingPlace
} from './records.js';
import { readRefusal, readSessions } from './running.js';
import {
	loggingBoxesOf,
	readLoggedRows,
	typedAs,
	type LoggingBox,
	type SetPlace
} from './set-boxes.js';
import { checkSet, type SetProblems, type TypedSet } from './set-values.js';
import { laterThan, samePlace } from './state.js';
import type { TrainingStore } from './training.js';

const CANT_LOG = "This Cycle Day can't be logged.";
const CANT_FINISH = 'There is no Lifting Session to finish here.';
export const NOT_LOGGED = 'This Set is not logged any more.';
const OPEN_AGAIN = 'Close this and open the Set again.';
const LOGGED_MEANWHILE = `This Set was logged in the meantime. ${OPEN_AGAIN}`;
const CHANGED_MEANWHILE = `This Set was changed in the meantime. ${OPEN_AGAIN}`;
const CLEARED_MEANWHILE = `${NOT_LOGGED} ${OPEN_AGAIN}`;
const CLOSED = 'This Lifting Session is not in progress any more.';
export const NO_SUCH_SET = 'This Set is not in the plan any more.';

export interface LoggingExercise {
	id: string;
	label: string;
	exerciseId: string;
	exercise: string;
	exerciseArchived: boolean;
	exerciseNote: string;
	sessionNote: string;
	lastNote: string;
	timed: boolean;
	supersetId: string;
	range: string;
	boxes: LoggingBox[];
}

export interface LoggingPage {
	week: number;
	day: number;
	name: string;
	inProgress: boolean;
	sessionId: string | undefined;
	missing: number;
	exercises: LoggingExercise[];
}

export interface SetDraft extends TypedSet, SetPlace {}

export type LogResult =
	{ ok: true } | { ok: false; problem: string; problems?: SetProblems } | FinishFirst;

function dayToLog({ page, redo }: DayInCycle, place: LoggingPlace): CycleDayPage | null {
	if (page.canStart || page.inProgress) return page;
	return page.canRedo && place.redoOf === page.redoOf ? { ...page, ...redo } : null;
}

async function readDayToLog(read: ReadRecords, place: LoggingPlace) {
	const found = await readDayInCycle(read, place);
	const page = found && dayToLog(found, place);
	if (!page) return null;
	const { running, slots, swaps, notes, keptIn, known } = found;
	const [planned, logged] = await Promise.all([
		read(PLANNED_EXERCISE.name),
		readLoggedRows(read, page.exercises)
	]);
	const prescriptionOf = new Map(
		planned.map(({ id, prescriptionId }) => [id, String(prescriptionId)])
	);
	const rows = logged.map((row) => ({
		...row,
		prescriptionId: prescriptionOf.get(row.id) ?? row.id
	}));
	return { page, running, rows, slots, swaps, notes, keptIn, known };
}

export async function readLogging(
	read: ReadRecords,
	place: LoggingPlace
): Promise<LoggingPage | null> {
	const found = await readDayToLog(read, place);
	if (!found) return null;
	const { week, day, name, inProgress } = found.page;
	const known = new Map(found.known.map((record) => [record.id, record]));
	const sessionId = inProgress ? found.running.session?.id : undefined;
	const { isPartOf } = await readJoined(read);
	const before = found.running.finished.filter(
		({ id }) => sessionId === undefined || !isPartOf(id, sessionId)
	);
	const lastTime = await readLastTime(read, found.rows, before);
	const exercises = found.rows.map((row, at) => ({
		id: row.prescriptionId,
		label: row.label,
		exerciseId: row.exerciseId,
		exercise: row.exercise,
		exerciseArchived: row.exerciseArchived === true,
		exerciseNote: noteOf(known.get(row.exerciseId)),
		sessionNote: noteOn(found.notes, row.exerciseId),
		lastNote: lastTime[at].note,
		timed: row.timed,
		supersetId: row.supersetId,
		range: rangeOf(row),
		boxes: loggingBoxesOf(row, lastTime[at].logged, sessionId)
	}));
	const missing = exercises.flatMap((one) => one.boxes).filter((box) => !box.logged).length;
	return { week, day, name, inProgress, sessionId, missing, exercises };
}

export const refused = (problem: string): Refused => ({ ok: false, problem });

async function readSessionTimes(read: ReadRecords): Promise<number[]> {
	return (await read(LIFTING_SESSION.name)).flatMap(({ startedAt, finishedAt }) => [
		Number(startedAt),
		Number(finishedAt)
	]);
}

function whyChanged(current: LoggedSet | undefined, { shown }: SetPlace): string | undefined {
	if (!current) return shown && CLEARED_MEANWHILE;
	if (!shown) return LOGGED_MEANWHILE;
	const { weight, count } = typedAs(current);
	return weight === shown.weight && count === shown.count ? undefined : CHANGED_MEANWHILE;
}

export async function readOpenDay(read: ReadRecords, place: LoggingPlace, whyNot = CANT_LOG) {
	const found = await readDayToLog(read, place);
	if (!found) return refused(await readRefusal(read, place.cycleId, whyNot));
	return { ok: true as const, ...found };
}

export async function readShownSet(read: ReadRecords, place: LoggingPlace, set: SetPlace) {
	const { sessionId, prescriptionId, exerciseId } = set;
	const found = await readOpenDay(read, place, sessionId === undefined ? CANT_LOG : CLOSED);
	if (!found.ok) return found;
	if (sessionId !== undefined && found.running.session?.id !== sessionId) return refused(CLOSED);
	const row = found.rows.find(
		(one) => one.prescriptionId === prescriptionId && one.exerciseId === exerciseId
	);
	const current = row?.logged[set.number - 1];
	const changed = row && whyChanged(current, set);
	return changed ? refused(changed) : { ...found, row, current };
}

export function logSet(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	set: SetDraft
): Promise<LogResult> {
	return stored(async () => {
		const [found, times] = await store.snapshot((read) =>
			Promise.all([readShownSet(read, place, set), readSessionTimes(read)])
		);
		if (!found.ok) return found;
		const { page, running, slots, notes, row, current } = found;
		if (page.blockedBy) return finishFirst(page.blockedBy, `start ${page.name}`);
		const { exerciseId, number } = set;
		if (!row || !(number >= 1 && number <= row.sets)) return refused(NO_SUCH_SET);
		const checked = checkSet(set, row.timed);
		if (!checked.ok) return checked;
		const setOf = (plannedExerciseId: string, savedAt: number): RecordWrite => ({
			recordType: SET.name,
			id: newId(),
			fields: { plannedExerciseId, number, ...checked.values, savedAt }
		});
		if (page.inProgress) {
			const savedAt = laterThan(current ? [current.savedAt] : [], now());
			const replaced = current ? [{ recordType: SET.name, id: current.id }] : [];
			await store.writeMany([setOf(row.id, savedAt)], replaced);
			return { ok: true };
		}
		const sessionId = newId();
		const startedAt = laterThan(times, now());
		const copy = copyOfPlan(sessionId, slots, notes);
		const planned = copy.find(
			({ fields }) => fields.prescriptionId === row.id && fields.exerciseId === exerciseId
		);
		if (!planned) return refused(NO_SUCH_SET);
		const { cycleId, week, day } = place;
		const { workoutDayId, name } = page;
		await store.writeMany([
			{
				recordType: LIFTING_SESSION.name,
				id: sessionId,
				fields: {
					cycleId,
					week,
					day,
					programId: running.plan.id,
					workoutDayId,
					name,
					startedAt
				}
			},
			...copy,
			setOf(planned.id, startedAt)
		]);
		return { ok: true };
	});
}

async function readSessionToFinish(read: ReadRecords, place: CycleDayPlace) {
	const programs = await read(PROGRAM.name);
	const [{ session }, logged] = await Promise.all([readSessions(read, programs), readLogged(read)]);
	if (!session || !samePlace(session, place)) return null;
	return {
		id: session.id,
		times: [
			session.startedAt,
			...setsIn(logged, session.id).map((record) => Number(record.savedAt))
		]
	};
}

export function finishSession(
	store: TrainingStore,
	now: () => number,
	place: CycleDayPlace,
	sessionId: string | undefined
): Promise<CommandResult> {
	return stored(async () => {
		const found = await store.snapshot((read) => readSessionToFinish(read, place));
		if (!found || found.id !== sessionId) {
			const problem = sessionId === undefined ? CANT_FINISH : CLOSED;
			return refused(await store.snapshot((read) => readRefusal(read, place.cycleId, problem)));
		}
		const { id, times } = found;
		await store.writeMany([
			{ recordType: LIFTING_SESSION.name, id, fields: { finishedAt: laterThan(times, now()) } }
		]);
		return { ok: true };
	});
}
