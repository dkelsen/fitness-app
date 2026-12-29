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
import type { ReadRecords, RecordWrite } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import {
	PLANNED_EXERCISE,
	readCycles,
	readSkips,
	SKIPPED_CYCLE_DAY,
	type CycleDayPlace
} from './records.js';
import { NOT_RUNNING, readLastCycle, readPlansOf, readRefusal, type Running } from './running.js';
import { boxesOf, readLoggedRows, type SetBox } from './set-boxes.js';
import { hasProgram, samePlace, startedLast, type CycleDay } from './state.js';
import type { TrainingStore } from './training.js';

const NO_EXERCISES = 'No Exercises yet';
const CANT_SKIP = "This Cycle Day can't be skipped.";
const REPLACED = 'Another Cycle started after this one.';

export interface LoggedExercise extends PlanRow {
	boxes: SetBox[];
}

export interface CycleDayPage {
	week: number;
	day: number;
	name: string;
	workoutDayId: string;
	state: CycleDay['state'];
	exercises: PlanRow[];
	empty: string | undefined;
	results: LoggedExercise[] | undefined;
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

async function readResults(read: ReadRecords, rows: PlanRow[]): Promise<LoggedExercise[]> {
	return (await readLoggedRows(read, rows)).map((row) => ({ ...row, boxes: boxesOf(row) }));
}

export interface DayInCycle {
	page: CycleDayPage;
	redo: Pick<CycleDayPage, 'name' | 'workoutDayId' | 'exercises'>;
	running: Running;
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
	const exercises = planRows(held, known);
	const redo = { ...now, exercises: planRows(heldNow, known) };
	const { session } = running;
	const inProgress = session !== undefined && samePlace(session, place);
	const isOpen = state === 'open' || state === 'next';
	const canSkip = !inProgress && isOpen && week === running.currentWeek;
	const results = state === 'done' && !inProgress ? await readResults(read, exercises) : undefined;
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
		blockedBy: inProgress ? undefined : running.inProgress
	};
	return { page, redo, running };
}

export function copyOfPlan(parentId: string, rows: readonly PlanRow[]): RecordWrite[] {
	let sortKey: string | undefined;
	return rows.map(({ id, exerciseId, sets, from, to, supersetId }) => {
		sortKey = keyBetween(sortKey, undefined);
		return {
			recordType: PLANNED_EXERCISE.name,
			id: newId(),
			fields: { parentId, prescriptionId: id, exerciseId, sets, from, to, sortKey, supersetId }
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
		const shown = await store.snapshot((read) => readCycleDay(read, place));
		if (!shown?.canSkip) {
			const problem = await store.snapshot((read) => readRefusal(read, place.cycleId, CANT_SKIP));
			return { ok: false, problem };
		}
		const id = newId();
		const { cycleId, week, day } = place;
		const { workoutDayId, name, exercises } = shown;
		await store.writeMany([
			{
				recordType: SKIPPED_CYCLE_DAY.name,
				id,
				fields: { cycleId, week, day, workoutDayId, name }
			},
			...copyOfPlan(id, exercises)
		]);
		return { ok: true };
	});
}

export function undoSkip(store: TrainingStore, place: CycleDayPlace): Promise<CommandResult> {
	return stored(async () => {
		const [skips, cycles, programs] = await store.snapshot((read) =>
			Promise.all([readSkips(read), readCycles(read), read(PROGRAM.name)])
		);
		const last = startedLast(cycles);
		if (last?.id !== place.cycleId) return { ok: false, problem: REPLACED };
		if (!hasProgram(last, programs)) return { ok: false, problem: NOT_RUNNING };
		await store.removeMany(
			skips
				.filter((skip) => samePlace(skip, place))
				.map(({ id }) => ({ recordType: SKIPPED_CYCLE_DAY.name, id }))
		);
		return { ok: true };
	});
}
