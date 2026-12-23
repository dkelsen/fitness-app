import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { EXERCISE } from '#lib/exercises/exercises.js';
import { catalogueId, TEST_EXERCISES } from '../testing/exercise-catalogue.js';
import { alias, deviceOf, update, type DeviceWorld } from '../testing/device-world.js';
import { PROGRAM_RECORD_TYPES, rulesOf } from '../testing/program-world.js';
import { planOf, programLibrary } from './programs.js';

const withPrograms = () => ({ recordTypes: PROGRAM_RECORD_TYPES, safetyRules: rulesOf(new Set()) });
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
