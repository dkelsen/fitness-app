import { afterEach, expect, it } from 'vitest';
import { useFullMotion } from '../testing/full-motion.js';
import {
	moveDownFromMenu,
	restoreRowMoves,
	type HeldRowWorld
} from '../testing/held-row-screen.js';
import { boxOf, nextFrame } from '../testing/measure.js';
import { givenDayHolding, openProgramPage, rowOf } from '../testing/program-screen.js';

afterEach(restoreRowMoves);

it('Move down slides the row to its new place', async () => {
	await useFullMotion();
	const world = {} as HeldRowWorld;
	await givenDayHolding(world, 'Push', ['Barbell Bench Press', 'Cable Fly', 'Plank']);
	await openProgramPage(world);

	await moveDownFromMenu(world, 'Barbell Bench Press');

	const row = rowOf(world, 'Barbell Bench Press').element();
	const end = world.start + boxOf(rowOf(world, 'Cable Fly').element()).height;
	const tops: number[] = [];
	await expect
		.poll(
			async () => {
				await nextFrame();
				tops.push(boxOf(row).top);
				return tops.at(-1);
			},
			{ timeout: 4000 }
		)
		.toBeCloseTo(end, 0);
	expect(tops.some((top) => top > world.start + 4 && top < end - 4)).toBe(true);
});
