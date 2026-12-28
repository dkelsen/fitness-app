import { DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { MuscleGroupName } from '#lib/exercises/muscles.js';
import { catalogueId, catalogueNames } from '../testing/exercise-catalogue.js';
import {
	archiveProgram,
	changesWritten,
	keepChangeLog,
	programNamed,
	rotation
} from '../testing/program-world.js';
import {
	addTo,
	archiveExercise,
	givenDay,
	givenDays,
	givenHolding,
	namesIn,
	openPicker,
	rowsIn,
	savePickerWithNothing,
	shownIn,
	type PrescriptionWorld as World
} from '../testing/prescription-world.js';
import { PRESCRIPTION } from './programs.js';

const quoted = (list: string) => [...list.matchAll(/"([^"]*)"/g)].map(([, name]) => name);

Given(
	'the Workout Day {string} holds {string}',
	async (world: World, day: string, name: string) => {
		await givenHolding(world, day, [name]);
	}
);

Given('the Workout Day {string} with no Prescriptions', async (world: World, day: string) => {
	await givenDay(world, day);
});

Given('{string} holds {string}', async (world: World, day: string, name: string) => {
	await givenHolding(world, day, [name]);
});

Given(
	'{string} holds {string} and {string}',
	async (world: World, day: string, ...names: string[]) => {
		await givenHolding(world, day, names);
	}
);

Given(
	'the Workout Days {string} and {string} of one Program',
	async (world: World, ...days: string[]) => {
		await givenDays(world, 'One Program', days);
	}
);

Given(
	'the Workout Day {string} held {string}, and the Owner deleted that Prescription',
	async (world: World, day: string, name: string) => {
		await givenHolding(world, day, [name]);
		const [held] = await shownIn(world, day);
		const removed = await world.programs.removePrescription(held.id);
		if (!removed.ok) throw new Error(`could not delete ${name}: ${removed.problem}`);
	}
);

Given(
	/^the Program "([^"]*)" with the Workout Days ((?:"[^"]*"(?:, )?)+), and "([^"]*)" holds (\d+) Prescriptions$/,
	async (world: World, program: string, days: string, day: string, count: string) => {
		await givenDays(world, program, quoted(days));
		await givenHolding(world, day, catalogueNames(Number(count)));
		world.shownBefore = await shownIn(world, day);
	}
);

Given('{string} is Archived', async (world: World, name: string) => {
	await archiveExercise(world, name);
});

When('the Owner adds {string} to {string}', async (world: World, name: string, day: string) => {
	await addTo(world, [name], day);
});

When(
	'the Owner adds {string} and {string} to {string}',
	async (world: World, first: string, second: string, day: string) => {
		await addTo(world, [first, second], day);
	}
);

When(
	'the Owner adds {string}, {string} and {string} to {string}',
	async (world: World, first: string, second: string, third: string, day: string) => {
		await addTo(world, [first, second, third], day);
	}
);

When(
	'the Owner saves the picker for {string} with nothing ticked',
	async (world: World, day: string) => {
		await savePickerWithNothing(world, day);
	}
);

When(
	'the Owner opens the picker for {string} at {word}',
	async (world: World, day: string, group: string) => {
		await openPicker(world, day, group as MuscleGroupName);
	}
);

Then('{string} shows, in this order:', async (world: World, day: string, table: DataTable) => {
	expect(await rowsIn(world, day)).toEqual(table.hashes());
});

Then(
	'the add wrote {int} changes, one for each field of the new Prescription, and no later change',
	async (world: World, count: number) => {
		expect(world.result).toEqual({ ok: true });
		const written = await changesWritten(world);
		expect(written).toHaveLength(count);
		expect(written.map(({ recordType, field }) => [recordType, field]).sort()).toEqual(
			PRESCRIPTION.fields
				.filter((field) => field !== 'note')
				.map((field) => [PRESCRIPTION.name, field])
				.sort()
		);
		expect(new Set(written.map((change) => change.recordId)).size).toBe(1);
		await keepChangeLog(world);
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(await changesWritten(world)).toEqual([]);
	}
);

Then('{string} holds only {string}', async (world: World, day: string, name: string) => {
	world.restoreStorage?.();
	expect(await namesIn(world, day)).toEqual([name]);
});

Then('{string} holds {string} once', async (world: World, day: string, name: string) => {
	expect((await namesIn(world, day)).filter((shown) => shown === name)).toEqual([name]);
});

Then(
	/^the Rotation of "([^"]*)" is ((?:"[^"]*"(?:, )?)+), and "([^"]*)" holds the same (\d+) Prescriptions in the same order$/,
	async (world: World, program: string, days: string, day: string, count: string) => {
		expect(await rotation(world, program)).toEqual(quoted(days));
		const shown = await shownIn(world, day);
		expect(shown).toHaveLength(Number(count));
		expect(shown).toEqual(world.shownBefore);
	}
);

Then(
	'no shown Prescription is for {string} or {string}',
	async (world: World, ...names: string[]) => {
		const ids = names.map(catalogueId);
		for (const day of world.days.values()) {
			const held = await world.programs.prescriptions(day.id);
			expect(held.filter((prescription) => ids.includes(prescription.exerciseId))).toEqual([]);
		}
	}
);

Then("the picker doesn't list {string}", (world: World, name: string) => {
	expect(world.pickerNames.length).toBeGreaterThan(0);
	expect(world.pickerNames).not.toContain(name);
});

Given(
	'the Program {string} is Archived, with the Workout Day {string} holding {string}',
	async (world: World, program: string, day: string, name: string) => {
		await givenDays(world, program, [day]);
		await givenHolding(world, day, [name]);
		await archiveProgram(world, program);
	}
);

Given(
	/^the Program "([^"]*)" with the Workout Days ((?:"[^"]*"(?:, )?)+) and a Cycle running, and "([^"]*)" holds "([^"]*)"$/,
	async (world: World, program: string, days: string, day: string, name: string) => {
		await givenDays(world, program, quoted(days));
		await givenHolding(world, day, [name]);
		world.cycles.add((await programNamed(world, program)).id);
	}
);

When('the Owner tries to rename {string}', async (world: World, name: string) => {
	const program = await programNamed(world, name);
	world.action = 'rename';
	world.result = await world.programs.edit(program.id, {
		name: `${name} renamed`,
		perWeek: program.perWeek
	});
});

When(
	'the Owner tries to add {string} to {string}',
	async (world: World, name: string, day: string) => {
		await addTo(world, [name], day);
	}
);
