import { ARCHIVED, SAVE_FAILED } from '#lib/exercises/exercises.js';
import { alreadyInProblem, type CommandResult } from '#lib/programs/programs.js';
import type { RecordWrite, Shown } from '#lib/sync/store.js';
import { derivedId } from '#lib/sync/uuid.js';
import type { UndoResult } from './clear-set.js';
import { stored } from './cycle-days.js';
import { PLANNED_EXERCISE, type LoggingPlace } from './records.js';
import { CANT_LOG, readDayToLog, refused } from './sessions.js';
import { readRefusal } from './running.js';
import { planArrived, startingRange, swapTime } from './slots.js';
import { laterThan } from './state.js';
import type { TrainingStore } from './training.js';

const NOT_PLANNED = 'This Exercise is not in the plan any more.';
const NO_SUCH_EXERCISE = 'This Exercise is not in the Exercise library any more.';

export interface Swap {
	prescriptionId: string;
	from: string;
	to: string;
}

function rangeInSlot(copied: readonly Shown[], known: readonly Shown[], timed: boolean) {
	const isTimed = (id: unknown) => known.find((exercise) => exercise.id === id)?.timed === true;
	const { from, to } =
		copied.find((record) => isTimed(record.exerciseId) === timed) ?? startingRange(timed);
	return { from, to };
}

function putInPlan(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	{ prescriptionId, from, to }: Swap,
	check: (exercise: Shown) => string | undefined
): Promise<CommandResult> {
	return stored(async () => {
		const [found, planned] = await store.snapshot((read) =>
			Promise.all([readDayToLog(read, place), read(PLANNED_EXERCISE.name)])
		);
		if (!found)
			return refused(await store.snapshot((read) => readRefusal(read, place.cycleId, CANT_LOG)));
		const { page, running, rows, keptIn, known } = found;
		const row = rows.find(
			(one) => one.prescriptionId === prescriptionId && one.exerciseId === from
		);
		if (!row) return refused(NOT_PLANNED);
		const exercise = known.find(({ id }) => id === to);
		if (!exercise) return refused(NO_SUCH_EXERCISE);
		const problem = rows.some((one) => one.exerciseId === to)
			? alreadyInProblem(String(exercise.name), page.name)
			: check(exercise);
		if (problem) return refused(problem);

		const parentId = page.inProgress && running.session ? running.session.id : keptIn;
		const inSlot = planned.filter(
			(record) => record.parentId === parentId && record.prescriptionId === prescriptionId
		);
		const times = [
			...found.swaps.filter((swap) => swap.prescriptionId === prescriptionId),
			...inSlot
		];
		const swappedInAt = laterThan(times.map(swapTime), now());
		const write = (id: string, fields: RecordWrite['fields']) =>
			store.writeMany([{ recordType: PLANNED_EXERCISE.name, id, fields }]);

		const copied = page.inProgress ? inSlot.filter(planArrived) : [];
		const before = copied.find((record) => record.exerciseId === to);
		if (before) {
			await write(before.id, { swappedInAt });
			return { ok: true };
		}
		const old = copied.find(({ id }) => id === row.id);
		const plan = old && {
			sets: old.sets,
			...rangeInSlot(copied, known, exercise.timed === true),
			sortKey: old.sortKey,
			supersetId: old.supersetId
		};
		await write(await derivedId(parentId, prescriptionId, to), {
			parentId,
			prescriptionId,
			exerciseId: to,
			...plan,
			swappedInAt
		});
		return { ok: true };
	});
}

export function swapExercise(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	swap: Swap
): Promise<CommandResult> {
	return putInPlan(store, now, place, swap, ({ archived }) =>
		archived === true ? ARCHIVED : undefined
	);
}

export async function undoSwap(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	{ prescriptionId, from, to }: Swap
): Promise<UndoResult> {
	const back = { prescriptionId, from: to, to: from };
	const undone = await putInPlan(store, now, place, back, () => undefined);
	return undone.ok || undone.problem === SAVE_FAILED ? undone : { ...undone, final: true };
}
