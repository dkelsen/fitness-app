import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import type { Shown } from '#lib/sync/store.js';
import {
	givenCycleWith,
	logTexts,
	openNextDay,
	openSet,
	trainNextDay,
	type LastTimeWorld
} from '#lib/testing/last-time-world.js';
import { boxesOf, mustFinish } from '#lib/testing/logging-world.js';
import { givenPlanOfToday, mustSwap, type SwapWorld } from '#lib/testing/swap-world.js';
import { cycleDayPlace, endCycle, runningCycle, startCycle } from '#lib/testing/training-world.js';
import { CYCLE, LIFTING_SESSION, PRESCRIPTION_COPY, SET } from './records.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const HOUR = 3_600_000;

async function trained(texts: readonly string[] = [], exercise = 'Cable Fly') {
	const world = {} as LastTimeWorld;
	await givenCycleWith(world, [exercise, 'Push-Up']);
	if (texts.length) await trainNextDay(world, { exercise, texts });
	const last = async () => (await boxesOf(world, exercise)).map((box) => box.last);
	const open = async (number: number) => {
		await openSet(world, number, exercise);
		return world.opened;
	};
	return { world, last, open };
}

const fieldsOf = (record: Shown) =>
	Object.fromEntries(Object.entries(record).filter(([field]) => field !== 'id'));

async function startAgain(world: LastTimeWorld, program = 'Push Pull Legs') {
	const started = await startCycle(world, program, 10);
	if (!started.ok) throw new Error(started.problem);
}

async function lastWithJoinedPlace(joinedPlace: string) {
	const [BENCH, FLY] = ['Barbell Bench Press', 'Cable Fly'];
	const world = {} as SwapWorld;
	await givenPlanOfToday(world, [BENCH, FLY]);
	await logTexts(world, BENCH, ['85 × 6']);
	await mustSwap(world, BENCH, 'Dumbbell Bench Press');
	await mustFinish(world);
	const [session] = await world.store.read(LIFTING_SESSION.name);
	const [set] = await world.store.read(SET.name);
	const copies = await world.store.read(PRESCRIPTION_COPY.name);
	const bench = copies.find((one) => one.id === set.prescriptionCopyId)!;
	const other = copies.find((one) => one.prescriptionId !== bench.prescriptionId)!;
	const startedAt = Number(session.startedAt) - HOUR;
	await world.store.writeMany([
		{
			recordType: LIFTING_SESSION.name,
			id: 'joined',
			fields: { ...fieldsOf(session), startedAt }
		},
		{
			recordType: PRESCRIPTION_COPY.name,
			id: joinedPlace,
			fields: {
				...fieldsOf(bench),
				parentId: 'joined',
				prescriptionId: other.prescriptionId,
				sortKey: '0'
			}
		},
		{
			recordType: SET.name,
			id: 'joined-set',
			fields: { ...fieldsOf(set), prescriptionCopyId: joinedPlace, weight: 80, count: 8 }
		}
	]);
	await openNextDay(world, BENCH);
	return (await boxesOf(world, BENCH)).map((box) => box.last);
}

describe("last time's numbers", () => {
	it('never come from the Lifting Session on screen', async () => {
		const { world, last } = await trained(['20 × 12']);
		await openNextDay(world, 'Cable Fly');
		await logTexts(world, 'Cable Fly', ['25 × 8']);
		expect(await last()).toEqual(['20 × 12', undefined, undefined]);
	});

	it('never come from the Lifting Session on screen when there is no other', async () => {
		const { world, last } = await trained();
		await openNextDay(world, 'Cable Fly');
		await logTexts(world, 'Cable Fly', ['25 × 8']);
		expect(await last()).toEqual([undefined, undefined, undefined]);
	});

	it('come from a Lifting Session that its ended Cycle finished', async () => {
		const { world, last } = await trained();
		await openNextDay(world, 'Cable Fly');
		await logTexts(world, 'Cable Fly', ['25 × 8']);
		const { id } = await runningCycle(world);
		await world.store.write(CYCLE.name, id, { endedEarlyInWeek: 1 });
		await startAgain(world);
		await openNextDay(world, 'Cable Fly');
		expect(await last()).toEqual(['25 × 8', undefined, undefined]);
	});

	it.each(['archive', 'remove'] as const)('stay after the Owner uses %s', async (command) => {
		const { world, last } = await trained(['20 × 12']);
		const { programId } = await runningCycle(world);
		await endCycle(world);
		await world.programs[command](programId);
		await givenCycleWith(world, ['Cable Fly'], 'Upper Lower', ['Upper', 'Lower']);
		await openNextDay(world, 'Cable Fly');
		expect(await last()).toEqual(['20 × 12', undefined, undefined]);
	});

	it('follow the start of the Lifting Session, not the time of a Set', async () => {
		const { world, last } = await trained(['20 × 12']);
		const [older] = await world.store.read(SET.name);
		world.time += HOUR;
		await trainNextDay(world, { texts: ['25 × 8'] });
		await world.store.write(SET.name, older.id, { savedAt: world.time + 9 * HOUR });
		await openNextDay(world, 'Cable Fly');
		expect(await last()).toEqual(['25 × 8', undefined, undefined]);
	});

	it.each([
		['lowest', { from: 9, to: 12 }],
		['highest', { from: 8, to: 13 }]
	])('need the same range: another %s number is another range', async (_, other) => {
		const { world, last } = await trained(['20 × 12']);
		await trainNextDay(world, { ...other, texts: ['25 × 8'] });
		await openNextDay(world, 'Cable Fly', { from: 8, to: 12 });
		expect((await last())[0]).toBe('20 × 12');
	});

	it('skip a Lifting Session whose only Set of the Exercise is still half there', async () => {
		const { world, last } = await trained(['20 × 12']);
		world.time += HOUR;
		await openNextDay(world, 'Cable Fly');
		await logTexts(world, 'Push-Up', ['BW × 15']);
		await mustFinish(world);
		const sessions = await world.store.read(LIFTING_SESSION.name);
		const newer = sessions.find((one) => one.startedAt === world.time);
		const copies = await world.store.read(PRESCRIPTION_COPY.name);
		const first = copies
			.filter((one) => one.parentId === newer?.id)
			.sort((a, b) => (String(a.sortKey) < String(b.sortKey) ? -1 : 1))[0];
		await world.store.write(SET.name, 'half-there', { prescriptionCopyId: first.id, number: 1 });
		await openNextDay(world, 'Cable Fly');
		expect(await last()).toEqual(['20 × 12', undefined, undefined]);
	});

	it('come from the first in the plan when one Lifting Session holds the Exercise twice', async () => {
		const { world, last } = await trained(['20 × 12']);
		const [set] = await world.store.read(SET.name);
		const copies = await world.store.read(PRESCRIPTION_COPY.name);
		const copy = copies.find((one) => one.id === set.prescriptionCopyId)!;
		await world.store.writeMany([
			{
				recordType: PRESCRIPTION_COPY.name,
				id: '00',
				fields: { ...fieldsOf(copy), sortKey: 'zz' }
			},
			{
				recordType: SET.name,
				id: 'zz',
				fields: { ...fieldsOf(set), prescriptionCopyId: '00', weight: 30 }
			}
		]);
		await openNextDay(world, 'Cable Fly', { from: 5, to: 6 });
		expect((await last())[0]).toBe('20 × 12');
	});

	it('come from the place that shows the Exercise at the end, else from a swapped-out one', async () => {
		const [BENCH, FLY] = ['Barbell Bench Press', 'Cable Fly'];
		const lastAfter = async (later: readonly string[]) => {
			const world = {} as SwapWorld;
			await givenPlanOfToday(world, [BENCH, FLY]);
			await logTexts(world, BENCH, ['80 × 8']);
			await mustSwap(world, BENCH, 'Dumbbell Bench Press');
			await mustSwap(world, FLY, BENCH);
			await logTexts(world, BENCH, later);
			await mustFinish(world);
			await openNextDay(world, BENCH);
			return (await boxesOf(world, BENCH)).map((box) => box.last);
		};
		expect(await lastAfter(['85 × 6', '85 × 5'])).toEqual(['85 × 6', '85 × 5', undefined]);
		expect(await lastAfter([])).toEqual(['80 × 8', undefined, undefined]);
	});

	it('come from its own places before those of a joined Lifting Session, when no place shows it', async () => {
		expect(await lastWithJoinedPlace('joined-place')).toEqual(['85 × 6', undefined, undefined]);
	});

	it('come from its own places also when the id of the joined place is earlier', async () => {
		expect(await lastWithJoinedPlace('0')).toEqual(['85 × 6', undefined, undefined]);
	});

	it('show bodyweight as BW, and seconds with their unit', async () => {
		const { world, last } = await trained(['BW × 45', '102.25 × 120'], 'Plank');
		await openNextDay(world, 'Plank');
		expect(await last()).toEqual(['BW × 45 s', '102.25 × 120 s', undefined]);
	});

	it('are not on the page of a done Cycle Day', async () => {
		const { world } = await trained(['20 × 12']);
		await trainNextDay(world, { texts: ['–', '25 × 8'] });
		const { results } = (await world.training.cycleDay(await cycleDayPlace(world, 2)).read())!;
		expect(results?.[0].boxes.map((box) => box.text)).toEqual(['–', '25 × 8', '–']);
	});
});

describe('the start of the Log sheet', () => {
	it('is the Set itself when it is logged', async () => {
		const { world, open } = await trained(['20 × 12']);
		await openNextDay(world, 'Cable Fly');
		await logTexts(world, 'Cable Fly', ['25 × 8', '27.5 × 6.5']);
		expect(await open(2)).toEqual({ weight: '27.5', count: '6.5' });
	});

	it("takes today's bodyweight over last time's weight", async () => {
		const { world, open } = await trained(['20 × 12', '20 × 12']);
		await openNextDay(world, 'Cable Fly');
		await logTexts(world, 'Cable Fly', ['BW × 20']);
		expect(await open(2)).toEqual({ weight: '', count: '' });
	});

	it('is empty for a Set that last time did not have, with nothing logged today', async () => {
		const { world, open } = await trained(['20 × 12', '20 × 12', '20 × 12']);
		await openNextDay(world, 'Cable Fly', { sets: 4 });
		expect(await open(4)).toEqual({ weight: '', count: '' });
	});

	it('takes the nearest earlier Set, never a later one', async () => {
		const { world, open } = await trained(['20 × 12', '21 × 12', '22 × 12']);
		await openNextDay(world, 'Cable Fly', { sets: 4 });
		await logTexts(world, 'Cable Fly', ['–', '25 × 8', '30 × 5']);
		expect(await open(1)).toEqual({ weight: '20', count: '' });
		expect(await open(4)).toEqual({ weight: '30', count: '' });
	});
});

describe('whether the weight of a Set is known', () => {
	const known = async (world: LastTimeWorld) =>
		(await boxesOf(world, 'Cable Fly')).map((box) => box.weightKnown);

	it('is no for an Exercise never done before', async () => {
		const { world } = await trained();
		await openNextDay(world, 'Cable Fly');
		expect(await known(world)).toEqual([false, false, false]);
	});

	it.each(['20 × 12', 'BW × 12'])('is yes only for the Sets of last time, at %s', async (text) => {
		const { world } = await trained(['–', text]);
		await openNextDay(world, 'Cable Fly');
		expect(await known(world)).toEqual([false, true, false]);
	});

	it.each(['20 × 12', 'BW × 12'])('is yes from the Set logged today on, at %s', async (text) => {
		const { world } = await trained();
		await openNextDay(world, 'Cable Fly');
		await logTexts(world, 'Cable Fly', ['–', text]);
		expect(await known(world)).toEqual([false, true, true]);
	});
});
