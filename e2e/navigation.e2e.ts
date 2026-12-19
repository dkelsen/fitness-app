import { expect, test, type Page } from '@playwright/test';
import { ELSEWHERE, comeFromElsewhere } from './elsewhere.js';
import { addFab } from './search.js';

const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
const destination = (page: Page, name: string) =>
	nav(page).getByRole('button', { name: new RegExp(`^${name}`) });

async function pick(page: Page, name: string) {
	await destination(page, name).click();
	await expect(destination(page, name)).toHaveAttribute('aria-current', 'page');
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test('the navigation bar has the five top-level destinations', async ({ page }) => {
	await page.goto('/');

	await expect(nav(page).getByRole('button')).toHaveText([
		'Home',
		'Programs',
		'Exercises',
		'History',
		'Settings'
	]);
});

test('Home → Programs → back lands on Home', async ({ page }) => {
	await page.goto('/');
	await pick(page, 'Programs');

	await page.goBack();

	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
	await expect(page).toHaveURL('/');
});

test('back from Home leaves the app', async ({ page }) => {
	await comeFromElsewhere(page);
	await page.goto('/');
	await pick(page, 'Programs');
	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();

	await page.goBack();

	await expect(page).toHaveURL(ELSEWHERE);
});

test('opened at /programs → back lands on Home, and back again leaves the app', async ({
	page
}) => {
	await comeFromElsewhere(page);
	await page.goto('/programs');
	await expect(page.getByRole('heading', { level: 1, name: 'Programs' })).toBeVisible();

	await page.goBack();

	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
	await expect(page).toHaveURL('/');
	await page.goBack();
	await expect(page).toHaveURL(ELSEWHERE);
});

test('opened at /programs → picking Home stays in the app', async ({ page }) => {
	await comeFromElsewhere(page);
	await page.goto('/programs');
	await expect(page.getByRole('heading', { level: 1, name: 'Programs' })).toBeVisible();

	await pick(page, 'Home');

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
	await expect(page.getByRole('heading', { level: 1, name: 'Exercises' })).toBeVisible();
	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
});

test('close a sheet, then pick another page → back lands on Home as a full page', async ({
	page
}) => {
	const dialog = page.getByRole('dialog', { name: 'New Exercise' });
	await page.goto('/');
	await pick(page, 'Exercises');
	await addFab(page).click();
	await dialog.getByRole('button', { name: 'Close', exact: true }).click();
	await expect(dialog).toBeHidden();
	await pick(page, 'Programs');

	await page.goBack();

	await expect(page).toHaveURL('/');
	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
	await expect(page.getByRole('heading', { level: 1, name: 'Programs' })).toHaveCount(0);
});

test('picking the current page adds no history entry', async ({ page }) => {
	await page.goto('/');
	await pick(page, 'Settings');

	await pick(page, 'Settings');

	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
});

test('the navigation bar shows the current page in lime and the Settings dot is off', async ({
	page
}) => {
	const lime = 'rgb(198, 244, 50)';
	await page.goto('/');
	await pick(page, 'History');

	await expect(nav(page).getByRole('button', { name: "Settings, changes can't sync" })).toHaveCount(
		0
	);

	await expect(destination(page, 'History')).toHaveCSS('color', lime);
	for (const other of ['Home', 'Programs', 'Exercises', 'Settings']) {
		await expect(destination(page, other)).not.toHaveCSS('color', lime);
	}
});

test('tapping the current destination again scrolls its page to the top', async ({ page }) => {
	const scroller = page.locator('#page-scroll');
	await page.goto('/');
	await pick(page, 'History');
	await page.evaluate(() => {
		const filler = document.createElement('div');
		filler.style.height = '3000px';
		document.querySelector('main')!.append(filler);
	});
	await scroller.evaluate((element) => element.scrollTo(0, 1000));
	await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBe(1000);

	await destination(page, 'History').click();

	await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBe(0);
});

async function goDeepInPrograms(page: Page) {
	await page.evaluate(() => {
		const link = document.createElement('a');
		link.href = '/programs/test-deep';
		link.textContent = 'Deeper';
		document.querySelector('main')!.append(link);
	});
	await page.getByRole('link', { name: 'Deeper' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Deep page' })).toBeVisible();
}

test('picking a page from deep under another lands on it', async ({ page }) => {
	await page.goto('/');
	await pick(page, 'Programs');
	await goDeepInPrograms(page);

	await pick(page, 'History');

	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
});

test('picking the page you are deep under lands on it', async ({ page }) => {
	await page.goto('/');
	await pick(page, 'Programs');
	await goDeepInPrograms(page);

	await pick(page, 'Programs');

	await expect(page).toHaveURL('/programs');
	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
});

test('Home → Programs → History → back lands on Home', async ({ page }) => {
	await page.goto('/');
	await pick(page, 'Programs');
	await pick(page, 'History');

	await page.goBack();

	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
	await expect(page).toHaveURL('/');
});

test('opened at a sub-page, the climb from Home plays no page motion, so the page takes taps at once', async ({
	page
}) => {
	await page.goto('/exercises/all');
	await expect(page.getByRole('heading', { level: 1, name: 'All Exercises' })).toBeVisible();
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
});
