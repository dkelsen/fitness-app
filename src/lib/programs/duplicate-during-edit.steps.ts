import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { duplicateOn, plansShownOn, programOnBoth } from '../testing/duplicate-world.js';
import { saveOn, type PrescriptionWorld as World } from '../testing/prescription-world.js';

Given(
	'the Program {string} is on both Devices, and {string} holds {string} at {int} × {int}–{int}',
	async (world: World, name: string, day: string, exercise: string, ...plan: number[]) => {
		const [sets, from, to] = plan;
		await programOnBoth(world, name, day, exercise, { sets, from, to });
	}
);

Given(
	'the {device} duplicates {string} offline at {word}',
	async (world: World, device: string, name: string, time: string) => {
		await duplicateOn(world, device, name, time);
	}
);

Given(
	'the {device} saves {string} in {string} as {int} Sets from {int} to {int} offline at {word}',
	async (
		world: World,
		device: string,
		exercise: string,
		day: string,
		sets: number,
		from: number,
		to: number,
		time: string
	) => {
		await saveOn(world, device, exercise, day, { sets, from, to }, time);
	}
);

Then(
	/^both Devices show "([^"]*)" in "([^"]*)" as (.+)$/,
	async (world: World, exercise: string, program: string, plan: string) => {
		for (const device of ['phone', 'laptop']) {
			expect(await plansShownOn(world, device, exercise, program), device).toEqual([plan]);
		}
	}
);
