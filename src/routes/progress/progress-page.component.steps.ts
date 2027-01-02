import { After, Given, Then, When } from 'quickpickle';
import { expect, vi } from 'vitest';
import { deviceTraining } from '#lib/device-store.js';
import {
	expectDays,
	givenDaysDone,
	tapInProgress,
	tuesdays
} from '#lib/testing/progress-screen.js';
import { openPage, type TrainingScreen as World } from '#lib/testing/training-screen.js';

After(() => {
	vi.useRealTimers();
	return Promise.resolve();
});

Given('the Owner finished no Lifting Session', async () => {
	const training = await deviceTraining();
	if (await training.hasFinished.read()) throw new Error('a Lifting Session is finished');
});

Given(
	/^the Owner did Back Squat on each Tuesday from (\d+ \w+) to (\d+ \w+)$/,
	async (_: World, from: string, to: string) => {
		await givenDaysDone('Back Squat', tuesdays(from, to));
	}
);

Given(
	/^the Progress of Back Squat shows the (\d+) days from (\d+ \w+) back to (\d+ \w+)$/,
	async (world: World, count: string, newest: string, oldest: string) => {
		const days = tuesdays(oldest, newest).toReversed();
		expect(days).toHaveLength(Number(count));
		await tapInProgress(world, 'Back Squat');
		await expectDays(world, days);
	}
);

When('the Owner opens Progress', async (world: World) => {
	await openPage(world, '/progress');
});

When('the Owner chooses {string}', async (world: World, name: string) => {
	await world.screen.getByRole('main').getByRole('button', { name, exact: true }).click();
});

Then(/^the page also shows (\d+ \w+)$/, async (world: World, day: string) => {
	await expect
		.element(world.screen.getByRole('heading', { level: 3, name: new RegExp(`^Tue ${day}$`) }))
		.toBeVisible();
});
