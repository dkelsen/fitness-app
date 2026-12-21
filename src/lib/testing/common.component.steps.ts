import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { longPressByTouch } from './press.js';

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

async function expectExit(element: Element | null | undefined, ms: number) {
	expect(element, 'still on the screen as it leaves').toBeTruthy();
	await expect
		.poll(() => element!.getAnimations().map((motion) => motion.effect?.getTiming().duration), {
			interval: 10
		})
		.toContain(ms);
	await expect.poll(() => element!.isConnected).toBe(false);
}

Then('the menu leaves with a {int} ms exit', async (_world: unknown, ms: number) => {
	await expectExit(document.querySelector('[role="menu"]'), ms);
});

Then('the search leaves with a {int} ms exit', async (_world: unknown, ms: number) => {
	await expectExit(document.querySelector('[role="dialog"][aria-label="Search Exercises"]'), ms);
});

Then(
	'the {string} sheet leaves with a {int} ms exit',
	async (_world: unknown, name: string, ms: number) => {
		const sheet = [...document.querySelectorAll('[role="dialog"]')].find(
			(dialog) =>
				document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')?.textContent === name
		);
		await expectExit(sheet, ms);
	}
);

When('the Owner holds {string} down by touch', async (_world: unknown, label: string) => {
	const button = page.getByRole('button', { name: label, exact: true });
	await expect.element(button).toBeVisible();
	await longPressByTouch(button.element() as HTMLElement);
});

Then(
	'the {string} dialog and its scrim leave with a {int} ms exit',
	async (_world: unknown, name: string, ms: number) => {
		const dialog = page.getByRole('alertdialog', { name, exact: true }).element();
		const scrim = dialog.previousElementSibling;
		await Promise.all([expectExit(dialog, ms), expectExit(scrim, ms)]);
	}
);

Then('the snackbar leaves with a {int} ms exit', async (_world: unknown, ms: number) => {
	await expectExit(
		document.querySelector('[role=status] [aria-label="Close message"]')?.closest('.snackbar'),
		ms
	);
});
