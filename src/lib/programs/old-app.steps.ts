import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { EXERCISE, exerciseLibrary } from '#lib/exercises/exercises.js';
import { catalogueId, TEST_EXERCISES } from '../testing/exercise-catalogue.js';
import { alias, deviceOf, update, type DeviceWorld } from '../testing/device-world.js';
import { deviceSafetyRules } from '#lib/device-records.js';
import { PROGRAM_RECORD_TYPES, sourcesOf } from '../testing/program-world.js';
import { planOf, programLibrary } from './programs.js';
import { nothingLogged } from '#lib/testing/nothing-logged.js';

const withPrograms = () => ({
	recordTypes: PROGRAM_RECORD_TYPES,
	safetyRules: deviceSafetyRules(sourcesOf(new Set()))
});
const BEFORE_PROGRAMS = { recordTypes: [{ ...EXERCISE, starting: TEST_EXERCISES }] };

const libraryOn = async (world: DeviceWorld, device: string) =>
	programLibrary((await deviceOf(world, device)).store);

Given('the laptop runs the app with Programs', async (world: DeviceWorld) => {
	await deviceOf(world, 'laptop', { appVersion: 'v2', ...withPrograms() });
});

Given('the phone runs the app from before Programs', async (world: DeviceWorld) => {
	await deviceOf(world, 'phone', { appVersion: 'v1', ...BEFORE_PROGRAMS });
});

Given(
	'the laptop creates {string} and adds {string} to {string}',
	async (world: DeviceWorld, program: string, exercise: string, day: string) => {
		const programs = await libraryOn(world, 'laptop');
		const created = await programs.create({ name: alias(world, program), perWeek: 4 });
		if (!created.ok) throw new Error(`could not create ${program}: ${created.problem}`);
		world.ids ??= new Map();
		world.ids.set(program, created.id);
		const [first] = await programs.workoutDays(created.id);
		if (first?.name !== day) throw new Error(`the new Program has no Workout Day ${day}`);
		const added = await programs.addPrescriptions(first, [catalogueId(exercise)]);
		if (!added.ok) throw new Error(`could not add ${exercise}: ${added.problem}`);
	}
);

Then(
	/^after the phone updates, it shows "([^"]*)" with "([^"]*)" holding "([^"]*)" at (.+)$/,
	async (world: DeviceWorld, program: string, day: string, exercise: string, plan: string) => {
		await update(world, 'phone', { appVersion: 'v2', ...withPrograms() });
		const programs = await libraryOn(world, 'phone');
		const shown = await programs.find(world.ids.get(program) ?? '');
		expect(shown?.name).toBe(alias(world, program));
		const days = await programs.workoutDays(shown?.id ?? '');
		expect(days.map((workoutDay) => workoutDay.name)).toEqual([day]);
		const held = await programs.prescriptions(days[0].id);
		expect(held.map((prescription) => [prescription.exercise, planOf(prescription)])).toEqual([
			[exercise, plan]
		]);
	}
);

const exercisesOn = async (world: DeviceWorld, device: string) =>
	exerciseLibrary((await deviceOf(world, device)).store, nothingLogged);

Given(
	'the laptop runs the app with Programs, and the phone runs the app from before Programs',
	async (world: DeviceWorld) => {
		await deviceOf(world, 'laptop', { appVersion: 'v2', ...withPrograms() });
		await deviceOf(world, 'phone', { appVersion: 'v1', ...BEFORE_PROGRAMS });
	}
);

Given(
	'the laptop adds {string} to {string} and the phone deletes {string} offline',
	async (world: DeviceWorld, exercise: string, day: string, deleted: string) => {
		if (deleted !== exercise)
			throw new Error(`the phone can only delete ${exercise}, not ${deleted}`);
		const added = await (
			await exercisesOn(world, 'laptop')
		).add({
			name: alias(world, exercise),
			primaryMuscle: 'chest',
			secondaryMuscles: [],
			timed: false
		});
		if (!added.ok) throw new Error(`could not add ${exercise}: ${added.problem}`);
		world.ids ??= new Map();
		world.ids.set(exercise, added.id);
		const programs = await libraryOn(world, 'laptop');
		const created = await programs.create({ name: alias(world, `Program of ${day}`), perWeek: 4 });
		if (!created.ok) throw new Error(`could not create a Program: ${created.problem}`);
		const [first] = await programs.workoutDays(created.id);
		if (first?.name !== day) throw new Error(`the new Program has no Workout Day ${day}`);
		await world.devices.laptop.store.sync();
		await world.devices.phone.store.sync();
		const held = await programs.addPrescriptions(first, [added.id]);
		if (!held.ok) throw new Error(`could not add ${exercise} to ${day}: ${held.problem}`);
		const removed = await (await exercisesOn(world, 'phone')).remove(added.id);
		if (!removed.ok) throw new Error(`the phone could not delete ${exercise}: ${removed.problem}`);
	}
);

Then(
	'after the phone updates, both Devices show {string} as Archived, and {string} holds it marked Archived',
	async (world: DeviceWorld, exercise: string, day: string) => {
		await update(world, 'phone', { appVersion: 'v2', ...withPrograms() });
		const id = world.ids.get(exercise) ?? '';
		for (const device of ['laptop', 'phone']) {
			const shown = await (await exercisesOn(world, device)).find(id);
			expect(shown, `${exercise} on the ${device}`).toMatchObject({ archived: true });
			const library = await libraryOn(world, device);
			const program = (await library.list()).find(
				(candidate) => candidate.name === alias(world, `Program of ${day}`)
			);
			const days = program ? await library.workoutDays(program.id) : [];
			const holding = days.find((candidate) => candidate.name === day);
			expect(holding, `${day} on the ${device}`).toBeDefined();
			const held = await library.prescriptions(holding?.id ?? '');
			expect(held, `${day} on the ${device}`).toEqual([
				expect.objectContaining({ exercise: alias(world, exercise), exerciseArchived: true })
			]);
		}
	}
);
