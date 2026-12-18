// Material 3 behaviour found missing in a check of every page (#67): the keyboard in the
// ⋮ menu, the full-screen dialog and the sheet; the empty Archived and Added by you lists;
// 48px targets on the Exercises page and in the add dialog; the M3 list-item rows; and the
// search hint that names what it searches; the search app bar on /exercises.
// Signed out, so each test has only its own Exercises.
import { expect, test, type Page } from '@playwright/test';
import { addFab, addFromSearch, closeSearch, searchBar, searchField, searchFor } from './search.js';

const focusedName = (page: Page) =>
	page.evaluate(() => {
		const at = document.activeElement as HTMLElement | null;
		return at?.getAttribute('aria-label') ?? at?.textContent?.trim() ?? '';
	});
const focusIsIn = (page: Page, selector: string) =>
	page.evaluate((selector) => !!document.activeElement?.closest(selector), selector);

/** Adds an Exercise and stays on its page. */
async function addExercise(page: Page, name: string) {
	const dialog = page.getByRole('dialog', { name: 'New Exercise' });
	await page.goto('/exercises');
	await searchFor(page, name);
	await addFromSearch(page, name).click();
	await dialog.getByRole('button', { name: /^Primary muscle/ }).click();
	await page
		.getByRole('dialog', { name: 'Primary muscle' })
		.getByRole('radio', { name: 'Quads', exact: true })
		.click();
	await dialog.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test('the ⋮ menu closes on Tab, and focus comes back to ⋮ when a tap outside closes it', async ({
	page
}) => {
	await page.goto('/exercises/all');
	const more = page.getByRole('button', { name: /^More actions for/ }).first();
	await more.click();
	await expect(page.getByRole('menu')).toBeVisible();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('menu')).toHaveCount(0);

	await more.click();
	await expect(page.getByRole('menu')).toBeVisible();
	await page.mouse.click(20, 300);
	await expect(page.getByRole('menu')).toHaveCount(0);
	await expect(more).toBeFocused();
});

test('the full-screen dialog takes focus, keeps Tab inside, closes on Esc and gives focus back', async ({
	page
}) => {
	await addExercise(page, 'Audit Squat');
	const edit = page.getByRole('button', { name: 'Edit' });
	await edit.click();
	const dialog = page.getByRole('dialog', { name: 'Edit Exercise' });
	await expect(dialog).toBeVisible();
	expect(await focusIsIn(page, '[role=dialog]')).toBe(true);
	for (let i = 0; i < 15; i++) await page.keyboard.press('Tab');
	expect(await focusIsIn(page, '[role=dialog]')).toBe(true);
	await page.keyboard.press('Shift+Tab');
	expect(await focusIsIn(page, '[role=dialog]')).toBe(true);
	await page.keyboard.press('Escape');
	await expect(dialog).toHaveCount(0);
	await expect(edit).toBeFocused();
});

test('Esc on a full-screen dialog with changes asks "Discard changes?"', async ({ page }) => {
	await addExercise(page, 'Audit Lunge');
	await page.getByRole('button', { name: 'Edit' }).click();
	await page.getByLabel(/^Name/).fill('Audit Lunge 2');
	await page.keyboard.press('Escape');
	await expect(page.getByRole('alertdialog', { name: 'Discard changes?' })).toBeVisible();
});

test('a sheet keeps Tab inside and closes on Esc', async ({ page }) => {
	await addExercise(page, 'Audit Press');
	await page.getByRole('button', { name: 'Edit' }).click();
	await page.getByRole('button', { name: /^Secondary muscle/ }).click();
	const sheet = page.getByRole('dialog', { name: 'Secondary muscles' });
	await expect(sheet).toBeVisible();
	for (let i = 0; i < 60; i++) await page.keyboard.press('Tab');
	expect(await focusIsIn(page, '.sheet')).toBe(true);
	await page.keyboard.press('Escape');
	await expect(sheet).toHaveCount(0);
	await expect(page.getByRole('dialog', { name: 'Edit Exercise' })).toBeVisible();
	expect(await focusedName(page)).toMatch(/^Secondary muscle/);
});

test('in the secondary Muscle sheet, the primary Muscle is disabled at 38% and the group subheaders stand apart', async ({
	page
}) => {
	await addExercise(page, 'Audit Split Squat');
	await page.getByRole('button', { name: 'Edit' }).click();
	await page.getByRole('button', { name: /^Secondary muscle/ }).click();
	const sheet = page.getByRole('dialog', { name: 'Secondary muscles' });
	const off = sheet.locator('label', { has: page.getByRole('checkbox', { name: 'Quads' }) });
	await expect(off.getByRole('checkbox')).toBeDisabled();
	const look = (selector: string) =>
		sheet
			.locator(selector)
			.first()
			.evaluate((el) => {
				const style = getComputedStyle(el);
				return { color: style.color, opacity: style.opacity };
			});
	// M3: disabled content is on-surface at 38%; a subheader has its own colour.
	const offText = await off
		.locator('span')
		.first()
		.evaluate((el) => getComputedStyle(el).opacity);
	expect(offText).toBe('0.38');
	const heading = await look('.grp');
	const item = await look('label.m:not(.off)');
	expect(heading.color).not.toBe(item.color);
	expect(heading.color).not.toBe(await off.evaluate((el) => getComputedStyle(el).color));
	// The primary Muscle sheet uses the same subheaders.
	await page.keyboard.press('Escape');
	await page.getByRole('button', { name: /^Primary muscle/ }).click();
	const primary = page.getByRole('dialog', { name: 'Primary muscle' });
	expect(
		await primary
			.locator('.grp')
			.first()
			.evaluate((el) => getComputedStyle(el).color)
	).toBe(heading.color);
});

/** The divider widths around each list item: [top, bottom] in px, for each item in order. */
const dividers = (page: Page, selector: string) =>
	page.locator(selector).evaluateAll((items) =>
		items.map((item) => {
			const style = getComputedStyle(item);
			return [parseFloat(style.borderTopWidth), parseFloat(style.borderBottomWidth)];
		})
	);

test('dividers go between list items only: none under the last item of a group', async ({
	page
}) => {
	// A Muscle Group page: each Muscle's rows.
	await page.goto('/exercises/arms');
	const section = page.getByRole('main').locator('section').first();
	await expect(section.locator('.exrow').first()).toBeVisible();
	const rows = await dividers(page, 'main section:first-of-type .exrow');
	expect(rows.length).toBeGreaterThan(1);
	expect(rows[0]).toEqual([0, 0]);
	expect(rows.at(-1)![1]).toBe(0);
	expect(rows.slice(1).every(([top]) => top === 1)).toBe(true);

	// The primary Muscle sheet: the Muscles of each Muscle Group.
	await page.goto('/exercises');
	await searchFor(page, 'Audit Divider');
	await addFromSearch(page, 'Audit Divider').click();
	await page.getByRole('button', { name: /^Primary muscle/ }).click();
	await expect(page.getByRole('dialog', { name: 'Primary muscle' })).toBeVisible();
	const muscles = await page.locator('.sheet .list > *').evaluateAll((items) =>
		items.map((item) => ({
			heading: item.classList.contains('grp'),
			top: parseFloat(getComputedStyle(item).borderTopWidth),
			bottom: parseFloat(getComputedStyle(item).borderBottomWidth)
		}))
	);
	muscles.forEach((item, i) => {
		const previous = muscles[i - 1];
		expect(item.bottom, `item ${i}`).toBe(0);
		// A line only between two Muscles: never after a heading, never before one.
		expect(item.top, `item ${i}`).toBe(!item.heading && previous && !previous.heading ? 1 : 0);
	});
});

test('Archived and Added by you show an empty card when they list nothing', async ({ page }) => {
	await page.goto('/exercises/archived');
	await expect(page.getByText('No Archived Exercises')).toBeVisible();
	await expect(page.getByRole('main')).not.toContainText('hidden when picking');
	await page.goto('/exercises/added');
	await expect(page.getByText('No Exercises added by you')).toBeVisible();
	await expect(page.getByRole('main')).not.toContainText('Tap +');
});

test('the links on the Exercises page are 48px tall, and the search hint names Exercises', async ({
	page
}) => {
	await page.goto('/exercises');
	const all = page.getByRole('link', { name: /^All Exercises/ });
	expect((await all.boundingBox())!.height).toBeGreaterThanOrEqual(48);
	await expect(searchBar(page)).toHaveText('Search Exercises');
	await page.goto('/exercises/archived');
	await expect(searchBar(page)).toBeVisible();
	await expect(addFab(page)).toHaveCount(0);
});

test('on /exercises the search bar is the top app bar; a sub-page has its title and the bar under it', async ({
	page
}) => {
	await page.goto('/exercises');
	const bar = page.locator('header.row');
	await expect(bar.getByRole('button', { name: 'Search Exercises', exact: true })).toBeVisible();
	// The title is the h1 for screen readers only: the search hint and the navigation bar name the page.
	const title = page.getByRole('heading', { level: 1, name: 'Exercises' });
	await expect(title).toBeAttached();
	expect((await title.boundingBox())!.width).toBeLessThanOrEqual(1);
	// M3 search app bar: the 56px bar with M3's 24px unfocused margin above it and at each
	// side, and 24px of room under it before the content.
	const pill = (await searchBar(page).boundingBox())!;
	const width = page.viewportSize()!.width;
	expect(pill.height).toBe(56);
	expect(pill.y).toBe(24);
	expect(pill.x).toBe(24);
	expect(width - (pill.x + pill.width)).toBe(24);
	const content = (await page.locator('main > .content').boundingBox())!;
	expect(content.y).toBeGreaterThanOrEqual(pill.y + pill.height + 24);
	// The page margin is M3's 24px too, so the content lines up with the bar.
	const first = (await page.locator('main > .content > *').first().boundingBox())!;
	expect(first.x).toBe(pill.x);
	// Focused search opens as M3's full-screen view: a flat header, the text where the hint
	// was, and no outline on the field after a tap.
	const hint = (await searchBar(page).locator('span').boundingBox())!;
	await searchBar(page).click();
	const field = searchField(page);
	await expect(field).toBeFocused();
	const box = (await field.boundingBox())!;
	expect(Math.abs(box.x - hint.x)).toBeLessThanOrEqual(1);
	expect(Math.abs(box.y + box.height / 2 - (hint.y + hint.height / 2))).toBeLessThanOrEqual(1);
	expect(await field.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
	await closeSearch(page);

	await page.goto('/exercises/all');
	await expect(page.getByRole('heading', { level: 1, name: 'All Exercises' })).toBeVisible();
	await expect(bar.getByRole('button', { name: 'Search Exercises', exact: true })).toHaveCount(0);
	await expect(searchBar(page)).toBeVisible();
});

const middle = (box: { y: number; height: number }) => box.y + box.height / 2;

test('a row is an M3 list item: the name, the Muscle on the line below, and ⋮ centred', async ({
	page
}) => {
	await addExercise(page, 'Audit Row Press');
	await page.goto('/exercises/added');
	const row = page.locator('.exrow', { has: page.getByRole('link', { name: /^Audit Row Press/ }) });
	const more = row.getByRole('button', { name: /^More actions/ });
	await expect(more).toBeVisible();
	const link = (await row.getByRole('link').boundingBox())!;
	const title = (await row.locator('.name').boundingBox())!;
	const support = (await row.locator('.support').boundingBox())!;
	const menu = (await more.boundingBox())!;
	// Two lines: the name, then the Muscle under it, at the same left edge; ⋮ is centred.
	expect(title.height).toBeLessThan(30);
	expect(support.y).toBeGreaterThanOrEqual(title.y + title.height - 1);
	expect(Math.abs(support.x - title.x)).toBeLessThanOrEqual(1);
	expect(Math.abs(middle(link) - middle(menu))).toBeLessThanOrEqual(2);
});

test('a row of three lines (a name that wraps, then the Muscle) puts ⋮ at the top', async ({
	page
}) => {
	const name = 'Barbell Close-Grip Bench Press With A Long Pause Wrap';
	await addExercise(page, name);
	await page.goto('/exercises/added');
	const row = page.locator('.exrow', { has: page.getByRole('link', { name: /^Barbell Close/ }) });
	const more = row.getByRole('button', { name: /^More actions/ });
	await expect(more).toBeVisible();
	const link = (await row.getByRole('link').boundingBox())!;
	const title = (await row.locator('.name').boundingBox())!;
	const support = (await row.locator('.support').boundingBox())!;
	// The name wraps to two lines; the Muscle is under it, at the same left edge.
	expect(title.height).toBeGreaterThan(30);
	expect(support.y).toBeGreaterThanOrEqual(title.y + title.height - 1);
	expect(Math.abs(support.x - title.x)).toBeLessThanOrEqual(1);
	expect(link.height).toBeGreaterThanOrEqual(88);
	// M3: a list item of three or more lines top-aligns its elements.
	await expect.poll(async () => (await more.boundingBox())!.y - link.y).toBeLessThanOrEqual(1);
	expect(middle((await more.boundingBox())!)).toBeLessThan(middle(link) - 10);
});

test('in the add dialog, Logged as and each "Already have it?" match are 48px tall', async ({
	page
}) => {
	const name = 'Audit Hack Squat';
	await addExercise(page, name);
	await page.goto('/exercises');
	await searchFor(page, 'Audit Hack');
	await addFromSearch(page).click();
	const dialog = page.getByRole('dialog', { name: 'New Exercise' });
	for (const label of ['Weight × reps', 'Seconds held']) {
		const box = (await dialog.getByRole('button', { name: label }).boundingBox())!;
		expect(box.height).toBeGreaterThanOrEqual(48);
	}
	const match = dialog
		.getByRole('region', { name: 'Already have it?' })
		.getByRole('button', { name: new RegExp(`^${name}`) });
	await expect(match).toContainText('Quads');
	expect((await match.boundingBox())!.height).toBeGreaterThanOrEqual(48);
});
