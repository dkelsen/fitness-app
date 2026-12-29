import {
	alreadyInProblem,
	PRESCRIPTION,
	prescriptionProblems,
	WORKOUT_DAY,
	type PrescriptionDraft,
	type PrescriptionProblems
} from '#lib/programs/programs.js';
import type { ReadRecords, RecordWrite, Shown } from '#lib/sync/store.js';
import type { UndoResult } from './clear-set.js';
import { stored } from './cycle-days.js';
import { PLANNED_EXERCISE, type LoggingPlace } from './records.js';
import { refused } from './sessions.js';
import { planArrived } from './slots.js';
import {
	finalUnlessUnsaved,
	NO_SUCH_EXERCISE,
	numbersOf,
	readSlot,
	swapWrites,
	whyArchived,
	type Numbers,
	type Swap
} from './swaps.js';
import type { TrainingStore } from './training.js';

export interface WorkoutDayUpdate {
	ok: true;
	day: string;
	timed: boolean;
	start: Numbers;
	problem?: string;
}

export interface NoWorkoutDayUpdate {
	ok: false;
	problem: string;
	onlyToday?: true;
}

interface PlannedAs extends Numbers {
	exerciseId: string;
}

export interface SwappedInWorkoutDay {
	swap: Swap;
	was: PlannedAs;
	became: PlannedAs;
	today: Numbers;
	copy?: Numbers & { id: string };
}

export type SwapAndUpdateResult =
	| { ok: true; swapped: SwappedInWorkoutDay }
	| { ok: false; problem: string; problems?: PrescriptionProblems; onlyToday?: true };

const removedProblem = (exercise: string, day: string) =>
	`${exercise} is not in ${day} any more. You can still swap it for this Lifting Session only.`;
const changedProblem = (day: string) => `${day} was changed in the meantime.`;

const plannedAs = (record: Shown): PlannedAs => ({
	exerciseId: String(record.exerciseId),
	...numbersOf(record)
});

function samePlan(a: PlannedAs, b: PlannedAs): boolean {
	return a.exerciseId === b.exerciseId && a.sets === b.sets && a.from === b.from && a.to === b.to;
}

async function readPlaceInDay(read: ReadRecords, prescriptionId: string) {
	const [days, prescriptions] = await Promise.all([
		read(WORKOUT_DAY.name),
		read(PRESCRIPTION.name)
	]);
	const prescription = prescriptions.find(({ id }) => id === prescriptionId);
	const day = days.find(({ id }) => id === prescription?.workoutDayId);
	if (!day || !prescription || !planArrived(prescription)) return undefined;
	const name = String(day.name);
	const whyHeld = ({ id, name: exercise }: Shown) =>
		prescriptions.some(
			(other) =>
				other.workoutDayId === day.id && other.id !== prescriptionId && other.exerciseId === id
		)
			? alreadyInProblem(String(exercise), name)
			: undefined;
	return { name, planned: plannedAs(prescription), whyHeld };
}

async function readUpdate(read: ReadRecords, place: LoggingPlace, swap: Swap) {
	const [slot, inDay] = await Promise.all([
		readSlot(read, place, swap),
		readPlaceInDay(read, swap.prescriptionId)
	]);
	if (!slot.ok) return slot;
	if (!inDay)
		return { ...refused(removedProblem(slot.row.exercise, slot.name)), onlyToday: true } as const;
	const problem = whyArchived(slot.exercise) ?? inDay.whyHeld(slot.exercise);
	return { ok: true, slot, inDay, problem } as const;
}

export async function readWorkoutDayUpdate(
	read: ReadRecords,
	place: LoggingPlace,
	swap: Swap
): Promise<WorkoutDayUpdate | NoWorkoutDayUpdate> {
	const found = await readUpdate(read, place, swap);
	if (!found.ok) return found;
	const { slot, inDay, problem } = found;
	const timed = slot.exercise.timed === true;
	return { ok: true, day: inDay.name, timed, start: slot.start, problem };
}

const prescriptionWrite = (id: string, { exerciseId, sets, from, to }: PlannedAs): RecordWrite => ({
	recordType: PRESCRIPTION.name,
	id,
	fields: { exerciseId, sets, from, to }
});

export function swapAndUpdate(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	swap: Swap,
	draft: PrescriptionDraft
): Promise<SwapAndUpdateResult> {
	return stored(async (): Promise<SwapAndUpdateResult> => {
		const found = await store.snapshot((read) => readUpdate(read, place, swap));
		if (!found.ok) return found;
		if (found.problem) return refused(found.problem);
		const { slot, inDay } = found;
		const problems = prescriptionProblems(draft, slot.exercise.timed === true);
		const problem = problems.sets ?? problems.from ?? problems.to;
		if (problem) return { ok: false, problem, problems };
		const plan = { sets: Number(draft.sets), from: Number(draft.from), to: Number(draft.to) };
		const became = { exerciseId: swap.to, ...plan };
		await store.writeMany([
			prescriptionWrite(swap.prescriptionId, became),
			...(await swapWrites(slot, now, plan, swap.to))
		]);
		const copy = slot.before && { id: slot.before.id, ...numbersOf(slot.before) };
		return {
			ok: true,
			swapped: { swap, was: inDay.planned, became, today: numbersOf(slot.row), copy }
		};
	});
}

export async function undoSwapAndUpdate(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	{ swap, was, became, today, copy }: SwappedInWorkoutDay
): Promise<UndoResult> {
	const { prescriptionId, from, to } = swap;
	const undone = await stored(async () => {
		const [slot, inDay] = await store.snapshot((read) =>
			Promise.all([
				readSlot(read, place, { prescriptionId, from: to, to: from }),
				readPlaceInDay(read, prescriptionId)
			])
		);
		if (inDay && !samePlan(inDay.planned, became)) return refused(changedProblem(inDay.name));
		if (!slot.ok) return slot;
		if (!inDay) return refused(changedProblem(slot.name));
		const planned = slot.known.find(({ id }) => id === was.exerciseId);
		if (!planned) return refused(NO_SUCH_EXERCISE);
		const held = inDay.whyHeld(planned);
		if (held) return refused(held);
		await store.writeMany([
			prescriptionWrite(prescriptionId, was),
			...(await swapWrites(slot, now, today, was.exerciseId)),
			...(copy && !slot.hasSets(copy.id)
				? [{ recordType: PLANNED_EXERCISE.name, id: copy.id, fields: { ...numbersOf(copy) } }]
				: [])
		]);
		return { ok: true } as const;
	});
	return finalUnlessUnsaved(undone);
}
