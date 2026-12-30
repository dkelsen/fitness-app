import { describe, expect, it } from 'vitest';
import { failStorageAfterRecords } from '../testing/failing-storage.js';
import {
	daysLater,
	givenCycleWith,
	logTexts,
	openNextDay,
	shownAsLastTime,
	trainNextDay
} from '../testing/last-time-world.js';
import {
	clearSet,
	loggingPage,
	loggingPlace,
	mustClear,
	mustFinish,
	mustLog,
	openLogging,
	openRedo
} from '../testing/logging-world.js';
import { mustWriteNote, notesOn, writeNote } from '../testing/note-world.js';
import { givenPlanOfToday, mustSwap, type SwapWorld as World } from '../testing/swap-world.js';
import {
	givenSkipped,
	openCycleDay,
	prescriptionIn,
	runningCycle
} from '../testing/training-world.js';

const FLY = 'Cable Fly';
const DUMBBELL = 'Dumbbell Fly';
const BENCH = 'Barbell Bench Press';

async function today(exercises = [FLY]) {
	const world = {} as World;
	await givenPlanOfToday(world, exercises);
	return world;
}

const noteOn = async (world: World, exercise = FLY) => (await notesOn(world, exercise)).today;

const lastNoteOn = async (world: World, exercise = FLY) => (await notesOn(world, exercise)).last;

async function clearOnlySet(world: World) {
	await mustClear(world, FLY, 1);
	return world.undo as () => Promise<{ ok: boolean }>;
}

describe('a Session Note before the first Set', () => {
	it('is not a Lifting Session', async () => {
		const world = await today();
		const before = await runningCycle(world);
		const dayBefore = await openCycleDay(world, 1);

		await mustWriteNote(world, FLY, 'Left shoulder tight');

		expect(await world.training.inProgress.read()).toBeNull();
		expect(await runningCycle(world)).toEqual(before);
		expect(await openCycleDay(world, 1)).toEqual(dayBefore);
		expect((await loggingPage(world)).inProgress).toBe(false);
	});

	it('moves into the Lifting Session at the first Set, also on another Exercise', async () => {
		const world = await today([FLY, BENCH]);
		await mustWriteNote(world, FLY, 'Left shoulder tight');

		await mustLog(world, { exercise: BENCH, number: 1 });

		expect(await noteOn(world)).toBe('Left shoulder tight');
		expect(await noteOn(world, BENCH)).toBe('');
	});

	it('moves with a swapped-out Exercise, and comes back with it', async () => {
		const world = await today([FLY]);
		await mustWriteNote(world, FLY, 'Left shoulder tight');
		await mustSwap(world, FLY, DUMBBELL);
		await mustLog(world, { exercise: DUMBBELL, number: 1 });

		await mustSwap(world, DUMBBELL, FLY);

		expect(await noteOn(world)).toBe('Left shoulder tight');
	});

	it('is hidden by a skip and shows again in the redo of that Cycle Day', async () => {
		const world = await today();
		await mustWriteNote(world, FLY, 'Left shoulder tight');
		await givenSkipped(world, 1);

		await openRedo(world, 1);
		expect(await noteOn(world)).toBe('Left shoulder tight');

		await mustLog(world, { exercise: FLY, number: 1 });
		expect(await noteOn(world)).toBe('Left shoulder tight');
	});

	it('changes the shown note when it is written again', async () => {
		const world = await today();
		await mustWriteNote(world, FLY, 'Zero pain');
		await mustWriteNote(world, FLY, '  A bit tight\n');

		expect(await noteOn(world)).toBe('A bit tight');
	});

	it('goes away with an empty text', async () => {
		const world = await today();
		await mustWriteNote(world, FLY, 'Left shoulder tight');
		await mustWriteNote(world, FLY, '  ');
		expect(await noteOn(world)).toBe('');

		await mustLog(world, { exercise: FLY, number: 1 });
		expect(await noteOn(world)).toBe('');
	});
});

describe('a Session Note in the redo of a done Cycle Day', () => {
	it("starts empty, with the first result's note as last session's note", async () => {
		const world = await today();
		await mustLog(world, { exercise: FLY, number: 1 });
		await mustWriteNote(world, FLY, 'Go heavier');
		await mustFinish(world);

		await openRedo(world, 1);
		expect(await notesOn(world, FLY)).toEqual({ today: '', last: 'Go heavier' });

		await mustWriteNote(world, FLY, 'Slower');
		await openRedo(world, 1);
		expect(await noteOn(world)).toBe('Slower');
		await mustLog(world, { exercise: FLY, number: 1 });
		expect(await notesOn(world, FLY)).toEqual({ today: 'Slower', last: 'Go heavier' });
	});

	it('does not take over the note that was kept before the first result', async () => {
		const world = await today();
		await mustWriteNote(world, FLY, 'Left shoulder tight');
		await mustLog(world, { exercise: FLY, number: 1 });
		await mustFinish(world);

		await openRedo(world, 1);

		expect(await noteOn(world)).toBe('');
	});
});

describe('a Session Note when the only Set is cleared', () => {
	it('stays, and stays through Undo', async () => {
		const world = await today();
		await mustLog(world, { exercise: FLY, number: 1 });
		await mustWriteNote(world, FLY, 'Go heavier');

		const undo = await clearOnlySet(world);
		expect((await loggingPage(world)).inProgress).toBe(false);
		expect(await noteOn(world)).toBe('Go heavier');

		expect(await undo()).toEqual({ ok: true });
		expect((await loggingPage(world)).inProgress).toBe(true);
		expect(await noteOn(world)).toBe('Go heavier');
	});

	it('is the note written last: in the Lifting Session, after an older kept note', async () => {
		const world = await today();
		await mustWriteNote(world, FLY, 'Zero pain');
		await mustLog(world, { exercise: FLY, number: 1 });
		await mustWriteNote(world, FLY, 'A bit tight');

		await clearOnlySet(world);

		expect(await noteOn(world)).toBe('A bit tight');
	});

	it('is the note written last: after the clear', async () => {
		const world = await today();
		await mustLog(world, { exercise: FLY, number: 1 });
		await mustWriteNote(world, FLY, 'Zero pain');
		await clearOnlySet(world);

		await mustWriteNote(world, FLY, 'A bit tight');

		expect(await noteOn(world)).toBe('A bit tight');
		await mustLog(world, { exercise: FLY, number: 1 });
		expect(await noteOn(world)).toBe('A bit tight');
	});

	it('stays removed when it was removed in the Lifting Session', async () => {
		const world = await today();
		await mustWriteNote(world, FLY, 'Zero pain');
		await mustLog(world, { exercise: FLY, number: 1 });
		await mustWriteNote(world, FLY, '');

		await clearOnlySet(world);

		expect(await noteOn(world)).toBe('');
	});

	it.each(['A bit tight', ''])(
		'Undo keeps the change to "%s" made after the clear',
		async (note) => {
			const world = await today();
			await mustLog(world, { exercise: FLY, number: 1 });
			await mustWriteNote(world, FLY, 'Zero pain');
			const undo = await clearOnlySet(world);
			await mustWriteNote(world, FLY, note);

			expect(await undo()).toEqual({ ok: true });

			expect(await noteOn(world)).toBe(note);
		}
	);

	it('stays when the only Set of a redo is cleared', async () => {
		const world = await today();
		await mustLog(world, { exercise: FLY, number: 1 });
		await mustWriteNote(world, FLY, 'Go heavier');
		await mustFinish(world);
		await openRedo(world, 1);
		await mustLog(world, { exercise: FLY, number: 1 });
		await mustWriteNote(world, FLY, 'Slower');

		await clearSet(world, FLY, 1);

		expect(await notesOn(world, FLY)).toEqual({ today: 'Slower', last: 'Go heavier' });
	});
});

it("last session's note does not come from a redo of that Cycle Day that has no Set", async () => {
	const world = await today();
	await mustLog(world, { exercise: FLY, number: 1 });
	await mustWriteNote(world, FLY, 'Go heavier');
	await mustFinish(world);
	await openRedo(world, 1);
	await mustWriteNote(world, FLY, 'Kept for the redo');
	await mustLog(world, { exercise: FLY, number: 1 });
	await mustWriteNote(world, FLY, 'Slower');
	await clearOnlySet(world);

	await openNextDay(world, FLY);

	expect(await lastNoteOn(world)).toBe('Go heavier');
});

describe('a Session Note and Swaps', () => {
	it('each Exercise keeps its own note in the Lifting Session', async () => {
		const world = await today();
		await mustLog(world, { exercise: FLY, number: 1 });
		await mustWriteNote(world, FLY, 'Go heavier');
		await mustSwap(world, FLY, DUMBBELL);
		expect(await noteOn(world, DUMBBELL)).toBe('');
		await mustWriteNote(world, DUMBBELL, 'Slower');

		await mustSwap(world, DUMBBELL, FLY);

		expect(await noteOn(world)).toBe('Go heavier');
		await mustSwap(world, FLY, DUMBBELL);
		expect(await noteOn(world, DUMBBELL)).toBe('Slower');
	});

	it.each([false, true])(
		'a note on an Exercise that was swapped out while the editor was open is kept (Set logged: %s)',
		async (logged) => {
			const world = await today();
			if (logged) await mustLog(world, { exercise: FLY, number: 1 });
			await mustSwap(world, FLY, DUMBBELL);

			await mustWriteNote(world, FLY, 'Left shoulder tight');

			expect(await noteOn(world, DUMBBELL)).toBe('');
			await mustSwap(world, DUMBBELL, FLY);
			expect(await noteOn(world)).toBe('Left shoulder tight');
		}
	);
});

describe("last session's note", () => {
	it('is the note of a Lifting Session that had the note before its first Set', async () => {
		const world = await today();
		await mustWriteNote(world, FLY, 'Go heavier');
		await mustLog(world, { exercise: FLY, number: 1 });
		await mustFinish(world);

		await openNextDay(world, FLY);

		expect(await notesOn(world, FLY)).toEqual({ today: '', last: 'Go heavier' });
	});

	it('comes with last time at another range, when no Set has the range of today', async () => {
		const world = {} as World;
		await givenCycleWith(world, [FLY]);
		await openNextDay(world, FLY, { from: 8, to: 10 });
		await logTexts(world, FLY, ['20 × 9']);
		await mustWriteNote(world, FLY, 'Go heavier');
		await mustFinish(world);

		await openNextDay(world, FLY, { from: 12, to: 15 });

		expect((await shownAsLastTime(world, FLY))[0].last).toBe('20 × 9');
		expect(await lastNoteOn(world)).toBe('Go heavier');
	});

	it('stays when a later Lifting Session has no Set of that Exercise', async () => {
		const world = {} as World;
		await givenCycleWith(world, [FLY, BENCH]);
		await openNextDay(world, FLY);
		await logTexts(world, FLY, ['20 × 9']);
		await mustWriteNote(world, FLY, 'Go heavier');
		await mustFinish(world);
		daysLater(world, 1);
		await openNextDay(world, FLY);
		await mustWriteNote(world, FLY, 'No time today');
		await logTexts(world, BENCH, ['80 × 8']);
		await mustFinish(world);

		await openNextDay(world, FLY);

		expect(await lastNoteOn(world)).toBe('Go heavier');
	});

	it('stays while the next Lifting Session is in progress, and goes away after it', async () => {
		const world = {} as World;
		await givenCycleWith(world, [FLY]);
		await openNextDay(world, FLY);
		await logTexts(world, FLY, ['20 × 9']);
		await mustWriteNote(world, FLY, 'Go heavier');
		await mustFinish(world);
		await openNextDay(world, FLY);
		await logTexts(world, FLY, ['22 × 9']);
		expect(await lastNoteOn(world)).toBe('Go heavier');
		await mustFinish(world);

		await openNextDay(world, FLY);

		expect(await lastNoteOn(world)).toBe('');
	});

	it('is not there for an Exercise that was never logged', async () => {
		const world = {} as World;
		await givenCycleWith(world, [FLY, BENCH]);
		await trainNextDay(world, { exercise: BENCH, texts: ['80 × 8'] });

		await openNextDay(world, FLY);

		expect(await lastNoteOn(world)).toBe('');
	});
});

it('a Session Note can go on an Exercise that was swapped in and out again', async () => {
	const world = await today([BENCH, FLY]);
	await mustLog(world, { exercise: FLY, number: 1 });
	await mustSwap(world, BENCH, DUMBBELL);
	await mustSwap(world, DUMBBELL, 'Dips');
	await mustWriteNote(world, DUMBBELL, 'Left shoulder tight');
	await mustSwap(world, 'Dips', DUMBBELL);
	expect(await noteOn(world, DUMBBELL)).toBe('Left shoulder tight');
});

describe('a Session Note is refused', () => {
	it('when the Exercise is not in the plan any more', async () => {
		const world = await today([FLY, BENCH]);
		const { id } = await prescriptionIn(world, 'Push', FLY);
		await world.programs.removePrescription(id);

		expect(await writeNote(world, FLY, 'Go heavier')).toEqual({
			ok: false,
			problem: 'This Exercise is not in the plan any more.'
		});
	});

	it('when the Lifting Session is finished', async () => {
		const world = await today();
		await mustLog(world, { exercise: FLY, number: 1 });
		await mustFinish(world);

		expect(await writeNote(world, FLY, 'Go heavier')).toEqual({
			ok: false,
			problem: "This Cycle Day can't be logged."
		});
	});

	it('when the Cycle does not run any more', async () => {
		const world = await today();
		const place = await loggingPlace(world);
		const { exerciseId } = (await loggingPage(world)).exercises[0];
		await world.training.end(place.cycleId);

		expect(await world.training.saveSessionNote(place, exerciseId, 'Go heavier')).toEqual({
			ok: false,
			problem: 'This Cycle is not running any more.'
		});
	});

	it('when the storage fails, with nothing changed', async () => {
		const world = await today();
		await mustWriteNote(world, FLY, 'Zero pain');
		const restore = failStorageAfterRecords(0);
		const saved = await writeNote(world, FLY, 'A bit tight').finally(restore);

		expect(saved.ok).toBe(false);
		await openLogging(world, 1);
		expect(await noteOn(world)).toBe('Zero pain');
	});
});
