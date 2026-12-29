import { noteOf } from '#lib/exercises/exercises.js';
import { rangeOf } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { noteOn } from './day-notes.js';
import { readJoined } from './joined.js';
import { readLastTime } from './last-time.js';
import { readDayToLog } from './open-day.js';
import type { LoggingPlace } from './records.js';
import { loggingBoxesOf, type LoggingBox } from './set-boxes.js';

export interface LoggingExercise {
	id: string;
	label: string;
	exerciseId: string;
	exercise: string;
	exerciseArchived: boolean;
	exerciseNote: string;
	sessionNote: string;
	lastNote: string;
	timed: boolean;
	supersetId: string;
	range: string;
	boxes: LoggingBox[];
}

export interface LoggingPage {
	week: number;
	day: number;
	name: string;
	inProgress: boolean;
	sessionId: string | undefined;
	missing: number;
	exercises: LoggingExercise[];
}

export async function readLogging(
	read: ReadRecords,
	place: LoggingPlace
): Promise<LoggingPage | null> {
	const found = await readDayToLog(read, place);
	if (!found) return null;
	const { week, day, name, inProgress } = found.page;
	const known = new Map(found.known.map((record) => [record.id, record]));
	const sessionId = inProgress ? found.running.session?.id : undefined;
	const { without } = await readJoined(read);
	const before = without(found.running.finished, inProgress ? found.running.session : undefined);
	const lastTime = await readLastTime(read, found.rows, before);
	const exercises = found.rows.map((row, at) => ({
		id: row.prescriptionId,
		label: row.label,
		exerciseId: row.exerciseId,
		exercise: row.exercise,
		exerciseArchived: row.exerciseArchived === true,
		exerciseNote: noteOf(known.get(row.exerciseId)),
		sessionNote: noteOn(found.notes, row.exerciseId),
		lastNote: lastTime[at].note,
		timed: row.timed,
		supersetId: row.supersetId,
		range: rangeOf(row),
		boxes: loggingBoxesOf(row, lastTime[at].logged, sessionId)
	}));
	const missing = exercises.flatMap((one) => one.boxes).filter((box) => !box.logged).length;
	return { week, day, name, inProgress, sessionId, missing, exercises };
}
