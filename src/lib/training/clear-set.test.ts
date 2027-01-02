import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { SAVE_FAILED } from '#lib/commands.js';
import type { Shown } from '#lib/sync/store.js';
import { failStorageAfterRecords } from '#lib/testing/failing-storage.js';
import {
	boxesOf,
	clearSet,
	givenDone,
	givenLoggingPage,
	inProgress,
	logSet,
	mustFinish,
	mustLog,
	openLogging,
	openRedo,
	setPlace,
	type LoggingWorld
} from '#lib/testing/logging-world.js';
import {
	endCycle,
	givenRunningCycle,
	givenSkipped,
	holds,
	openCycleDay,
	prescriptionIn
} from '#lib/testing/training-world.js';
import { LIFTING_SESSION, PRESCRIPTION_COPY, SET, SKIPPED_CYCLE_DAY } from './records.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const HOUR = 3_600_000;
const NOT_LOGGED = { ok: false, problem: 'This Set is not logged any more.' };
const refusedFor = (problem: string) => ({ ok: false, problem, final: true });
const NEWER = refusedFor('A newer Lifting Session has started.');

const fieldsOf = (record: Shown) =>
	Object.fromEntries(Object.entries(record).filter(([field]) => field !== 'id'));

async function pushLogged(...numbers: number[]) {
	const world = {} as LoggingWorld;
	await givenLoggingPage(world, 'Push', ['Cable Fly', 'Push-Up']);
	const log = (number: number, count = '12', exercise = 'Cable Fly') =>
		mustLog(world, { exercise, number, count });
	for (const number of numbers) await log(number);
	const clear = (number: number) => clearSet(world, 'Cable Fly', number);
	const texts = async (exercise = 'Cable Fly') =>
		(await boxesOf(world, exercise)).map((box) => box.text);
	const startOf = async (name: string) => {
		const sets = await world.store.read(SET.name);
		const copies = await world.store.read(PRESCRIPTION_COPY.name);
		const parents = sets.map(
			(set) => copies.find(({ id }) => id === set.prescriptionCopyId)?.parentId
		);
		const sessions = await world.store.read(LIFTING_SESSION.name);
		return sessions
			.filter((session) => session.name === name && parents.includes(session.id))
			.map((session) => session.startedAt);
	};
	const planSets = async (sets: number) => {
		const { id } = await prescriptionIn(world, 'Push', 'Cable Fly');
		const edited = await world.programs.editPrescription(id, { sets, from: 8, to: 12 });
		if (!edited.ok) throw new Error(edited.problem);
	};
	return { world, log, clear, texts, startOf, planSets };
}

describe('clearing a Set', () => {
	it('empties only that box, and Undo gives the Set back', async () => {
		const { world, log, clear, texts } = await pushLogged(1, 2);
		await log(2, '9');
		await log(2, '15', 'Push-Up');
		expect(await clear(2)).toMatchObject({ ok: true });
		expect(await texts()).toEqual(['20 × 12', '–', '–']);
		expect(await texts('Push-Up')).toEqual(['–', '20 × 15', '–']);
		expect(await world.undo()).toEqual({ ok: true });
		expect(await texts()).toEqual(['20 × 12', '20 × 9', '–']);
	});

	it('clears every Set with that number, also one that a pull brought in part', async () => {
		const { world, clear, texts } = await pushLogged(2);
		const [{ id, ...set }] = await world.store.read(SET.name);
		const { prescriptionCopyId, number } = set;
		await world.store.writeMany([
			{ recordType: SET.name, id: `${id}-twin`, fields: { ...set, savedAt: 1 } },
			{ recordType: SET.name, id: `${id}-half`, fields: { prescriptionCopyId, number } }
		]);
		await clear(2);
		expect(await texts()).toEqual(['–', '–', '–']);
		expect(await world.store.read(SET.name)).toEqual([]);
	});

	it.each([
		['is not logged', 3],
		['is not in the plan', 9]
	])('is refused when the Set %s', async (_what, number) => {
		const { clear, texts } = await pushLogged(1);
		expect(await clear(number)).toEqual(NOT_LOGGED);
		expect(await texts()).toEqual(['20 × 12', '–', '–']);
	});

	it('is refused for a finished Lifting Session', async () => {
		const { world } = await pushLogged(1);
		const shown = await setPlace(world, 'Cable Fly', 1);
		const { cycleId } = (await world.training.inProgress.read())!;
		await mustFinish(world);
		const place = { cycleId, week: 1, day: 1 };
		expect(await world.training.clear(place, shown)).toEqual({
			ok: false,
			problem: 'This Lifting Session is not in progress any more.'
		});
		const { results } = await openCycleDay(world, 1);
		expect(results?.[0].boxes[0].text).toBe('20 × 12');
	});

	it('keeps the Set when the Device could not save the clear, and works again after that', async () => {
		const { world, clear, texts } = await pushLogged(2);
		const [{ id, ...set }] = await world.store.read(SET.name);
		await world.store.write(SET.name, `${id}-twin`, set);
		const restore = failStorageAfterRecords(1);
		try {
			expect(await clear(2)).toEqual({ ok: false, problem: SAVE_FAILED });
		} finally {
			restore();
		}
		expect(await world.store.read(SET.name)).toHaveLength(2);
		expect(await clear(2)).toMatchObject({ ok: true });
		expect(await texts()).toEqual(['–', '–', '–']);
	});
});

describe('clearing the only Set', () => {
	it('gives the Cycle Day back the plan of the Workout Day, and Undo the old copy and start', async () => {
		const { world, clear, texts, startOf, planSets } = await pushLogged(1);
		const start = world.time;
		await planSets(5);
		expect(await texts()).toHaveLength(3);
		await clear(1);
		expect(await texts()).toHaveLength(5);
		expect(await openCycleDay(world, 1)).toMatchObject({
			state: 'next',
			inProgress: false,
			canStart: true,
			canSkip: true
		});
		world.time += HOUR;
		await world.undo();
		expect(await texts()).toEqual(['20 × 12', '–', '–']);
		expect(await startOf('Push')).toEqual([start]);
	});

	it('lets the next first Set write a new start time and copy the plan again', async () => {
		const { world, log, clear, texts, startOf, planSets } = await pushLogged(1);
		await clear(1);
		await planSets(4);
		world.time += HOUR;
		await log(2);
		expect(await texts()).toEqual(['–', '20 × 12', '–', '–']);
		expect(await startOf('Push')).toEqual([world.time]);
	});
});

describe('Undo of a clear', () => {
	it('that the Device could not save changes nothing, and works the second time', async () => {
		const { world, clear, texts } = await pushLogged(1, 2);
		await clear(2);
		const restore = failStorageAfterRecords(0);
		try {
			expect(await world.undo()).toEqual({ ok: false, problem: SAVE_FAILED });
		} finally {
			restore();
		}
		expect(await texts()).toEqual(['20 × 12', '–', '–']);
		expect(await world.undo()).toEqual({ ok: true });
		expect(await texts()).toEqual(['20 × 12', '20 × 12', '–']);
	});

	it('is refused when that box was logged again', async () => {
		const { world, log, clear, texts } = await pushLogged(1, 2);
		await clear(2);
		world.time += HOUR;
		await log(2, '9');
		expect(await world.undo()).toEqual(refusedFor('This Set was logged again.'));
		expect(await texts()).toEqual(['20 × 12', '20 × 9', '–']);
		expect(await world.store.read(SET.name)).toHaveLength(2);
	});

	it('works after a Set was logged in another box of the same Lifting Session', async () => {
		const { world, log, clear, texts, startOf } = await pushLogged(1, 2);
		const start = world.time;
		await clear(2);
		world.time += HOUR;
		await log(3, '9');
		await log(2, '15', 'Push-Up');
		expect(await world.undo()).toEqual({ ok: true });
		expect(await texts()).toEqual(['20 × 12', '20 × 12', '20 × 9']);
		expect(await startOf('Push')).toEqual([start]);
	});

	it.each([1, 2])('is refused when a newer Lifting Session there has Set %i', async (number) => {
		const { world, log, clear, texts, startOf } = await pushLogged(1);
		await clear(1);
		world.time += HOUR;
		await log(number, '9');
		const before = await texts();
		expect(await world.undo()).toEqual(NEWER);
		expect(await texts()).toEqual(before);
		expect(await startOf('Push')).toEqual([world.time]);
	});

	it('is refused when another Cycle Day was trained in the meantime', async () => {
		const { world, clear } = await pushLogged(1);
		await holds(world, 'Pull', ['Dips']);
		await clear(1);
		const { undo } = world;
		world.time += HOUR;
		await openLogging(world, 2);
		await logSet(world, { exercise: 'Dips', number: 1 });
		expect(await undo()).toEqual(NEWER);
		expect(await inProgress(world)).toEqual(['Pull']);
		await mustFinish(world);
		expect(await undo()).toEqual(NEWER);
		expect(await openCycleDay(world, 1)).toMatchObject({ state: 'next' });
	});

	it.each([
		['later', 'zz', NEWER, 'Pull'],
		['earlier', '0', { ok: true }, 'Push']
	])(
		'beside a Lifting Session that started at the same time, with the %s id, goes by the id',
		async (_which, id, result, name) => {
			const { world, clear } = await pushLogged(1);
			const [session] = await world.store.read(LIFTING_SESSION.name);
			const [copy] = await world.store.read(PRESCRIPTION_COPY.name);
			const [set] = await world.store.read(SET.name);
			await clear(1);
			await world.store.writeMany([
				{
					recordType: LIFTING_SESSION.name,
					id,
					fields: { ...fieldsOf(session), day: 2, name: 'Pull' }
				},
				{ recordType: PRESCRIPTION_COPY.name, id, fields: { ...fieldsOf(copy), parentId: id } },
				{ recordType: SET.name, id, fields: { ...fieldsOf(set), prescriptionCopyId: id } }
			]);
			expect(await world.undo()).toEqual(result);
			expect(await inProgress(world)).toEqual([name]);
		}
	);

	it('leaves a later Cycle Day with the same Workout Day as it is', async () => {
		const { world, log, clear, texts } = await pushLogged(1);
		await clear(1);
		const { undo } = world;
		world.time += HOUR;
		await openLogging(world, 4);
		await log(2, '9');
		expect(await undo()).toEqual(NEWER);
		expect(await texts()).toEqual(['–', '20 × 9', '–']);
	});

	it('works for the second Exercise of a later Lifting Session', async () => {
		const { world, log, texts } = await pushLogged(1);
		await mustFinish(world);
		world.time += HOUR;
		await openLogging(world, 4);
		await log(1, '15', 'Push-Up');
		expect(await clearSet(world, 'Push-Up', 1)).toMatchObject({ ok: true });
		expect(await texts('Push-Up')).toEqual(['–', '–', '–']);
		expect(await world.undo()).toEqual({ ok: true });
		expect(await texts('Push-Up')).toEqual(['20 × 15', '–', '–']);
		expect((await boxesOf(world, 'Cable Fly')).some((box) => box.logged)).toBe(false);
	});

	it('is refused after the Lifting Session is finished', async () => {
		const { world, clear } = await pushLogged(1, 2);
		await clear(2);
		await mustFinish(world);
		expect(await world.undo()).toEqual(refusedFor('This Lifting Session is finished.'));
		const { results } = await openCycleDay(world, 1);
		expect(results?.[0].boxes.map((box) => box.text)).toEqual(['20 × 12', '–', '–']);
	});

	it('is refused after the Cycle ended', async () => {
		const { world, clear } = await pushLogged(1);
		await clear(1);
		await endCycle(world);
		expect(await world.undo()).toEqual(refusedFor('This Cycle is not running any more.'));
		expect(await world.store.read(SET.name)).toEqual([]);
	});
});

describe("last time's numbers", () => {
	it('show in the box after a clear, and go again after Undo', async () => {
		const { world, log, clear, texts } = await pushLogged(1);
		await mustFinish(world);
		world.time += HOUR;
		await openLogging(world, 4);
		await log(1, '9');
		await clear(1);
		expect(await texts()).toEqual(['20 × 12', '–', '–']);
		expect((await boxesOf(world))[0]).toMatchObject({ logged: undefined, last: '20 × 12' });
		await world.undo();
		expect((await boxesOf(world))[0]).toMatchObject({ logged: { count: '9' }, text: '20 × 9' });
	});
});

describe('clearing the only Set of a redo', () => {
	async function redoing(day: number) {
		const world = {} as LoggingWorld;
		await givenRunningCycle(world, 'Push Pull Legs', 1);
		await givenDone(world, 1, 'Push');
		await givenSkipped(world, 2);
		await givenSkipped(world, 3);
		await openRedo(world, day);
		await mustLog(world, { exercise: 'Cable Fly', number: 1, weight: '25' });
		const clear = async () => {
			expect(await clearSet(world, 'Cable Fly', 1)).toMatchObject({ ok: true });
			return world.undo;
		};
		const redone = async () => (await world.training.inProgress.read())?.day;
		const cycleFinished = async () => (await world.training.home.read()).finished !== undefined;
		return { world, clear, redone, cycleFinished };
	}

	it.each([
		['done', 1, ['20 × 12', '–', '–']],
		['skipped', 2, undefined]
	])('makes the Cycle Day %s again, and Undo brings the redo back', async (state, day, result) => {
		const { world, clear, redone } = await redoing(day);
		const undo = await clear();
		const shown = await openCycleDay(world, day);
		expect(shown).toMatchObject({ state, inProgress: false, canRedo: true });
		expect(shown.results?.[0].boxes.map((box) => box.text)).toEqual(result);
		expect(await undo()).toEqual({ ok: true });
		expect(await redone()).toBe(day);
		expect((await boxesOf(world))[0].text).toBe('25 × 12');
	});

	it('can finish the Cycle, and Undo still brings the redo back', async () => {
		const { world, clear, redone, cycleFinished } = await redoing(1);
		await givenSkipped(world, 4);
		const undo = await clear();
		expect(await cycleFinished()).toBe(true);
		expect(await undo()).toEqual({ ok: true });
		expect(await cycleFinished()).toBe(false);
		expect(await redone()).toBe(1);
	});

	it('can finish the Cycle, and Undo still works when a skip of an older Cycle is gone', async () => {
		const { world, clear, redone } = await redoing(1);
		await givenSkipped(world, 4);
		const older = { cycleId: 'older', week: 1, day: 1, workoutDayId: 'push', name: 'Push' };
		await world.store.write(SKIPPED_CYCLE_DAY.name, 'older-skip', older);
		const undo = await clear();
		await world.store.remove(SKIPPED_CYCLE_DAY.name, 'older-skip');
		expect(await undo()).toEqual({ ok: true });
		expect(await redone()).toBe(1);
	});

	it('leaves no Undo for a clear before the one that finished the Cycle', async () => {
		const { world, clear, redone, cycleFinished } = await redoing(1);
		await mustLog(world, { exercise: 'Cable Fly', number: 2 });
		await givenSkipped(world, 4);
		await clearSet(world, 'Cable Fly', 2);
		const undoFirst = world.undo;
		const undoLast = await clear();
		expect(await cycleFinished()).toBe(true);
		expect(await undoFirst()).toEqual(refusedFor('This Cycle is not running any more.'));
		expect(await undoLast()).toEqual({ ok: true });
		expect(await redone()).toBe(1);
		expect(await undoFirst()).toEqual({ ok: true });
	});

	it('leaves no Undo after a skip was undone and finished the Cycle again', async () => {
		const { world, clear, cycleFinished } = await redoing(1);
		await givenSkipped(world, 4);
		const undoSkip = world.undo;
		const undo = await clear();
		expect(await undoSkip()).toEqual({ ok: true });
		await givenSkipped(world, 4);
		expect(await undo()).toEqual(refusedFor('This Cycle is not running any more.'));
		expect(await cycleFinished()).toBe(true);
	});

	it('leaves no Undo after another Cycle Day finished the Cycle', async () => {
		const { world, clear, cycleFinished } = await redoing(1);
		const undo = await clear();
		await givenSkipped(world, 4);
		expect(await undo()).toEqual(refusedFor('This Cycle is not running any more.'));
		expect(await cycleFinished()).toBe(true);
	});
});
