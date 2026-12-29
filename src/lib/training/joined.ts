import type { ReadRecords, Shown } from '#lib/sync/store.js';
import { PLANNED_EXERCISE, readLogged } from './records.js';
import { joinedInto } from './state.js';

export async function readJoined(read: ReadRecords) {
	const { planned, sessions } = await readLogged(read);
	const joined = joinedInto(sessions);
	const trainingOf = ({ parentId }: Shown) => joined.get(String(parentId)) ?? String(parentId);
	const addedTo = (sessionId: string) =>
		planned.filter((record) => joined.get(String(record.parentId)) === sessionId);
	return { planned, trainingOf, addedTo };
}

export async function readRowOf(
	read: ReadRecords,
	rowIds: readonly string[]
): Promise<Map<string, string>> {
	const [all, { planned, trainingOf }] = await Promise.all([
		read(PLANNED_EXERCISE.name),
		readJoined(read)
	]);
	const ids = new Set(rowIds);
	const slotOf = (record: Shown) =>
		[trainingOf(record), record.prescriptionId ?? record.id, record.exerciseId].join(' ');
	const inSlot = new Map(all.filter(({ id }) => ids.has(id)).map((row) => [slotOf(row), row]));
	const rowOf = new Map(rowIds.map((id) => [id, id]));
	for (const record of planned) {
		const row = inSlot.get(slotOf(record));
		if (row && row.parentId !== record.parentId) rowOf.set(record.id, row.id);
	}
	return rowOf;
}
