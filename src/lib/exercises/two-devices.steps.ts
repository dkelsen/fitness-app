import { DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	alias,
	device,
	draftFrom,
	type ExerciseWorld as World
} from '../testing/exercise-world.js';
import type { ExerciseDraft } from './exercises.js';

async function share(world: World, draft: ExerciseDraft) {
	const phone = await device(world, 'phone', '10:00:00');
	const laptop = await device(world, 'laptop', '10:00:05');
	const added = await phone.exercises.add({ ...draft, name: alias(world, draft.name) });
	if (!added.ok) throw new Error(added.problem);
	phone.added = laptop.added = added.id;
	await phone.store.sync();
	await laptop.store.sync();
}

const both = (world: World) => [world.devices.phone, world.devices.laptop];

const shownOn = (world: World) =>
	Promise.all(both(world).map(({ exercises, added }) => exercises.find(added)));

Given('the phone and the laptop both have {string}', (world: World, name: string) =>
	share(world, { name, primaryMuscle: 'quads', secondaryMuscles: [], timed: false })
);

Given(
	'the phone at 10:00:00 and the laptop at 10:00:05 both have:',
	(world: World, table: DataTable) => share(world, draftFrom(table.rowsHash()))
);

Given('the {device} uses {string} offline', (world: World, name: string) => {
	const used = world.devices[name];
	used.referred.add(used.added);
});

Given('the {device} learns that {string} is used', (world: World, name: string) => {
	const used = world.devices[name];
	used.referred.add(used.added);
});

When('the {device} deletes {string}', async (world: World, name: string) => {
	const { exercises, added } = world.devices[name];
	world.action = 'delete';
	world.result = await exercises.remove(added);
});

When('the {device} restores {string}', async (world: World, name: string) => {
	const { exercises, added } = world.devices[name];
	world.action = 'restore';
	world.result = await exercises.restore(added);
});

When(
	'the {device} edits {string} offline to:',
	async (world: World, name: string, _exercise: string, table: DataTable) => {
		const { exercises, added } = world.devices[name];
		const draft = draftFrom(table.rowsHash());
		world.action = 'edit';
		world.result = await exercises.edit(added, { ...draft, name: alias(world, draft.name) });
	}
);

When('the {device} syncs', (world: World, name: string) => world.devices[name].store.sync());

Then(
	'both Devices show {string} as Archived, with only Restore',
	async (world: World, name: string) => {
		for (const { exercises, added } of both(world)) {
			const exercise = await exercises.find(added);
			expect(exercise).toMatchObject({ name: alias(world, name), archived: true });
			expect(exercises.actionFor(exercise!)).toBe('restore');
		}
	}
);

Then('both Devices show {string}, not Archived', async (world: World, name: string) => {
	expect(await shownOn(world)).toMatchObject([
		{ name: alias(world, name), archived: false },
		{ name: alias(world, name), archived: false }
	]);
});

Then('neither Device shows {string}', async (world: World) => {
	expect(await shownOn(world)).toEqual([undefined, undefined]);
});

Then('both Devices show:', async (world: World, table: DataTable) => {
	const draft = draftFrom(table.rowsHash());
	const exercise = {
		id: world.devices.phone.added,
		...draft,
		name: alias(world, draft.name),
		archived: false
	};
	expect(await shownOn(world)).toEqual([exercise, exercise]);
});
