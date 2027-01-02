import { DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { exerciseNamed } from '../testing/program-world.js';
import {
	both,
	daysBeforeToday,
	finishes,
	givenLifts,
	logsBeforeSync,
	logsUnfinished,
	opensProgress,
	progressOf,
	type ProgressWorld as World
} from '../testing/progress-world.js';

const row = (rows: Awaited<ReturnType<typeof progressOf>>, name: string) =>
	rows.find((one) => one.name === name);

Given('the Owner finished these Lifting Sessions:', async (world: World, table: DataTable) => {
	await givenLifts(
		world,
		table.hashes().map(({ Exercise, finished, Archived }) => ({
			exercise: Exercise,
			finished: `${finished} 12:00`,
			archived: Archived === 'yes'
		}))
	);
});

Given(
	/^the Owner logged (.+) (\d+) × (\d+) and did not finish the Lifting Session$/,
	async (world: World, exercise: string, weight: string, count: string) => {
		await logsUnfinished(world, exercise, { weight: String(weight), count: String(count) });
	}
);

Given(
	/^a Lifting Session with (.+) started on (\d+ \w+) at (\d\d:\d\d)$/,
	async (world: World, exercise: string, day: string, time: string) => {
		await logsUnfinished(world, exercise, { weight: '', count: '60' }, `${day} ${time}`);
	}
);

Given(
	/^the Owner finished it on (\d+ \w+) at (\d\d:\d\d)$/,
	async (world: World, day: string, time: string) => {
		await finishes(world, `${day} ${time}`);
	}
);

Given(
	/^the Owner last did (?!the Archived )(.+) on (\d+ \w+)$/,
	async (world: World, exercise: string, day: string) => {
		await givenLifts(world, [{ exercise, finished: `${day} 12:00` }]);
	}
);

Given(
	/^the (phone|laptop) logs (.+) (\d+) × (\d+) on Cycle Day (\d+) offline on (\d+ \w+) and does not finish$/,
	async (
		world: World,
		on: string,
		exercise: string,
		weight: string,
		count: string,
		day: string,
		date: string
	) => {
		await logsBeforeSync(
			world,
			on,
			exercise,
			{ weight: String(weight), count: String(count) },
			Number(day),
			date
		);
	}
);

When('the Owner opens Progress', async (world: World) => {
	await opensProgress(world);
});

Then('the list shows:', (world: World, table: DataTable) => {
	expect(
		world.progress.map(({ name, since, archived }) => ({
			Exercise: name,
			when: since,
			label: archived ? 'Archived' : ''
		}))
	).toEqual(table.hashes());
});

Then(/^(.+) is not in the list$/, async (world: World, exercise: string) => {
	await exerciseNamed(world, exercise);
	expect(row(world.progress, exercise)).toBeUndefined();
});

Then(/^(.+) shows "(Today|Yesterday|\d+ \w+ ago)"$/, (world: World, name: string, when: string) => {
	expect(row(world.progress, name)?.since).toBe(when);
});

Then(
	/^Progress on both Devices shows (.+) with (\d+ \w+) as its last day$/,
	async (world: World, name: string, day: string) => {
		for (const device of both(world))
			expect(row(await progressOf(device), name)?.since).toBe(`${daysBeforeToday(day)} days ago`);
	}
);

Then(/^(.+) is not in the list on either Device$/, async (world: World, name: string) => {
	for (const device of both(world)) {
		await exerciseNamed(device, name);
		expect(row(await progressOf(device), name)).toBeUndefined();
	}
});
