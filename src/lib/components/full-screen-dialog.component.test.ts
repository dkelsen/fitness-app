import { expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import {
	dialog,
	expectNoSubtitle,
	header,
	renderDialog,
	title,
	type FullScreenDialogWorld
} from '../testing/full-screen-dialog-screen.js';

async function expectAtTopLeft(world: FullScreenDialogWorld, label: string) {
	const button = dialog(world).getByRole('button', { name: label, exact: true });
	await expect.element(button).toBeVisible();
	expect(dialog(world).getByRole('button').elements()[0]).toBe(button.element());
	expect(button.element().getBoundingClientRect().right).toBeLessThanOrEqual(
		title(world).element().getBoundingClientRect().left
	);
}

it('A subtitle shows under the title', async () => {
	const world = {} as FullScreenDialogWorld;
	await renderDialog(world, 'Bench Press', { subtitle: 'Chest' });

	const line = dialog(world).getByText('Chest', { exact: true });
	await expect.element(line).toBeVisible();
	const below = line.element().getBoundingClientRect().top;
	expect(below).toBeGreaterThanOrEqual(title(world).element().getBoundingClientRect().bottom);
	expect(header(world).contains(line.element())).toBe(true);
	await expect.element(page.getByRole('dialog')).toHaveAccessibleName('Bench Press');
});

it('With no subtitle, the dialog shows only its title and ✕', async () => {
	const world = {} as FullScreenDialogWorld;
	await renderDialog(world, 'Edit Exercise');

	expectNoSubtitle(world, 'Edit Exercise');
	await expectAtTopLeft(world, 'Close');
});

it('In a step, ← takes the place of ✕', async () => {
	const world = {} as FullScreenDialogWorld;
	await renderDialog(world, 'Chest', { back: { label: 'Back to Muscle Groups', go: vi.fn() } });

	await expectAtTopLeft(world, 'Back to Muscle Groups');
	await expect
		.element(dialog(world).getByRole('button', { name: 'Close', exact: true }))
		.not.toBeInTheDocument();
});
