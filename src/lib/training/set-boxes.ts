import type { PlanRow } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { readRowOf } from './joined.js';
import { loggedSets, SET, type LoggedSet } from './records.js';
import { setText, setParts, type SetParts, type TypedSet } from './set-values.js';
import { setKey, shownSets } from './state.js';

export interface SetBox {
	number: number;
	logged: TypedSet | undefined;
	last?: string;
	text: string;
	parts?: SetParts;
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

type LoggedRow = PlanRow & { logged: (LoggedSet | undefined)[] };

export async function readLoggedRows(
	read: ReadRecords,
	rows: readonly PlanRow[]
): Promise<LoggedRow[]> {
	const [rowOf, sets] = await Promise.all([
		readRowOf(
			read,
			rows.map((row) => row.id)
		),
		read(SET.name)
	]);
	const shown = shownSets(
		loggedSets(sets).flatMap((set) => {
			const rowId = rowOf.get(set.prescriptionCopyId);
			if (!rowId) return [];
			return [{ ...set, prescriptionCopyId: rowId, joined: rowId !== set.prescriptionCopyId }];
		})
	);
	const highest = new Map<string, number>();
	for (const { prescriptionCopyId: rowId, number } of shown.values()) {
		highest.set(rowId, Math.max(number, highest.get(rowId) ?? 0));
	}
	return rows.map((row) => ({
		...row,
		logged: Array.from({ length: Math.max(row.sets, highest.get(row.id) ?? 0) }, (_, at) =>
			shown.get(setKey(row.id, at + 1))
		)
	}));
}

export function typedAs({ weight, count }: LoggedSet): TypedSet {
	return { weight: String(weight ?? ''), count: String(count) };
}

function boxOf(number: number, set: LoggedSet | undefined, timed: boolean): SetBox {
	if (!set) return { number, logged: undefined, text: '–' };
	return {
		number,
		logged: typedAs(set),
		text: setText(set, timed),
		parts: setParts(set, timed)
	};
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
			parts: box.parts ?? (before && setParts(before, row.timed)),
			start: box.logged ?? { weight: String(source?.weight ?? ''), count: '' },
			weightKnown: source !== undefined
		};
	});
}

export function boxName({ number, logged, last, text }: SetBox): string {
	if (logged) return `Set ${number}, ${text}`;
	return `Set ${number}, not logged${last ? `, last time ${last}` : ''}`;
}
