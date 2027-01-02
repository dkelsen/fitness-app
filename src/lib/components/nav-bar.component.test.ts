import { expect, it } from 'vitest';
import { colorOf } from '../testing/measure.js';
import {
	destination,
	expectCurrent,
	expectDestinations,
	expectNoSyncProblem,
	expectNotCurrent,
	showNavBar,
	type NavBarWorld
} from '../testing/nav-bar-screen.js';

const LIME = 'rgb(198, 244, 50)';

const colourOf = (world: NavBarWorld, name: string) => colorOf(destination(world, name).element());

it('On Progress, the navigation bar shows Progress in lime, and the Settings dot is off', async () => {
	const world = {} as NavBarWorld;
	await showNavBar(world, '/progress');

	await expectDestinations(world, ['Home', 'Programs', 'Exercises', 'Progress', 'Settings']);
	await expectCurrent(world, 'Progress');
	expect(colourOf(world, 'Progress')).toBe(LIME);
	for (const name of ['Home', 'Programs', 'Exercises', 'Settings']) {
		expectNotCurrent(world, name);
		expect(colourOf(world, name), name).not.toBe(LIME);
	}
	await expectNoSyncProblem(world);
});
