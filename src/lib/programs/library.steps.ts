import { After, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { failStorageAfterRecords } from '../testing/failing-storage.js';
import {
	archiveProgram,
	changesWritten,
	createProgram,
	deletePrescription,
	findPrescription,
	findWorkoutDay,
	givenProgram,
	idOfProgram,
	keepChangeLog,
	openPrograms,
	programNamed,
	programs,
	programsList,
	type ProgramWorld as World
} from '../testing/program-world.js';
import { PROGRAM, SAVE_FAILED, WORKOUT_DAY, factsLine } from './programs.js';
import { quoted } from '#lib/testing/quoted.js';

const perWeekOf = (cell: string) => (cell === 'empty' ? undefined : Number(cell));

After((world: World) => {
	world.restoreStorage?.();
	return Promise.resolve();
});

async function saveAs(world: World, id: string, name: string, perWeek: number) {
	world.action = 'edit';
	world.result = await world.programs.edit(id, { name, perWeek });
}

Given('no Programs', async (world: World) => {
	await openPrograms(world);
});

Given('the Program {string}', async (world: World, name: string) => {
	await givenProgram(world, name);
});

Given('the Programs {string} and {string}', async (world: World, ...names: string[]) => {
	for (const name of names) await givenProgram(world, name);
});

Given(
	'the Programs {string} and {string}, neither with logged data',
	async (world: World, ...names: string[]) => {
		for (const name of names) await givenProgram(world, name);
	}
);

Given('the Archived Program {string}', async (world: World, name: string) => {
	await givenProgram(world, name);
	await archiveProgram(world, name);
});

Given('the Program {string} with logged data', async (world: World, name: string) => {
	world.loggedPrograms ??= new Set();
	world.loggedPrograms.add(await givenProgram(world, name));
});

Given(
	'the Programs {string} and {string}, and {string} has logged data',
	async (world: World, first: string, second: string, logged: string) => {
		await givenProgram(world, first);
		await givenProgram(world, second);
		world.loggedPrograms.add(await idOfProgram(world, logged));
	}
);

Given(
	'the Program {string} with a Cycle running and nothing logged',
	async (world: World, name: string) => {
		world.cycles ??= new Set();
		world.cycles.add(await givenProgram(world, name));
	}
);

Given(
	'the Program {string} with logged Sets was deleted on another Device, so it shows as Archived',
	async (world: World, name: string) => {
		const id = await givenProgram(world, name);
		world.loggedPrograms.add(id);
		await world.store.remove(PROGRAM.name, id);
		expect(await programNamed(world, name)).toMatchObject({ archived: true });
	}
);

Given(
	'the Program {string} was deleted with nothing logged',
	async (world: World, name: string) => {
		const id = await givenProgram(world, name);
		expect(await world.programs.remove(id)).toEqual({ ok: true });
	}
);

Given(
	'the Programs {string}, {string} and {string}, in this order, with {string} Archived',
	async (world: World, first: string, second: string, third: string, archived: string) => {
		for (const name of [first, second, third]) await givenProgram(world, name);
		await archiveProgram(world, archived);
	}
);

Given(
	'the Owner deleted {string}, which wrote {int} change(s)',
	async (world: World, name: string, count: number) => {
		const prescription = await findPrescription(world, name);
		if (prescription) {
			await keepChangeLog(world);
			await deletePrescription(world, prescription);
			expect(world.result).toEqual({ ok: true });
			expect(await changesWritten(world)).toHaveLength(count);
			await keepChangeLog(world);
			return;
		}
		const found = await findWorkoutDay(world, name);
		const day = found?.day;
		const id = day ? day.id : await idOfProgram(world, name);
		await keepChangeLog(world);
		expect(await (day ? world.programs.removeWorkoutDay(id) : world.programs.remove(id))).toEqual({
			ok: true
		});
		expect(await changesWritten(world)).toHaveLength(count);
		world.undo = day
			? () => world.programs.undoRemoveWorkoutDay(day)
			: () => world.programs.restore(id);
		await keepChangeLog(world);
	}
);

Given(
	/^the Device's storage fails after the (\d+)(?:st|nd|rd|th) record of the next step$/,
	(world: World, kept: string) => {
		world.restoreStorage = failStorageAfterRecords(Number(kept));
	}
);

When(
	'the Owner creates the Program {string} with {int} Workout Days per week',
	async (world: World, name: string, perWeek: number) => {
		await createProgram(world, name, perWeek);
	}
);

When(
	/^the Owner creates the Program "(.*)" with per week (\d+|empty)$/,
	async (world: World, name: string, perWeek: string) => {
		await createProgram(world, name, perWeekOf(perWeek));
	}
);

When(
	'the Owner saves the Program as {string} with per week {int}',
	async (world: World, name: string, perWeek: number) => {
		const [program] = await world.programs.list();
		await saveAs(world, program.id, name, perWeek);
	}
);

When(
	'the Owner saves {string} as {string} with per week {int}',
	async (world: World, shown: string, name: string, perWeek: number) => {
		await saveAs(world, await idOfProgram(world, shown), name, perWeek);
	}
);

async function undo(world: World) {
	world.action = 'Undo';
	world.result = await world.undo();
}

When('the Owner taps Undo', undo);

When('the Owner undoes the delete', undo);

Then(
	'the Programs list shows {string} with {string}',
	async (world: World, name: string, facts: string) => {
		expect(factsLine(await programNamed(world, name))).toBe(facts);
	}
);

Then(/^the Programs list shows, in this order: (.+)$/, async (world: World, list: string) => {
	expect(await programsList(world)).toEqual(quoted(list));
});

Then('the Programs list shows {string} and {string}', async (world: World, ...names: string[]) => {
	expect(await programsList(world)).toEqual(names);
});

Then('the Programs list shows {string} once', async (world: World, name: string) => {
	expect((await programsList(world)).filter((shown) => shown === name)).toEqual([name]);
});

Then(
	'{string} has one Workout Day {string} with no Prescriptions',
	async (world: World, name: string, day: string) => {
		const { id } = await programNamed(world, name);
		const days = await world.programs.workoutDays(id);
		expect(days.map((shown) => shown.name)).toEqual([day]);
		expect(await world.programs.prescriptions(days[0].id)).toEqual([]);
	}
);

Then('no Programs exist', async (world: World) => {
	expect(await (await programs(world)).list()).toEqual([]);
});

Then('the Program is still {string}', async (world: World, name: string) => {
	expect((await world.programs.list()).map((program) => program.name)).toEqual([name]);
});

Then(
	'the Archived list shows {string}, which offers Restore',
	async (world: World, name: string) => {
		const archived = (await world.programs.list()).filter((program) => program.archived);
		expect(archived.map((program) => program.name)).toEqual([name]);
		expect(world.programs.actionFor(archived[0])).toBe('restore');
	}
);

Then(
	'{string} is not Archived, and its changes are no longer refused',
	async (world: World, name: string) => {
		const program = await programNamed(world, name);
		expect(program.archived).toBe(false);
		expect(await world.programs.edit(program.id, { name, perWeek: program.perWeek })).toEqual({
			ok: true
		});
	}
);

Then('the {action} is refused because it could not be saved', (world: World, action: string) => {
	expect({ action: world.action, result: world.result }).toEqual({
		action,
		result: { ok: false, problem: SAVE_FAILED }
	});
});

Then('no Program or Workout Day exists', async (world: World) => {
	world.restoreStorage?.();
	expect(await world.store.read(PROGRAM.name)).toEqual([]);
	expect(await world.store.read(WORKOUT_DAY.name)).toEqual([]);
});
