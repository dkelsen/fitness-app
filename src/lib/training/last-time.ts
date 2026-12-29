import { byPlace, type PlanRow } from '#lib/programs/programs.js';
import type { ReadRecords, Shown } from '#lib/sync/store.js';
import {
	PLANNED_EXERCISE,
	SET,
	setArrived,
	type LiftingSession,
	type LoggedSet
} from './records.js';
import { noteOn, notesIn } from './day-notes.js';
import { readLoggedRows } from './set-boxes.js';
import { startedLast } from './state.js';

function sameRange(row: PlanRow, copy: Shown): boolean {
	return copy.from === row.from && copy.to === row.to;
}

export interface LastTime {
	logged: (LoggedSet | undefined)[];
	note: string;
}

export async function readLastTime(
	read: ReadRecords,
	rows: readonly PlanRow[],
	finished: readonly LiftingSession[]
): Promise<LastTime[]> {
	const [planned, sets] = await Promise.all([read(PLANNED_EXERCISE.name), read(SET.name)]);
	const withSet = new Set(sets.filter(setArrived).map((set) => set.plannedExerciseId));
	const lastOf = (copies: readonly Shown[]) => {
		const parents = new Set(copies.map((copy) => copy.parentId));
		const session = startedLast(finished.filter(({ id }) => parents.has(id)));
		return copies.filter((copy) => copy.parentId === session?.id).sort(byPlace)[0];
	};
	const lastTimeOf = (row: PlanRow) => {
		const same = planned.filter(
			(copy) => copy.exerciseId === row.exerciseId && withSet.has(copy.id)
		);
		const latest = lastOf(same);
		const copy = lastOf(same.filter((one) => sameRange(row, one))) ?? latest;
		if (!copy || copy.parentId !== latest.parentId) return { id: copy?.id ?? '', note: '' };
		const notes = notesIn(planned.filter(({ parentId }) => parentId === copy.parentId));
		return { id: copy.id, note: noteOn(notes, row.exerciseId) };
	};
	const last = rows.map((row) => ({ ...row, ...lastTimeOf(row) }));
	return (await readLoggedRows(read, last)).map(({ logged }, at) => ({
		logged,
		note: last[at].note
	}));
}
