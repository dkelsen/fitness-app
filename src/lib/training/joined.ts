import type { ReadRecords, Shown } from '#lib/sync/store.js';
import { hasNumbers, PRESCRIPTION_COPY, readLogged, type LiftingSession } from './records.js';
import { emptiedAfter, joinedInto } from './state.js';

async function join(read: ReadRecords) {
	const [{ copies, sessions, emptied }, all] = await Promise.all([
		readLogged(read),
		read(PRESCRIPTION_COPY.name)
	]);
	const joined = joinedInto(sessions);
	const emptiedInto = emptiedAfter(sessions, emptied);
	const trainingOf = ({ parentId }: Shown) => {
		const id = String(parentId);
		return joined.get(id) ?? emptiedInto.get(id) ?? id;
	};
	const addedTo = (sessionId: string) =>
		copies.filter((record) => joined.get(String(record.parentId)) === sessionId);
	const swappedLater = all.filter(
		(record) => emptiedInto.has(String(record.parentId)) && hasNumbers(record, 'swappedInAt')
	);
	const swappedAfter = (sessionId: string) =>
		swappedLater.filter((record) => trainingOf(record) === sessionId);
	const rowKeyOf = (record: Shown) =>
		[trainingOf(record), record.prescriptionId ?? record.id, record.exerciseId].join(' ');
	const without = (all: readonly LiftingSession[], shown: LiftingSession | undefined) =>
		shown ? all.filter(({ id }) => joined.get(id) !== shown.id) : [...all];
	return { copies, rowKeyOf, addedTo, swappedAfter, trainingOf, without };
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
	const [all, { copies, rowKeyOf }] = await Promise.all([
		read(PRESCRIPTION_COPY.name),
		readJoined(read)
	]);
	const ids = new Set(rowIds);
	const rowByKey = new Map(all.filter(({ id }) => ids.has(id)).map((row) => [rowKeyOf(row), row]));
	const rowOf = new Map(rowIds.map((id) => [id, id]));
	for (const record of copies) {
		const row = rowByKey.get(rowKeyOf(record));
		if (row && row.parentId !== record.parentId) rowOf.set(record.id, row.id);
	}
	return rowOf;
}
