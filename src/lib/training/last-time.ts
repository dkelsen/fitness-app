import type { PlanRow } from '#lib/programs/programs.js';
import type { ReadRecords, Shown } from '#lib/sync/store.js';
import {
	PLANNED_EXERCISE,
	SET,
	setArrived,
	type LiftingSession,
	type LoggedSet
} from './records.js';
import { readLoggedRows } from './set-boxes.js';
import { startedLast } from './state.js';

function sameRange(row: PlanRow, copy: Shown): boolean {
	return copy.from === row.from && copy.to === row.to;
}

export async function readLastTime(
	read: ReadRecords,
	rows: readonly PlanRow[],
	finished: readonly LiftingSession[]
): Promise<(LoggedSet | undefined)[][]> {
	const [planned, sets] = await Promise.all([read(PLANNED_EXERCISE.name), read(SET.name)]);
	const starts = new Map(finished.map(({ id, startedAt }) => [id, startedAt]));
	const withSet = new Set(sets.filter(setArrived).map((set) => set.plannedExerciseId));
	const copies = planned.flatMap((copy) => {
		const startedAt = starts.get(String(copy.parentId));
		return startedAt !== undefined && withSet.has(copy.id) ? [{ ...copy, startedAt }] : [];
	});
	const lastCopyOf = (row: PlanRow) => {
		const same = copies.filter((copy: Shown) => copy.exerciseId === row.exerciseId);
		return startedLast(same.filter((copy) => sameRange(row, copy))) ?? startedLast(same);
	};
	const last = rows.map((row) => ({ ...row, id: lastCopyOf(row)?.id ?? '' }));
	return (await readLoggedRows(read, last)).map((row) => row.logged);
}
