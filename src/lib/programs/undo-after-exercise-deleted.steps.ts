import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { alias } from '../testing/exercise-world.js';
import {
	bothSync,
	dayOf,
	dayOnBothWithNew,
	deleteOn,
	on,
	type PrescriptionWorld as World
} from '../testing/prescription-world.js';

const idOf = (world: World, name: string) => world.ids.get(alias(world, name)) ?? '';

Given(
	'the Workout Day {string} holds {string} on both Devices, and no other Prescription uses {string}',
	async (world: World, day: string, name: string, unused: string) => {
		if (unused !== name) throw new Error(`only ${name} can be the Exercise nothing else uses`);
		await dayOnBothWithNew(world, day, name);
	}
);

Given(
	'the phone deleted {string}, can still undo it, and both Devices synced',
	async (world: World, day: string) => {
		await deleteOn(world, 'phone', day, '10:00:00');
		await bothSync(world);
	}
);

Given(
	'the laptop deleted {string}, which was then free to delete, and both Devices synced',
	async (world: World, name: string) => {
		const { exercises, setTime } = on(world, 'laptop');
		setTime('10:00:05');
		const shown = await exercises.find(idOf(world, name));
		if (!shown || exercises.actionFor(shown) !== 'delete')
			throw new Error(`${name} did not offer Delete on the laptop`);
		const removed = await exercises.remove(shown.id);
		if (!removed.ok) throw new Error(`the laptop could not delete ${name}: ${removed.problem}`);
		await bothSync(world);
	}
);

When('the phone undoes the delete of {string}', async (world: World, day: string) => {
	const phone = on(world, 'phone');
	phone.setTime('10:00:10');
	world.action = 'Undo';
	world.result = await phone.programs.undoRemoveWorkoutDay(dayOf(world, day));
});

Then(
	'the phone shows {string} holding {string}, marked Archived, and the Exercise library shows {string} as Archived, which can be restored',
	async (world: World, day: string, name: string) => {
		const { programs, exercises } = on(world, 'phone');
		const held = await programs.prescriptions(dayOf(world, day).id);
		expect(held).toContainEqual(
			expect.objectContaining({ exercise: alias(world, name), exerciseArchived: true })
		);
		const shown = await exercises.find(idOf(world, name));
		expect(shown).toMatchObject({ name: alias(world, name), archived: true });
		expect(shown && exercises.actionFor(shown)).toBe('restore');
	}
);
