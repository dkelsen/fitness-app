import { expect, it } from 'vitest';
import {
	expectChosen,
	expectFormWithPlanOf,
	expectSwapped,
	openLoggingWith,
	pick,
	taps,
	type SwapWorld
} from '#lib/testing/swap-screen.js';

it('Swapping for today is the default', async () => {
	const world = {} as SwapWorld;
	await openLoggingWith(world, 'Barbell Bench Press');

	await pick(world, 'Dumbbell Bench Press');

	const [first, second] = await expectChosen(
		world,
		'This Lifting Session only',
		'Update the Workout Day'
	);
	expect(first.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(
		second.element().getBoundingClientRect().top
	);
	await taps(world, 'Swap');
	await expectFormWithPlanOf(
		world,
		'Dumbbell Bench Press',
		'This Lifting Session only',
		'Barbell Bench Press'
	);
	await taps(world, 'Save');
	await expectSwapped(world, 'Dumbbell Bench Press', 'Swapped to Dumbbell Bench Press');
});
