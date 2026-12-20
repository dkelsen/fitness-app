import fc from 'fast-check';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSyncWorld, type SyncWorld } from '../testing/sync-world.js';
import type { Store } from './store.js';
import { newId } from './uuid.js';

const note = { name: 'note', fields: ['text'] };

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({ recordTypes: [note] });
});

afterAll(async () => {
	await world?.close();
});

describe('a Device on an older app version', () => {
	it('shows after a rebuild the same records the merges showed, on both Devices', async () => {
		const step = fc.oneof(
			fc.record({
				kind: fc.constant('write' as const),
				device: fc.nat(1),
				record: fc.nat(2),
				fields: fc.record(
					{ text: fc.string({ maxLength: 3 }), pinned: fc.boolean() },
					{ requiredKeys: [] }
				)
			}),
			fc.record({ kind: fc.constant('remove' as const), device: fc.nat(1), record: fc.nat(2) }),
			fc.record({ kind: fc.constant('sync' as const), device: fc.nat(1) })
		);
		const pinnedNote = { name: 'note', fields: ['text', 'pinned'] };

		await fc.assert(
			fc.asyncProperty(fc.array(step, { maxLength: 12 }), async (steps) => {
				let devices = [
					await world.device({ recordTypes: [pinnedNote] }),
					await world.device({ recordTypes: [pinnedNote] })
				];
				const ids = [newId(), newId(), newId()];
				for (const s of steps) {
					const device = devices[s.device];
					if (s.kind === 'write') await device.write('note', ids[s.record], s.fields);
					else if (s.kind === 'remove') await device.remove('note', ids[s.record]);
					else await device.sync();
				}
				const ofThisRun = async (device: Store) =>
					(await device.read('note')).filter((record) => ids.includes(record.id));
				const merged = await Promise.all(devices.map(ofThisRun));

				devices = await Promise.all(
					devices.map((device) =>
						world.update(device, { recordTypes: [pinnedNote], appVersion: 'rebuilt' })
					)
				);

				expect(await Promise.all(devices.map(ofThisRun))).toEqual(merged);
			}),
			{ numRuns: 25 }
		);
	});
});
