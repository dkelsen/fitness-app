import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, page, type Locator } from 'vitest/browser';
import { back } from './fake-router.svelte.js';
import { longPressByTouch } from './press.js';

const startingWith = (text: string) =>
	new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

Then('the {string} sheet is closed', async (_world: unknown, name: string) => {
	await expect.element(page.getByRole('dialog', { name })).not.toBeInTheDocument();
});

Then('the menu is closed', async () => {
	await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
});

Then('the app asks whether to discard the changes', async () => {
	await expect.element(page.getByRole('alertdialog', { name: 'Discard changes?' })).toBeVisible();
});

Then('the app does not ask about discarding the changes', async () => {
	await expect
		.element(page.getByRole('alertdialog', { name: 'Discard changes?' }))
		.not.toBeInTheDocument();
});

async function tapInDiscardDialog(label: string) {
	await page
		.getByRole('alertdialog', { name: 'Discard changes?' })
		.getByRole('button', { name: label, exact: true })
		.click();
}

When('the Owner chooses to keep editing', () => tapInDiscardDialog('Keep editing'));

When('the Owner chooses to discard the changes', () => tapInDiscardDialog('Discard'));

Then('{string} offers {string}', async (_world: unknown, region: string, button: string) => {
	await expect
		.element(
			page.getByRole('region', { name: region }).getByRole('button', { name: startingWith(button) })
		)
		.toBeVisible();
});

Then(
	'{string} in the {string} dialog has the focus',
	async (_world: unknown, button: string, name: string) => {
		const box = page
			.getByRole('dialog', { name, exact: true })
			.or(page.getByRole('alertdialog', { name, exact: true }));
		await expect.element(box.getByRole('button', { name: button, exact: true })).toHaveFocus();
	}
);

When('the Owner holds {string} down by touch', async (_world: unknown, label: string) => {
	const button = page.getByRole('button', { name: label, exact: true });
	await expect.element(button).toBeVisible();
	await longPressByTouch(button.element() as HTMLElement);
});

export async function expectFocus(target: Locator, { ring }: { ring: boolean }) {
	await expect.element(target).toHaveFocus();
	expect(target.element().matches(':focus-visible')).toBe(ring);
}

When('the Owner taps {string} with a finger', async (_world: unknown, name: string) => {
	const button = page.getByRole('button', { name, exact: true });
	await expect.element(button).toBeVisible();
	await commands.tap(button.selector);
});

Then('{string} has the focus but no focus ring', async (_world: unknown, name: string) => {
	await expectFocus(page.getByRole('button', { name, exact: true }), { ring: false });
});

Then('{string} has the focus ring', async (_world: unknown, name: string) => {
	await expectFocus(page.getByRole('button', { name, exact: true }), { ring: true });
});

When('the Owner tries to log the Set', async () => {
	await page.getByRole('button', { name: 'Log', exact: true }).click();
});

When('the Owner looks at what can be done with {string}', async (_world: unknown, name: string) => {
	const tab = page.getByRole('main').getByRole('tab', { name, exact: true });
	if (tab.query()) await tab.click();
	await page.getByRole('button', { name: `More actions for ${name}`, exact: true }).click();
});

When('the Owner dismisses the message', async () => {
	await page.getByRole('alertdialog').getByRole('button', { name: 'OK', exact: true }).click();
});

When('the Owner tries to save the Exercise', async () => {
	await page.getByRole('button', { name: 'Save' }).click();
});

async function startChoosing(muscles: 'Primary Muscle' | 'Secondary Muscles') {
	await page.getByRole('button', { name: new RegExp(`^${muscles}`) }).click();
	await expect.element(page.getByRole('dialog', { name: muscles, exact: true })).toBeVisible();
}

When('the Owner starts choosing the primary Muscle', () => startChoosing('Primary Muscle'));

When('the Owner starts choosing the secondary Muscles', () => startChoosing('Secondary Muscles'));

When('the Owner goes Back', () => back());

Then('the Owner is told {string}', async (_world: unknown, text: string) => {
	await expect.element(page.getByRole('main').getByText(text, { exact: true })).toBeVisible();
});
