import { ARCHIVED, SAVE_FAILED } from '#lib/exercises/exercises.js';
import { alreadyInProblem, PRESCRIPTION, type CommandResult } from '#lib/programs/programs.js';
import type { ReadRecords, RecordWrite, Shown } from '#lib/sync/store.js';
import { derivedId } from '#lib/sync/uuid.js';
import type { UndoResult } from './clear-set.js';
import { stored, type Refused } from './cycle-days.js';
import { readJoined } from './joined.js';
import { PLANNED_EXERCISE, SET, type LoggingPlace } from './records.js';
import { readOpenDay, refused } from './sessions.js';
import { FOLLOWS_WORKOUT_DAY, NOT_PLANNED, planArrived, startingRange, swapTime } from './slots.js';
import { laterThan } from './state.js';
import type { TrainingStore } from './training.js';

export const NO_SUCH_EXERCISE = 'This Exercise is not in the Exercise library any more.';

export interface Swap {
	prescriptionId: string;
	from: string;
	to: string;
}

export interface Numbers {
	sets: number;
	from: number;
	to: number;
}

export function numbersOf({ sets, from, to }: Shown | Numbers): Numbers {
	return { sets: Number(sets), from: Number(from), to: Number(to) };
}

function rangeInSlot(copied: readonly Shown[], known: readonly Shown[], timed: boolean) {
	const isTimed = (id: unknown) => known.find((exercise) => exercise.id === id)?.timed === true;
	const { from, to } =
		copied.find((record) => isTimed(record.exerciseId) === timed) ?? startingRange(timed);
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
	const own = copied.filter((record) => record.parentId === parentId);
	const old = copied.find(({ id }) => id === row.id);
	const before = own.find((record) => record.exerciseId === to);
	const logged = copied.find((record) => record.exerciseId === to && withSet.has(record.id));
	const planBefore = before ?? logged;
	const ranges = old ? [...own, old] : prescription ? [prescription] : [];
	const start = planBefore
		? numbersOf(planBefore)
		: { sets: row.sets, ...rangeInSlot(ranges, known, exercise.timed === true) };
	const { name } = page;
	return {
		ok: true,
		name,
		row,
		exercise,
		known,
		prescriptionId,
		prescription,
		parentId,
		times,
		old,
		before,
		start,
		logged,
		hasSets: (id: string) => {
			const slots = planned.filter((record) => record.id === id).map(slotOf);
			return planned.some((record) => withSet.has(record.id) && slots.includes(slotOf(record)));
		}
	} as const;
}

export type Slot = Exclude<Awaited<ReturnType<typeof readSlot>>, Refused>;

export async function swapWrites(
	slot: Slot,
	now: () => number,
	plan?: Numbers,
	inWorkoutDay: unknown = slot.prescription?.exerciseId
): Promise<RecordWrite[]> {
	const { parentId, prescriptionId, exercise, times, old, before, start, logged } = slot;
	const numbers = logged ? undefined : plan;
	const swappedInAt = laterThan(times, now());
	const swappedIn = async (exerciseId: string, copy = {}): Promise<RecordWrite> => ({
		recordType: PLANNED_EXERCISE.name,
		id: await derivedId(parentId, prescriptionId, exerciseId),
		fields: { parentId, prescriptionId, exerciseId, ...copy, swappedInAt }
	});
	const writes: RecordWrite[] = [];
	if (before) {
		const fields = { ...numbers, swappedInAt };
		writes.push({ recordType: PLANNED_EXERCISE.name, id: before.id, fields });
	} else if (old) {
		const { sortKey, supersetId } = old;
		writes.push(await swappedIn(exercise.id, { ...(numbers ?? start), sortKey, supersetId }));
	}
	if (inWorkoutDay === exercise.id) writes.push(await swappedIn(FOLLOWS_WORKOUT_DAY));
	else if (!old) writes.push(await swappedIn(exercise.id));
	return writes;
}

function putInPlan(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	swap: Swap,
	check: (exercise: Shown) => string | undefined
): Promise<CommandResult> {
	return stored(async () => {
		const slot = await store.snapshot((read) => readSlot(read, place, swap));
		if (!slot.ok) return slot;
		const problem = check(slot.exercise);
		if (problem) return refused(problem);
		await store.writeMany(await swapWrites(slot, now));
		return { ok: true };
	});
}

export const whyArchived = ({ archived }: Shown) => (archived === true ? ARCHIVED : undefined);

export function swapExercise(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	swap: Swap
): Promise<CommandResult> {
	return putInPlan(store, now, place, swap, whyArchived);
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
	const back = { prescriptionId, from: to, to: from };
	return finalUnlessUnsaved(await putInPlan(store, now, place, back, () => undefined));
}
