import { expect, test, type Page } from '@playwright/test';
import { goOffline } from './offline.js';
import { addOwnExercise, createProgram, pickInto } from './programs.js';
import { waitForServiceWorker } from './service-worker.js';
import { finishWithSetsMissing, logFirstSet, openTopLevel, startCycle } from './training.js';

const main = (page: Page) => page.getByRole('main');

async function finishLiftingSession(page: Page, exercise: string, weight: string, reps: string) {
	await startCycle(page, 'Push Pull Legs');
	await main(page).getByRole('link', { name: 'Start', exact: true }).first().click();
	await logFirstSet(page, exercise, weight, reps);
	await finishWithSetsMissing(page, /^Finish with/);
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
