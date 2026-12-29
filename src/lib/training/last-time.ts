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
import { readJoined } from './joined.js';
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
	const { trainingOf, rowKeyOf, without } = await readJoined(read);
	const lastOf = async (copies: readonly Shown[]) => {
		const parents = new Set(copies.map((copy) => copy.parentId));
		const session = startedLast(finished.filter(({ id }) => parents.has(id)));
		if (!session) return undefined;
		const isJoined = (copy: Shown) => Number(copy.parentId !== session.id);
		const training = trainingOf({ id: session.id, parentId: session.id });
		const held = copies
			.filter((copy) => trainingOf(copy) === training)
			.sort((a, b) => isJoined(a) - isJoined(b) || byPlace(a, b));
		if (held.length < 2) return held[0];
		const [plan] = await readPlansOf(read, [{ copyId: trainingOf(held[0]), workoutDayId: '' }]);
		const shown = new Set(plan.map(rowKeyOf));
		return held.find((copy) => shown.has(rowKeyOf(copy))) ?? held[0];
	};
	const notesOf = async (sessionId: string) => {
		const session = finished.find(({ id }) => id === sessionId);
		if (!session) return notesIn([]);
		const earlier = without(finished, session).filter(
			({ startedAt }) => startedAt < session.startedAt
		);
		return notesIn(await readKeptRows(read, session, lastTrainedAt(session, earlier), session));
	};
	const lastTimeOf = async (row: PlanRow) => {
		const same = allCopies.filter(
			(copy) => copy.exerciseId === row.exerciseId && withSet.has(copy.id)
		);
		const latest = await lastOf(same);
		const copy = (await lastOf(same.filter((one) => sameRange(row, one)))) ?? latest;
		if (!copy || !latest) return { id: '', note: '' };
		if (trainingOf(copy) !== trainingOf(latest)) return { id: copy.id, note: '' };
		return { id: copy.id, note: noteOn(await notesOf(trainingOf(copy)), row.exerciseId) };
	};
	const last = await Promise.all(rows.map(async (row) => ({ ...row, ...(await lastTimeOf(row)) })));
	return (await readLoggedRows(read, last)).map(({ logged }, at) => ({
		logged,
		note: last[at].note
	}));
}
