import { finalUnlessUnsaved, orSaveFailed, refused, type UndoResult } from '#lib/commands.js';
import {
	alreadyInProblem,
	PRESCRIPTION,
	WORKOUT_DAY,
	type PrescriptionDraft,
	type PrescriptionProblems
} from '#lib/programs/programs.js';
import type { ReadRecords, RecordWrite, Shown } from '#lib/sync/store.js';
import { PRESCRIPTION_COPY, type LoggingPlace } from './records.js';
import { planNumbers, planArrived, sameNumbers, type Numbers } from './swapped-rows.js';
import { NO_SUCH_EXERCISE, readSwapFacts, type Swap, type SwapFacts } from './swap-facts.js';
import { checkPlan, swapWrites, whyArchived } from './swaps.js';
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
	...planNumbers(record)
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
	const [facts, inDay] = await Promise.all([
		readSwapFacts(read, place, swap),
		readPlaceInDay(read, swap.prescriptionId)
	]);
	if (!facts.ok) return facts;
	if (!inDay) return { ...refused(removedProblem(facts.row.exercise, facts.name)), facts } as const;
	const problem = whyArchived(facts.exercise) ?? inDay.whyHeld(facts.exercise);
	return { ok: true, facts, inDay, problem } as const;
}

const formOf = ({ timed, start, earlierWithSet }: SwapFacts): PlanForm => ({
	timed,
	start,
	...(earlierWithSet ? { logged: true } : {})
});

export async function readWorkoutDayUpdate(
	read: ReadRecords,
	place: LoggingPlace,
	swap: Swap
): Promise<WorkoutDayUpdate | NoWorkoutDayUpdate> {
	const found = await readUpdate(read, place, swap);
	if (!found.ok) {
		if (!('facts' in found)) return found;
		return { ok: false, problem: found.problem, onlyToday: true, ...formOf(found.facts) };
	}
	const { facts, inDay, problem } = found;
	return { ok: true, day: inDay.name, ...formOf(facts), problem };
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
	return orSaveFailed(async (): Promise<SwapAndUpdateResult> => {
		const found = await store.snapshot((read) => readUpdate(read, place, swap));
		if (!found.ok) {
			if (!('facts' in found)) return found;
			return { ok: false, problem: found.problem, onlyToday: true };
		}
		if (found.problem) return refused(found.problem);
		const { facts, inDay } = found;
		const checked = checkPlan(draft, facts.timed);
		if (!checked.ok) return checked;
		const { plan } = checked;
		const became = { exerciseId: swap.to, ...plan };
		await store.writeMany([
			prescriptionWrite(swap.prescriptionId, became),
			...(await swapWrites(facts, now, plan, swap.to))
		]);
		const { earlierInSession } = facts;
		const copy = earlierInSession && {
			id: earlierInSession.id,
			...planNumbers(earlierInSession)
		};
		return {
			ok: true,
			swapped: {
				swap,
				was: inDay.planned,
				became,
				today: planNumbers(facts.row),
				chosen: facts.chosen,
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
	const undone = await orSaveFailed(async () => {
		const [facts, inDay] = await store.snapshot((read) =>
			Promise.all([
				readSwapFacts(read, place, { prescriptionId, from: to, to: from }),
				readPlaceInDay(read, prescriptionId)
			])
		);
		if (inDay && !samePlan(inDay.planned, became)) return refused(changedProblem(inDay.name));
		if (!facts.ok) return facts;
		if (!inDay) return refused(changedProblem(facts.name));
		const planned = facts.known.find(({ id }) => id === was.exerciseId);
		if (!planned) return refused(NO_SUCH_EXERCISE);
		const held = inDay.whyHeld(planned);
		if (held) return refused(held);
		await store.writeMany([
			prescriptionWrite(prescriptionId, was),
			...(await swapWrites(facts, now, today, was.exerciseId, chosen)),
			...(copy && !facts.hasSets(copy.id)
				? [{ recordType: PRESCRIPTION_COPY.name, id: copy.id, fields: { ...planNumbers(copy) } }]
				: [])
		]);
		return { ok: true } as const;
	});
	return finalUnlessUnsaved(undone);
}
