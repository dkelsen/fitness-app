import { afterEach, expect, it, vi } from 'vitest';
import { givenDaysDone } from '#lib/testing/progress-screen.js';
import { openPage, type TrainingScreen } from '#lib/testing/training-screen.js';

afterEach(() => {
	vi.useRealTimers();
});

it('says the trend of the line in words, so colour is not the only sign', async () => {
	const world = {} as TrainingScreen;
	await givenDaysDone('Back Squat', ['22 December']);
	await openPage(world, '/progress');
	await expect
		.element(world.screen.getByRole('link', { name: /^Back Squat .*Trend: no clear change$/ }))
		.toBeVisible();
});
