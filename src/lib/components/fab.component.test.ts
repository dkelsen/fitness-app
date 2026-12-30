import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { expectStateLayerOverFill, holdPress, releasePress } from '../testing/press.js';
import Fab from './Fab.svelte';

const ACCENT = 'rgb(198, 244, 50)';

const fab = () => page.getByRole('button', { name: 'Add Exercise', exact: true });
const look = () => getComputedStyle(fab().element());

async function holdTheFab() {
	await render(Fab, { label: 'Add Exercise', onclick: () => {} });
	await expect.element(fab()).toBeVisible();
	await holdPress(fab());
	await expect.poll(() => fab().element().matches(':active')).toBe(true);
}

it('A press puts a state layer over the accent background, and the icon keeps its colour', async () => {
	await holdTheFab();

	await expectStateLayerOverFill(fab().element());
	expect(look().backgroundColor).toBe(ACCENT);
	expect(look().filter).toBe('none');
});

it('The state layer goes when the press ends', async () => {
	await holdTheFab();
	await releasePress();

	await expect.poll(() => look().backgroundImage).toBe('none');
	expect(look().backgroundColor).toBe(ACCENT);
});
