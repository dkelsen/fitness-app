import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { changeLog } from '../testing/change-log.js';
import { changesWritten, prescriptionNamed } from '../testing/program-world.js';
import { shownIn, type PrescriptionWorld as World } from '../testing/prescription-world.js';
import {
	afterRow,
	betweenRows,
	dropAt,
	givenRows,
	givenSupersetId,
	join,
	labelsIn,
	rowsShownIn,
	split
} from '../testing/superset-world.js';

const quoted = (list: string) => [...list.matchAll(/"([^"]*)"/g)].map(([, name]) => name);

interface LabelWorld extends World {
	opened: string[];
}

Given(
	'the Workout Day {string} holds {string}, {string}, {string} and {string}, none in a Superset',
	async (world: World, day: string, ...names: string[]) => {
		await givenRows(world, day, names);
	}
);

Given(
	'the Workout Day {string} holds {string} and {string}, none in a Superset',
	async (world: World, day: string, ...names: string[]) => {
		await givenRows(world, day, names);
	}
);

Given(
	'the Workout Day {string} holds {string}, then {string} and {string} as one Superset, then {string}',
	async (world: World, day: string, first: string, a: string, b: string, last: string) => {
		await givenRows(world, day, [first, [a, b], last]);
	}
);

Given(
	'the Workout Day {string} holds {string}, {string} and {string} as one Superset',
	async (world: World, day: string, ...names: string[]) => {
		await givenRows(world, day, [names]);
	}
);

Given(
	'the Workout Day {string} holds {string} and {string} as one Superset',
	async (world: World, day: string, ...names: string[]) => {
		await givenRows(world, day, [names]);
	}
);

Given(
	'the Workout Day {string} holds {string} and {string} as one Superset, then {string} and {string} as another',
	async (world: World, day: string, a: string, b: string, c: string, d: string) => {
		await givenRows(world, day, [
			[a, b],
			[c, d]
		]);
	}
);

Given(
	'the Workout Day {string} holds, in this order: {string}, {string} and {string}, where {string} and {string} share a Superset id and {string} has none',
	async (
		world: World,
		day: string,
		a: string,
		b: string,
		c: string,
		first: string,
		second: string,
		none: string
	) => {
		await givenRows(world, day, [a, b, c]);
		await givenSupersetId(world, [first, second], crypto.randomUUID());
		await givenSupersetId(world, [none], '');
	}
);

Given(
	'the Workout Day {string} holds, in this order: {string}; {string} and {string} as one Superset; {string}',
	async (world: World, day: string, first: string, a: string, b: string, last: string) => {
		await givenRows(world, day, [first, [a, b], last]);
	}
);

Given(
	'the Workout Day {string} holds, in this order: {string} and {string} of one Superset, {string}, then {string} of the same Superset',
	async (world: World, day: string, a: string, b: string, single: string, apart: string) => {
		await givenRows(world, day, [a, b, single, apart]);
		await givenSupersetId(world, [a, b, apart], crypto.randomUUID());
	}
);

Given(
	'the Workout Day {string} holds {string}, the only row of its Superset',
	async (world: World, day: string, name: string) => {
		await givenRows(world, day, [[name]]);
	}
);

Given(
	'the Workout Day {string} holds {string}, {string} and {string} as one Superset, then {string}',
	async (world: World, day: string, a: string, b: string, c: string, last: string) => {
		await givenRows(world, day, [[a, b, c], last]);
	}
);

Given(
	'the Workout Day {string} holds {string} and {string} as one Superset, then {string}',
	async (world: World, day: string, a: string, b: string, last: string) => {
		await givenRows(world, day, [[a, b], last]);
	}
);

When(
	'the Owner joins {string} with {string}',
	async (world: World, above: string, below: string) => {
		await join(world, above, below);
	}
);

When(
	'the Owner splits between {string} and {string}',
	async (world: World, above: string, below: string) => {
		await split(world, above, below);
	}
);

When('the Owner opens {string}', async (world: LabelWorld, day: string) => {
	world.opened = (await shownIn(world, day)).map((prescription) => prescription.label);
});

When(
	'the Owner drops {string} between {string} and {string}',
	async (world: World, name: string, above: string, below: string) => {
		await dropAt(world, name, betweenRows(world, above, below));
	}
);

When('the Owner drops {string} after {string}', async (world: World, name: string, row: string) => {
	await dropAt(world, name, afterRow(world, row));
});

Then(/^"([^"]*)" shows the labels (.+)$/, async (world: World, day: string, list: string) => {
	world.restoreStorage?.();
	expect(await labelsIn(world, day)).toEqual(quoted(list));
});

Then(
	/^"([^"]*)" shows ("[^"]*"(?:, "[^"]*")+)$/,
	async (world: World, day: string, list: string) => {
		expect(await rowsShownIn(world, day)).toEqual(quoted(list));
	}
);

Then(/^the labels are (.+)$/, (world: LabelWorld, list: string) => {
	expect(world.opened).toEqual(quoted(list));
});

Then('no change holds a label', async (world: World) => {
	const fields = (await changeLog(world.indexedDB)).map((change) => change.field);
	expect(fields.length).toBeGreaterThan(0);
	expect(fields).not.toContain('label');
});

Then(
	'the drop wrote {int} changes, both on {string}',
	async (world: World, count: number, name: string) => {
		const { id } = await prescriptionNamed(world, name);
		const written = await changesWritten(world);
		expect(written.map((change) => change.recordId)).toEqual(
			Array.from({ length: count }, () => id)
		);
	}
);
