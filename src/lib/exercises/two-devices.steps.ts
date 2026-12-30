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
	world.ids ??= new Map();
	world.ids.set(alias(world, draft.name), added.id);
	await phone.store.sync();
	await laptop.store.sync();
}

function sharedId(world: World, name: string) {
	const id = world.ids?.get(alias(world, name));
	if (!id) throw new Error(`the phone and the laptop do not both have ${name}`);
	return id;
}

const onlyShared = (world: World) => {
	const [id, ...others] = world.ids.values();
	if (others.length) throw new Error('the phone and the laptop share more than one Exercise');
	return id;
};

const both = (world: World) => [world.devices.phone, world.devices.laptop];

const shownOn = (world: World, id: string) =>
	Promise.all(both(world).map(({ exercises }) => exercises.find(id)));

Given('the phone and the laptop both have {string}', (world: World, name: string) =>
	share(world, { name, primaryMuscle: 'quads', secondaryMuscles: [], timed: false })
);

Given(
	'the phone at 10:00:00 and the laptop at 10:00:05 both have:',
	(world: World, table: DataTable) => share(world, draftFrom(table.rowsHash()))
);

Given('the {device} uses {string} offline', (world: World, on: string, name: string) => {
	world.devices[on].referred.add(sharedId(world, name));
});

Given('the {device} learns that {string} is used', (world: World, on: string, name: string) => {
	world.devices[on].referred.add(sharedId(world, name));
});

When('the {device} deletes {string}', async (world: World, on: string, name: string) => {
	world.action = 'delete';
	world.result = await world.devices[on].exercises.remove(sharedId(world, name));
});

When('the {device} restores {string}', async (world: World, on: string, name: string) => {
	world.action = 'restore';
	world.result = await world.devices[on].exercises.restore(sharedId(world, name));
});

When(
	'the {device} edits {string} offline to:',
	async (world: World, on: string, name: string, table: DataTable) => {
		const draft = draftFrom(table.rowsHash());
		world.action = 'edit';
		world.result = await world.devices[on].exercises.edit(sharedId(world, name), {
			...draft,
			name: alias(world, draft.name)
		});
	}
);

When('the {device} syncs', (world: World, name: string) => world.devices[name].store.sync());

Then(
	'both Devices show {string} as Archived, with only Restore',
	async (world: World, name: string) => {
		for (const { exercises } of both(world)) {
			const exercise = await exercises.find(sharedId(world, name));
			expect(exercise).toMatchObject({ name: alias(world, name), archived: true });
			expect(exercises.actionFor(exercise!)).toBe('restore');
		}
	}
);

Then('both Devices show {string}, not Archived', async (world: World, name: string) => {
	expect(await shownOn(world, sharedId(world, name))).toMatchObject([
		{ name: alias(world, name), archived: false },
		{ name: alias(world, name), archived: false }
	]);
});

Then('neither Device shows {string}', async (world: World, name: string) => {
	expect(await shownOn(world, sharedId(world, name))).toEqual([undefined, undefined]);
});

Then('both Devices show:', async (world: World, table: DataTable) => {
	const draft = draftFrom(table.rowsHash());
	const id = onlyShared(world);
	const exercise = {
		id,
		...draft,
		name: alias(world, draft.name),
		archived: false,
		note: '',
		referred: false
	};
	expect(await shownOn(world, id)).toEqual([exercise, exercise]);
});
