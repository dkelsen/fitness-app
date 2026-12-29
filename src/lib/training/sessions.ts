import { EXERCISE, noteOf } from '#lib/exercises/exercises.js';
import type { CommandResult } from '#lib/programs/programs.js';
import { PROGRAM, rangeOf, readPlans } from '#lib/programs/programs.js';
import type { ReadRecords, RecordWrite } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import {
	copyOfPlan,
	readDayInCycle,
	stored,
	type CycleDayPage,
	type DayInCycle
} from './cycle-days.js';
import { readLastTime } from './last-time.js';
import {
	LIFTING_SESSION,
	PLANNED_EXERCISE,
	readLogged,
	SET,
	setsIn,
	type CycleDayPlace,
	type LoggingPlace
} from './records.js';
import { readLastCycle, readSessions, type Running } from './running.js';
import { loggingBoxesOf, readLoggedRows, type LoggingBox } from './set-boxes.js';
import { checkSet, type SetProblems, type TypedSet } from './set-values.js';
import { laterThan, samePlace } from './state.js';
import type { TrainingStore } from './training.js';

const CANT_LOG = "This Cycle Day can't be logged.";
const NOT_RUNNING = 'This Cycle is not running any more.';
const CANT_FINISH = 'There is no Lifting Session to finish here.';
const CLOSED = 'This Lifting Session is not in progress any more.';
const NO_SUCH_SET = 'This Set is not in the plan any more.';

export interface LoggingExercise {
	id: string;
	label: string;
	exerciseId: string;
	exercise: string;
	exerciseArchived: boolean;
	exerciseNote: string;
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

export interface SetDraft extends TypedSet {
	prescriptionId: string;
	number: number;
	sessionId?: string;
}

export type LogResult = { ok: true } | { ok: false; problem: string; problems?: SetProblems };

function dayToLog({ page, redo }: DayInCycle, place: LoggingPlace): CycleDayPage | null {
	if (page.canStart || page.inProgress) return page;
	return page.canRedo && place.redoOf === page.redoOf ? { ...page, ...redo } : null;
}

async function readDayToLog(read: ReadRecords, place: LoggingPlace) {
	const found = await readDayInCycle(read, place);
	const page = found && dayToLog(found, place);
	if (!page) return null;
	const { running } = found;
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
	return { page, running, rows };
}

export async function readLogging(
	read: ReadRecords,
	place: LoggingPlace
): Promise<LoggingPage | null> {
	const found = await readDayToLog(read, place);
	if (!found) return null;
	const { week, day, name, inProgress } = found.page;
	const lastTime = await readLastTime(read, found.rows, found.running.finished);
	const known = new Map((await read(EXERCISE.name)).map((record) => [record.id, record]));
	const exercises = found.rows.map((row, at) => ({
		id: row.prescriptionId,
		label: row.label,
		exerciseId: row.exerciseId,
		exercise: row.exercise,
		exerciseArchived: row.exerciseArchived === true,
		exerciseNote: noteOf(known.get(row.exerciseId)),
		timed: row.timed,
		supersetId: row.supersetId,
		range: rangeOf(row),
		boxes: loggingBoxesOf(row, lastTime[at])
	}));
	const sessionId = inProgress ? found.running.session?.id : undefined;
	const missing = exercises.flatMap((one) => one.boxes).filter((box) => !box.logged).length;
	return { week, day, name, inProgress, sessionId, missing, exercises };
}

const refused = (problem: string): CommandResult => ({ ok: false, problem });

async function readSessionStarts(read: ReadRecords): Promise<number[]> {
	return (await read(LIFTING_SESSION.name)).map((session) => Number(session.startedAt));
}

function isClosed({ finished }: Running, sessionId: string | undefined): boolean {
	return finished.some(({ id }) => id === sessionId);
}

async function readWhyNot(
	read: ReadRecords,
	{ cycleId }: LoggingPlace,
	sessionId: string | undefined
): Promise<string> {
	const { running } = await readLastCycle(read, await readPlans(read));
	if (running?.cycle.id !== cycleId) return NOT_RUNNING;
	return isClosed(running, sessionId) ? CLOSED : CANT_LOG;
}

export function logSet(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	{ prescriptionId, number, sessionId: shownId, ...typed }: SetDraft
): Promise<LogResult> {
	return stored(async () => {
		const [found, starts] = await store.snapshot((read) =>
			Promise.all([readDayToLog(read, place), readSessionStarts(read)])
		);
		if (!found) return refused(await store.snapshot((read) => readWhyNot(read, place, shownId)));
		const { page, running, rows } = found;
		if (isClosed(running, shownId)) return refused(CLOSED);
		if (running.session && !page.inProgress) {
			return refused(
				`${running.session.name} is still in progress. Finish it before you start ${page.name}.`
			);
		}
		const row = rows.find((one) => one.prescriptionId === prescriptionId);
		if (!row || !(number >= 1 && number <= row.sets)) return refused(NO_SUCH_SET);
		const checked = checkSet(typed, row.timed);
		if (!checked.ok) return checked;
		const setOf = (plannedExerciseId: string, savedAt: number, id = newId()): RecordWrite => ({
			recordType: SET.name,
			id,
			fields: { plannedExerciseId, number, ...checked.values, savedAt, deleted: false }
		});
		if (page.inProgress) {
			const shown = row.logged[number - 1];
			const savedAt = laterThan(shown ? [shown.savedAt] : [], now());
			await store.writeMany([setOf(row.id, savedAt, shown?.id)]);
			return { ok: true };
		}
		const sessionId = newId();
		const startedAt = laterThan(starts, now());
		const copy = copyOfPlan(sessionId, page.exercises);
		const planned = copy.find((write) => write.fields.prescriptionId === row.id);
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
	shownId?: string
): Promise<CommandResult> {
	return stored(async () => {
		const found = await store.snapshot((read) => readSessionToFinish(read, place));
		if (shownId && found?.id !== shownId) return refused(CLOSED);
		if (!found) return refused(CANT_FINISH);
		const { id, times } = found;
		await store.writeMany([
			{ recordType: LIFTING_SESSION.name, id, fields: { finishedAt: laterThan(times, now()) } }
		]);
		return { ok: true };
	});
}
