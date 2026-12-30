import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { catalogueId } from '../testing/exercise-catalogue.js';
import {
	addOn,
	bothSync,
	dayOf,
	dayOnBoth,
	dayOnBothAs,
	dayShownOn,
	deleteOn,
	on,
	plansShownOn,
	saveOn,
	type PrescriptionWorld as World
} from '../testing/prescription-world.js';

const DEVICES = ['phone', 'laptop'];

Given(
	'the Workout Day {string} is on both Devices with no Prescriptions',
	async (world: World, day: string) => {
		await dayOnBoth(world, day, []);
	}
);

Given(
	'the Workout Day {string} with {string} is on both Devices',
	async (world: World, day: string, name: string) => {
		await dayOnBoth(world, day, [name]);
	}
);

Given(
	'the {device} adds {string} to {string} offline at {word}',
	async (world: World, device: string, name: string, day: string, time: string) => {
		await addOn(world, device, [name], day, time);
	}
);

Given(
	'the {device} deletes {string} offline at {word}',
	async (world: World, device: string, day: string, time: string) => {
		await deleteOn(world, device, day, time);
	}
);

Given(
	'the laptop deleted {string} and the phone added {string} to it, and both Devices synced',
	async (world: World, day: string, name: string) => {
		await dayOnBoth(world, day, ['Squat']);
		await deleteOn(world, 'laptop', day, '10:00:00');
		await addOn(world, 'phone', [name], day, '10:00:05');
		await bothSync(world);
	}
);

Given(
	'the phone is adding {string} and {string} to {string}, not yet saved',
	async (world: World, first: string, second: string, day: string) => {
		const names = [first, second];
		const shown = await dayOnBoth(world, day, []);
		world.picking = { day: shown, exerciseIds: names.map(catalogueId) };
	}
);

Given('the laptop deletes {string} and both Devices sync', async (world: World, day: string) => {
	await deleteOn(world, 'laptop', day, '10:00:00');
	await bothSync(world);
	on(world, 'phone').written.length = 0;
});

When('the {device} undoes the delete', async (world: World, device: string) => {
	on(world, device).setTime('10:00:10');
	world.action = 'Undo';
	world.result = await world.undo();
});

When('the phone saves those Exercises', async (world: World) => {
	const { day, exerciseIds } = world.picking;
	world.action = 'save';
	world.result = await on(world, 'phone').programs.addPrescriptions(day, exerciseIds);
});

Then(
	"both Devices show {string} with two Prescriptions for {string}, the phone's first",
	async (world: World, day: string, name: string) => {
		const id = catalogueId(name);
		for (const device of DEVICES) {
			const shown = await on(world, device).programs.prescriptions(dayOf(world, day).id);
			expect(shown.map((prescription) => prescription.exerciseId)).toEqual([id, id]);
			expect(shown.map((prescription) => prescription.id)).toEqual(world.addedIds);
		}
	}
);

Then(
	'neither Device shows {string}, {string} or {string}',
	async (world: World, day: string, ...names: string[]) => {
		const ids = names.map(catalogueId);
		const { id } = dayOf(world, day);
		for (const device of DEVICES) {
			expect(await dayShownOn(world, device, day)).toBeUndefined();
			const shown = await on(world, device).programs.prescriptions(id);
			expect(shown.filter((prescription) => ids.includes(prescription.exerciseId))).toEqual([]);
		}
	}
);

Then(
	'both Devices show {string} holding {string} and {string}',
	async (world: World, day: string, ...names: string[]) => {
		for (const device of DEVICES) {
			expect(await dayShownOn(world, device, day)).toEqual(names);
		}
	}
);

Then('the phone wrote {int} changes', (world: World, count: number) => {
	expect(on(world, 'phone').written).toHaveLength(count);
});

Given(
	'the Workout Day {string} with {string} at {int} × {int}–{int} is on both Devices',
	async (world: World, day: string, name: string, sets: number, from: number, to: number) => {
		await dayOnBothAs(world, day, name, { sets, from, to });
	}
);

Given(
	'the laptop deleted {string} offline at {word}, the phone saved {string} as {int} Sets from {int} to {int} offline at {word}, and both Devices synced',
	async (
		world: World,
		day: string,
		deletedAt: string,
		name: string,
		sets: number,
		from: number,
		to: number,
		savedAt: string
	) => {
		await deleteOn(world, 'laptop', day, deletedAt);
		await saveOn(world, 'phone', name, day, { sets, from, to }, savedAt);
		await bothSync(world);
	}
);

Then(
	/^both Devices show "([^"]*)" holding "([^"]*)" at (.+)$/,
	async (world: World, day: string, name: string, plan: string) => {
		for (const device of DEVICES) {
			expect(await plansShownOn(world, device, day)).toEqual([[name, plan]]);
		}
	}
);
