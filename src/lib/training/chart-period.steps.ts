import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	dayOf,
	exerciseProgressOf,
	opensProgress,
	plannedDays,
	plansDays,
	type ProgressWorld as World
} from '../testing/progress-world.js';
import type { ChartPeriod } from './training.js';

const listed = (days: string) => days.split(/, | and /);

Given(
	/^the Owner did (.+) on (\d+ \w+ \d{4}), and on (.+) (\d{4})$/,
	(world: World, exercise: string, earlier: string, days: string, year: string) => {
		plansDays(world, exercise, [earlier, ...listed(days).map((day) => `${day} ${year}`)]);
	}
);

Given(
	/^the Owner did (.+) on (\d+ \w+), (\d+ \w+) and (\d+ \w+)$/,
	(world: World, exercise: string, first: string, second: string, third: string) => {
		plansDays(world, exercise, [first, second, third]);
	}
);

Given(
	/^the Owner did ([^×]+) on (\d+ \w+) and (\d+ \w+)$/,
	(world: World, exercise: string, first: string, second: string) => {
		plansDays(world, exercise, [first, second]);
	}
);

When('the Owner chooses {string}', async (world: World, period: string) => {
	await opensProgress(world);
	const exercise = world.done ? world.done[0].exercise : plannedDays(world).exercise;
	world.opened = await exerciseProgressOf(world, exercise, period as ChartPeriod);
});

Then(/^the chart shows (?!one point)(?:only )?(.+)$/, (world: World, days: string) => {
	expect(world.opened?.chart.points.map((point) => point.day)).toEqual(listed(days).map(dayOf));
});
