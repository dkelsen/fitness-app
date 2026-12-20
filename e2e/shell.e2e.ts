import { expect, test } from '@playwright/test';
import { OWNER_EMAIL, pickGoogleAccount, signIn } from './fake-google/browser.js';

test('"Use another account" on the denied dialog opens Google again and can sign in', async ({
	page
}) => {
	await signIn(page, 'someone.else@example.com');
	const denied = page.getByRole('alertdialog', { name: 'Use another Google account?' });
	await expect(denied).toBeVisible();
	await pickGoogleAccount(page.context(), { email: OWNER_EMAIL });

	await denied.getByRole('button', { name: 'Use another account' }).click();

	await expect(page.getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
	await expect(denied).toBeHidden();
});
