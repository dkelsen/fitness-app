import { expect, it } from 'vitest';
import { useFullMotion } from '../testing/full-motion.js';
import { heightOf } from '../testing/measure.js';
import { sheet } from '../testing/sheet-locators.js';
import {
	dragUpHoldAndLetGo,
	expectFullHeight,
	listOf,
	openSettledSheet
} from '../testing/sheet-screen.js';
import { renderExerciseEditor } from '../testing/muscle-sheet-screen.js';

it('At half height, a drag up on a scrolled list grows the sheet from its bottom edge', async () => {
	await useFullMotion();
	await renderExerciseEditor('Sheet Test Row', 'obliques');
	await openSettledSheet('Primary Muscle');
	const height = () => heightOf(sheet('Primary Muscle').element());
	await expect.poll(height).toBeLessThanOrEqual(innerHeight / 2 + 1);
	const halfHeight = height();
	await expect.poll(() => listOf('Primary Muscle').scrollTop).toBeGreaterThan(0);

	const { held, tops } = await dragUpHoldAndLetGo('Obliques', 200);

	expect(held.height).toBeGreaterThan(halfHeight + 100);
	expect(held.bottom).toBeCloseTo(innerHeight, 0);
	for (let at = 1; at < tops.length; at++) {
		expect(tops[at]).toBeLessThanOrEqual(tops[at - 1] + 1);
	}
	expectFullHeight('Primary Muscle');
});
