import { expect, test, type Page } from '@playwright/test';
import { goOffline } from './offline.js';
import { addOwnExercise, createProgram, pickInto } from './programs.js';
import { waitForServiceWorker } from './service-worker.js';

const main = (page: Page) => page.getByRole('main');

const openTopLevel = (page: Page, name: string) =>
	page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name, exact: true }).click();

async function finishLiftingSession(page: Page, exercise: string, weight: string, reps: string) {
	await openTopLevel(page, 'Home');
	await main(page).getByRole('button', { name: 'Start a Cycle', exact: true }).click();
	const form = page.getByRole('dialog', { name: 'Start a Cycle', exact: true });
	await form.getByRole('radio', { name: /^Push Pull Legs/ }).check();
	await form.getByRole('button', { name: 'Start', exact: true }).click();
	await expect(form).toBeHidden();
	await main(page).getByRole('link', { name: 'Start', exact: true }).first().click();
	await main(page)
		.getByRole('button', { name: /^Set 1\b/ })
		.click();
	const sheet = page.getByRole('dialog', { name: `${exercise}, Set 1`, exact: true });
	await sheet.getByRole('textbox', { name: 'Weight' }).fill(weight);
	await sheet.getByRole('textbox', { name: 'Reps' }).fill(reps);
	await sheet.getByRole('button', { name: 'Log', exact: true }).click();
	await expect(sheet).toBeHidden();
	await main(page).getByRole('button', { name: 'Finish', exact: true }).click();
	await page
		.getByRole('alertdialog', { name: /^Finish with/ })
		.getByRole('button', { name: 'Finish', exact: true })
		.click();
	await expect(main(page).getByText('Done', { exact: true })).toBeVisible();
}

test('A finished Lifting Session shows in Progress offline', async ({ page }) => {
	await addOwnExercise(page, 'Bench Press');
	await createProgram(page, 'Push Pull Legs', 4);
	await pickInto(page, 'Day 1', ['Bench Press']);
	await waitForServiceWorker(page);
	await goOffline(page.context());
	await finishLiftingSession(page, 'Bench Press', '50', '8');

	await openTopLevel(page, 'Progress');
	await main(page).getByRole('link', { name: 'Bench Press' }).click();

	await expect(
		main(page).locator('dl > div').filter({ hasText: 'Latest' }).getByRole('definition')
	).toHaveText('50 × 8');
});
