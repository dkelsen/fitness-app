import { After, Given, Then, When } from 'quickpickle';
import { expect, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { deviceTimeZone, deviceTraining } from '#lib/device-store.js';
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
	const { cycle, finished } = await training.home.read();
	const listed = await training.progress(deviceTimeZone()).read();
	if (cycle || finished || listed.length) throw new Error('a Lifting Session may be finished');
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

Given(
	/^the Owner did Back Squat ([\d.]+) × (\d+) on (\d+ \w+) and ([\d.]+) × (\d+) on (\d+ \w+)$/,
	async (
		_: World,
		weight: string,
		count: string,
		day: string,
		laterWeight: string,
		laterCount: string,
		laterDay: string
	) => {
		await givenDaysDone(
			'Back Squat',
			[day, laterDay],
			[
				{ weight, count },
				{ weight: laterWeight, count: laterCount }
			]
		);
	}
);

Given(/^the Owner did Hip Thrust only on (\d+ \w+)$/, async (_: World, day: string) => {
	await givenDaysDone('Hip Thrust', [day]);
});

When('the Owner opens the Progress of Hip Thrust', async (world: World) => {
	await tapInProgress(world, 'Hip Thrust');
});

Then('the chart shows one point', async (world: World) => {
	const chart = world.screen.getByRole('img', { name: /^Chart: / });
	await expect.element(chart).toBeVisible();
	expect(chart.element().querySelectorAll('circle')).toHaveLength(1);
});

Then(
	/^the Owner can choose (.+), (.+), (.+) and (.+)$/,
	async (world: World, first: string, second: string, third: string, fourth: string) => {
		const chip = world.screen
			.getByRole('button', { name: /^Period: / })
			.query() as HTMLElement | null;
		chip?.click();
		const choices = world.screen.getByRole('menuitemradio');
		await expect
			.poll(() => choices.elements().map((choice) => choice.textContent?.trim()))
			.toEqual([first, second, third, fourth]);
	}
);

Given('the Owner opened the Progress of Back Squat', async (world: World) => {
	await tapInProgress(world, 'Back Squat');
	await expect.element(world.screen.getByRole('heading', { name: 'History' })).toBeVisible();
});

When('the Owner moves one day back in the chart by keyboard', async (world: World) => {
	const chart = world.screen.getByRole('slider').query() as HTMLElement | null;
	chart?.focus();
	await userEvent.keyboard('{ArrowLeft}');
});

Then(
	'the page and the screen reader say {string} and {string}',
	async (world: World, set: string, date: string) => {
		const chart = world.screen.getByRole('region', { name: /\(kg\)|Most reps|Longest Set/ });
		await expect.element(chart.getByText(set, { exact: true })).toBeVisible();
		await expect.element(chart.getByText(date, { exact: true })).toBeVisible();
		await expect
			.element(world.screen.getByRole('slider'))
			.toHaveAttribute('aria-valuetext', `${set}, ${date}`);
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
