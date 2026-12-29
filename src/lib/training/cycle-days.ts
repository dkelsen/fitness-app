import { EXERCISE } from '#lib/exercises/exercises.js';
import { planRows, readPlans, type PlanRow } from '#lib/programs/programs.js';
import type { InProgress } from '#lib/problem/finish-first.js';
import type { ReadRecords, Shown } from '#lib/sync/store.js';
import { notesIn, type DayNotes } from './day-notes.js';
import { readJoined } from './joined.js';
import { PLANNED_EXERCISE, type CycleDayPlace } from './records.js';
import { readLastCycle, readPlansOf, type Running } from './running.js';
import { boxesOf, readLoggedRows, type SetBox } from './set-boxes.js';
import { blockerOf, samePlace, type CycleDay } from './state.js';
import {
	keptParent,
	lastTrainedAt,
	planArrived,
	readKeptRows,
	rowsWithSwaps,
	shownRows,
	swapsIn,
	type CopiedRow,
	type KeptSwap
} from './swapped-rows.js';

const NO_EXERCISES = 'No Exercises yet';

export interface LoggedExercise extends PlanRow {
	boxes: SetBox[];
}

export interface CycleDayResult extends LoggedExercise {
	swappedOut: LoggedExercise[];
}

export interface CycleDayPage {
	week: number;
	day: number;
	name: string;
	workoutDayId: string;
	state: CycleDay['state'];
	exercises: PlanRow[];
	empty: string | undefined;
	results: CycleDayResult[] | undefined;
	inProgress: boolean;
	canStart: boolean;
	canSkip: boolean;
	canRedo: boolean;
	redoOf: string | undefined;
	blockedBy: InProgress | undefined;
}

export async function readCycleDay(
	read: ReadRecords,
	place: CycleDayPlace
): Promise<CycleDayPage | null> {
	return (await readDayInCycle(read, place))?.page ?? null;
}

async function readResults(
	read: ReadRecords,
	rows: PlanRow[],
	known: readonly Shown[]
): Promise<CycleDayResult[]> {
	const [planned, { trainingOf }] = await Promise.all([
		read(PLANNED_EXERCISE.name),
		readJoined(read)
	]);
	const byId = new Map(planned.map((record) => [record.id, record]));
	const swappedOutOf = ({ id }: PlanRow) => {
		const copy = byId.get(id);
		if (typeof copy?.prescriptionId !== 'string') return [];
		const others = planned.filter(
			(record) =>
				record.exerciseId !== copy.exerciseId &&
				trainingOf(record) === trainingOf(copy) &&
				record.prescriptionId === copy.prescriptionId &&
				planArrived(record)
		);
		return [...new Map(others.map((record) => [record.exerciseId, record])).values()];
	};
	const loggedOf = async (held: PlanRow[]): Promise<LoggedExercise[]> =>
		(await readLoggedRows(read, held)).map((row) => ({ ...row, boxes: boxesOf(row) }));
	const results = await loggedOf(rows);
	const swappedOut = await loggedOf(planRows(rows.flatMap(swappedOutOf), known));
	const prescriptionOf = (id: string) => byId.get(id)?.prescriptionId;
	return results.map((row) => ({
		...row,
		swappedOut: swappedOut
			.filter((one) => prescriptionOf(one.id) === prescriptionOf(row.id))
			.map((one) => ({ ...one, boxes: one.boxes.filter((box) => box.logged) }))
			.filter((one) => one.boxes.length)
	}));
}

export interface DayInCycle {
	page: CycleDayPage;
	redo: Pick<CycleDayPage, 'name' | 'workoutDayId' | 'exercises'>;
	running: Running;
	plan: PlanRow[];
	rowsToday: CopiedRow[];
	swaps: KeptSwap[];
	notes: DayNotes;
	keptIn: string;
	known: Shown[];
}

export async function readDayInCycle(
	read: ReadRecords,
	place: CycleDayPlace
): Promise<DayInCycle | null> {
	const { running } = await readLastCycle(read, await readPlans(read));
	const cycleId = running?.cycle.id;
	const placed = running?.days.find(
		({ week, day }) => cycleId !== undefined && samePlace({ cycleId, week, day }, place)
	);
	if (!running || !placed) return null;
	const { week, day, name, workoutDayId, state, closedBy, now } = placed;
	const [[held, heldNow], known] = await Promise.all([
		readPlansOf(read, [placed, { ...now, copyId: undefined }]),
		read(EXERCISE.name)
	]);
	const plan = planRows(held, known);
	const { session } = running;
	const inProgress = session !== undefined && samePlace(session, place);
	const { without } = await readJoined(read);
	const last = lastTrainedAt(place, without(running.finished, inProgress ? session : undefined));
	const kept = await readKeptRows(read, place, last);
	const keptIn = keptParent(place, last);
	const swaps = inProgress ? [] : swapsIn(kept, keptIn);
	const rowsToday = rowsWithSwaps(planRows(heldNow, known), swaps, known);
	const redo = { ...now, exercises: shownRows(rowsToday) };
	const exercises = placed.copyId === undefined ? redo.exercises : plan;
	const isOpen = state === 'open' || state === 'next';
	const canSkip = !inProgress && isOpen && week === running.currentWeek;
	const results =
		state === 'done' && !inProgress ? await readResults(read, exercises, known) : undefined;
	const page = {
		week,
		day,
		name,
		workoutDayId,
		state,
		exercises,
		empty: exercises.length ? undefined : NO_EXERCISES,
		results,
		inProgress,
		canStart: canSkip && exercises.length > 0,
		canSkip,
		canRedo: !inProgress && !isOpen && redo.exercises.length > 0,
		redoOf: closedBy,
		blockedBy: blockerOf(place, running.inProgress)
	};
	return {
		page,
		redo,
		running,
		plan,
		rowsToday,
		swaps,
		notes: notesIn(kept),
		keptIn,
		known
	};
}
