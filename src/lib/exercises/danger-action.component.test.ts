import { expect, it } from 'vitest';
import { main, openExercisePage, type ExercisePageWorld } from '../testing/exercise-page-screen.js';
import { colorOf } from '../testing/measure.js';

const DESIGN_MD_DANGER = 'rgb(255, 93, 93)';
const DESIGN_MD_DANGER_SOFT = 'rgb(214, 92, 92)';
const DESIGN_MD_INK = 'rgb(237, 237, 237)';

it('On the page of an Exercise, Delete in the app bar is the soft danger red and Edit is neutral', async () => {
	const world = {} as ExercisePageWorld;
	await openExercisePage(world, 'Danger Lunge', 'quads');
	const action = (label: string) => main(world).getByRole('button', { name: label, exact: true });

	await expect.element(action('Delete')).toBeVisible();
	await expect.element(action('Edit')).toBeVisible();
	const deleteColour = colorOf(action('Delete').element());
	const editColour = colorOf(action('Edit').element());
	expect(deleteColour).not.toBe(DESIGN_MD_DANGER);
	expect(deleteColour).toBe(DESIGN_MD_DANGER_SOFT);
	expect(editColour).not.toBe(DESIGN_MD_DANGER);
	expect(editColour).toBe(DESIGN_MD_INK);
	expect(editColour).not.toBe(deleteColour);
});
