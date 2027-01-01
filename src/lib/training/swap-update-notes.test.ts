import { describe, expect, it } from 'vitest';
import { openNextDay } from '../testing/last-time-world.js';
import {
	loggingPage,
	clearAsOlderApp,
	mustFinish,
	mustLog,
	openLogging,
	openRedo
} from '../testing/logging-world.js';
import { mustWriteNote, notesOn } from '../testing/note-world.js';
import {
	givenPlanOfToday,
	mustSwap,
	mustUpdate,
	swapOf,
	type SwapWorld as World
} from '../testing/swap-world.js';
import { loggingPlace } from '../testing/logging-world.js';
import { openCycleDay } from '../testing/training-world.js';

const A = 'Barbell Bench Press';
const B = 'Dumbbell Bench Press';
const FLY = 'Cable Fly';
const PLAN = { sets: 4, from: 8, to: 10 };

const STATES: [string, (world: World) => Promise<void>][] = [
	['before the first Set', () => Promise.resolve()],
	['in a Lifting Session', (world) => mustLog(world, { exercise: FLY, number: 1 })],
	[
		'after a clear',
		async (world) => {
			await mustLog(world, { exercise: FLY, number: 1 });
			await clearAsOlderApp(world, FLY, 1);
		}
	],
	[
		'in a redo',
		async (world) => {
			await mustLog(world, { exercise: FLY, number: 1 });
			await mustFinish(world);
			await openRedo(world, 1);
		}
	]
];

async function today() {
	const world = {} as World;
	await givenPlanOfToday(world, [A, FLY], { sets: 3, from: 6, to: 8 });
	return world;
}

async function shows(world: World, exercise: string, note: string) {
	const { exercises } = await loggingPage(world);
	expect(exercises.map((one) => [one.exercise, one.sessionNote])).toEqual([
		[exercise, note],
		[FLY, '']
	]);
	const day = await openCycleDay(world, 1);
	const onDay = day.redoOf && !day.inProgress ? [] : day.exercises;
	for (const row of onDay) expect([exercise, FLY]).toContain(row.exercise);
}

describe.each(STATES)('Session Notes and a Swap in the Workout Day, %s', (_when, reach) => {
	it('stay with their own Exercise through the Swap back and each Undo', async () => {
		const world = await today();
		await reach(world);
		await mustWriteNote(world, A, 'Note of A');
		const place = await loggingPlace(world);
		const swap = await swapOf(world, A, B);
		await mustSwap(world, A, B);
		await shows(world, B, '');
		await mustWriteNote(world, B, 'Note of B');
		await mustUpdate(world, B, A, PLAN);
		await shows(world, A, 'Note of A');

		expect(await world.undo()).toEqual({ ok: true });
		await shows(world, B, 'Note of B');
		expect(await world.training.undoSwap(place, swap)).toEqual({ ok: true });
		await shows(world, A, 'Note of A');
	});

	it('are still there after the first Set, an update and its Undo', async () => {
		const world = await today();
		await reach(world);
		await mustWriteNote(world, A, 'Note of A');
		await mustUpdate(world, A, B, PLAN);
		await mustWriteNote(world, B, 'Note of B');
		await mustLog(world, { exercise: FLY, number: 2 });
		await shows(world, B, 'Note of B');

		expect(await world.undo()).toEqual({ ok: true });
		await shows(world, A, 'Note of A');
		await mustLog(world, { exercise: A, number: 1 });
		await mustFinish(world);
		await openLogging(world, 4);
		expect((await notesOn(world, A)).last).toBe('Note of A');
	});
});

it('a Swap back that follows the Workout Day keeps the other note through the first Set', async () => {
	const world = await today();
	await mustSwap(world, A, B);
	await mustWriteNote(world, B, 'Note of B');
	await mustSwap(world, B, A);
	await mustLog(world, { exercise: FLY, number: 1 });
	await mustSwap(world, A, B);
	await shows(world, B, 'Note of B');
	await mustLog(world, { exercise: B, number: 1 });
	await mustFinish(world);
	await openNextDay(world, A);
	await mustSwap(world, A, B);
	expect((await notesOn(world, B)).last).toBe('Note of B');
});
