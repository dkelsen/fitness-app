import type { PlanRow } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { loggedSet, SET, setArrived, type LoggedSet } from './records.js';
import { setText, type TypedSet } from './set-values.js';
import { setKey, shownSets } from './state.js';

export interface SetBox {
	number: number;
	logged: TypedSet | undefined;
	last?: string;
	text: string;
}

export interface SetPlace {
	sessionId: string | undefined;
	shown: TypedSet | undefined;
	prescriptionId: string;
	exerciseId: string;
	number: number;
}

export interface LoggingBox extends SetBox {
	place: SetPlace;
	start: TypedSet;
	weightKnown: boolean;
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

export function typedAs({ weight, count }: LoggedSet): TypedSet {
	return { weight: String(weight ?? ''), count: String(count) };
}

function boxOf(number: number, set: LoggedSet | undefined, timed: boolean): SetBox {
	if (!set) return { number, logged: undefined, text: '–' };
	return { number, logged: typedAs(set), text: setText(set, timed) };
}

export function boxesOf({ logged, timed }: LoggedRow): SetBox[] {
	return logged.map((set, at) => boxOf(at + 1, set, timed));
}

export function loggingBoxesOf(
	row: LoggedRow & { prescriptionId: string },
	lastTime: readonly (LoggedSet | undefined)[],
	sessionId: string | undefined
): LoggingBox[] {
	return boxesOf(row).map((box, at) => {
		const before = lastTime[at];
		const last = before && setText(before, row.timed);
		const source = row.logged.slice(0, at + 1).findLast((set) => set) ?? before;
		return {
			...box,
			place: {
				sessionId,
				shown: box.logged,
				prescriptionId: row.prescriptionId,
				exerciseId: row.exerciseId,
				number: box.number
			},
			last,
			text: box.logged ? box.text : (last ?? box.text),
			start: box.logged ?? { weight: String(source?.weight ?? ''), count: '' },
			weightKnown: source !== undefined
		};
	});
}

export function boxName({ number, logged, last, text }: SetBox): string {
	if (logged) return `Set ${number}, ${text}`;
	return `Set ${number}, not logged${last ? `, last time ${last}` : ''}`;
}
