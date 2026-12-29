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

test('a menu and a dialog that Forward brings back while they leave have the focus again', async ({
	page
}) => {
	await createProgram(page, 'Push Pull Legs', 4);
	await dayMenu(page).click();
	await expect(rename(page)).toBeFocused();
	await makeSlow(page, '--motion-exit-duration');

	const backAndForward = async (isLeaving: () => Promise<void>) => {
		await page.goBack();
		await isLeaving();
		await page.goForward();
	};
	await backAndForward(() => expect(dayMenu(page)).toBeFocused());
	await expect(rename(page)).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(dayMenu(page)).toHaveAttribute('aria-expanded', 'false');

	const dialog = page.getByRole('alertdialog', { name: 'Rename Workout Day', exact: true });
	const field = page.getByRole('textbox', { name: 'Workout Day name' });
	await page.reload();
	await dayMenu(page).click();
	await rename(page).click();
	await expect(field).toBeFocused();
	await makeSlow(page, '--motion-exit-duration');
	await backAndForward(() => expect(dialog).toHaveJSProperty('inert', true));
	await expect(field).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(dialog).toHaveJSProperty('inert', true);
});
