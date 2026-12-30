import { expect, it } from 'vitest';
import {
	addExercise,
	openExercisePage,
	valueOf,
	type ExerciseNoteWorld
} from '../testing/exercise-note-screen.js';
import { colorOf } from '../testing/measure.js';

it('Without a note', async () => {
	const world = {} as ExerciseNoteWorld;
	await addExercise(world, 'Seated Calf Raise');

	await openExercisePage(world);

	const others = ['Logged as', 'Primary Muscle'].map((label) => colorOf(valueOf(world, label)!));
	for (const label of ['Secondary Muscles', 'Exercise Note']) {
		const shown = valueOf(world, label);
		expect(shown?.textContent?.trim(), label).toBe('None');
		for (const other of others) expect(colorOf(shown!), label).toBe(other);
	}
});
