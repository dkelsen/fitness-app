import { beforeEach, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import { openNewExercisePageFrom, pageBack, tapPageBack } from '../testing/back-stack-screen.js';
import { page as router } from '../testing/fake-router.svelte.js';

beforeEach(() => commands.emulateMotion('reduce'));

it('← on an Exercise page goes back to the page it came from, and is 48 pixels square', async () => {
	await openNewExercisePageFrom('/exercises/arms');

	await expect.element(pageBack()).toBeVisible();
	const { width, height } = pageBack().element().getBoundingClientRect();
	expect(width).toBeGreaterThanOrEqual(48);
	expect(height).toBeGreaterThanOrEqual(48);

	await tapPageBack();

	expect(router.url.pathname).toBe('/exercises/arms');
	expect(router.state.sheets ?? []).toEqual([]);
	await expect
		.element(page.getByRole('heading', { level: 1, name: 'Arms', exact: true }))
		.toBeVisible();
});
