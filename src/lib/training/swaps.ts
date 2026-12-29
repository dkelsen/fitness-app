import {
	finalUnlessUnsaved,
	orSaveFailed,
	refused,
	type Refused,
	type UndoResult
} from '#lib/commands.js';
import { ARCHIVED } from '#lib/exercises/exercises.js';
import {
	prescriptionProblems,
	type PrescriptionDraft,
	type PrescriptionProblems
} from '#lib/programs/programs.js';
import type { RecordWrite, Shown } from '#lib/sync/store.js';
import { derivedId } from '#lib/sync/uuid.js';
import { PRESCRIPTION_COPY, type LoggingPlace } from './records.js';
import { laterThan } from './state.js';
import { readSwapFacts, type Swap, type SwapFacts } from './swap-facts.js';
import { FOLLOWS_WORKOUT_DAY, sameNumbers, type Numbers } from './swapped-rows.js';
import type { TrainingStore } from './training.js';

const NOT_CHOSEN = { sets: null, from: null, to: null };

type SwapProblem = Refused & { problems?: PrescriptionProblems };

type SwapResult = { ok: true } | SwapProblem;

export function checkPlan(
	{ sets, from, to }: PrescriptionDraft,
	timed: boolean
): { ok: true; plan: Numbers } | SwapProblem {
	const problems = prescriptionProblems({ sets, from, to }, timed);
	const problem = problems.sets ?? problems.from ?? problems.to;
	if (problem) return { ...refused(problem), problems };
	return { ok: true, plan: { sets: Number(sets), from: Number(from), to: Number(to) } };
}

export async function swapWrites(
	facts: SwapFacts,
	now: () => number,
	plan?: Numbers,
	inWorkoutDay: unknown = facts.prescription?.exerciseId,
	chosen?: Numbers
): Promise<RecordWrite[]> {
	const { parentId, keptIn, prescriptionId, exercise, times, back } = facts;
	const { swappedOut, earlierInSession, earlierWithSet } = facts;
	const numbers = earlierWithSet ? undefined : plan;
	const swappedInAt = laterThan(times, now());
	const swappedIn = async (
		exerciseId: string,
		copy = {},
		parent = parentId
	): Promise<RecordWrite> => ({
		recordType: PRESCRIPTION_COPY.name,
		id: await derivedId(parent, prescriptionId, exerciseId),
		fields: { parentId: parent, prescriptionId, exerciseId, ...copy, swappedInAt }
	});
	const writes: RecordWrite[] = [];
	if (earlierInSession) {
		const fields = { ...numbers, swappedInAt };
		writes.push({ recordType: PRESCRIPTION_COPY.name, id: earlierInSession.id, fields });
	} else if (swappedOut) {
		const { sortKey, supersetId } = swappedOut;
		writes.push(await swappedIn(exercise.id, { ...(numbers ?? back), sortKey, supersetId }));
	}
	if (chosen) writes.push(await swappedIn(exercise.id, chosen, keptIn));
	else if (inWorkoutDay === exercise.id) writes.push(await swappedIn(FOLLOWS_WORKOUT_DAY));
	else if (!swappedOut) writes.push(await swappedIn(exercise.id, NOT_CHOSEN));
	return writes;
}

export const whyArchived = ({ archived }: Shown) => (archived === true ? ARCHIVED : undefined);

export function swapExercise(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	swap: Swap,
	draft?: PrescriptionDraft
): Promise<SwapResult> {
	return orSaveFailed(async (): Promise<SwapResult> => {
		const facts = await store.snapshot((read) => readSwapFacts(read, place, swap));
		if (!facts.ok) return facts;
		const problem = whyArchived(facts.exercise);
		if (problem) return refused(problem);
		const { start, earlierWithSet, startChosen } = facts;
		const checked = checkPlan(draft ?? start, facts.timed);
		if (!checked.ok) return checked;
		const plan = earlierWithSet ? start : checked.plan;
		const chosen = startChosen || !sameNumbers(plan, start) ? plan : undefined;
		await store.writeMany(await swapWrites(facts, now, plan, undefined, chosen));
		return { ok: true };
	});
}

export async function undoSwap(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	{ prescriptionId, from, to }: Swap
): Promise<UndoResult> {
	const undone = await orSaveFailed(async () => {
		const swap = { prescriptionId, from: to, to: from };
		const facts = await store.snapshot((read) => readSwapFacts(read, place, swap));
		if (!facts.ok) return facts;
		const chosen = facts.backChosen ? facts.back : undefined;
		await store.writeMany(await swapWrites(facts, now, undefined, undefined, chosen));
		return { ok: true } as const;
	});
	return finalUnlessUnsaved(undone);
}
