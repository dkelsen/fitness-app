import { orSaveFailed, refused, type CommandResult } from '#lib/commands.js';
import { PROGRAM } from '#lib/programs/programs.js';
import { finishFirst, type FinishFirst } from '#lib/problem/finish-first.js';
import type { ReadRecords, RecordWrite } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import { copyOfPlan } from './copy-plan.js';
import { CLOSED, NO_SUCH_SET, readShownSet } from './open-day.js';
import {
	LIFTING_SESSION,
	readLogged,
	SET,
	setsIn,
	type CycleDayPlace,
	type LoggingPlace
} from './records.js';
import { readRefusal, readSessions } from './running.js';
import type { SetPlace } from './set-boxes.js';
import { checkSet, type SetProblems, type TypedSet } from './set-values.js';
import { laterThan, samePlace } from './state.js';
import type { TrainingStore } from './training.js';

const CANT_FINISH = 'There is no Lifting Session to finish here.';

export interface SetDraft extends TypedSet, SetPlace {}

export type LogResult =
	{ ok: true } | { ok: false; problem: string; problems?: SetProblems } | FinishFirst;

async function readSessionTimes(read: ReadRecords): Promise<number[]> {
	return (await read(LIFTING_SESSION.name)).flatMap(({ startedAt, finishedAt }) => [
		Number(startedAt),
		Number(finishedAt)
	]);
}

export function logSet(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	set: SetDraft
): Promise<LogResult> {
	return orSaveFailed(async () => {
		const [found, times] = await store.snapshot((read) =>
			Promise.all([readShownSet(read, place, set), readSessionTimes(read)])
		);
		if (!found.ok) return found;
		const { page, running, rowsToday, notes, row, current } = found;
		if (page.blockedBy) return finishFirst(page.blockedBy, `start ${page.name}`);
		const { exerciseId, number } = set;
		if (!row || !(number >= 1 && number <= row.logged.length)) return refused(NO_SUCH_SET);
		const checked = checkSet(set, row.timed);
		if (!checked.ok) return checked;
		const setOf = (prescriptionCopyId: string, savedAt: number): RecordWrite => ({
			recordType: SET.name,
			id: newId(),
			fields: { prescriptionCopyId, number, ...checked.values, savedAt }
		});
		if (page.inProgress) {
			const savedAt = laterThan(current ? [current.savedAt] : [], now());
			await store.writeMany([setOf(row.id, savedAt)]);
			return { ok: true };
		}
		const sessionId = newId();
		const startedAt = laterThan(times, now());
		const copy = copyOfPlan(sessionId, rowsToday, notes);
		const prescriptionCopy = copy.find(
			({ fields }) => fields.prescriptionId === row.id && fields.exerciseId === exerciseId
		);
		if (!prescriptionCopy) return refused(NO_SUCH_SET);
		const { cycleId, week, day } = place;
		const { workoutDayId, name } = page;
		await store.writeMany([
			{
				recordType: LIFTING_SESSION.name,
				id: sessionId,
				fields: {
					cycleId,
					week,
					day,
					programId: running.plan.id,
					workoutDayId,
					name,
					startedAt
				}
			},
			...copy,
			setOf(prescriptionCopy.id, startedAt)
		]);
		return { ok: true };
	});
}

async function readSessionToFinish(read: ReadRecords, place: CycleDayPlace) {
	const programs = await read(PROGRAM.name);
	const [{ session }, logged] = await Promise.all([readSessions(read, programs), readLogged(read)]);
	if (!session || !samePlace(session, place)) return null;
	return {
		id: session.id,
		times: [
			session.startedAt,
			...setsIn(logged, session.id).map((record) => Number(record.savedAt))
		]
	};
}

export function finishSession(
	store: TrainingStore,
	now: () => number,
	place: CycleDayPlace,
	sessionId: string | undefined
): Promise<CommandResult> {
	return orSaveFailed(async () => {
		const found = await store.snapshot((read) => readSessionToFinish(read, place));
		if (!found || found.id !== sessionId) {
			const problem = sessionId === undefined ? CANT_FINISH : CLOSED;
			return refused(await store.snapshot((read) => readRefusal(read, place.cycleId, problem)));
		}
		const { id, times } = found;
		await store.writeMany([
			{ recordType: LIFTING_SESSION.name, id, fields: { finishedAt: laterThan(times, now()) } }
		]);
		return { ok: true };
	});
}
