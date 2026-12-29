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
import { samePlace, startedLast } from './state.js';

export interface KeptSwap {
	prescriptionId: string;
	exerciseId: string;
	swappedInAt: number;
}

export function planArrived(record: Shown): boolean {
	return (
		typeof record.exerciseId === 'string' &&
		hasNumbers(record, 'sets', 'from', 'to') &&
		typeof record.sortKey === 'string' &&
		typeof record.supersetId === 'string'
	);
}

export function swapTime({ swappedInAt }: Shown | CopiedRow): number {
	return typeof swappedInAt === 'number' ? swappedInAt : -Infinity;
}

const slotOf = ({ id, parentId, prescriptionId }: Shown) =>
	typeof prescriptionId === 'string' ? `${String(parentId)} ${prescriptionId}` : id;

export function shownInSlots(copied: readonly Shown[]): Shown[] {
	const shown = new Map<string, Shown>();
	for (const record of copied) {
		const other = shown.get(slotOf(record));
		const later = other ? swapTime(record) - swapTime(other) || (record.id < other.id ? 1 : -1) : 1;
		if (!other || later > 0) shown.set(slotOf(record), record);
	}
	return [...shown.values()];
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

export async function readKeptSwaps(
	read: ReadRecords,
	place: CycleDayPlace,
	last: LiftingSession | undefined
): Promise<KeptSwap[]> {
	const [planned, sessions] = await Promise.all([
		read(PLANNED_EXERCISE.name),
		read(LIFTING_SESSION.name)
	]);
	const emptied = sessions.filter(
		({ cycleId, week, day, startedAt }) =>
			cycleId === place.cycleId &&
			week === place.week &&
			day === place.day &&
			Number(startedAt) > (last?.startedAt ?? -Infinity)
	);
	const parents = new Set<unknown>([keptParent(place, last), ...emptied.map(({ id }) => id)]);
	return planned
		.filter((record) => parents.has(record.parentId) && hasNumbers(record, 'swappedInAt'))
		.map((record) => ({
			prescriptionId: String(record.prescriptionId),
			exerciseId: String(record.exerciseId),
			swappedInAt: Number(record.swappedInAt)
		}))
		.sort((a, b) => a.swappedInAt - b.swappedInAt || (a.exerciseId < b.exerciseId ? -1 : 1));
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
}

export function rowsInSlots(
	plan: readonly PlanRow[],
	swaps: readonly KeptSwap[],
	exercises: readonly Shown[]
): CopiedRow[] {
	const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
	return plan.flatMap((row) => {
		const own = swaps.filter(
			({ prescriptionId, exerciseId }) => prescriptionId === row.id && byId.has(exerciseId)
		);
		const times = new Map(own.map(({ exerciseId, swappedInAt }) => [exerciseId, swappedInAt]));
		const visited = [...times].map(([exerciseId, swappedInAt]) => ({
			...planFor(row, byId.get(exerciseId)!),
			swappedInAt
		}));
		return times.has(row.exerciseId) ? visited : [row, ...visited];
	});
}

export function shownRows(rows: readonly CopiedRow[]): PlanRow[] {
	const shown = new Map<string, CopiedRow>();
	for (const row of rows) {
		const other = shown.get(row.id);
		if (!other || swapTime(row) >= swapTime(other)) shown.set(row.id, row);
	}
	return [...shown.values()];
}
