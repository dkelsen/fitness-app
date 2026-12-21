import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { labelOf, motionsStarted, type StartedMotion } from './motion-recorder.js';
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

async function expectExit(leaving: (motion: StartedMotion) => boolean, ms: number) {
	await expect
		.poll(() => motionsStarted(leaving).map((motion) => motion.ms), { interval: 10 })
		.toContain(ms);
	const element = motionsStarted(leaving).find((motion) => motion.ms === ms)!.target;
	await expect.poll(() => element.isConnected).toBe(false);
}

Then('the menu leaves with a {int} ms exit', async (_world: unknown, ms: number) => {
	await expectExit(({ target }) => target.matches('[role="menu"]'), ms);
});

Then('the search leaves with a {int} ms exit', async (_world: unknown, ms: number) => {
	await expectExit(
		({ target }) => target.matches('[role="dialog"][aria-label="Search Exercises"]'),
		ms
	);
});

Then(
	'the {string} sheet leaves with a {int} ms exit',
	async (_world: unknown, name: string, ms: number) => {
		await expectExit(
			({ target }) => target.matches('[role="dialog"]') && labelOf(target) === name,
			ms
		);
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
		const isDialog = (element: Element | null) =>
			!!element?.matches('[role="alertdialog"]') && labelOf(element) === name;
		await Promise.all([
			expectExit(({ target }) => isDialog(target), ms),
			expectExit(({ nextWhenStarted }) => isDialog(nextWhenStarted), ms)
		]);
	}
);

Then(
	'the {string} sheet slides down and its scrim fades in a {int} ms exit',
	async (_world: unknown, name: string, ms: number) => {
		const isSheet = (element: Element | null) =>
			!!element?.matches('[role="dialog"]') && labelOf(element) === name;
		await Promise.all([
			expectExit(({ target, props }) => isSheet(target) && props.includes('transform'), ms),
			expectExit(
				({ nextWhenStarted, props }) => isSheet(nextWhenStarted) && props.includes('opacity'),
				ms
			)
		]);
	}
);

Then('the snackbar leaves with a {int} ms exit', async (_world: unknown, ms: number) => {
	await expectExit(
		({ target }) =>
			target.matches('.snackbar') && !!target.querySelector('[aria-label="Close message"]'),
		ms
	);
});
