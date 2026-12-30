import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { openExercisePage, type ExercisePageWorld } from '../testing/exercise-page-screen.js';
import { useFullMotion } from '../testing/full-motion.js';
import { longPressByTouch } from '../testing/press.js';
import {
	expectTipExit,
	expectTipGrewDown,
	expectTipUnderButton,
	tabToAndPress,
	tipElement
} from '../testing/tooltip-screen.js';

const onExercisePage = (name: string) => openExercisePage({} as ExercisePageWorld, name, 'quads');

it('A tooltip grows down from its bar button, and leaves with a 200 ms exit', async () => {
	await useFullMotion();
	await onExercisePage('Grow Squat');
	const edit = page.getByRole('button', { name: 'Edit', exact: true });
	await expect.element(edit).toBeVisible();

	await longPressByTouch(edit.element() as HTMLElement);

	await expectTipGrewDown('Edit');
	await expectTipExit('Edit', 200);
});

it('Enter on Edit opens the dialog, and the "Close" tooltip shows under ✕, not where ✕ was while the dialog slid up', async () => {
	await useFullMotion();
	await onExercisePage('Enter Squat');

	await tabToAndPress('Edit', 'Enter');

	await expect.poll(() => tipElement('Close')?.checkVisibility()).toBe(true);
	await expectTipUnderButton('Close', 4);
});
