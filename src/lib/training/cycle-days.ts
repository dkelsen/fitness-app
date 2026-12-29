import { EXERCISE, SAVE_FAILED } from '#lib/exercises/exercises.js';
import {
	PROGRAM,
	planRows,
	readPlans,
	type CommandResult,
	type PlanRow
} from '#lib/programs/programs.js';
import type { InProgress } from '#lib/problem/finish-first.js';
import { keyBetween } from '#lib/sync/sort-key.js';
import type { ReadRecords, RecordWrite, Shown } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import { readJoined } from './joined.js';
import { PLANNED_EXERCISE, readCycles, SKIPPED_CYCLE_DAY, type CycleDayPlace } from './records.js';
import { noteFields, notesIn, type DayNotes } from './day-notes.js';
import { NOT_RUNNING, readLastCycle, readPlansOf, readRefusal, type Running } from './running.js';
import { boxesOf, readLoggedRows, type SetBox } from './set-boxes.js';
import {
	keptParent,
	lastTrainedAt,
	planArrived,
	readKeptRows,
	rowsInSlots,
	shownRows,
	swapsIn,
	type CopiedRow,
	type KeptSwap
} from './slots.js';
import { blockerOf, hasProgram, samePlace, startedLast, type CycleDay } from './state.js';
import type { TrainingStore } from './training.js';

const NO_EXERCISES = 'No Exercises yet';
const CANT_SKIP = "This Cycle Day can't be skipped.";
const REPLACED = 'Another Cycle started after this one.';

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
		const slot = byId.get(id);
		if (typeof slot?.prescriptionId !== 'string') return [];
		const others = planned.filter(
			(record) =>
				record.exerciseId !== slot.exerciseId &&
				trainingOf(record) === trainingOf(slot) &&
				record.prescriptionId === slot.prescriptionId &&
				planArrived(record)
		);
		return [...new Map(others.map((record) => [record.exerciseId, record])).values()];
	};
	const loggedOf = async (held: PlanRow[]): Promise<LoggedExercise[]> =>
		(await readLoggedRows(read, held)).map((row) => ({ ...row, boxes: boxesOf(row) }));
	const results = await loggedOf(rows);
	const swappedOut = await loggedOf(planRows(rows.flatMap(swappedOutOf), known));
	const slotOf = (id: string) => byId.get(id)?.prescriptionId;
	return results.map((row) => ({
		...row,
		swappedOut: swappedOut
			.filter((one) => slotOf(one.id) === slotOf(row.id))
			.map((one) => ({ ...one, boxes: one.boxes.filter((box) => box.logged) }))
			.filter((one) => one.boxes.length)
	}));
}

export interface DayInCycle {
	page: CycleDayPage;
	redo: Pick<CycleDayPage, 'name' | 'workoutDayId' | 'exercises'>;
	running: Running;
	plan: PlanRow[];
	slots: CopiedRow[];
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
	const slots = rowsInSlots(planRows(heldNow, known), swaps, known);
	const redo = { ...now, exercises: shownRows(slots) };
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
		slots,
		swaps,
		notes: notesIn(kept),
		keptIn,
		known
	};
}

export function copyOfPlan(
	parentId: string,
	rows: readonly CopiedRow[],
	notes: DayNotes = new Map()
): RecordWrite[] {
	const sortKeys = new Map<string, string>();
	let last: string | undefined;
	return rows.map(({ id, exerciseId, sets, from, to, supersetId, swappedInAt }) => {
		const sortKey = sortKeys.get(id) ?? (last = keyBetween(last, undefined));
		sortKeys.set(id, sortKey);
		const swapped = swappedInAt === undefined ? {} : { swappedInAt };
		const written = notes.get(exerciseId);
		return {
			recordType: PLANNED_EXERCISE.name,
			id: newId(),
			fields: {
				parentId,
				prescriptionId: id,
				exerciseId,
				sets,
				from,
				to,
				sortKey,
				supersetId,
				...swapped,
				...(written?.note ? noteFields(written) : {})
			}
		};
	});
}

export type Refused = Extract<CommandResult, { ok: false }>;

export async function stored<T extends CommandResult>(run: () => Promise<T>): Promise<T | Refused> {
	try {
		return await run();
	} catch {
		return { ok: false, problem: SAVE_FAILED };
	}
}

export function skipCycleDay(store: TrainingStore, place: CycleDayPlace): Promise<CommandResult> {
	return stored(async () => {
		const shown = await store.snapshot((read) => readDayInCycle(read, place));
		if (!shown?.page.canSkip) {
			const problem = await store.snapshot((read) => readRefusal(read, place.cycleId, CANT_SKIP));
			return { ok: false, problem };
		}
		const id = newId();
		const { cycleId, week, day } = place;
		const { workoutDayId, name } = shown.page;
		await store.writeMany([
			{
				recordType: SKIPPED_CYCLE_DAY.name,
				id,
				fields: { cycleId, week, day, workoutDayId, name }
			},
			...copyOfPlan(id, shown.plan)
		]);
		return { ok: true };
	});
}

export function undoSkip(store: TrainingStore, place: CycleDayPlace): Promise<CommandResult> {
	return stored(async () => {
		const [skips, cycles, programs] = await store.snapshot((read) =>
			Promise.all([read(SKIPPED_CYCLE_DAY.name), readCycles(read), read(PROGRAM.name)])
		);
		const last = startedLast(cycles);
		if (last?.id !== place.cycleId) return { ok: false, problem: REPLACED };
		if (!hasProgram(last, programs)) return { ok: false, problem: NOT_RUNNING };
		await store.removeMany(
			skips
				.filter(
					({ cycleId, week, day }) =>
						cycleId === place.cycleId && week === place.week && day === place.day
				)
				.map(({ id }) => ({ recordType: SKIPPED_CYCLE_DAY.name, id }))
		);
		return { ok: true };
	});
}
