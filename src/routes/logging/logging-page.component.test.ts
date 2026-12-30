import { expect, it } from 'vitest';
import { page as browser } from 'vitest/browser';
import { expectBoxes, main } from '#lib/testing/logging-screen.js';
import { colorOf, colorOfToken } from '#lib/testing/measure.js';
import {
	givenDayPlanned,
	givenLastTime,
	logSets,
	openLoggingPage,
	openPage,
	setBox,
	type TrainingScreen
} from '#lib/testing/training-screen.js';

it('A new Lifting Session', async () => {
	const world = {} as TrainingScreen;
	const [done] = await givenDayPlanned('Push', [
		{ exercise: 'Barbell Bench Press', plan: { sets: 3, from: 6, to: 8 } },
		{ exercise: 'Cable Fly', plan: { sets: 2, from: 10, to: 12 } }
	]);
	await givenLastTime(done, ['80 × 8', '80 × 8', '80 × 7']);

	await openPage(world, '/');
	const day = main(world).getByRole('listitem').filter({ hasText: 'Push' }).first();
	await day.getByRole('link', { name: 'Start', exact: true }).click();

	const card = main(world).getByRole('listitem').filter({ hasText: 'Barbell Bench Press' });
	await expect.element(card.getByText('6–8 reps', { exact: true })).toBeVisible();
	const boxes = await expectBoxes(world, 'Barbell Bench Press', ['80 × 8', '80 × 8', '80 × 7']);
	expect(boxes.map(colorOf)).toEqual(boxes.map(() => colorOfToken('--muted')));
	await expectBoxes(world, 'Cable Fly', ['–', '–']);
	await expect.element(setBox(world, 1).first()).toBeVisible();
	expect(
		main(world)
			.getByRole('button', { name: /Finish/ })
			.elements()
	).toEqual([]);
});

it('Nothing scrolls sideways on a narrow phone', async () => {
	const world = {} as TrainingScreen;
	await browser.viewport(320, 800);
	const [planned] = await givenDayPlanned('Push', [{ exercise: 'Barbell Bench Press' }]);
	await logSets(planned, ['102.5 × 12.5']);

	await openLoggingPage(world);

	await expect.element(setBox(world, 1)).toHaveTextContent('102.5 × 12.5');
	const box = setBox(world, 1).element();
	const scroller = document.getElementById('page-scroll')!;
	expect(scroller.scrollWidth).toBeLessThanOrEqual(scroller.clientWidth);
	expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth);
	const range = document.createRange();
	range.selectNodeContents(box);
	const words = range.getBoundingClientRect();
	const edges = box.getBoundingClientRect();
	expect(words.left).toBeGreaterThanOrEqual(edges.left);
	expect(words.right).toBeLessThanOrEqual(edges.right);
	expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
});
