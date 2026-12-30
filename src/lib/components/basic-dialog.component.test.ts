import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import {
	expectFieldFocused,
	expectNoDescription,
	openNameDialog
} from '../testing/basic-dialog-screen.js';

it('A basic dialog asks for a name in a field under its headline', async () => {
	await openNameDialog('Rename Workout Day', 'Name');

	const field = page.getByRole('textbox', { name: 'Name' });
	await expect.element(field).toBeVisible();
	const { top, bottom } = field.element().getBoundingClientRect();
	const headlineBottom = page
		.getByRole('heading', { name: 'Rename Workout Day' })
		.element()
		.getBoundingClientRect().bottom;
	const buttonsTop = page
		.getByRole('button', { name: 'Cancel' })
		.element()
		.getBoundingClientRect().top;
	expect(top).toBeGreaterThanOrEqual(headlineBottom);
	expect(bottom).toBeLessThanOrEqual(buttonsTop);
	await expectFieldFocused('Name');
	expectNoDescription('Rename Workout Day');
});
