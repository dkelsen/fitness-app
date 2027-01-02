import { expect, type Page } from '@playwright/test';

const main = (page: Page) => page.getByRole('main');

export const openTopLevel = (page: Page, name: string) =>
	page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name, exact: true }).click();

export async function startCycle(page: Page, program: string) {
	await openTopLevel(page, 'Home');
	await main(page).getByRole('button', { name: 'Start a Cycle', exact: true }).click();
	const form = page.getByRole('dialog', { name: 'Start a Cycle', exact: true });
	await form.getByRole('radio', { name: new RegExp(`^${program}`) }).check();
	await form.getByRole('button', { name: 'Start', exact: true }).click();
	await expect(form).toBeHidden();
}

export async function logFirstSet(page: Page, exercise: string, weight: string, reps: string) {
	await main(page)
		.getByRole('button', { name: /^Set 1\b/ })
		.click();
	const sheet = page.getByRole('dialog', { name: `${exercise}, Set 1`, exact: true });
	await sheet.getByRole('textbox', { name: 'Weight' }).fill(weight);
	await sheet.getByRole('textbox', { name: 'Reps' }).fill(reps);
	await sheet.getByRole('button', { name: 'Log', exact: true }).click();
	await expect(sheet).toBeHidden();
}

export async function finishWithSetsMissing(page: Page, title: string | RegExp) {
	await main(page).getByRole('button', { name: 'Finish', exact: true }).click();
	await page
		.getByRole('alertdialog', { name: title, exact: true })
		.getByRole('button', { name: 'Finish', exact: true })
		.click();
}
