import { EXERCISE } from '#lib/exercises/exercises.js';
import { PROGRAM } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { loggedSets, readLogged, type LiftingSession, type LoggedSet } from './records.js';
import { readSessions } from './running.js';
import { resultsOf } from './state.js';

export interface ProgressRow {
	exerciseId: string;
	name: string;
	archived: boolean;
	lastDay: string;
	since: string;
}

export interface Today {
	now: number;
	timeZone: string;
}

const DAY_MS = 24 * 3_600_000;

function dayIn(timeZone: string): (time: number) => string {
	const format = new Intl.DateTimeFormat('en-CA', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	});
	return (time) => format.format(time);
}

function sinceText(days: number): string {
	if (days <= 0) return 'Today';
	if (days === 1) return 'Yesterday';
	if (days < 14) return `${days} days ago`;
	if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
	return `${Math.floor(days / 30)} months ago`;
}

function finishTime(session: LiftingSession, sets: readonly LoggedSet[]): number {
	return session.finishedAt ?? Math.max(...sets.map((set) => set.savedAt));
}

async function readLastTrained(read: ReadRecords): Promise<Map<string, number>> {
	const [{ finished }, { sets, copies }] = await Promise.all([
		read(PROGRAM.name).then((programs) => readSessions(read, programs)),
		readLogged(read)
	]);
	const copyOf = new Map(copies.map((copy) => [copy.id, copy]));
	const logged = loggedSets(sets);
	const last = new Map<string, number>();
	for (const session of resultsOf(finished)) {
		const own = logged.filter((set) => copyOf.get(set.prescriptionCopyId)?.parentId === session.id);
		if (!own.length) continue;
		const time = finishTime(session, own);
		for (const set of own) {
			const exerciseId = String(copyOf.get(set.prescriptionCopyId)?.exerciseId);
			last.set(exerciseId, Math.max(time, last.get(exerciseId) ?? time));
		}
	}
	return last;
}

export async function readProgress(
	read: ReadRecords,
	{ now, timeZone }: Today
): Promise<ProgressRow[]> {
	const [last, exercises] = await Promise.all([readLastTrained(read), read(EXERCISE.name)]);
	const dayOf = dayIn(timeZone);
	const today = Date.parse(dayOf(now));
	return exercises
		.flatMap((exercise) => {
			const time = last.get(exercise.id);
			if (time === undefined || typeof exercise.name !== 'string') return [];
			const lastDay = dayOf(time);
			const row = {
				exerciseId: exercise.id,
				name: exercise.name,
				archived: exercise.archived === true,
				lastDay,
				since: sinceText((today - Date.parse(lastDay)) / DAY_MS)
			};
			return [{ row, time }];
		})
		.sort((a, b) => b.time - a.time || a.row.name.localeCompare(b.row.name))
		.map(({ row }) => row);
}
