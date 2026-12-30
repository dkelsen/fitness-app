import { expect, it } from 'vitest';
import {
	checkbox,
	openSheet,
	radio,
	renderExerciseEditor,
	type MuscleSheetWorld
} from '../testing/muscle-sheet-screen.js';

const labelColour = (control: Element) => getComputedStyle(control.parentElement!).color;

async function onPulldown(): Promise<MuscleSheetWorld> {
	return { screen: await renderExerciseEditor('Pulldown', 'lats', ['traps']) };
}

it('The chosen primary Muscle keeps the text colour', async () => {
	const world = await onPulldown();
	await openSheet(world, 'primary');

	await expect.element(radio(world, 'Lats')).toBeChecked();
	expect(labelColour(radio(world, 'Lats').element())).toBe(
		labelColour(radio(world, 'Chest').element())
	);
});

it('A ticked secondary Muscle keeps the text colour', async () => {
	const world = await onPulldown();
	await openSheet(world, 'secondary');

	await expect.element(checkbox(world, 'Traps')).toBeChecked();
	expect(labelColour(checkbox(world, 'Traps').element())).toBe(
		labelColour(checkbox(world, 'Chest').element())
	);
});
