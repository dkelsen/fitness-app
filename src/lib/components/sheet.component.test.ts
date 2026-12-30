import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { useFullMotion } from '../testing/full-motion.js';
import { handle, sheet } from '../testing/sheet-locators.js';
import {
	expectSlidesDownAndScrimFades,
	openSettledSheet,
	pressEnterOnHandleTwice
} from '../testing/sheet-screen.js';
import { renderExerciseEditor } from '../testing/muscle-sheet-screen.js';

async function onMuscleSheet() {
	await renderExerciseEditor('Sheet Test Row');
	await openSettledSheet('Primary Muscle');
}

it('The drag handle is a button with clear contrast: Enter on it expands, then closes the sheet', async () => {
	await onMuscleSheet();
	const line = handle('Primary Muscle').element().querySelector('span')!;
	expect(getComputedStyle(line).backgroundColor).toBe('rgb(139, 143, 152)');

	await pressEnterOnHandleTwice();

	await expect.element(sheet('Primary Muscle')).not.toBeInTheDocument();
	await expect
		.element(page.getByRole('dialog', { name: 'Edit Exercise', exact: true }))
		.toBeVisible();
});

it("The drag handle takes a tap on all of its 48 × 48 px target, also where the sheet's header meets it", async () => {
	await onMuscleSheet();

	const grab = handle('Primary Muscle').element();
	const box = grab.getBoundingClientRect();
	expect([box.width, box.height]).toEqual([48, 48]);
	const missed: string[] = [];
	for (let y = 1; y < 48; y += 2) {
		for (let x = 1; x < 48; x += 2) {
			const hit = document.elementFromPoint(box.left + x, box.top + y);
			if (!hit || !grab.contains(hit)) missed.push(`${x},${y}`);
		}
	}
	expect(missed).toEqual([]);
});

it('Done closes the sheet with the same 200 ms exit as a swipe: it slides down and its scrim fades', async () => {
	await useFullMotion();
	await onMuscleSheet();

	await page.getByRole('button', { name: 'Done', exact: true }).click();

	await expectSlidesDownAndScrimFades('Primary Muscle', 200);
});
