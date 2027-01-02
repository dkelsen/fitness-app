import { expect, test, type Page } from '@playwright/test';
import { goOffline } from './offline.js';
import { addOwnExercise, createProgram, pickInto } from './programs.js';
import { waitForServiceWorker } from './service-worker.js';
import { finishWithSetsMissing, logFirstSet, startCycle } from './training.js';

const main = (page: Page) => page.getByRole('main');
const card = (page: Page, day: number) =>
	main(page)
		.getByRole('listitem')
		.filter({ hasText: `Cycle Day ${day}` });

async function givenProgramWithNetworkOff(page: Page) {
	await addOwnExercise(page, 'Cable Fly');
	await createProgram(page, 'Push Pull Legs', 4);
	await renameFirstDay(page, 'Push');
	await pickInto(page, 'Push', ['Cable Fly']);
	await waitForServiceWorker(page);
	await goOffline(page.context());
}

async function renameFirstDay(page: Page, name: string) {
	await page.getByRole('button', { name: 'More actions for Day 1', exact: true }).click();
	await page.getByRole('menuitem', { name: 'Rename', exact: true }).click();
	const sheet = page.getByRole('alertdialog', { name: 'Rename Workout Day', exact: true });
	await sheet.getByRole('textbox', { name: 'Workout Day name' }).fill(name);
	await sheet.getByRole('button', { name: 'Save', exact: true }).click();
	await expect(page.getByRole('tab', { name, exact: true })).toBeVisible();
}

test('Start, log, reload, resume and finish, offline', async ({ page }) => {
	await givenProgramWithNetworkOff(page);

	await startCycle(page, 'Push Pull Legs');
	await card(page, 1).getByRole('link', { name: 'Start', exact: true }).click();
	await logFirstSet(page, 'Cable Fly', '20', '12');
	await page.reload();
	await main(page).getByRole('button', { name: 'Back', exact: true }).click();
	await card(page, 1).getByRole('link', { name: 'Resume', exact: true }).click();
	await finishWithSetsMissing(page, 'Finish with 2 Sets missing?');

	await expect(card(page, 1).getByText('Done', { exact: true })).toBeVisible();
	await card(page, 1).getByText('Push', { exact: true }).click();
	const sets = main(page).getByRole('list', { name: 'Sets of Cable Fly', exact: true });
	await expect(sets.getByRole('listitem').first()).toHaveText('20 × 12');
});
