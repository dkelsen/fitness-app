import { ARCHIVED, SAVE_FAILED } from '#lib/exercises/exercises.js';
import {
	alreadyInProblem,
	PRESCRIPTION,
	prescriptionProblems,
	type CommandResult,
	type PlanRow,
	type PrescriptionDraft,
	type PrescriptionProblems
} from '#lib/programs/programs.js';
import type { ReadRecords, RecordWrite, Shown } from '#lib/sync/store.js';
import { derivedId } from '#lib/sync/uuid.js';
import type { UndoResult } from './clear-set.js';
import { stored, type Refused } from './cycle-days.js';
import { readJoined } from './joined.js';
import { PLANNED_EXERCISE, SET, type LoggingPlace } from './records.js';
import { readOpenDay, refused } from './sessions.js';
import {
	FOLLOWS_WORKOUT_DAY,
	NOT_PLANNED,
	numbersOf,
	planArrived,
	sameNumbers,
	startingRange,
	swapsIn,
	swapTime,
	type CopiedRow,
	type Numbers
} from './slots.js';
import { laterThan } from './state.js';
import type { TrainingStore } from './training.js';

export const NO_SUCH_EXERCISE = 'This Exercise is not in the Exercise library any more.';

export interface Swap {
	prescriptionId: string;
	from: string;
	to: string;
}

const NOT_CHOSEN = { sets: null, from: null, to: null };

type SwapProblem = Refused & { problems?: PrescriptionProblems };

export type SwapResult = { ok: true } | SwapProblem;

type InPlace = (Shown | PlanRow) & Pick<CopiedRow, 'swappedInAt'>;

function rangeInSlot(planned: readonly InPlace[], known: readonly Shown[], timed: boolean) {
	const isTimed = (id: unknown) => known.find((exercise) => exercise.id === id)?.timed === true;
	const { from, to } =
		planned.find((record) => isTimed(record.exerciseId) === timed) ?? startingRange(timed);
	return { from: Number(from), to: Number(to) };
}

export async function readSlot(
	read: ReadRecords,
	place: LoggingPlace,
	{ prescriptionId, from, to }: Swap
) {
	const [found, planned, prescriptions, sets, { trainingOf, slotOf }] = await Promise.all([
		readOpenDay(read, place),
		read(PLANNED_EXERCISE.name),
		read(PRESCRIPTION.name),
		read(SET.name),
		readJoined(read)
	]);
	if (!found.ok) return found;
	const { page, running, rows, keptIn, known } = found;
	const row = rows.find((one) => one.prescriptionId === prescriptionId && one.exerciseId === from);
	if (!row) return refused(NOT_PLANNED);
	const exercise = known.find(({ id }) => id === to);
	if (!exercise) return refused(NO_SUCH_EXERCISE);
	if (rows.some((one) => one.exerciseId === to))
		return refused(alreadyInProblem(String(exercise.name), page.name));

	const parentId = page.inProgress && running.session ? running.session.id : keptIn;
	const inSlot = planned.filter(
		(record) => trainingOf(record) === parentId && record.prescriptionId === prescriptionId
	);
	const times = [
		...found.swaps.filter((swap) => swap.prescriptionId === prescriptionId),
		...inSlot
	].map(swapTime);
	const prescription = prescriptions.find(
		(record) => record.id === prescriptionId && planArrived(record)
	);
	const withSet = new Set(sets.map((set) => set.plannedExerciseId));
	const copied = page.inProgress ? inSlot.filter(planArrived) : [];
	const old = copied.find(({ id }) => id === row.id);
	const before = copied.find((record) => record.parentId === parentId && record.exerciseId === to);
	const logged = copied.find((record) => record.exerciseId === to && withSet.has(record.id));
	const kept = page.inProgress ? [] : found.slots.filter(({ id }) => id === prescriptionId);
	const chosenSwaps = swapsIn(planned, keptIn).filter((swap) => swap.chosen);
	const chosenIn = ({ exerciseId, swappedInAt }: InPlace) =>
		chosenSwaps.some(
			(swap) =>
				swap.prescriptionId === prescriptionId &&
				swap.exerciseId === exerciseId &&
				swap.swappedInAt === swappedInAt
		);
	const current = old ?? kept.find((one) => one.exerciseId === from) ?? row;
	const planBefore = before ?? logged ?? kept.find((one) => one.exerciseId === to);
	const timed = exercise.timed === true;
	const inProgram = prescription ?? copied.find((record) => swapTime(record) === -Infinity);
	const ranges = [row, ...(inProgram ? [inProgram] : [])];
	const fromOld = { sets: row.sets, ...rangeInSlot(ranges, known, timed) };
	const back = planBefore ? numbersOf(planBefore) : fromOld;
	const { name } = page;
	return {
		ok: true,
		name,
		row,
		exercise,
		timed,
		known,
		prescriptionId,
		prescription,
		parentId,
		keptIn,
		times,
		old,
		before,
		start: logged ? back : fromOld,
		startChosen: chosenIn((logged && planBefore) ?? current),
		back,
		backChosen: chosenIn(planBefore ?? current),
		chosen: chosenIn(current) ? numbersOf(row) : undefined,
		logged,
		hasSets: (id: string) => {
			const slots = planned.filter((record) => record.id === id).map(slotOf);
			return planned.some((record) => withSet.has(record.id) && slots.includes(slotOf(record)));
		}
	} as const;
}

export type Slot = Exclude<Awaited<ReturnType<typeof readSlot>>, Refused>;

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
	slot: Slot,
	now: () => number,
	plan?: Numbers,
	inWorkoutDay: unknown = slot.prescription?.exerciseId,
	chosen?: Numbers
): Promise<RecordWrite[]> {
	const { parentId, keptIn, prescriptionId, exercise, times, old, before, back, logged } = slot;
	const numbers = logged ? undefined : plan;
	const swappedInAt = laterThan(times, now());
	const swappedIn = async (
		exerciseId: string,
		copy = {},
		parent = parentId
	): Promise<RecordWrite> => ({
		recordType: PLANNED_EXERCISE.name,
		id: await derivedId(parent, prescriptionId, exerciseId),
		fields: { parentId: parent, prescriptionId, exerciseId, ...copy, swappedInAt }
	});
	const writes: RecordWrite[] = [];
	if (before) {
		const fields = { ...numbers, swappedInAt };
		writes.push({ recordType: PLANNED_EXERCISE.name, id: before.id, fields });
	} else if (old) {
		const { sortKey, supersetId } = old;
		writes.push(await swappedIn(exercise.id, { ...(numbers ?? back), sortKey, supersetId }));
	}
	if (chosen) writes.push(await swappedIn(exercise.id, chosen, keptIn));
	else if (inWorkoutDay === exercise.id) writes.push(await swappedIn(FOLLOWS_WORKOUT_DAY));
	else if (!old) writes.push(await swappedIn(exercise.id, NOT_CHOSEN));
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
	return stored(async (): Promise<SwapResult> => {
		const slot = await store.snapshot((read) => readSlot(read, place, swap));
		if (!slot.ok) return slot;
		const problem = whyArchived(slot.exercise);
		if (problem) return refused(problem);
		const { start, logged, startChosen } = slot;
		const checked = checkPlan(draft ?? start, slot.timed);
		if (!checked.ok) return checked;
		const plan = logged ? start : checked.plan;
		const chosen = startChosen || !sameNumbers(plan, start) ? plan : undefined;
		await store.writeMany(await swapWrites(slot, now, plan, undefined, chosen));
		return { ok: true };
	});
}

export function finalUnlessUnsaved(undone: CommandResult): UndoResult {
	return undone.ok || undone.problem === SAVE_FAILED ? undone : { ...undone, final: true };
}

export async function undoSwap(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	{ prescriptionId, from, to }: Swap
): Promise<UndoResult> {
	const undone = await stored(async () => {
		const swap = { prescriptionId, from: to, to: from };
		const slot = await store.snapshot((read) => readSlot(read, place, swap));
		if (!slot.ok) return slot;
		const chosen = slot.backChosen ? slot.back : undefined;
		await store.writeMany(await swapWrites(slot, now, undefined, undefined, chosen));
		return { ok: true } as const;
	});
	return finalUnlessUnsaved(undone);
}
