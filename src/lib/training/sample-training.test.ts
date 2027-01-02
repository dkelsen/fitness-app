import { describe, expect, it } from 'vitest';
import { progressOf } from '../testing/progress-world.js';
import { givenRunningCycle, openTraining, runningCycle } from '../testing/training-world.js';
import type { LoggingWorld } from '../testing/logging-world.js';

async function loads(world: LoggingWorld, on: string) {
	world.time = Date.parse(`${on}T12:00:00Z`);
	expect(await world.training.loadSample()).toEqual({ ok: true });
}

describe('loadSample', () => {
	it('changes nothing on a later date, so the dates do not move', async () => {
		const world = {} as LoggingWorld;
		await openTraining(world);
		await loads(world, '2026-12-31');
		const before = await progressOf(world);

		await loads(world, '2027-01-09');

		expect(await progressOf(world)).toEqual(before);
	});

	it('starts its Cycle before a Cycle that is older than the sample days', async () => {
		const world = {} as LoggingWorld;
		await openTraining(world);
		world.time = Date.parse('2020-01-06T12:00:00Z');
		await givenRunningCycle(world, 'Upper Lower');

		await loads(world, '2026-12-31');

		expect(await runningCycle(world)).toMatchObject({ program: 'Upper Lower' });
	});

	it('ends its Cycle early, so Home does not say that a Cycle is finished', async () => {
		const world = {} as LoggingWorld;
		await openTraining(world);

		await loads(world, '2026-12-31');

		expect(await world.training.home.read()).toMatchObject({
			cycle: undefined,
			finished: undefined
		});
	});
});
