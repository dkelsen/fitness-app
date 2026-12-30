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

it('On History, the navigation bar shows History in lime, and the Settings dot is off', async () => {
	const world = {} as NavBarWorld;
	await showNavBar(world, '/history');

	await expectDestinations(world, ['Home', 'Programs', 'Exercises', 'History', 'Settings']);
	await expectCurrent(world, 'History');
	expect(colourOf(world, 'History')).toBe(LIME);
	for (const name of ['Home', 'Programs', 'Exercises', 'Settings']) {
		expectNotCurrent(world, name);
		expect(colourOf(world, name), name).not.toBe(LIME);
	}
	await expectNoSyncProblem(world);
});
