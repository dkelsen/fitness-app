import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { mustFinish } from '../testing/logging-world.js';
import {
	exerciseProgressOf,
	finishesDayOne,
	redoesDayOne,
	type ProgressWorld as World
} from '../testing/progress-world.js';

const onDay = (day: string) => expect.stringMatching(new RegExp(`^\\w{3} ${day}$`)) as string;

const set = (exercise: string, weight: number, count: number) => ({
	exercise,
	weight: String(weight),
	count: String(count)
});

Given(
	/^the Owner finished Cycle Day 1 on (\d+ \w+) with Bench Press ([\d.]+) × (\d+)$/,
	async (world: World, date: string, weight: string, count: string) => {
		await finishesDayOne(world, date, [set('Bench Press', Number(weight), Number(count))]);
	}
);

Given(
	/^the Owner finished Cycle Day 1 on (\d+ \w+) with Bench Press ([\d.]+) × (\d+) and Cable Fly ([\d.]+) × (\d+)$/,
	async (
		world: World,
		date: string,
		weight: string,
		count: string,
		flyWeight: string,
		flyCount: string
	) => {
		await finishesDayOne(world, date, [
			set('Bench Press', Number(weight), Number(count)),
			set('Cable Fly', Number(flyWeight), Number(flyCount))
		]);
	}
);

Given(
	/^the Owner redid Cycle Day 1 on (\d+ \w+) with only Bench Press ([\d.]+) × (\d+)$/,
	async (world: World, date: string, weight: string, count: string) => {
		await redoesDayOne(world, date, [set('Bench Press', Number(weight), Number(count))]);
		await mustFinish(world);
	}
);

Given(
	/^the Owner is redoing Cycle Day 1 and logged Bench Press ([\d.]+) × (\d+)$/,
	async (world: World, weight: string, count: string) => {
		await redoesDayOne(world, '29 December', [set('Bench Press', Number(weight), Number(count))]);
	}
);

When(
	/^the Owner opens the Progress of (Bench Press|Pull-Up|Plank)$/,
	async (world: World, exercise: string) => {
		world.opened = await exerciseProgressOf(world, exercise);
	}
);

Then(
	/^(.+) shows only (\d+ \w+), with ([\d.]+ × \d+) as Latest and Best$/,
	async (world: World, exercise: string, day: string, text: string) => {
		const shown = await exerciseProgressOf(world, exercise);
		expect(shown?.days.map(({ date }) => date)).toEqual([onDay(day)]);
		expect({ latest: shown?.latest, best: shown?.best }).toEqual({ latest: text, best: text });
	}
);

Then(
	/^it shows only (\d+ \w+), with ([\d.]+ × \d+)$/,
	(world: World, day: string, text: string) => {
		const days = world.opened?.days ?? [];
		expect(days.map(({ date }) => date)).toEqual([onDay(day)]);
		expect(days[0].sessions.flatMap(({ boxes }) => boxes.map((box) => box.text))).toEqual([text]);
	}
);
