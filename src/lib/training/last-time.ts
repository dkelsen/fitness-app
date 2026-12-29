import { byPlace, type PlanRow } from '#lib/programs/programs.js';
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
	const withSet = new Set(sets.filter(setArrived).map((set) => set.plannedExerciseId));
	const lastOf = (copies: readonly Shown[]) => {
		const parents = new Set(copies.map((copy) => copy.parentId));
		const session = startedLast(finished.filter(({ id }) => parents.has(id)));
		return copies.filter((copy) => copy.parentId === session?.id).sort(byPlace)[0];
	};
	const lastCopyOf = (row: PlanRow): Shown | undefined => {
		const same = planned.filter(
			(copy) => copy.exerciseId === row.exerciseId && withSet.has(copy.id)
		);
		return lastOf(same.filter((copy) => sameRange(row, copy))) ?? lastOf(same);
	};
	const last = rows.map((row) => ({ ...row, id: lastCopyOf(row)?.id ?? '' }));
	return (await readLoggedRows(read, last)).map((row) => row.logged);
}
