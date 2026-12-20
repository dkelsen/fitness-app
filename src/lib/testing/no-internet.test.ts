import { expect, it } from 'vitest';

it('refuses a request to a host on the internet', async () => {
	await expect(fetch('https://oauth2.googleapis.com/token')).rejects.toThrow(
		'No test reaches the internet: https://oauth2.googleapis.com'
	);
});
