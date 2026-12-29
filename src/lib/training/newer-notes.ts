import type { ReadRecords, RecordWrite, Shown } from '#lib/sync/store.js';
import { noteFields, notesIn } from './day-notes.js';
import {
	LIFTING_SESSION,
	liftingSessions,
	PLANNED_EXERCISE,
	readLogged,
	readPlannedIn
} from './records.js';
import { lastTrainedAt, readKeptRows } from './slots.js';

const notedAt = (row: Shown) => Number(row.notedAt ?? -Infinity);

export async function readNewerNotes(
	read: ReadRecords,
	plannedExerciseId: string
): Promise<RecordWrite[]> {
	const [planned, sessions, logged] = await Promise.all([
		read(PLANNED_EXERCISE.name),
		read(LIFTING_SESSION.name).then(liftingSessions),
		readLogged(read)
	]);
	const parentId = planned.find(({ id }) => id === plannedExerciseId)?.parentId;
	const own = sessions.find(({ id }) => id === parentId);
	if (!own) return [];
	const earlier = logged.sessions.filter(({ startedAt }) => startedAt < own.startedAt);
	const notes = notesIn(await readKeptRows(read, own, lastTrainedAt(own, earlier)));
	return (await readPlannedIn(read, new Set([own.id]))).flatMap((row) => {
		const newest = notes.get(String(row.exerciseId));
		if (!newest || newest.notedAt <= notedAt(row)) return [];
		return [{ recordType: PLANNED_EXERCISE.name, id: row.id, fields: noteFields(newest) }];
	});
}
