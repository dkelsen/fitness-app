import { expect, test, type Page } from '@playwright/test';
import { addFromSearch, searchFor } from './search.js';

const sheet = (page: Page) => page.getByRole('dialog', { name: 'Add Exercise' });
const muscles = (page: Page) => page.getByRole('dialog', { name: /Muscles?$/ });

async function openExercises(page: Page) {
	await page.goto('/exercises');
	await expect(page.getByRole('heading', { level: 1, name: 'Exercises' })).toBeAttached();
	await expect(page.getByText(/^\d+ Exercises?$/)).toBeVisible();
}

async function startAdding(page: Page, name: string, primary = 'Side delts') {
	await searchFor(page, name);
	await addFromSearch(page, name).click();
	await expect(sheet(page)).toBeVisible();
	await expect(sheet(page).getByRole('textbox', { name: 'Name' })).toHaveValue(name);
	await sheet(page)
		.getByRole('button', { name: /^Primary Muscle/ })
		.click();
	await muscles(page).getByRole('radio', { name: primary, exact: true }).click();
	await muscles(page).getByRole('button', { name: 'Done', exact: true }).click();
	await expect(muscles(page)).toBeHidden();
}

const uniqueName = (base: string) => `${base} ${crypto.randomUUID().slice(0, 6)}`;

test('adds an Exercise from search and opens its page', async ({ page }) => {
	const name = uniqueName('Cable Lateral Raise');
	await openExercises(page);

	await startAdding(page, name);
	await sheet(page)
		.getByRole('button', { name: /^Secondary Muscle/ })
		.click();
	await muscles(page).getByRole('checkbox', { name: 'Traps', exact: true }).click();
	await expect(muscles(page).getByRole('checkbox', { name: 'Traps', exact: true })).toBeChecked();
	await muscles(page).getByRole('button', { name: 'Done', exact: true }).click();
	await expect(muscles(page)).toBeHidden();
	await sheet(page).getByRole('button', { name: 'Save' }).click();

	await expect(sheet(page)).toBeHidden();
	await expect(page).toHaveURL(/\/exercises\/[0-9a-f-]{36}$/);
	const main = page.getByRole('main');
	await expect(main.getByRole('heading', { level: 1, name })).toBeVisible();
	await expect(main.getByText('Shoulders', { exact: true })).toBeVisible();
	await expect(main.getByText('Side delts', { exact: true })).toBeVisible();
	await expect(main.getByText('Traps', { exact: true })).toBeVisible();
	await expect(main.getByText('Weight × reps', { exact: true })).toBeVisible();

	await page.goBack();
	await expect(page).toHaveURL(/\/exercises$/);
	await expect(sheet(page)).toBeHidden();
});

test('a saved Exercise shows no name error and no match while its dialog closes', async ({
	page
}) => {
	await page.addInitScript(() => {
		const go = history.go.bind(history);
		history.go = (delta?: number) => void setTimeout(() => go(delta), 300);
	});
	const name = uniqueName('Flash Raise');
	await openExercises(page);
	await startAdding(page, name);
	await page.evaluate(() => {
		const seen: string[] = [];
		Object.assign(globalThis, { seen });
		new MutationObserver(() => {
			const dialog = document.querySelector(
				'[role="dialog"][aria-labelledby="exercise-add-title"]'
			);
			const alert = dialog?.querySelector('[role="alert"]')?.textContent;
			const match = dialog?.querySelector('[aria-labelledby="already"]')?.textContent;
			for (const text of [alert, match]) if (text && !seen.includes(text)) seen.push(text);
		}).observe(document.body, { subtree: true, childList: true, characterData: true });
	});

	await sheet(page).getByRole('button', { name: 'Save' }).click();

	await expect(page.getByRole('main').getByRole('heading', { level: 1, name })).toBeVisible();
	await expect(sheet(page)).toBeHidden();
	expect(await page.evaluate(() => (globalThis as unknown as { seen: string[] }).seen)).toEqual([]);
});
