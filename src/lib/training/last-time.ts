import { byPlace, type PlanRow } from '#lib/programs/programs.js';
import type { ReadRecords, Shown } from '#lib/sync/store.js';
import {
	PRESCRIPTION_COPY,
	SET,
	loggedSets,
	type LiftingSession,
	type LoggedSet
} from './records.js';
import { noteOn, notesIn } from './day-notes.js';
import { readPlansOf } from './running.js';
import { readLoggedRows } from './set-boxes.js';
import { lastTrainedAt, readKeptRows } from './swapped-rows.js';
import { startedLast } from './state.js';

function sameRange(row: PlanRow, copy: Shown): boolean {
	return copy.from === row.from && copy.to === row.to;
}

interface LastTime {
	logged: (LoggedSet | undefined)[];
	note: string;
}

export async function readLastTime(
	read: ReadRecords,
	rows: readonly PlanRow[],
	finished: readonly LiftingSession[]
): Promise<LastTime[]> {
	const [allCopies, sets] = await Promise.all([read(PRESCRIPTION_COPY.name), read(SET.name)]);
	const withSet = new Set(loggedSets(sets).map((set) => set.prescriptionCopyId));
	const lastOf = async (copies: readonly Shown[]) => {
		const parents = new Set(copies.map((copy) => copy.parentId));
		const session = startedLast(finished.filter(({ id }) => parents.has(id)));
		if (!session) return undefined;
		const held = copies.filter((copy) => copy.parentId === session.id).sort(byPlace);
		if (held.length < 2) return held[0];
		const [plan] = await readPlansOf(read, [{ copyId: session.id, workoutDayId: '' }]);
		const shown = new Set(plan.map(({ id }) => id));
		return held.find((copy) => shown.has(copy.id)) ?? held[0];
	};
	const notesOf = async (sessionId: unknown) => {
		const session = finished.find(({ id }) => id === sessionId);
		if (!session) return notesIn([]);
		const earlier = finished.filter(({ startedAt }) => startedAt < session.startedAt);
		return notesIn(await readKeptRows(read, session, lastTrainedAt(session, earlier), session));
	};
	const lastTimeOf = async (row: PlanRow) => {
		const same = allCopies.filter(
			(copy) => copy.exerciseId === row.exerciseId && withSet.has(copy.id)
		);
		const latest = await lastOf(same);
		const copy = (await lastOf(same.filter((one) => sameRange(row, one)))) ?? latest;
		if (!copy || !latest) return { id: '', note: '' };
		if (copy.parentId !== latest.parentId) return { id: copy.id, note: '' };
		return { id: copy.id, note: noteOn(await notesOf(copy.parentId), row.exerciseId) };
	};
	const last = await Promise.all(rows.map(async (row) => ({ ...row, ...(await lastTimeOf(row)) })));
	return (await readLoggedRows(read, last)).map(({ logged }, at) => ({
		logged,
		note: last[at].note
	}));
}
