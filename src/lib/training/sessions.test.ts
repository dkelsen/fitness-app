import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { SAVE_FAILED } from '#lib/commands.js';
import { EXERCISE } from '#lib/exercises/exercises.js';
import { PRESCRIPTION, PROGRAM } from '#lib/programs/programs.js';
import type { RecordType, Shown } from '#lib/sync/store.js';
import { catalogueId } from '#lib/testing/exercise-catalogue.js';
import { failStorageAfterRecords } from '#lib/testing/failing-storage.js';
import {
	NOTHING_SHOWN,
	boxesOf,
	givenLoggingPage,
	loggingPage,
	logSet,
	clearAsOlderApp,
	openLogging,
	type LoggingWorld
} from '#lib/testing/logging-world.js';
import {
	cycleDayPlace,
	openCycleDay,
	prescriptionIn,
	runningCycle,
	skipCycleDay,
	holds
} from '#lib/testing/training-world.js';
import { CYCLE, LIFTING_SESSION, PRESCRIPTION_COPY, SET, SKIPPED_CYCLE_DAY } from './records.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const HOUR = 3_600_000;

async function pushOpen(exercises = ['Cable Fly', 'Push-Up']) {
	const world = {} as LoggingWorld;
	await givenLoggingPage(world, 'Push', exercises);
	const log = (number: number, exercise = 'Cable Fly', weight = '20', count = '12') =>
		logSet(world, { exercise, number, weight, count });
	const texts = async (exercise = 'Cable Fly') =>
		(await boxesOf(world, exercise)).map((box) => box.text);
	const offers = async (name: string) => {
		const found = (await world.exercises.list()).find((one) => one.name === name);
		return found && world.exercises.actionFor(found);
	};
	return { world, log, texts, offers };
}

describe('the logging page', () => {
	it('shows the plan with its labels, ranges and empty boxes', async () => {
		const { world } = await pushOpen(['Cable Fly', 'Plank']);
		const page = await loggingPage(world);
		const { id: prescriptionId, exerciseId } = await prescriptionIn(world, 'Push', 'Cable Fly');
		expect(page).toMatchObject({ week: 1, day: 1, name: 'Push', inProgress: false });
		expect(page.exercises.map(({ label, exercise, range }) => [label, exercise, range])).toEqual([
			['A', 'Cable Fly', '8–12 reps'],
			['B', 'Plank', '30–45 s']
		]);
		expect(page.exercises[0].boxes).toEqual(
			[1, 2, 3].map((number) => ({
				number,
				logged: undefined,
				text: '–',
				place: { ...NOTHING_SHOWN, prescriptionId, exerciseId, number },
				start: { weight: '', count: '' },
				weightKnown: false
			}))
		);
	});

	it('keeps the id of each Exercise after the first Set', async () => {
		const { world, log } = await pushOpen();
		const ids = async () => (await loggingPage(world)).exercises.map(({ id }) => id);
		const before = await ids();
		await log(1);
		expect(await ids()).toEqual(before);
	});

	it('gives the Exercise Note of each Exercise, before and after the first Set', async () => {
		const { world, log } = await pushOpen();
		const notes = async () =>
			(await loggingPage(world)).exercises.map(({ exerciseNote }) => exerciseNote);
		expect(await notes()).toEqual(['', '']);
		await world.exercises.saveNote(catalogueId('Push-Up'), 'Hands wide');
		expect(await notes()).toEqual(['', 'Hands wide']);
		await log(1);
		expect(await notes()).toEqual(['', 'Hands wide']);
		await world.exercises.saveNote(catalogueId('Push-Up'), '');
		expect(await notes()).toEqual(['', '']);
	});

	it('follows an Exercise Note that changes while it is open', async () => {
		const { world } = await pushOpen();
		const place = await cycleDayPlace(world, world.loggingDay);
		const seen: (string | undefined)[] = [];
		const stop = world.training
			.logging(place)
			.live()
			.subscribe((page) => seen.push(page?.exercises[0].exerciseNote));
		await expect.poll(() => seen.at(-1)).toBe('');
		await world.exercises.saveNote(catalogueId('Cable Fly'), 'Seat 4');
		await expect.poll(() => seen.at(-1)).toBe('Seat 4');
		stop();
	});

	it('tells which Exercise is Archived, and still gives its Exercise Note', async () => {
		const { world } = await pushOpen();
		await world.exercises.saveNote(catalogueId('Cable Fly'), 'Seat 3');
		expect(await world.exercises.archive(catalogueId('Cable Fly'))).toEqual({ ok: true });
		expect(
			(await loggingPage(world)).exercises.map((one) => [
				one.exerciseId,
				one.exerciseNote,
				one.exerciseArchived
			])
		).toEqual([
			[catalogueId('Cable Fly'), 'Seat 3', true],
			[catalogueId('Push-Up'), '', false]
		]);
	});

	it('gives a logged Set as it was typed, so that the sheet can show it', async () => {
		const { world, log } = await pushOpen();
		await log(1, 'Cable Fly', '22,5', '6.5');
		await log(1, 'Push-Up', '', '15');
		expect((await boxesOf(world, 'Cable Fly'))[0].logged).toEqual({ weight: '22.5', count: '6.5' });
		expect((await boxesOf(world, 'Push-Up'))[0].logged).toEqual({ weight: '', count: '15' });
	});

	it('is not there for a skipped Cycle Day, or for one outside the Cycle', async () => {
		const { world } = await pushOpen();
		const place = await cycleDayPlace(world, 1);
		await skipCycleDay(world, 1);
		expect(await world.training.logging(place).read()).toBeNull();
		expect(await world.training.logging({ ...place, day: 9 }).read()).toBeNull();
	});
});

describe('logging a Set', () => {
	it('saves one Lifting Session with the plan and the time of the first Set', async () => {
		const { world, log } = await pushOpen();
		const start = world.time;
		await log(1);
		world.time += HOUR;
		await log(2);
		expect(await world.store.read(LIFTING_SESSION.name)).toEqual([
			expect.objectContaining({ week: 1, day: 1, name: 'Push', startedAt: start })
		]);
		expect(await world.store.read(PRESCRIPTION_COPY.name)).toHaveLength(2);
		const times = (await world.store.read(SET.name)).map((set) => set.savedAt);
		expect(times.sort()).toEqual([start, start + HOUR]);
	});

	it('changes the Set when the same number is logged again', async () => {
		const { log, texts } = await pushOpen();
		await log(1);
		await log(1, 'Cable Fly', '20', '11');
		expect(await texts()).toEqual(['20 × 11', '–', '–']);
	});

	it('is refused from a sheet that shows an older Set or a Lifting Session that is gone', async () => {
		const { world, log, texts } = await pushOpen();
		await log(1);
		const place = await cycleDayPlace(world, 1);
		const typed = { weight: '30', count: '6' };
		const [first, second] = (await boxesOf(world)).map((box) => ({ ...box.place, ...typed }));
		await log(1, 'Cable Fly', '20', '10');
		expect(await world.training.log(place, first)).toEqual({
			ok: false,
			problem: 'This Set was changed in the meantime. Close this and open the Set again.'
		});
		expect(await texts()).toEqual(['20 × 10', '–', '–']);

		await clearAsOlderApp(world, 'Cable Fly', 1);
		expect(await world.training.log(place, second)).toEqual({
			ok: false,
			problem: 'This Lifting Session is not in progress any more.'
		});
		expect(await texts()).toEqual(['–', '–', '–']);
	});

	it('keeps the copied plan after an edit of the Program', async () => {
		const { world, log, texts } = await pushOpen();
		await log(1);
		const { id } = await prescriptionIn(world, 'Push', 'Cable Fly');
		await world.programs.editPrescription(id, { sets: 5, from: 1, to: 2 });
		expect(await texts()).toEqual(['20 × 12', '–', '–']);
		expect((await loggingPage(world)).exercises[0].range).toBe('8–12 reps');
	});

	it.each([
		['a number that the plan does not have', 4, '20', '12'],
		['Set 0', 0, '20', '12'],
		['no reps', 1, '20', ''],
		['a weight that is no number', 1, '.', '12']
	])('is refused for %s, and saves nothing', async (_what, number, weight, count) => {
		const { world, log } = await pushOpen();
		expect(await log(number, 'Cable Fly', weight, count)).toMatchObject({ ok: false });
		expect(await world.store.read(LIFTING_SESSION.name)).toEqual([]);
		expect(await world.store.read(SET.name)).toEqual([]);
	});

	it.each([
		['good', '12'],
		['bad', '']
	])('is refused for another Cycle Day in progress, with a %s value', async (_what, count) => {
		const { world, log } = await pushOpen();
		await holds(world, 'Pull', ['Dips']);
		await log(1);
		await openLogging(world, 2);
		const push = { ...(await cycleDayPlace(world, 1)), name: 'Push' };
		expect(await log(1, 'Dips', '20', count)).toEqual({
			ok: false,
			problem: 'Push is still in progress. Finish it before you start Pull.',
			inProgress: push
		});
		expect((await runningCycle(world)).inProgress).toEqual(push);
	});

	it('keeps the logged Set when a correction has a bad value', async () => {
		const { log, texts } = await pushOpen();
		await log(1);
		expect(await log(1, 'Cable Fly', '20', '8.3')).toMatchObject({ ok: false });
		expect(await texts()).toEqual(['20 × 12', '–', '–']);
	});

	it('still shows a Set that was saved with values that are now refused', async () => {
		const { world, log, texts } = await pushOpen();
		await log(1);
		const [{ id }] = await world.store.read(SET.name);
		await world.store.write(SET.name, id, { weight: 1000.125, count: 8.3 });
		expect(await texts()).toEqual(['1000.125 × 8.3', '–', '–']);
		expect((await boxesOf(world))[0].logged).toEqual({ weight: '1000.125', count: '8.3' });
	});

	it.each([
		['good', '5'],
		['bad', '']
	])(
		'is refused for a Cycle Day skipped in the meantime, with a %s value',
		async (_what, count) => {
			const { world } = await pushOpen();
			const place = await cycleDayPlace(world, 1);
			const [{ id, exerciseId }] = (await loggingPage(world)).exercises;
			await skipCycleDay(world, 1);
			expect(
				await world.training.log(place, {
					...NOTHING_SHOWN,
					prescriptionId: id,
					exerciseId,
					number: 1,
					weight: '',
					count
				})
			).toEqual({ ok: false, problem: "This Cycle Day can't be logged." });
		}
	);

	it('leaves the Set as it was when the Device could not save a change', async () => {
		const { log, texts } = await pushOpen();
		await log(1);
		const restore = failStorageAfterRecords(0);
		try {
			expect(await log(1, 'Cable Fly', '30', '3')).toEqual({ ok: false, problem: SAVE_FAILED });
		} finally {
			restore();
		}
		expect(await texts()).toEqual(['20 × 12', '–', '–']);
		expect(await log(1, 'Cable Fly', '30', '3')).toEqual({ ok: true });
	});

	it('leaves no record of a first Set that the Device could not save whole', async () => {
		const { world, log } = await pushOpen();
		const restore = failStorageAfterRecords(1);
		try {
			expect(await log(1)).toEqual({ ok: false, problem: SAVE_FAILED });
		} finally {
			restore();
		}
		for (const { name } of [LIFTING_SESSION, PRESCRIPTION_COPY, SET])
			expect(await world.store.read(name)).toEqual([]);
	});

	it('shows the later one of two Sets with the same number', async () => {
		const { world, log, texts } = await pushOpen();
		await log(2, 'Cable Fly', '22.5', '9');
		const [{ id, ...fields }] = await world.store.read(SET.name);
		const twin = (time: number, count: number) => ({
			recordType: SET.name,
			id: `${count}${id.slice(1)}`,
			fields: { ...fields, savedAt: time, count }
		});
		await world.store.writeMany([twin(world.time - 1, 1), twin(world.time + 1, 2)]);
		expect(await texts()).toEqual(['–', '22.5 × 2', '–']);
	});
});

describe('a Device clock that runs behind', () => {
	it('still puts a new Lifting Session after the ones before it', async () => {
		const { world, log, texts } = await pushOpen();
		await log(1);
		const [{ id }] = await world.store.read(LIFTING_SESSION.name);
		await world.store.write(LIFTING_SESSION.name, id, { finishedAt: world.time });
		world.time -= HOUR / 2;
		await openLogging(world, 4);
		expect(await log(1, 'Cable Fly', '30', '5')).toEqual({ ok: true });
		expect(await log(2, 'Cable Fly', '30', '4')).toEqual({ ok: true });
		expect(await texts()).toEqual(['30 × 5', '30 × 4', '–']);
		expect(await world.store.read(LIFTING_SESSION.name)).toHaveLength(2);
	});

	it('still shows a correction over every copy of that Set', async () => {
		const { world, log, texts } = await pushOpen();
		await log(2);
		const [{ id, ...fields }] = await world.store.read(SET.name);
		const copy = { ...fields, count: 9, savedAt: world.time + 2 * HOUR };
		await world.store.write(SET.name, `${id}-copy`, copy);
		await world.store.write(SET.name, id, { savedAt: world.time + HOUR });
		expect(await log(2, 'Cable Fly', '20', '10')).toEqual({ ok: true });
		expect(await texts()).toEqual(['–', '20 × 10', '–']);
	});
});

describe('the Lifting Session in progress', () => {
	it('offers Resume and no Start or Skip on its Cycle Day', async () => {
		const { world, log } = await pushOpen();
		await log(1);
		expect(await openCycleDay(world, 1)).toMatchObject({
			inProgress: true,
			canStart: false,
			canSkip: false
		});
		expect(await openCycleDay(world, 4)).toMatchObject({ inProgress: false, canStart: true });
	});

	it('ends when it has a finish time, or when a later Cycle starts', async () => {
		const { world, log } = await pushOpen();
		await log(1);
		const inProgress = async () => (await runningCycle(world)).inProgress?.name;
		const [{ id }] = await world.store.read(LIFTING_SESSION.name);
		await world.store.write(LIFTING_SESSION.name, id, { finishedAt: world.time });
		expect(await inProgress()).toBeUndefined();
		await world.store.write(LIFTING_SESSION.name, id, { finishedAt: null });
		expect(await inProgress()).toBe('Push');
		const [cycle] = await world.store.read(CYCLE.name);
		const { programId, weeks, perWeek } = cycle;
		await world.store.write(CYCLE.name, 'later', {
			programId,
			weeks,
			perWeek,
			startedAt: world.time + 1
		});
		expect(await inProgress()).toBeUndefined();
	});

	it('is the one that started last', async () => {
		const { world, log } = await pushOpen();
		await log(1);
		const [{ id: sessionId, ...session }] = await world.store.read(LIFTING_SESSION.name);
		const [{ id: copyId, ...copy }] = await world.store.read(PRESCRIPTION_COPY.name);
		const [{ id: setId, ...set }] = await world.store.read(SET.name);
		const other = (startedAt: number, tag: string) => [
			{
				recordType: LIFTING_SESSION.name,
				id: tag + sessionId,
				fields: { ...session, startedAt, day: 4, name: tag }
			},
			{
				recordType: PRESCRIPTION_COPY.name,
				id: tag + copyId,
				fields: { ...copy, parentId: tag + sessionId }
			},
			{
				recordType: SET.name,
				id: tag + setId,
				fields: { ...set, prescriptionCopyId: tag + copyId }
			}
		];
		await world.store.writeMany(other(world.time - 1, 'Early'));
		expect((await runningCycle(world)).inProgress?.name).toBe('Push');
		const late = other(world.time + 1, 'Late');
		await world.store.writeMany(late.slice(0, 2));
		expect((await runningCycle(world)).inProgress?.name).toBe('Push');
		await world.store.writeMany(late.slice(2));
		expect((await runningCycle(world)).inProgress?.name).toBe('Late');
	});
});

describe('Home, when another Device skipped the Cycle Day in progress', () => {
	it('opens on its Cycle Week, also when that one counts as over', async () => {
		const { world, log } = await pushOpen();
		for (const { day } of (await runningCycle(world)).weeks[0].slice(1))
			await skipCycleDay(world, day);
		await log(1);
		const place = await cycleDayPlace(world, 1);
		await world.store.write(SKIPPED_CYCLE_DAY.name, 'elsewhere', { ...place, name: 'Push' });
		const { currentWeek, inProgress, weeks } = await runningCycle(world);
		expect(weeks[1][0].state).toBe('next');
		expect(inProgress).toEqual({ ...place, name: 'Push', redoOf: 'elsewhere' });
		expect(currentWeek).toBe(1);
	});
});

describe('the bar on the other pages', () => {
	async function resumable() {
		const opened = await pushOpen();
		const { world } = opened;
		const bar = () => world.training.inProgress.read();
		return { ...opened, bar, programId: (await runningCycle(world)).programId };
	}

	it('names the Lifting Session in progress and its Cycle Day, from the first Set to the finish', async () => {
		const { world, log, bar } = await resumable();
		expect(await bar()).toBeNull();
		await log(1);
		const { cycleId } = await cycleDayPlace(world, 1);
		expect(await bar()).toEqual({ cycleId, week: 1, day: 1, name: 'Push' });
		const [{ id }] = await world.store.read(LIFTING_SESSION.name);
		await world.store.write(LIFTING_SESSION.name, id, { finishedAt: world.time });
		expect(await bar()).toBeNull();
	});

	it('goes while the Program is Archived, and when the Cycle ended early', async () => {
		const { world, log, bar, programId } = await resumable();
		await log(1);
		await world.store.write(PROGRAM.name, programId, { archived: true });
		expect(await bar()).toBeNull();
		await world.programs.restore(programId);
		expect(await bar()).toMatchObject({ name: 'Push' });
		const { cycleId } = await cycleDayPlace(world, 1);
		await world.store.write(CYCLE.name, cycleId, { endedEarlyInWeek: 1 });
		expect(await bar()).toBeNull();
	});

	it('goes when the Program is deleted', async () => {
		const { world, log, bar, programId } = await resumable();
		await log(1);
		await world.store.remove(PROGRAM.name, programId);
		expect(await bar()).toBeNull();
	});

	it('follows the first Set by itself', async () => {
		const { world, log } = await resumable();
		const seen: (string | undefined)[] = [];
		const stop = world.training.inProgress.live().subscribe((shown) => seen.push(shown?.name));
		await log(1);
		await expect.poll(() => seen.at(-1)).toBe('Push');
		stop();
	});
});

describe('the Exercises of a Lifting Session', () => {
	it('are referred to while it is in progress and after it is finished, also without a Set', async () => {
		const { world, log, offers } = await pushOpen();
		await log(1);
		for (const name of ['Cable Fly', 'Push-Up']) {
			await world.programs.removePrescription((await prescriptionIn(world, 'Push', name)).id);
		}
		expect(await offers('Push-Up')).toBe('archive');
		const [{ id }] = await world.store.read(LIFTING_SESSION.name);
		await world.store.write(LIFTING_SESSION.name, id, { finishedAt: world.time });
		expect(await offers('Push-Up')).toBe('archive');
		expect(await offers('Cable Fly')).toBe('archive');
		expect(await world.exercises.hasLoggedSets(catalogueId('Cable Fly'))).toBe(true);
		expect(await world.exercises.hasLoggedSets(catalogueId('Push-Up'))).toBe(false);
	});

	it('show as Archived after a delete on another Device', async () => {
		const { world, log } = await pushOpen();
		await log(1);
		await world.store.remove(EXERCISE.name, catalogueId('Cable Fly'));
		expect((await loggingPage(world)).exercises[0].exercise).toBe('Cable Fly');
	});

	it('keep a deleted Program as Archived', async () => {
		const { world, log } = await pushOpen();
		await log(1);
		const [{ id }] = await world.programs.list();
		await world.store.remove(PROGRAM.name, id);
		expect(await world.programs.list()).toMatchObject([{ archived: true, logged: true }]);
	});
});

describe('records that arrived in part, because a pull stopped midway', () => {
	const without = (type: RecordType, record: Shown | undefined, missing?: string) =>
		Object.fromEntries(
			type.fields.filter((field) => field !== missing).map((field) => [field, record?.[field]])
		);

	it('give a new Lifting Session a start time, also when one has none yet', async () => {
		const { world, log, texts } = await pushOpen();
		const { cycleId, week, day } = await cycleDayPlace(world, 1);
		await world.store.write(LIFTING_SESSION.name, 'half', { cycleId, week, day });
		expect(await log(2)).toEqual({ ok: true });
		const sessions = await world.store.read(LIFTING_SESSION.name);
		expect(sessions.find(({ id }) => id !== 'half')?.startedAt).toBe(world.time);
		expect(await texts()).toEqual(['–', '20 × 12', '–']);
	});

	it.each(['weight', 'count', 'savedAt'])(
		'leave the box of a Set without its %s empty, and a new Set there is saved whole',
		async (missing) => {
			const { world, log, texts } = await pushOpen();
			await log(1);
			const [set] = await world.store.read(SET.name);
			const half = { ...without(SET, set, missing), number: 2 };
			await world.store.write(SET.name, 'half', half);
			expect(await texts()).toEqual(['20 × 12', '–', '–']);
			world.time += HOUR;
			expect(await log(2, 'Cable Fly', '30', '5')).toEqual({ ok: true });
			await world.store.write(SET.name, 'half', { ...without(SET, set), number: 2 });
			expect(await texts()).toEqual(['20 × 12', '30 × 5', '–']);
		}
	);

	it.each(['sets', 'from', 'to', 'sortKey', 'supersetId'])(
		'leave a Prescription without its "%s" out of the copied plan',
		async (missing) => {
			const { world, log } = await pushOpen();
			const { id } = await prescriptionIn(world, 'Push', 'Cable Fly');
			const all = await world.store.read(PRESCRIPTION.name);
			const whole = all.find((one) => one.id === id);
			const half = { ...without(PRESCRIPTION, whole, missing), exerciseId: catalogueId('Dips') };
			await world.store.write(PRESCRIPTION.name, 'half', half);
			expect(await log(1)).toEqual({ ok: true });
			const copies = await world.store.read(PRESCRIPTION_COPY.name);
			expect(copies.map((one) => one.sets)).toEqual([3, 3]);
		}
	);
});
