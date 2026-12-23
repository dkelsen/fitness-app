import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	editedRow,
	givenHoldingAs,
	savePrescription,
	type PrescriptionWorld as World
} from '../testing/prescription-world.js';

const FIELDS: Record<string, string> = { Sets: 'sets', from: 'from', to: 'to' };

Given(
	'the Workout Day {string} holds {string} at {int} × {int}–{int}',
	async (world: World, day: string, name: string, sets: number, from: number, to: number) => {
		await givenHoldingAs(world, day, name, { sets, from, to, note: '' });
	}
);

Given(
	'the Workout Day {string} holds {string} at {int} × {int}–{int} with no note',
	async (world: World, day: string, name: string, sets: number, from: number, to: number) => {
		await givenHoldingAs(world, day, name, { sets, from, to, note: '' });
	}
);

When(
	'the Owner saves {string} as {int} Sets from {int} to {int} with the note {string}',
	async (world: World, name: string, sets: number, from: number, to: number, note: string) => {
		await savePrescription(world, name, { sets, from, to, note });
	}
);

When(
	'the Owner saves {string} as {int} Sets from {int} to {int} with no note',
	async (world: World, name: string, sets: number, from: number, to: number) => {
		await savePrescription(world, name, { sets, from, to, note: '' });
	}
);

When(
	'the Owner saves {string} as {int} Sets from {int} to {int}',
	async (world: World, name: string, sets: number, from: number, to: number) => {
		await savePrescription(world, name, { sets, from, to });
	}
);

Then('the row reads {string}', async (world: World, row: string) => {
	expect(world.result).toEqual({ ok: true });
	expect(await editedRow(world)).toBe(row);
});

Then(
	'the save is refused with {string}: {string}',
	(world: World, field: string, problem: string) => {
		expect(world.result).toEqual({ ok: false, problem, problems: { [FIELDS[field]]: problem } });
	}
);
