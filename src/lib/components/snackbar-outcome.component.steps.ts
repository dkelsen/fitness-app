import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { closeSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import {
	expectShownInside,
	sayOutcome,
	snackbarBox
} from '#lib/testing/snackbar-outcome-screen.js';

const LIVE = '[aria-live], [role="status"], [role="alert"], [role="log"]';

Given(
	'the snackbar says {string} after an Exercise named {string}',
	(_world: unknown, outcome: string, name: string) => sayOutcome(outcome, name)
);

Then('the word {string} shows inside the snackbar', (_world: unknown, word: string) => {
	expectShownInside(word);
});

let region: Element | undefined;

Then('the snackbar text is inside exactly one live region', () => {
	const box = snackbarBox();
	const regions = [...document.querySelectorAll(LIVE)].filter(
		(live) => live.contains(box) || box.contains(live)
	);
	expect(regions).toHaveLength(1);
	region = regions[0];
});

Then('that live region stays after the snackbar closes', async () => {
	closeSnackbar();
	await expect.element(page.getByRole('button', { name: 'Close message' })).not.toBeInTheDocument();
	expect(region?.isConnected).toBe(true);
});
