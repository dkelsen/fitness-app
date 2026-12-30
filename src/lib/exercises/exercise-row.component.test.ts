import { beforeEach, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { expectNoBrowserPressLook, expectStateLayer, holdPress } from '../testing/press.js';
import ExerciseRow from './ExerciseRow.svelte';
import type { MuscleKey } from './muscles.js';

beforeEach(() => commands.emulateMotion('reduce'));

async function renderRow(name: string, primaryMuscle: MuscleKey) {
	const screen = await render(ExerciseRow, {
		exercise: {
			id: `row-${name}`,
			name,
			primaryMuscle,
			secondaryMuscles: [],
			timed: false,
			archived: false,
			note: ''
		}
	});
	await expect
		.element(screen.getByRole('button', { name: new RegExp(`^More actions for ${name}`) }))
		.toBeVisible();
	return screen;
}

it('A press on a row shows a state layer, and no browser tap highlight or text selection', async () => {
	const link = (await renderRow('Press Row', 'chest')).getByRole('link');

	const press = holdPress(link);

	await expectStateLayer(link.element(), press);
	expectNoBrowserPressLook(link.element());
});

it('The swipe action uses the outline icon, as the item page does', async () => {
	const screen = await renderRow('Icon Curl', 'biceps');

	const icon = screen.container.querySelector('.behind button svg')!;
	expect(getComputedStyle(icon).fill).toBe('none');
	expect(getComputedStyle(icon).stroke).not.toBe('none');
});
