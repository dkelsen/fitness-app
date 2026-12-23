import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { dayOnBoth, type PrescriptionWorld as World } from '../testing/prescription-world.js';
import { between, dropOn, joinOn, rowOn, shownOn } from '../testing/superset-world.js';

const DEVICES = ['phone', 'laptop'];

const quoted = (list: string) => [...list.matchAll(/"([^"]*)"/g)].map(([, name]) => name);

const LABELLED = /^[A-Z]\d* /;

Given(
	'the Workout Day {string} holds {string}, {string} and {string} on both Devices',
	async (world: World, day: string, ...names: string[]) => {
		await dayOnBoth(world, day, names);
	}
);

Given(
	'the Workout Day {string} holds {string}, {string} and {string} on both Devices, none in a Superset',
	async (world: World, day: string, ...names: string[]) => {
		await dayOnBoth(world, day, names);
	}
);

Given(
	'the Workout Day {string} holds {string}, {string}, {string} and {string} on both Devices, none in a Superset',
	async (world: World, day: string, ...names: string[]) => {
		await dayOnBoth(world, day, names);
	}
);

Given(
	'the {device} drops {string} first offline at {word}',
	async (world: World, device: string, name: string, time: string) => {
		await dropOn(world, device, name, () => Promise.resolve(0), time);
	}
);

Given(
	'the {device} drops {string} last offline at {word}',
	async (world: World, device: string, name: string, time: string) => {
		await dropOn(world, device, name, (others) => Promise.resolve(others.length), time);
	}
);

Given(
	'the {device} drops {string} between {string} and {string} offline at {word}',
	async (
		world: World,
		device: string,
		name: string,
		above: string,
		below: string,
		time: string
	) => {
		await dropOn(
			world,
			device,
			name,
			async (others) =>
				between(others, await rowOn(world, device, above), await rowOn(world, device, below)),
			time
		);
	}
);

Given(
	'the {device} joins {string} with {string} offline at {word}',
	async (world: World, device: string, above: string, below: string, time: string) => {
		await joinOn(world, device, [above, below], time);
	}
);

Then(
	/^both Devices show "([^"]*)" as ((?:"[^"]*"(?:, )?)+)$/,
	async (world: World, day: string, list: string) => {
		const expected = quoted(list);
		for (const device of DEVICES) {
			const shown = await shownOn(world, device, day);
			expect(
				shown.map((row, at) =>
					LABELLED.test(expected[at] ?? '') ? `${row.label} ${row.exercise}` : row.exercise
				)
			).toEqual(expected);
		}
	}
);

Then(
	/^both Devices show "([^"]*)" with the labels (.+)$/,
	async (world: World, day: string, list: string) => {
		for (const device of DEVICES) {
			const shown = await shownOn(world, device, day);
			expect(shown.map((row) => row.label)).toEqual(quoted(list));
		}
	}
);
