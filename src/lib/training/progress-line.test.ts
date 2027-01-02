import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { catalogueId } from '#lib/testing/exercise-catalogue.js';
import { givenCycleWith, trainNextDay, type LastTimeWorld } from '#lib/testing/last-time-world.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const DAY_MS = 24 * 3_600_000;

async function lineAfter(exercise: string, days: readonly string[]) {
	const world = {} as LastTimeWorld;
	await givenCycleWith(world, [exercise]);
	for (const text of days) {
		await trainNextDay(world, { exercise, texts: [text] });
		world.time += DAY_MS;
	}
	const rows = await world.training.progress('Europe/Amsterdam').read();
	return rows.find((row) => row.exerciseId === catalogueId(exercise))!.line;
}

const fiveDays = (before: string, latest: string) => [before, latest, latest, latest, latest];

describe('the line of a lift', () => {
	it.each([
		['more seconds', fiveDays('BW × 60', 'BW × 61'), 'up'],
		['fewer seconds', fiveDays('BW × 60', 'BW × 59'), 'down'],
		['more weight at equal seconds', fiveDays('5 × 60', '10 × 60'), 'flat'],
		['more seconds with less weight', fiveDays('10 × 60', '5 × 70'), 'up']
	])('compares only the time of a Timed Exercise: %s', async (_, days, trend) => {
		expect((await lineAfter('Plank', days)).trend).toBe(trend);
	});

	it('compares only the last 12 days', async () => {
		const days = [
			'100 × 8',
			...Array<string>(8).fill('50 × 8'),
			...Array<string>(4).fill('55 × 8')
		];
		expect((await lineAfter('Cable Fly', days)).trend).toBe('up');
	});

	it('draws a day without weight as 0 kg, on a lift that has weight', async () => {
		const line = await lineAfter('Cable Fly', ['BW × 8', 'BW × 12', '5 × 6']);
		expect(line.points.map((point) => point.value)).toEqual([0, 0, 5]);
	});
});
