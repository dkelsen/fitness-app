import { refused } from '#lib/commands.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { readDayInCycle, type CycleDayPage, type DayInCycle } from './cycle-days.js';
import { PRESCRIPTION_COPY, type LoggedSet, type LoggingPlace } from './records.js';
import { readRefusal } from './running.js';
import { readLoggedRows, typedAs, type SetPlace } from './set-boxes.js';

const CANT_LOG = "This Cycle Day can't be logged.";
export const NOT_LOGGED = 'This Set is not logged any more.';
const OPEN_AGAIN = 'Close this and open the Set again.';
const LOGGED_MEANWHILE = `This Set was logged in the meantime. ${OPEN_AGAIN}`;
const CHANGED_MEANWHILE = `This Set was changed in the meantime. ${OPEN_AGAIN}`;
const CLEARED_MEANWHILE = `${NOT_LOGGED} ${OPEN_AGAIN}`;
export const CLOSED = 'This Lifting Session is not in progress any more.';
export const NO_SUCH_SET = 'This Set is not in the plan any more.';

function dayToLog({ page, redo }: DayInCycle, place: LoggingPlace): CycleDayPage | null {
	if (page.canStart || page.inProgress) return page;
	return page.canRedo && place.redoOf === page.redoOf ? { ...page, ...redo } : null;
}

export async function readDayToLog(read: ReadRecords, place: LoggingPlace) {
	const found = await readDayInCycle(read, place);
	const page = found && dayToLog(found, place);
	if (!page) return null;
	const { running, rowsToday, swaps, notes, keptIn, known } = found;
	const [copies, logged] = await Promise.all([
		read(PRESCRIPTION_COPY.name),
		readLoggedRows(read, page.exercises)
	]);
	const prescriptionOf = new Map(
		copies.map(({ id, prescriptionId }) => [id, String(prescriptionId)])
	);
	const rows = logged.map((row) => ({
		...row,
		prescriptionId: prescriptionOf.get(row.id) ?? row.id
	}));
	return { page, running, rows, rowsToday, swaps, notes, keptIn, known };
}

function whyChanged(current: LoggedSet | undefined, { shown }: SetPlace): string | undefined {
	if (!current) return shown && CLEARED_MEANWHILE;
	if (!shown) return LOGGED_MEANWHILE;
	const { weight, count } = typedAs(current);
	return weight === shown.weight && count === shown.count ? undefined : CHANGED_MEANWHILE;
}

export async function readOpenDay(read: ReadRecords, place: LoggingPlace, whyNot = CANT_LOG) {
	const found = await readDayToLog(read, place);
	if (!found) return refused(await readRefusal(read, place.cycleId, whyNot));
	return { ok: true as const, ...found };
}

export async function readShownSet(read: ReadRecords, place: LoggingPlace, set: SetPlace) {
	const { sessionId, prescriptionId, exerciseId } = set;
	const found = await readOpenDay(read, place, sessionId === undefined ? CANT_LOG : CLOSED);
	if (!found.ok) return found;
	if (sessionId !== undefined && found.running.session?.id !== sessionId) return refused(CLOSED);
	const row = found.rows.find(
		(one) => one.prescriptionId === prescriptionId && one.exerciseId === exerciseId
	);
	const current = row?.logged[set.number - 1];
	const changed = row && whyChanged(current, set);
	return changed ? refused(changed) : { ...found, row, current };
}
