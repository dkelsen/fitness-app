import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import {
	exerciseProgressOf,
	finishesWorkoutDay,
	type ProgressWorld as World
} from '../testing/progress-world.js';

const onDay = (day: string) => expect.stringMatching(new RegExp(`^\\w{3} ${day}$`)) as string;

const points = (world: World) => world.opened?.chart?.points ?? [];

Given(
	/^on (\d+ \w+) the Owner finished "([^"]+)" with Bench Press ([\d.]+) × (\d+)$/,
	async (world: World, date: string, workoutDay: string, weight: string, count: string) => {
		await finishesWorkoutDay(world, date, workoutDay, [{ exercise: 'Bench Press', weight, count }]);
	}
);

Given(
	/^the Owner did Pull-Up on (\d+ \w+) with (\d+) reps and no weight$/,
	async (world: World, date: string, count: string) => {
		await finishesWorkoutDay(world, date, 'Push', [{ exercise: 'Pull-Up', weight: '', count }]);
	}
);

Given(
	/^the Owner did Pull-Up on (\d+ \w+) with ([\d.]+) × (\d+)$/,
	async (world: World, date: string, weight: string, count: string) => {
		await finishesWorkoutDay(world, date, 'Full Body', [{ exercise: 'Pull-Up', weight, count }]);
	}
);

Given('the Owner did Pull-Up only without weight', async (world: World) => {
	await finishesWorkoutDay(world, '29 December', 'Push', [
		{ exercise: 'Pull-Up', weight: '', count: '12' }
	]);
});

Given(
	/^the Owner did Plank for (\d+) and (\d+) seconds on (\d+ \w+)$/,
	async (world: World, first: string, second: string, date: string) => {
		await finishesWorkoutDay(world, date, 'Push', [
			{ exercise: 'Plank', weight: '', count: first },
			{ exercise: 'Plank', weight: '', count: second }
		]);
	}
);

Then(
	/^the chart shows one point for (\d+ \w+): ([\d.]+ × \d+)$/,
	(world: World, day: string, text: string) => {
		expect(points(world).map((point) => [point.date, point.text])).toEqual([[onDay(day), text]]);
	}
);

Then(
	/^one card for (\d+ \w+) shows "([^"]+)" and "([^"]+)" with their Sets$/,
	(world: World, day: string, first: string, second: string) => {
		const days = world.opened?.days ?? [];
		expect(days.map(({ date }) => date)).toEqual([onDay(day)]);
		expect(days[0].sessions.map(({ name, boxes }) => [name, boxes.map((box) => box.text)])).toEqual(
			[first, second].map((workoutDay) => [
				workoutDay,
				(world.done ?? [])
					.filter((set) => set.workoutDay === workoutDay)
					.map(({ weight, count }) => `${weight} × ${count}`)
			])
		);
	}
);

Then('the chart is named {string}', (world: World, name: string) => {
	expect(world.opened?.chart?.name).toBe(name);
});

Then(
	/^its points are ([\d.]+) kg on (\d+ \w+) and ([\d.]+) kg on (\d+ \w+)$/,
	(world: World, first: string, day: string, second: string, laterDay: string) => {
		expect(points(world).map((point) => [point.value, point.date])).toEqual([
			[Number(first), onDay(day)],
			[Number(second), onDay(laterDay)]
		]);
	}
);

Then(/^it shows one point for (\d+ \w+): (\d+)$/, (world: World, day: string, value: string) => {
	expect(points(world).map((point) => [point.date, point.value])).toEqual([
		[onDay(day), Number(value)]
	]);
});
