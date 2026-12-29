import type { CommandResult } from '#lib/programs/programs.js';
import { rangeOf } from '#lib/programs/programs.js';
import type { ReadRecords, RecordWrite } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import { copyOfPlan, readDayInCycle, stored } from './cycle-days.js';
import {
	LIFTING_SESSION,
	loggedSet,
	PLANNED_EXERCISE,
	SET,
	setArrived,
	type CycleDayPlace,
	type LoggedSet
} from './records.js';
import { checkSet, setText, type SetProblems, type TypedSet } from './set-values.js';
import { laterThan, setKey, shownSets } from './state.js';
import type { TrainingStore } from './training.js';

const CANT_LOG = "This Cycle Day can't be logged.";
const NO_SUCH_SET = 'This Set is not in the plan any more.';

export interface SetBox {
	number: number;
	logged: { weight: string; count: string } | undefined;
	text: string;
}

export interface LoggingExercise {
	id: string;
	label: string;
	exercise: string;
	timed: boolean;
	supersetId: string;
	range: string;
	boxes: SetBox[];
}

export interface LoggingPage {
	week: number;
	day: number;
	name: string;
	inProgress: boolean;
	exercises: LoggingExercise[];
}

export interface SetDraft extends TypedSet {
	prescriptionId: string;
	number: number;
}

export type LogResult = { ok: true } | { ok: false; problem: string; problems?: SetProblems };

async function readDayToLog(read: ReadRecords, place: CycleDayPlace) {
	const found = await readDayInCycle(read, place);
	if (!found || !(found.page.canStart || found.page.inProgress)) return null;
	const { page, running } = found;
	const [planned, sets] = await Promise.all([read(PLANNED_EXERCISE.name), read(SET.name)]);
	const prescriptionOf = new Map(
		planned.map(({ id, prescriptionId }) => [id, String(prescriptionId)])
	);
	const onPage = new Set(page.exercises.map((row) => row.id));
	const logged = shownSets(
		sets
			.filter((record) => onPage.has(String(record.plannedExerciseId)) && setArrived(record))
			.map(loggedSet)
	);
	const rows = page.exercises.map((row) => ({
		...row,
		prescriptionId: prescriptionOf.get(row.id) ?? row.id,
		logged: Array.from({ length: row.sets }, (_, at) => logged.get(setKey(row.id, at + 1)))
	}));
	return { page, running, rows };
}

function boxOf(number: number, set: LoggedSet | undefined, timed: boolean): SetBox {
	if (!set) return { number, logged: undefined, text: '–' };
	const typed = { weight: String(set.weight ?? ''), count: String(set.count) };
	return { number, logged: typed, text: setText(set, timed) };
}

export async function readLogging(
	read: ReadRecords,
	place: CycleDayPlace
): Promise<LoggingPage | null> {
	const found = await readDayToLog(read, place);
	if (!found) return null;
	const { week, day, name, inProgress } = found.page;
	const exercises = found.rows.map((row) => ({
		id: row.prescriptionId,
		label: row.label,
		exercise: row.exercise,
		timed: row.timed,
		supersetId: row.supersetId,
		range: rangeOf(row),
		boxes: row.logged.map((set, at) => boxOf(at + 1, set, row.timed))
	}));
	return { week, day, name, inProgress, exercises };
}

const refused = (problem: string): CommandResult => ({ ok: false, problem });

async function readSessionStarts(read: ReadRecords): Promise<number[]> {
	return (await read(LIFTING_SESSION.name)).map((session) => Number(session.startedAt));
}

export function logSet(
	store: TrainingStore,
	now: () => number,
	place: CycleDayPlace,
	{ prescriptionId, number, ...typed }: SetDraft
): Promise<LogResult> {
	return stored(async () => {
		const [found, starts] = await store.snapshot((read) =>
			Promise.all([readDayToLog(read, place), readSessionStarts(read)])
		);
		if (!found) return refused(CANT_LOG);
		const { page, running, rows } = found;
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
