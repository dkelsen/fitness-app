import { refused, type Refused } from '#lib/commands.js';
import { alreadyInProblem, PRESCRIPTION, type PlanRow } from '#lib/programs/programs.js';
import type { ReadRecords, Shown } from '#lib/sync/store.js';
import { readJoined } from './joined.js';
import { readOpenDay } from './open-day.js';
import { PRESCRIPTION_COPY, SET, type LoggingPlace } from './records.js';
import {
	NOT_PLANNED,
	planArrived,
	planNumbers,
	startingRange,
	swapsIn,
	swapTime,
	type CopiedRow,
	type KeptSwap,
	type Numbers
} from './swapped-rows.js';

export const NO_SUCH_EXERCISE = 'This Exercise is not in the Exercise library any more.';

export interface Swap {
	prescriptionId: string;
	from: string;
	to: string;
}

type InPlace = (Shown | PlanRow) & Pick<CopiedRow, 'swappedInAt'>;

function rangeFor(planned: readonly InPlace[], known: readonly Shown[], timed: boolean) {
	const isTimed = (id: unknown) => known.find((exercise) => exercise.id === id)?.timed === true;
	const { from, to } =
		planned.find((record) => isTimed(record.exerciseId) === timed) ?? startingRange(timed);
	return { from: Number(from), to: Number(to) };
}

interface PlanSources {
	row: PlanRow;
	current: InPlace;
	earlier: InPlace | undefined;
	hasSet: boolean;
	range: Pick<Numbers, 'from' | 'to'>;
	chosenSwaps: readonly KeptSwap[];
}

function plansOf({ row, current, earlier, hasSet, range, chosenSwaps }: PlanSources) {
	const isChosen = ({ exerciseId, swappedInAt }: InPlace) =>
		chosenSwaps.some((swap) => swap.exerciseId === exerciseId && swap.swappedInAt === swappedInAt);
	const fromToday = { sets: row.sets, ...range };
	const back = earlier ? planNumbers(earlier) : fromToday;
	const backChosen = isChosen(earlier ?? current);
	return {
		back,
		backChosen,
		start: hasSet ? back : fromToday,
		startChosen: hasSet ? backChosen : isChosen(current),
		chosen: isChosen(current) ? planNumbers(row) : undefined
	};
}

export async function readSwapFacts(
	read: ReadRecords,
	place: LoggingPlace,
	{ prescriptionId, from, to }: Swap
) {
	const [found, allCopies, prescriptions, sets, { trainingOf, rowKeyOf }] = await Promise.all([
		readOpenDay(read, place),
		read(PRESCRIPTION_COPY.name),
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

	const ofPrescription = (one: Shown | KeptSwap) => one.prescriptionId === prescriptionId;
	const parentId = page.inProgress && running.session ? running.session.id : keptIn;
	const inTraining = allCopies.filter(
		(record) => trainingOf(record) === parentId && ofPrescription(record)
	);
	const times = [...found.swaps.filter(ofPrescription), ...inTraining].map(swapTime);
	const prescription = prescriptions.find(
		(record) => record.id === prescriptionId && planArrived(record)
	);
	const timed = exercise.timed === true;

	const withSet = new Set(sets.map((set) => set.prescriptionCopyId));
	const copies = page.inProgress ? inTraining.filter(planArrived) : [];
	const swappedOut = copies.find(({ id }) => id === row.id);
	const sameExercise = copies.filter((record) => record.exerciseId === to);
	const earlierInSession = sameExercise.find((record) => record.parentId === parentId);
	const earlierWithSet = sameExercise.find((record) => withSet.has(record.id));
	const today = page.inProgress ? [] : found.rowsToday.filter(({ id }) => id === prescriptionId);

	const inWorkoutDay = prescription ?? copies.find((record) => swapTime(record) === -Infinity);
	const plans = plansOf({
		row,
		current: swappedOut ?? today.find((one) => one.exerciseId === from) ?? row,
		earlier: earlierInSession ?? earlierWithSet ?? today.find((one) => one.exerciseId === to),
		hasSet: earlierWithSet !== undefined,
		range: rangeFor([row, ...(inWorkoutDay ? [inWorkoutDay] : [])], known, timed),
		chosenSwaps: swapsIn(allCopies.filter(ofPrescription), keptIn).filter((swap) => swap.chosen)
	});
	return {
		ok: true,
		name: page.name,
		row,
		exercise,
		timed,
		known,
		prescriptionId,
		prescription,
		parentId,
		keptIn,
		times,
		swappedOut,
		earlierInSession,
		earlierWithSet,
		...plans,
		hasSets: (id: string) => {
			const rowKeys = allCopies.filter((record) => record.id === id).map(rowKeyOf);
			return allCopies.some(
				(record) => withSet.has(record.id) && rowKeys.includes(rowKeyOf(record))
			);
		}
	} as const;
}

export type SwapFacts = Exclude<Awaited<ReturnType<typeof readSwapFacts>>, Refused>;
