import {
	STARTING_REPS,
	STARTING_SECONDS,
	type PlanRow,
	type Range
} from '#lib/programs/programs.js';
import type { ReadRecords, Shown } from '#lib/sync/store.js';
import {
	hasNumbers,
	LIFTING_SESSION,
	PLANNED_EXERCISE,
	type CycleDayPlace,
	type LiftingSession
} from './records.js';
import { sameTraining, samePlace, startedLast } from './state.js';

export const FOLLOWS_WORKOUT_DAY = '';
export const NOT_PLANNED = 'This Exercise is not in the plan any more.';

export interface Numbers {
	sets: number;
	from: number;
	to: number;
}

export function planNumbers({ sets, from, to }: Shown | Numbers): Numbers {
	return { sets: Number(sets), from: Number(from), to: Number(to) };
}

export function sameNumbers(a: Numbers, b: Numbers): boolean {
	return a.sets === b.sets && a.from === b.from && a.to === b.to;
}

export interface KeptSwap {
	prescriptionId: string;
	exerciseId: string;
	swappedInAt: number;
	chosen?: Numbers;
}

export function planArrived(record: Shown): boolean {
	return (
		typeof record.exerciseId === 'string' &&
		hasNumbers(record, 'sets', 'from', 'to') &&
		typeof record.sortKey === 'string' &&
		typeof record.supersetId === 'string'
	);
}

export function swapTime({ swappedInAt }: Pick<MaybeSwappedIn, 'swappedInAt'> | Shown): number {
	return typeof swappedInAt === 'number' ? swappedInAt : -Infinity;
}

interface MaybeSwappedIn {
	id: string;
	exerciseId?: unknown;
	swappedInAt?: unknown;
}

function isLater(a: MaybeSwappedIn, b: MaybeSwappedIn): boolean {
	if (swapTime(a) !== swapTime(b)) return swapTime(a) > swapTime(b);
	const [exerciseA, exerciseB] = [String(a.exerciseId), String(b.exerciseId)];
	return exerciseA === exerciseB ? a.id > b.id : exerciseA > exerciseB;
}

function latestByKey<T extends MaybeSwappedIn>(rows: readonly T[], keyOf: (row: T) => string): T[] {
	const latest = new Map<string, T>();
	for (const row of rows) {
		const other = latest.get(keyOf(row));
		if (!other || isLater(row, other)) latest.set(keyOf(row), row);
	}
	return [...latest.values()];
}

export function shownCopies(copied: readonly Shown[]): Shown[] {
	return latestByKey(copied, ({ id, parentId, prescriptionId }) =>
		typeof prescriptionId === 'string' ? `${String(parentId)} ${prescriptionId}` : id
	);
}

export function shownRows(rows: readonly CopiedRow[]): CopiedRow[] {
	return latestByKey(rows, ({ id }) => id);
}

export function keptParent({ cycleId, week, day }: CycleDayPlace, last?: LiftingSession): string {
	return [cycleId, week, day, ...(last ? [last.id] : [])].join(' ');
}

export function lastTrainedAt(
	place: CycleDayPlace,
	finished: readonly LiftingSession[]
): LiftingSession | undefined {
	return startedLast(finished.filter((session) => samePlace(session, place)));
}

export async function readKeptRows(
	read: ReadRecords,
	place: CycleDayPlace,
	last: LiftingSession | undefined,
	upTo?: LiftingSession
): Promise<Shown[]> {
	const [planned, sessions] = await Promise.all([
		read(PLANNED_EXERCISE.name),
		read(LIFTING_SESSION.name)
	]);
	const sinceLast = sessions.filter(
		({ id, cycleId, week, day, startedAt }) =>
			cycleId === place.cycleId &&
			week === place.week &&
			day === place.day &&
			Number(startedAt) > (last?.startedAt ?? -Infinity) &&
			(!upTo || id === upTo.id || sameTraining(upTo, { startedAt: Number(startedAt) }))
	);
	const parents = new Set<unknown>([keptParent(place, last), ...sinceLast.map(({ id }) => id)]);
	return planned.filter((record) => parents.has(record.parentId));
}

export function swapsIn(kept: readonly Shown[], keptIn: string): KeptSwap[] {
	return kept
		.filter((record) => hasNumbers(record, 'swappedInAt'))
		.map((record) => ({
			prescriptionId: String(record.prescriptionId),
			exerciseId: String(record.exerciseId),
			swappedInAt: Number(record.swappedInAt),
			...(record.parentId === keptIn && hasNumbers(record, 'sets', 'from', 'to')
				? { chosen: planNumbers(record) }
				: {})
		}))
		.sort((a, b) => a.swappedInAt - b.swappedInAt || Number(!!a.chosen) - Number(!!b.chosen));
}

export function startingRange(timed: boolean): Range {
	return { ...(timed ? STARTING_SECONDS : STARTING_REPS), timed };
}

export function planFor(row: PlanRow, exercise: Shown): PlanRow {
	const timed = exercise.timed === true;
	return {
		...row,
		...(timed === row.timed ? {} : startingRange(timed)),
		exerciseId: exercise.id,
		exercise: String(exercise.name),
		exerciseArchived: exercise.archived === true
	};
}

export interface CopiedRow extends PlanRow {
	swappedInAt?: number;
	chosen?: boolean;
}

function rowsOfPrescription(
	row: PlanRow,
	swaps: readonly KeptSwap[],
	exercises: ReadonlyMap<string, Shown>
): CopiedRow[] {
	const own = swaps.filter(({ prescriptionId }) => prescriptionId === row.id);
	const follows = own.findLast(({ exerciseId }) => exerciseId === FOLLOWS_WORKOUT_DAY)?.swappedInAt;
	const latest = new Map(
		own
			.filter(({ swappedInAt }) => follows === undefined || swappedInAt > follows)
			.map((swap) => [swap.exerciseId, swap])
	);
	const visited = [...latest.values()].flatMap(
		({ exerciseId, swappedInAt, chosen }): CopiedRow[] => {
			const exercise = exercises.get(exerciseId);
			if (!exercise) return [];
			const planned = { ...planFor(row, exercise), swappedInAt };
			return [chosen ? { ...planned, ...chosen, chosen: true } : planned];
		}
	);
	return latest.has(row.exerciseId) ? visited : [{ ...row, swappedInAt: follows }, ...visited];
}

export function rowsWithSwaps(
	plan: readonly PlanRow[],
	swaps: readonly KeptSwap[],
	exercises: readonly Shown[]
): CopiedRow[] {
	const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
	const rows = plan.flatMap((row) => rowsOfPrescription(row, swaps, byId));
	const shown = shownRows(rows);
	const unswapped = new Set(
		shown.filter((row, at) => row.exerciseId === plan[at].exerciseId).map((row) => row.exerciseId)
	);
	const doubled = shown.find(
		(row, at) => row.exerciseId !== plan[at].exerciseId && unswapped.has(row.exerciseId)
	);
	if (!doubled) return rows;
	return rowsWithSwaps(
		plan,
		swaps.filter(({ prescriptionId }) => prescriptionId !== doubled.id),
		exercises
	);
}
