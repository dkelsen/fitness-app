import { expect, test, type Page } from '@playwright/test';
import { ELSEWHERE, comeFromElsewhere } from './elsewhere.js';
import { addFab } from './search.js';

const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
const destination = (page: Page, name: string) =>
	nav(page).getByRole('button', { name: new RegExp(`^${name}`) });
const title = (page: Page, name: string) =>
	page.getByRole('heading', { level: 1, name, exact: true });

async function pick(page: Page, name: string) {
	await destination(page, name).click();
	await expect(destination(page, name)).toHaveAttribute('aria-current', 'page');
	await expect(title(page, name)).toBeVisible();
}

test('opened at a sub-page, the climb from Home plays no page motion, picking History from there and Back lands on Home, and Back again leaves the app', async ({
	page
}) => {
	await comeFromElsewhere(page);
	await page.goto('/exercises/all');
	await expect(title(page, 'All Exercises')).toBeVisible();
	const seen = await page.evaluate(
		() =>
			new Promise<string[]>((resolve) => {
				const kinds = new Set<string>();
				const look = () => {
					const kind = document.documentElement.dataset.transition;
					if (kind) kinds.add(kind);
				};
				const timer = setInterval(look, 10);
				setTimeout(() => {
					clearInterval(timer);
					resolve([...kinds]);
				}, 600);
				look();
			})
	);
	expect(seen).toEqual([]);
	const link = page.getByRole('link').filter({ hasText: /\w/ }).first();
	const box = (await link.boundingBox())!;
	const hit = await page.evaluate(
		([x, y]) => document.elementFromPoint(x, y)?.tagName,
		[box.x + 10, box.y + box.height / 2]
	);
	expect(hit).not.toBe('HTML');

	await pick(page, 'History');

	await page.goBack();
	await expect(title(page, 'Home')).toBeVisible();
	await expect(page).toHaveURL('/');
	await page.goBack();
	await expect(page).toHaveURL(ELSEWHERE);
});

test('back with a dialog open closes it and the page stays', async ({ page }) => {
	const dialog = page.getByRole('dialog', { name: 'New Exercise' });
	await page.goto('/');
	await pick(page, 'Exercises');
	await addFab(page).click();
	await expect(dialog).toBeVisible();

	await page.goBack();

	await expect(dialog).toBeHidden();
	await expect(title(page, 'Exercises')).toBeVisible();
	await page.goBack();
	await expect(title(page, 'Home')).toBeVisible();
});
