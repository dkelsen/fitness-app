import { DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { LoggingWorld } from '../testing/logging-world.js';
import { exerciseProgressOf, progressOf } from '../testing/progress-world.js';
import {
	givenRotation,
	holds,
	openTraining,
	runningCycle,
	startCycle
} from '../testing/training-world.js';
import type { ExerciseProgress, ProgressRow } from './training.js';

interface Shown extends ProgressRow, Pick<ExerciseProgress, 'days'> {}

type World = LoggingWorld & { before: Shown[] };

const noonOn = (day: string) => Date.parse(`${day} 2026 12:00:00 GMT+0100`);

async function loads(world: World) {
	await openTraining(world);
	world.time = noonOn('31 December');
	const loaded = await world.training.loadSample();
	if (!loaded.ok) throw new Error(`could not load the sample training: ${loaded.problem}`);
}

async function everything(world: World): Promise<Shown[]> {
	const shown: Shown[] = [];
	for (const row of await progressOf(world)) {
		const opened = await exerciseProgressOf(world, row.name);
		shown.push({ ...row, days: opened?.days ?? [] });
	}
	return shown;
}

function daysBetween(later: string, earlier: string): number {
	const time = (date: string) => {
		const text = date.slice(date.indexOf(' ') + 1);
		return Date.parse(/\d{4}$/.test(text) ? text : `${text} 2026`);
	};
	return Math.round((time(later) - time(earlier)) / 86_400_000);
}

const sessionsOn = ({ days }: Shown) => days.map((day) => day.sessions.length);

const weights = ({ days }: Shown) =>
	days
		.toReversed()
		.map(({ sessions }) => sessions[0].boxes[0].logged?.weight)
		.map((weight) => (weight ? Number(weight) : 0));

const FIVE_MONTHS = { from: 150, to: 180 };

const SHOWS: Record<string, (shown: Shown) => void> = {
	'two Lifting Sessions on one day': (shown) => {
		expect(sessionsOn(shown)).toEqual([2]);
	},
	'12 days, a break of 5 months, then one day': ({ days }) => {
		expect(days).toHaveLength(13);
		const pause = daysBetween(days[0].date, days[1].date);
		expect(pause).toBeGreaterThanOrEqual(FIVE_MONTHS.from);
		expect(pause).toBeLessThan(FIVE_MONTHS.to);
		expect(daysBetween(days[1].date, days[12].date)).toBeLessThan(FIVE_MONTHS.from);
	},
	'8 days without weight, then 4 days with 5 to 10 kg': (shown) => {
		expect(weights(shown).slice(0, 8)).toEqual(Array(8).fill(0));
		const added = weights(shown).slice(8);
		expect(added).toHaveLength(4);
		expect(Math.min(...added)).toBe(5);
		expect(Math.max(...added)).toBe(10);
	},
	'one day only': (shown) => {
		expect(sessionsOn(shown)).toEqual([1]);
	},
	'12 days, and the label "Archived"': ({ days, archived }) => {
		expect(days).toHaveLength(12);
		expect(archived).toBe(true);
	},
	'12 days, the last one 5 months ago': ({ days, since }) => {
		expect(days).toHaveLength(12);
		expect(since).toBe('5 months ago');
	}
};

Given('a Device without Lifting Sessions', async (world: World) => {
	await openTraining(world);
});

Given('the Owner loaded the sample training', async (world: World) => {
	await loads(world);
	world.before = await everything(world);
});

Given(
	/^a Cycle of "(.+)" that started on (\d+ \w+) is running$/,
	async (world: World, program: string, day: string) => {
		const days = program.split(' ');
		await givenRotation(world, program, days);
		for (const name of days) await holds(world, name, ['Cable Fly']);
		world.time = noonOn(day);
		const started = await startCycle(world, program, 10);
		if (!started.ok) throw new Error(`could not start a Cycle: ${started.problem}`);
	}
);

When('the Owner loads the sample training', loads);

When('the Owner loads the sample training again', loads);

Then('Progress lists these Exercises:', async (world: World, table: DataTable) => {
	const shown = await everything(world);
	const rows = table.hashes();
	expect(shown.map(({ name }) => name).sort()).toEqual(rows.map((row) => row.Exercise).sort());
	for (const row of rows)
		SHOWS[row['what it shows']](shown.find((one) => one.name === row.Exercise)!);
});

Then('Progress shows the same Exercises and days as before', async (world: World) => {
	expect(await everything(world)).toEqual(world.before);
});

Then('the Cycle of {string} is still running', async (world: World, program: string) => {
	expect(await runningCycle(world)).toMatchObject({ program });
});
