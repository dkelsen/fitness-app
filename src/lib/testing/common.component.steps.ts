import { Then } from 'quickpickle';
import { expect } from 'vitest';
import { page } from 'vitest/browser';

const startingWith = (text: string) =>
	new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

Then('the {string} sheet is closed', async (_world: unknown, name: string) => {
	await expect.element(page.getByRole('dialog', { name })).not.toBeInTheDocument();
});

Then('the menu is closed', async () => {
	await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
});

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
