import { afterEach, expect, it } from 'vitest';
import {
	hold,
	letGo,
	listOf,
	moveFingerTo,
	type HeldRowWorld
} from '../testing/held-row-screen.js';
import { boxOf } from '../testing/measure.js';
import { givenDayHolding, openProgramPage, rowOf } from '../testing/program-screen.js';

let world: HeldRowWorld;

afterEach(() => letGo(world));

async function holdCableFly() {
	world = {} as HeldRowWorld;
	await givenDayHolding(world, 'Push', ['Barbell Bench Press', 'Cable Fly', 'Plank']);
	await openProgramPage(world);
	await hold(world, 'Cable Fly');
}

const row = () => boxOf(rowOf(world, 'Cable Fly').element());
const list = () => boxOf(listOf(world).element());

it('A row held below the list stops at its bottom', async () => {
	await holdCableFly();
	await moveFingerTo(world, list().bottom + 200);

	await expect.poll(() => row().bottom).toBeCloseTo(list().bottom, 0);
});

it('A row held above the list stops at its top', async () => {
	await holdCableFly();
	await moveFingerTo(world, Math.max(list().top - 200, 1));

	await expect.poll(() => row().top).toBeCloseTo(list().top, 0);
});
