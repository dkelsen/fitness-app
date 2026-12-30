import { Given, Then, When } from 'quickpickle';
import { expect, onTestFinished, vi, type Mock } from 'vitest';
import { commands, page } from 'vitest/browser';
import { holdOpeningAt } from '#lib/testing/hold-opening.js';
import { twoFrames } from '#lib/testing/measure.js';
import type { TrainingScreen } from '#lib/testing/training-screen.js';
import { dialog, expectNoSubtitle, renderDialog } from '#lib/testing/full-screen-dialog-screen.js';

interface World extends TrainingScreen {
	title: string;
	tapsBehind: number;
	back?: Mock;
}

Given('a full-screen dialog {string}', (world: World, name: string) => renderDialog(world, name));

Given(
	'a full-screen dialog {string} with the subtitle {string}',
	(world: World, name: string, subtitle: string) => renderDialog(world, name, { subtitle })
);

Given(
	'a full-screen dialog {string} with a back {string}',
	(world: World, name: string, label: string) => {
		world.back = vi.fn();
		return renderDialog(world, name, { back: { label, go: world.back } });
	}
);

Then(
	'the Owner can read {string} in the full-screen dialog {string}',
	async (_world: World, text: string, name: string) => {
		const named = page.getByRole('dialog', { name, exact: true });
		await expect.element(named.getByText(text, { exact: true })).toBeVisible();
	}
);

Then('the dialog is named {string}', async (_world: World, name: string) => {
	await expect.element(page.getByRole('dialog')).toHaveAccessibleName(name);
});

Then('the dialog {string} shows no subtitle', (world: World, name: string) => {
	expectNoSubtitle(world, name);
});

Then('the Owner can close the full-screen dialog {string}', async (_world: World, name: string) => {
	const named = page.getByRole('dialog', { name, exact: true });
	await expect.element(named.getByRole('button', { name: 'Close', exact: true })).toBeVisible();
});

Then('the full-screen dialog offers {string}', async (world: World, label: string) => {
	await expect
		.element(dialog(world).getByRole('button', { name: label, exact: true }))
		.toBeVisible();
});

Then('the dialog shows no button {string}', async (world: World, label: string) => {
	await expect
		.element(dialog(world).getByRole('button', { name: label, exact: true }))
		.not.toBeInTheDocument();
});

Then('the dialog went back one step', (world: World) => {
	expect(world.back).toHaveBeenCalledOnce();
});

Then('the dialog {string} is still open', async (_world: World, name: string) => {
	await expect.element(page.getByRole('dialog', { name, exact: true })).toBeVisible();
});

Given('a browser that does not focus a button on a press, as Safari', () => {
	const keepFocus = (event: MouseEvent) => event.preventDefault();
	addEventListener('mousedown', keepFocus, true);
	onTestFinished(() => removeEventListener('mousedown', keepFocus, true));
});

const tapButton = (name: string) =>
	commands.tap(page.getByRole('button', { name, exact: true }).selector);

async function openPageWithFab(world: World, name: string) {
	world.title = name;
	await page.viewport(412, 915);
	const { openPage } = await import('#lib/testing/training-screen.js');
	await openPage(world, '/programs');
	await expect.element(page.getByRole('button', { name, exact: true })).toBeVisible();
}

Given(
	'the Owner opened a full-screen dialog with a tap on {string}',
	async (world: World, name: string) => {
		await openPageWithFab(world, name);
		await tapButton(name);
		await expect.element(dialog(world)).toBeVisible();
	}
);

Then('{string} has the focus', async (_world: World, name: string) => {
	await expect.element(page.getByRole('button', { name, exact: true })).toHaveFocus();
});

Given('a page with a FAB that opens a full-screen dialog {string}', openPageWithFab);

function countTapsBehind(world: World) {
	world.tapsBehind = 0;
	const count = ({ target }: MouseEvent) => {
		if (!(target as Element).closest('[role=dialog]')) world.tapsBehind++;
	};
	addEventListener('click', count, true);
	onTestFinished(() => removeEventListener('click', count, true));
}

When(
	'the Owner taps the FAB, and {int} ms later taps {string} with a finger',
	async (world: World, ms: number, name: string) => {
		await Promise.all([holdOpeningAt(ms, () => dialog(world).query()), tapButton(world.title)]);
		countTapsBehind(world);
		await tapButton(name);
		await twoFrames();
	}
);

Then('the dialog closes', async (world: World) => {
	await expect.element(dialog(world)).not.toBeInTheDocument();
});

Then('the page behind took no tap', (world: World) => {
	expect(world.tapsBehind).toBe(0);
});
