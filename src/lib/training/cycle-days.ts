import { EXERCISE, SAVE_FAILED } from '#lib/exercises/exercises.js';
import {
	planRows,
	readDayPlan,
	readPlans,
	type CommandResult,
	type PlanRow
} from '#lib/programs/programs.js';
import { keyBetween } from '#lib/sync/sort-key.js';
import type { ReadRecords, RecordWrite } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import {
	PLANNED_EXERCISE,
	readPlannedIn,
	readSkips,
	SKIPPED_CYCLE_DAY,
	type CycleDayPlace
} from './records.js';
import { readRunning } from './running.js';
import { samePlace, type CycleDay, type PlacedDay } from './state.js';
import type { TrainingStore } from './training.js';

const NO_EXERCISES = 'No Exercises yet';
const CANT_SKIP = "This Cycle Day can't be skipped.";

export interface CycleDayPage {
	week: number;
	day: number;
	name: string;
	workoutDayId: string;
	state: CycleDay['state'];
	exercises: PlanRow[];
	empty: string | undefined;
	canStart: boolean;
	canSkip: boolean;
}

async function readPlan(read: ReadRecords, { skip, workoutDay }: PlacedDay): Promise<PlanRow[]> {
	if (!skip) return workoutDay ? readDayPlan(read, workoutDay.id) : [];
	const [planned, exercises] = await Promise.all([
		readPlannedIn(read, new Set([skip.id])),
		read(EXERCISE.name)
	]);
	return planRows(planned, exercises);
}

export async function readCycleDay(
	read: ReadRecords,
	place: CycleDayPlace
): Promise<CycleDayPage | null> {
	const running = await readRunning(read, await readPlans(read));
	const cycleId = running?.cycle.id;
	const placed = running?.days.find(
		({ week, day }) => cycleId !== undefined && samePlace({ cycleId, week, day }, place)
	);
	if (!running || !placed) return null;
	const { week, day, state, skip, workoutDay } = placed;
	const exercises = await readPlan(read, placed);
	const canSkip = state !== 'skipped' && week === running.currentWeek;
	return {
		week,
		day,
		name: (skip ?? workoutDay)?.name ?? '',
		workoutDayId: skip?.workoutDayId ?? workoutDay?.id ?? '',
		state,
		exercises,
		empty: exercises.length ? undefined : NO_EXERCISES,
		canStart: canSkip && exercises.length > 0,
		canSkip
	};
}

function copyOfPlan(parentId: string, rows: readonly PlanRow[]): RecordWrite[] {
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

async function stored(run: () => Promise<CommandResult>): Promise<CommandResult> {
	try {
		return await run();
	} catch {
		return { ok: false, problem: SAVE_FAILED };
	}
}

export function skipCycleDay(store: TrainingStore, place: CycleDayPlace): Promise<CommandResult> {
	return stored(async () => {
		const shown = await store.snapshot((read) => readCycleDay(read, place));
		if (!shown?.canSkip) return { ok: false, problem: CANT_SKIP };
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
		const skips = await store.snapshot(readSkips);
		await store.removeMany(
			skips
				.filter((skip) => samePlace(skip, place))
				.map(({ id }) => ({ recordType: SKIPPED_CYCLE_DAY.name, id }))
		);
		return { ok: true };
	});
}
