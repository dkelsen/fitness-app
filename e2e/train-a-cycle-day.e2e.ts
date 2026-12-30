import { expect, test, type Page } from '@playwright/test';
import { goOffline } from './offline.js';
import { addOwnExercise, createProgram, pickInto } from './programs.js';
import { waitForServiceWorker } from './service-worker.js';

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

async function openHome(page: Page) {
	await page
		.getByRole('navigation', { name: 'Main' })
		.getByRole('button', { name: 'Home', exact: true })
		.click();
}

async function startCycle(page: Page, program: string) {
	await openHome(page);
	await main(page).getByRole('button', { name: 'Start a Cycle', exact: true }).click();
	const form = page.getByRole('dialog', { name: 'Start a Cycle', exact: true });
	await form.getByRole('radio', { name: new RegExp(`^${program}`) }).check();
	await form.getByRole('button', { name: 'Start', exact: true }).click();
	await expect(form).toBeHidden();
}

async function logFirstSet(page: Page, weight: string, reps: string) {
	await main(page)
		.getByRole('button', { name: /^Set 1\b/ })
		.click();
	const sheet = page.getByRole('dialog', { name: 'Cable Fly, Set 1', exact: true });
	await sheet.getByRole('textbox', { name: 'Weight' }).fill(weight);
	await sheet.getByRole('textbox', { name: 'Reps' }).fill(reps);
	await sheet.getByRole('button', { name: 'Log', exact: true }).click();
	await expect(sheet).toBeHidden();
}

test('Start, log, reload, resume and finish, offline', async ({ page }) => {
	await givenProgramWithNetworkOff(page);

	await startCycle(page, 'Push Pull Legs');
	await card(page, 1).getByRole('link', { name: 'Start', exact: true }).click();
	await logFirstSet(page, '20', '12');
	await page.reload();
	await main(page).getByRole('button', { name: 'Back', exact: true }).click();
	await card(page, 1).getByRole('link', { name: 'Resume', exact: true }).click();
	await main(page).getByRole('button', { name: 'Finish', exact: true }).click();
	await page
		.getByRole('alertdialog', { name: 'Finish with 2 Sets missing?', exact: true })
		.getByRole('button', { name: 'Finish', exact: true })
		.click();

	await expect(card(page, 1).getByText('Done', { exact: true })).toBeVisible();
	await card(page, 1).getByText('Push', { exact: true }).click();
	const sets = main(page).getByRole('list', { name: 'Sets of Cable Fly', exact: true });
	await expect(sets.getByRole('listitem').first()).toHaveText('20 × 12');
});
