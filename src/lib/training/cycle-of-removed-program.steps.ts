import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { givenDone, type LoggingWorld } from '../testing/logging-world.js';
import { idOfProgram } from '../testing/program-world.js';
import {
	endedEarlyOf,
	givenRunningCycle,
	givenSkipped,
	givenTrainableProgram,
	runningCycle,
	startCycle
} from '../testing/training-world.js';

interface World extends LoggingWorld {
	cycleId: string;
	programId: string;
}

async function givenLoggedCycle(world: World, name: string, week: number) {
	await givenRunningCycle(world, name);
	const { id, programId, weeks } = await runningCycle(world);
	world.cycleId = id;
	world.programId = programId;
	const [first, ...others] = weeks.slice(0, week - 1).flat();
	await givenDone(world, first.day, first.name);
	for (const { day } of others) await givenSkipped(world, day);
}

function mustSucceed(result: { ok: true } | { ok: false; problem: string }) {
	if (!result.ok) throw new Error(result.problem);
}

Given('a running Cycle of {string} with nothing logged', async (world: World, name: string) => {
	await givenRunningCycle(world, name);
	world.cycleId = (await runningCycle(world)).id;
});

Given(
	'a running Cycle of {string} with logged Sets, in Cycle Week {int}',
	async (world: World, name: string, week: number) => {
		await givenLoggedCycle(world, name, week);
	}
);

Given(
	'the Owner archived {string} during its Cycle, then started a Cycle of {string}',
	async (world: World, archived: string, started: string) => {
		await givenLoggedCycle(world, archived, 4);
		mustSucceed(await world.programs.archive(await idOfProgram(world, archived)));
		await givenTrainableProgram(world, started);
		mustSucceed(await startCycle(world, started, 10));
	}
);

Then('after Undo the Cycle of {string} runs again', async (world: World, name: string) => {
	await world.undo();
	expect(await runningCycle(world)).toMatchObject({ id: world.cycleId, program: name });
});

Then(
	'after Restore the Cycle runs again in Cycle Week {int}',
	async (world: World, week: number) => {
		mustSucceed(await world.programs.restore(world.programId));
		expect(await runningCycle(world)).toMatchObject({ id: world.cycleId, currentWeek: week });
	}
);

Then('the Cycle of {string} is recorded as ended early', async (world: World, name: string) => {
	expect(await endedEarlyOf(world, name)).toHaveLength(1);
});
