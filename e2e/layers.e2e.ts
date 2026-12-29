import { expect, test, type Page } from '@playwright/test';
import { createProgram } from './programs.js';

const dayMenu = (page: Page) =>
	page.getByRole('button', { name: 'More actions for Day 1', exact: true });
const rename = (page: Page) => page.getByRole('menuitem', { name: 'Rename', exact: true });

const makeSlow = (page: Page, ...tokens: string[]) =>
	page.addStyleTag({
		content: `:root:root { ${tokens.map((token) => `${token}: 60s;`).join(' ')} }`
	});

test('the controls of a menu and a dialog work while these still open', async ({ page }) => {
	await createProgram(page, 'Push Pull Legs', 4);
	await dayMenu(page).click({ trial: true });
	await makeSlow(page, '--motion-spatial-fast', '--motion-spatial-default');

	await dayMenu(page).click();
	await rename(page).click();
	const dialog = page.getByRole('alertdialog', { name: 'Rename Workout Day', exact: true });
	await dialog.getByRole('textbox', { name: 'Workout Day name' }).fill('Push');
	await dialog.getByRole('button', { name: 'Save', exact: true }).click();

	await expect(page.getByRole('tab', { name: 'Push', exact: true })).toBeVisible();
});
