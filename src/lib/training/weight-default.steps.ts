import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	givenCycleWith,
	logTexts,
	nextDay,
	openNextDay,
	openSet,
	trainNextDay,
	type LastTimeWorld as World
} from '../testing/last-time-world.js';
import { mustLog } from '../testing/logging-world.js';
import { prescriptionIn } from '../testing/training-world.js';

Given(/^last time "([^"]*)" was (.+)$/, async (world: World, exercise: string, texts: string) => {
	await givenCycleWith(world, [exercise]);
	await trainNextDay(world, { exercise, texts: texts.split(', ') });
	await openNextDay(world, exercise);
});

Given(
	'today Set {int} of {string} is {float} × {float}',
	async (world: World, number: number, exercise: string, weight: number, count: number) => {
		await mustLog(world, { exercise, number, weight: String(weight), count: String(count) });
	}
);

Given(
	/^"([^"]*)" and "([^"]*)" are a Superset, and today "([^"]*)" Set 1 is (.+) and "([^"]*)" Set 1 is (.+)$/,
	async (world: World, upper: string, lower: string, ...cells: string[]) => {
		const [first, firstSet, second, secondSet] = cells;
		await givenCycleWith(world, [upper, lower]);
		const { name } = await nextDay(world);
		const joined = await world.programs.joinSuperset(
			(await prescriptionIn(world, name, upper)).id,
			(await prescriptionIn(world, name, lower)).id
		);
		if (!joined.ok) throw new Error(`could not join ${name}: ${joined.problem}`);
		await openNextDay(world, upper);
		await logTexts(world, first, [firstSet]);
		await logTexts(world, second, [secondSet]);
	}
);

Given('{string} was never logged', async (world: World, exercise: string) => {
	await givenCycleWith(world, [exercise]);
	await openNextDay(world, exercise);
});

When(
	'the Owner opens Set {int} of {string}',
	async (world: World, number: number, exercise: string) => {
		await openSet(world, number, exercise);
	}
);

Then('Weight holds {string} and Reps is empty', (world: World, weight: string) => {
	expect(world.opened).toEqual({ weight, count: '' });
});

Then('Weight and Reps are empty', (world: World) => {
	expect(world.opened).toEqual({ weight: '', count: '' });
});
