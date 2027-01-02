import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { finishesWorkoutDay, type ProgressWorld as World } from '../testing/progress-world.js';

Given(
	/^the Owner did ([^\d×]+) ([\d.]+) × (\d+) and ([\d.]+) × (\d+) on (\d+ \w+)$/,
	async (
		world: World,
		exercise: string,
		weight: string,
		count: string,
		otherWeight: string,
		otherCount: string,
		date: string
	) => {
		await finishesWorkoutDay(world, date, 'Push', [
			{ exercise, weight, count },
			{ exercise, weight: otherWeight, count: otherCount }
		]);
	}
);

Given(
	/^the Owner did ([^\d×]+) ([\d.]+) × (\d+) on (\d+ \w+)$/,
	async (world: World, exercise: string, weight: string, count: string, date: string) => {
		await finishesWorkoutDay(world, date, 'Full Body', [{ exercise, weight, count }]);
	}
);

Then(
	/^Latest is ([\d.]+ × \d+) and Best is ([\d.]+ × \d+)$/,
	(world: World, latest: string, best: string) => {
		expect([world.opened?.latest, world.opened?.best]).toEqual([latest, best]);
	}
);
