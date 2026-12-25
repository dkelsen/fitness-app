import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { heightOf } from '#lib/testing/measure.js';
import { handle, sheet } from '#lib/testing/sheet-locators.js';

interface World {
	halfHeight: number;
}

const sheetHeight = (name: string) => heightOf(sheet(name).element());

async function settled(name: string) {
	await expect.element(sheet(name)).toBeVisible();
	const element = sheet(name).element();
	await Promise.all(element.getAnimations({ subtree: true }).map((motion) => motion.finished));
}

Given(
	'the Owner opened the {string} sheet and it has settled',
	async (_world: World, name: string) => {
		await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
		await settled(name);
	}
);

When(
	'the Owner drags {string} down by {int} pixels and holds it for {int} ms',
	async (_world: World, text: string, pixels: number, holdMs: number) => {
		await commands.dragDown(page.getByText(text, { exact: true }).selector, pixels, holdMs);
	}
);

When(
	'the Owner drags the drag handle down by {int} pixels and holds it for {int} ms',
	async (_world: World, pixels: number, holdMs: number) => {
		await commands.dragDown(handle('Primary Muscle').selector, pixels, holdMs);
	}
);

Then('the {string} sheet springs back and stays open', async (_world: World, name: string) => {
	await expect.poll(() => sheet(name).element().style.transform).toBe('');
	await settled(name);
	await expect.element(sheet(name)).toBeVisible();
});

Then('the Name is still {string}', async (_world: World, name: string) => {
	await expect.element(page.getByRole('textbox', { name: /^Name/ })).toHaveValue(name);
});

Given(
	'the drag handle is drawn in rgb\\({int}, {int}, {int})',
	(_world: World, ...rgb: number[]) => {
		const line = handle('Primary Muscle').element().querySelector('span')!;
		expect(getComputedStyle(line).backgroundColor).toBe(`rgb(${rgb.join(', ')})`);
	}
);

When('the Owner presses Enter on the drag handle twice', async () => {
	handle('Primary Muscle').element().focus();
	await userEvent.keyboard('{Enter}');
	await expect.element(handle('Primary Muscle')).toHaveAccessibleName('Close sheet');
	await userEvent.keyboard('{Enter}');
});

Then('the {string} dialog is open', async (_world: World, name: string) => {
	await expect.element(page.getByRole('dialog', { name, exact: true })).toBeVisible();
});

Given('the {string} sheet is at most half the screen tall', async (world: World, name: string) => {
	await expect.poll(() => sheetHeight(name)).toBeLessThanOrEqual(innerHeight / 2 + 1);
	world.halfHeight = sheetHeight(name);
});

When('the Owner presses {string} on the sheet', async (_world: World, name: string) => {
	await page.getByRole('button', { name, exact: true }).click();
});

Then('the {string} sheet grows taller', async (world: World, name: string) => {
	await expect.poll(() => sheetHeight(name)).toBeGreaterThan(world.halfHeight);
});

Then(
	'{string} closes it, and the {string} dialog is open',
	async (_world: World, button: string, dialog: string) => {
		await page.getByRole('button', { name: button, exact: true }).click();
		await expect.element(sheet('Primary Muscle')).not.toBeInTheDocument();
		await expect.element(page.getByRole('dialog', { name: dialog, exact: true })).toBeVisible();
	}
);

Then("a tap anywhere in the drag handle's 48 × 48 px target lands on the drag handle", () => {
	const grab = handle('Primary Muscle').element();
	const box = grab.getBoundingClientRect();
	expect([box.width, box.height]).toEqual([48, 48]);
	const missed: string[] = [];
	for (let y = 1; y < 48; y += 2) {
		for (let x = 1; x < 48; x += 2) {
			const hit = document.elementFromPoint(box.left + x, box.top + y);
			if (!hit || !grab.contains(hit)) missed.push(`${x},${y}`);
		}
	}
	expect(missed).toEqual([]);
});
