import type { Shown } from '#lib/sync/store.js';
import { hasNumbers } from './records.js';
import { latestByKey } from './state.js';

interface DayNote {
	note: string;
	notedAt: number;
}

export type DayNotes = ReadonlyMap<string, DayNote>;

function isLater(a: DayNote, b: DayNote): boolean {
	return a.notedAt === b.notedAt ? a.note > b.note : a.notedAt > b.notedAt;
}

function noteArrived(row: Shown): boolean {
	return (
		typeof row.exerciseId === 'string' &&
		typeof row.sessionNote === 'string' &&
		hasNumbers(row, 'notedAt')
	);
}

export function notesIn(rows: readonly Shown[]): DayNotes {
	const written = rows.filter(noteArrived).map((row) => ({
		exerciseId: String(row.exerciseId),
		note: String(row.sessionNote),
		notedAt: Number(row.notedAt)
	}));
	return latestByKey(written, ({ exerciseId }) => exerciseId, isLater);
}

export function noteOn(notes: DayNotes, exerciseId: string): string {
	return notes.get(exerciseId)?.note ?? '';
}

export function noteFields({ note, notedAt }: DayNote) {
	return { sessionNote: note, notedAt };
}
