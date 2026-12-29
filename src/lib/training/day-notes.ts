import type { Shown } from '#lib/sync/store.js';
import { hasNumbers } from './records.js';

export interface DayNote {
	note: string;
	notedAt: number;
}

export type DayNotes = ReadonlyMap<string, DayNote>;

function isLater(a: DayNote, b: DayNote): boolean {
	return a.notedAt === b.notedAt ? a.note > b.note : a.notedAt > b.notedAt;
}

export function notesIn(rows: readonly Shown[]): DayNotes {
	const latest = new Map<string, DayNote>();
	for (const row of rows) {
		const { exerciseId, sessionNote } = row;
		if (typeof exerciseId !== 'string' || typeof sessionNote !== 'string') continue;
		if (!hasNumbers(row, 'notedAt')) continue;
		const written = { note: sessionNote, notedAt: Number(row.notedAt) };
		const other = latest.get(exerciseId);
		if (!other || isLater(written, other)) latest.set(exerciseId, written);
	}
	return latest;
}

export function noteOn(notes: DayNotes, exerciseId: string): string {
	return notes.get(exerciseId)?.note ?? '';
}

export function noteFields({ note, notedAt }: DayNote) {
	return { sessionNote: note, notedAt };
}
