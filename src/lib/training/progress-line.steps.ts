import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import {
	dayOf,
	plannedDays,
	plansDays,
	type ProgressWorld as World
} from '../testing/progress-world.js';

const WEEK_MS = 7 * 24 * 3_600_000;
const TRENDS: Record<string, string> = { green: 'up', red: 'down', gray: 'flat' };

const noonOn = (date: string) => Date.parse(`${dayOf(date)}T12:00:00Z`);

function dateOf(time: number): string {
	return new Intl.DateTimeFormat('en-GB', {
		timeZone: 'UTC',
		day: 'numeric',
		month: 'long'
	}).format(time);
}

function datesEvery(step: number, from: string, to: string): string[] {
	const dates = [];
	for (let time = noonOn(from); time <= noonOn(to); time += step) dates.push(dateOf(time));
	return dates;
}

function lineOf(world: World, exercise: string) {
	const row = world.progress.find((one) => one.name === exercise);
	if (!row) throw new Error(`Progress does not list ${exercise}`);
	return row.line;
}

Given(
	/^the Owner did (.+?) (without weight )?on each (Tuesday|Thursday) from (\d+ \w+) to (\d+ \w+)$/,
	(
		world: World,
		exercise: string,
		without: string | undefined,
		weekday: string,
		from: string,
		to: string
	) => {
		const dates = datesEvery(WEEK_MS, from, to);
		for (const date of dates) {
			const name = new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(noonOn(date));
			if (name !== weekday) throw new Error(`${date} is a ${name}, not a ${weekday}`);
		}
		plansDays(world, exercise, dates);
		if (without) for (const day of plannedDays(world).days) day.weight = '';
	}
);

Given(
	/^the heaviest Set of the (first|latest) (\d+) days was (\d+(?:\.\d+)?) × (\d+)$/,
	(world: World, end: string, number: string, weight: string, count: string) => {
		const { days } = plannedDays(world);
		const chosen = end === 'first' ? days.slice(0, Number(number)) : days.slice(-Number(number));
		for (const day of chosen) Object.assign(day, { weight: String(weight), count: String(count) });
	}
);

Given(
	/^the Owner did (?!.* (?:on each|on the last|for) )([^×]+) on (\d+ \w+)$/,
	(world: World, exercise: string, date: string) => {
		plansDays(world, exercise, [date]);
	}
);

Given(
	/^the Owner last did (.+) on (\d+ \w+) and (\d+ \w+)$/,
	(world: World, exercise: string, first: string, second: string) => {
		plansDays(world, exercise, [first, second]);
	}
);

Given(/^the reps were ([\d, ]+ and \d+)$/, (world: World, list: string) => {
	const reps = list.split(/, | and /);
	const { days } = plannedDays(world);
	if (reps.length !== days.length) throw new Error(`${days.length} days have ${reps.length} reps`);
	for (const [at, day] of days.entries()) day.count = reps[at];
});

Given(
	/^the Owner did (.+) on the last (\d+) days up to (\d+ \w+)$/,
	(world: World, exercise: string, number: string, to: string) => {
		const day = WEEK_MS / 7;
		const from = dateOf(noonOn(to) - (Number(number) - 1) * day);
		plansDays(world, exercise, datesEvery(day, from, to));
	}
);

Given(
	/^the first day was (\d+) × (\d+), and each later day had (\d+(?:\.\d+)?) kg more for (\d+) reps$/,
	(world: World, weight: string, count: string, more: string, reps: string) => {
		for (const [at, day] of plannedDays(world).days.entries()) {
			day.weight = String(Number(weight) + at * Number(more));
			day.count = String(at ? reps : count);
		}
	}
);

Then(
	/^the line of ((?:(?! has ).)+) is (green|red|gray)$/,
	(world: World, name: string, colour: string) => {
		expect(lineOf(world, name)?.trend).toBe(TRENDS[colour]);
	}
);

Then(/^the line of (.+) has (\d+) points$/, (world: World, name: string, points: string) => {
	expect(lineOf(world, name)?.points).toHaveLength(Number(points));
});

Then(
	/^its last two points are (\d+ \w+) and (\d+ \w+)$/,
	(world: World, first: string, second: string) => {
		const points = lineOf(world, plannedDays(world).exercise)?.points;
		expect(points?.slice(-2).map(({ day }) => day)).toEqual([dayOf(first), dayOf(second)]);
	}
);

Then(
	/^the line of (.+) has points for (\d+ \w+) and (\d+ \w+)$/,
	(world: World, name: string, first: string, second: string) => {
		expect(lineOf(world, name)?.points.map(({ day }) => day)).toEqual([
			dayOf(first),
			dayOf(second)
		]);
	}
);

Then(
	/^the line of (.+) has (\d+) points and is (green|red|gray)$/,
	(world: World, name: string, points: string, colour: string) => {
		const line = lineOf(world, name);
		expect([line?.points.length, line?.trend]).toEqual([Number(points), TRENDS[colour]]);
	}
);
