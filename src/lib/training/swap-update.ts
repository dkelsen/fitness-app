import {
	alreadyInProblem,
	PRESCRIPTION,
	WORKOUT_DAY,
	type PrescriptionDraft,
	type PrescriptionProblems
} from '#lib/programs/programs.js';
import type { ReadRecords, RecordWrite, Shown } from '#lib/sync/store.js';
import type { UndoResult } from './clear-set.js';
import { stored } from './cycle-days.js';
import { PLANNED_EXERCISE, type LoggingPlace } from './records.js';
import { refused } from './sessions.js';
import { numbersOf, planArrived, sameNumbers, type Numbers } from './slots.js';
import {
	checkPlan,
	finalUnlessUnsaved,
	NO_SUCH_EXERCISE,
	readSlot,
	swapWrites,
	whyArchived,
	type Slot,
	type Swap
} from './swaps.js';
import type { TrainingStore } from './training.js';

export interface PlanForm {
	timed: boolean;
	start: Numbers;
	logged?: true;
}

export interface WorkoutDayUpdate extends PlanForm {
	ok: true;
	day: string;
	problem?: string;
}

export type NoWorkoutDayUpdate =
	| ({ ok: false; problem: string; onlyToday: true } & PlanForm)
	| { ok: false; problem: string; onlyToday?: undefined };

interface PlannedAs extends Numbers {
	exerciseId: string;
}

export interface SwappedInWorkoutDay {
	swap: Swap;
	was: PlannedAs;
	became: PlannedAs;
	today: Numbers;
	chosen?: Numbers;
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
	return a.exerciseId === b.exerciseId && sameNumbers(a, b);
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
	if (!inDay) return { ...refused(removedProblem(slot.row.exercise, slot.name)), slot } as const;
	const problem = whyArchived(slot.exercise) ?? inDay.whyHeld(slot.exercise);
	return { ok: true, slot, inDay, problem } as const;
}

const formOf = ({ timed, start, logged }: Slot): PlanForm => ({
	timed,
	start,
	...(logged ? { logged: true } : {})
});

export async function readWorkoutDayUpdate(
	read: ReadRecords,
	place: LoggingPlace,
	swap: Swap
): Promise<WorkoutDayUpdate | NoWorkoutDayUpdate> {
	const found = await readUpdate(read, place, swap);
	if (!found.ok) {
		if (!('slot' in found)) return found;
		return { ok: false, problem: found.problem, onlyToday: true, ...formOf(found.slot) };
	}
	const { slot, inDay, problem } = found;
	return { ok: true, day: inDay.name, ...formOf(slot), problem };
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
		if (!found.ok) {
			if (!('slot' in found)) return found;
			return { ok: false, problem: found.problem, onlyToday: true };
		}
		if (found.problem) return refused(found.problem);
		const { slot, inDay } = found;
		const checked = checkPlan(draft, slot.timed);
		if (!checked.ok) return checked;
		const { plan } = checked;
		const became = { exerciseId: swap.to, ...plan };
		await store.writeMany([
			prescriptionWrite(swap.prescriptionId, became),
			...(await swapWrites(slot, now, plan, swap.to))
		]);
		const copy = slot.before && { id: slot.before.id, ...numbersOf(slot.before) };
		return {
			ok: true,
			swapped: {
				swap,
				was: inDay.planned,
				became,
				today: numbersOf(slot.row),
				chosen: slot.chosen,
				copy
			}
		};
	});
}

export async function undoSwapAndUpdate(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	{ swap, was, became, today, chosen, copy }: SwappedInWorkoutDay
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
			...(await swapWrites(slot, now, today, was.exerciseId, chosen)),
			...(copy && !slot.hasSets(copy.id)
				? [{ recordType: PLANNED_EXERCISE.name, id: copy.id, fields: { ...numbersOf(copy) } }]
				: [])
		]);
		return { ok: true } as const;
	});
	return finalUnlessUnsaved(undone);
}
