import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { alias, bothSync } from '../testing/exercise-world.js';
import {
	createOn,
	programDevice,
	serverChanges,
	type ProgramWorld as World
} from '../testing/program-world.js';

function sharedProgram(world: World, name: string) {
	const id = world.ids?.get(alias(world, name));
	if (!id) throw new Error(`no Device has the Program ${name}`);
	return id;
}

async function namesOn(world: World, ids: string[]) {
	return Promise.all(
		[world.devices.phone, world.devices.laptop].map(async ({ programs }) => {
			const list = await programs.list();
			return ids.map((id) => list.find((program) => program.id === id)?.name);
		})
	);
}

Given(
	'the {device} creates the Program {string} offline at {word}',
	async (world: World, device: string, name: string, time: string) => {
		await createOn(world, await programDevice(world, device, time), name);
	}
);

Given(
	"the phone and the laptop created {string} offline, so the laptop's shows {string}",
	async (world: World, name: string, shown: string) => {
		await createOn(world, await programDevice(world, 'phone', '10:00:00'), name);
		const laptop = await programDevice(world, 'laptop', '10:00:05');
		const id = await createOn(world, laptop, name);
		await bothSync(world);
		expect((await laptop.programs.find(id))?.name).toBe(alias(world, shown));
	}
);

Given('the Program {string} is on both Devices', async (world: World, name: string) => {
	const phone = await programDevice(world, 'phone', '10:00:00');
	const laptop = await programDevice(world, 'laptop', '10:00:05');
	await createOn(world, phone, name);
	await phone.store.sync();
	await laptop.store.sync();
});

Given(
	"the phone has logged data against {string}, and the laptop doesn't know it yet",
	(world: World, name: string) => {
		world.devices.phone.loggedPrograms.add(sharedProgram(world, name));
	}
);

When('the {device} deletes {string} offline', async (world: World, on: string, name: string) => {
	world.action = 'delete';
	world.result = await world.devices[on].programs.remove(sharedProgram(world, name));
});

Then('no change stores the name {string}', async (world: World, name: string) => {
	expect(
		await serverChanges(`field = 'name' and value = $1::jsonb`, [
			JSON.stringify(alias(world, name))
		])
	).toBe(0);
});

Then('both Devices show {string} and {string}', async (world: World, ...names: string[]) => {
	const { phone, laptop } = world.devices;
	const expected = names.map((name) => alias(world, name));
	expect(await namesOn(world, [phone.added, laptop.added])).toEqual([expected, expected]);
});

Then(
	'the phone shows {string} as Archived, with Restore',
	async (world: World, name: string) => {
		const { programs } = world.devices.phone;
		const program = await programs.find(sharedProgram(world, name));
		expect(program).toMatchObject({ name: alias(world, name), archived: true });
		expect(programs.actionFor(program!)).toBe('restore');
	}
);

Then('no change marks {string} as Archived', async (world: World, name: string) => {
	expect(
		await serverChanges(`record_id = $1 and field = 'archived' and value = 'true'::jsonb`, [
			sharedProgram(world, name)
		])
	).toBe(0);
});
