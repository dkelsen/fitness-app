import { expect, it, vi } from 'vitest';
import { useFullMotion } from '../testing/full-motion.js';
import {
	dragOutAndBack,
	recordWhereRowIsWhenRun,
	renderRow,
	swipeByShare,
	type World
} from '../testing/swipe-row-screen.js';
import { nextFrame } from '../testing/measure.js';

async function row(name: string) {
	const world = {} as World;
	await renderRow(world, name, 'Delete');
	return world;
}

it('Past the full-swipe point the action area fills with the danger colour, and a drag back runs nothing', async () => {
	const world = await row('Arm Squat');

	await dragOutAndBack(world, 70, 75, 70);

	expect(world.colours[1]).toBe('rgb(255, 93, 93)');
	expect(world.colours[0]).not.toBe('rgb(255, 93, 93)');
	await nextFrame();
	expect(world.run).not.toHaveBeenCalled();
});

it('A full swipe slides the row off before its action removes it', async () => {
	await useFullMotion();
	const world = await row('Slide Squat');
	recordWhereRowIsWhenRun(world);

	await swipeByShare(world, 70);

	await vi.waitFor(() => expect(world.run).toHaveBeenCalledOnce());
	expect(world.offWhenRun).toBeGreaterThanOrEqual(-1);
});
