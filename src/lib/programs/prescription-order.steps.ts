import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { changesWritten, keepChangeLog, prescriptionNamed } from '../testing/program-world.js';
import {
	givenHolding,
	namesIn,
	shownIn,
	type PrescriptionWorld as World
} from '../testing/prescription-world.js';

const quoted = (list: string) => [...list.matchAll(/"([^"]*)"/g)].map(([, name]) => name);

async function drop(world: World, name: string, before?: string) {
	const { id } = await prescriptionNamed(world, name);
	await keepChangeLog(world);
	world.action = 'drop';
	world.result = await world.programs.dropPrescription(id, before);
}

Given(
	'the Workout Day {string} holds {string}, {string} and {string}, none in a Superset',
	async (world: World, day: string, ...names: string[]) => {
		await givenHolding(world, day, names);
		const held = await shownIn(world, day);
		if (held.some((prescription) => prescription.supersetId))
			throw new Error(`a Prescription in ${day} is in a Superset`);
	}
);

Given(
	'the Workout Day {string} holds {string}, {string} and {string}',
	async (world: World, day: string, ...names: string[]) => {
		await givenHolding(world, day, names);
	}
);

When(
	'the Owner drops {string} before {string}',
	async (world: World, name: string, before: string) => {
		await drop(world, name, (await prescriptionNamed(world, before)).id);
	}
);

async function startDrag(world: World, name: string) {
	const { id } = await prescriptionNamed(world, name);
	for (const day of world.days.keys()) {
		const held = await shownIn(world, day);
		if (held.some((prescription) => prescription.id === id)) {
			await keepChangeLog(world);
			world.action = 'drag';
			return world.programs.dragPrescription(held, id);
		}
	}
	throw new Error(`no Workout Day holds ${name}`);
}

When('the Owner drops {string} where it was', async (world: World, name: string) => {
	const drag = await startDrag(world, name);
	const from = drag.at;
	drag.moveTo(0);
	drag.moveTo(from);
	world.result = await drag.drop();
});

When('the Owner cancels a drag of {string}', async (world: World, name: string) => {
	const drag = await startDrag(world, name);
	drag.moveTo(0);
	world.result = await drag.cancel();
});

When(/^the Owner moves "([^"]*)" (up|down)$/, async (world: World, name: string, way: string) => {
	const { id } = await prescriptionNamed(world, name);
	await keepChangeLog(world);
	world.action = 'edit';
	world.result = await world.programs.movePrescription(id, way as 'up' | 'down');
});

Then(/^"([^"]*)" holds, in this order: (.+)$/, async (world: World, day: string, list: string) => {
	expect(await namesIn(world, day)).toEqual(quoted(list));
});

Then(
	'the drop wrote {int} change, on {string}',
	async (world: World, count: number, name: string) => {
		expect(world.result).toEqual({ ok: true });
		const { id } = await prescriptionNamed(world, name);
		const written = await changesWritten(world);
		expect(written.map(({ recordId, field }) => [recordId, field])).toEqual(
			Array.from({ length: count }, () => [id, 'sortKey'])
		);
	}
);

Then('the drag wrote {int} changes', async (world: World, count: number) => {
	expect(world.result).toEqual({ ok: true });
	expect(await changesWritten(world)).toHaveLength(count);
});
