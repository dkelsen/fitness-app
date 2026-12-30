import { afterEach, expect, it } from 'vitest';
import {
	dragOnto,
	hold,
	holdLower,
	inFront,
	letGo,
	moveFingerTo,
	type HeldRowWorld
} from '../testing/held-row-screen.js';
import { useFullMotion } from '../testing/full-motion.js';
import { boxOf, nextFrame, twoFrames } from '../testing/measure.js';
import { givenDayHolding, openProgramPage, rowOf } from '../testing/program-screen.js';

let world: HeldRowWorld;

afterEach(() => letGo(world));

async function onPush() {
	world = {} as HeldRowWorld;
	await givenDayHolding(world, 'Push', ['Barbell Bench Press', 'Cable Fly', 'Plank']);
	await openProgramPage(world);
}

it('The held row moves with the finger', async () => {
	await onPush();
	await hold(world, 'Plank');
	await moveFingerTo(world, world.pointerY - 30);

	const row = rowOf(world, 'Plank').element();
	const wanted = world.start - 30;
	await expect.poll(() => boxOf(row).top).toBeCloseTo(wanted, 0);
	for (let frame = 0; frame < 3; frame++) {
		await nextFrame();
		expect(boxOf(row).top).toBeCloseTo(wanted, 0);
	}
	const overlap = boxOf(rowOf(world, 'Cable Fly').element()).bottom - 4;
	expect(overlap).toBeGreaterThan(boxOf(row).top);
	expect(inFront(world, 'Plank', overlap)).toBe(true);
});

it('A row held a second time moves with the finger at once', async () => {
	await useFullMotion();
	await onPush();
	await dragOnto(world, 'Plank', 'Barbell Bench Press', 'top');
	await holdLower(world, 'Plank', 30);

	const row = rowOf(world, 'Plank').element();
	await twoFrames();
	for (let frame = 0; frame < 3; frame++) {
		expect(boxOf(row).top).toBeCloseTo(world.start + 30, 0);
		await nextFrame();
	}
});

it('A row dropped earlier does not cover the row held now', async () => {
	await onPush();
	await dragOnto(world, 'Barbell Bench Press', 'Cable Fly', 'bottom');
	await holdLower(world, 'Cable Fly', 30);

	const below = rowOf(world, 'Barbell Bench Press').element();
	await expect
		.poll(() => boxOf(rowOf(world, 'Cable Fly').element()).bottom)
		.toBeGreaterThan(boxOf(below).top + 8);
	expect(inFront(world, 'Cable Fly', boxOf(below).top + 4)).toBe(true);
});
