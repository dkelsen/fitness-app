import type { PlanRow } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { loggedSet, SET, setArrived, type LoggedSet } from './records.js';
import { setText } from './set-values.js';
import { setKey, shownSets } from './state.js';

export interface SetBox {
	number: number;
	logged: { weight: string; count: string } | undefined;
	text: string;
}

export type LoggedRow = PlanRow & { logged: (LoggedSet | undefined)[] };

export async function readLoggedRows(
	read: ReadRecords,
	rows: readonly PlanRow[]
): Promise<LoggedRow[]> {
	const planned = new Set(rows.map((row) => row.id));
	const sets = (await read(SET.name)).filter(
		(record) => planned.has(String(record.plannedExerciseId)) && setArrived(record)
	);
	const shown = shownSets(sets.map(loggedSet));
	return rows.map((row) => ({
		...row,
		logged: Array.from({ length: row.sets }, (_, at) => shown.get(setKey(row.id, at + 1)))
	}));
}

function boxOf(number: number, set: LoggedSet | undefined, timed: boolean): SetBox {
	if (!set) return { number, logged: undefined, text: '–' };
	const typed = { weight: String(set.weight ?? ''), count: String(set.count) };
	return { number, logged: typed, text: setText(set, timed) };
}

export function boxesOf({ logged, timed }: LoggedRow): SetBox[] {
	return logged.map((set, at) => boxOf(at + 1, set, timed));
}
