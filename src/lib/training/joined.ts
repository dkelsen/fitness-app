import type { ReadRecords, Shown } from '#lib/sync/store.js';
import {
	loggedSet,
	PLANNED_EXERCISE,
	readLogged,
	setArrived,
	type LiftingSession
} from './records.js';
import { joinedInto } from './state.js';

async function join(read: ReadRecords) {
	const { sets, planned, sessions } = await readLogged(read);
	const joined = joinedInto(sessions);
	const trainingOf = ({ parentId }: Shown) => joined.get(String(parentId)) ?? String(parentId);
	const addedTo = (sessionId: string) =>
		planned.filter((record) => joined.get(String(record.parentId)) === sessionId);
	const slotOf = (record: Shown) =>
		[trainingOf(record), record.prescriptionId ?? record.id, record.exerciseId].join(' ');
	const slots = new Map(planned.map((record) => [record.id, slotOf(record)]));
	const highest = new Map<string, number>();
	for (const { plannedExerciseId, number } of sets.filter(setArrived).map(loggedSet)) {
		const slot = slots.get(plannedExerciseId);
		if (slot) highest.set(slot, Math.max(number, highest.get(slot) ?? 0));
	}
	const withEachSet = (row: Shown): Shown => ({
		...row,
		sets: Math.max(Number(row.sets), highest.get(slotOf(row)) ?? 0)
	});
	const without = (all: readonly LiftingSession[], shown: LiftingSession | undefined) =>
		shown ? all.filter(({ id }) => joined.get(id) !== shown.id) : [...all];
	return { planned, slotOf, addedTo, trainingOf, withEachSet, without };
}

const joinedIn = new WeakMap<ReadRecords, ReturnType<typeof join>>();

export function readJoined(read: ReadRecords): ReturnType<typeof join> {
	const known = joinedIn.get(read) ?? join(read);
	joinedIn.set(read, known);
	return known;
}

export async function readRowOf(
	read: ReadRecords,
	rowIds: readonly string[]
): Promise<Map<string, string>> {
	const [all, { planned, slotOf }] = await Promise.all([
		read(PLANNED_EXERCISE.name),
		readJoined(read)
	]);
	const ids = new Set(rowIds);
	const inSlot = new Map(all.filter(({ id }) => ids.has(id)).map((row) => [slotOf(row), row]));
	const rowOf = new Map(rowIds.map((id) => [id, id]));
	for (const record of planned) {
		const row = inSlot.get(slotOf(record));
		if (row && row.parentId !== record.parentId) rowOf.set(record.id, row.id);
	}
	return rowOf;
}
