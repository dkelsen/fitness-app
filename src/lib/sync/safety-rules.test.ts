// Safety rules: they change what a read shows, never the stored records or the log (ADR 0001).
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import type { SyncRequest, SyncResponse } from './protocol.js';
import { openStore, type RecordType, type SafetyRule, type Shown } from './store.js';
import { newId } from './uuid.js';

const note: RecordType = { name: 'note', fields: ['text'] };

// A test rule like the "(2)" rule of later slices: a second note with the same text shows "(2)".
// It changes the records it gets in place, to check that this can't reach the stored data.
const numberDuplicates: SafetyRule = (records) => {
	const seen = new Map<unknown, number>();
	for (const record of records) {
		const count = (seen.get(record.text) ?? 0) + 1;
		seen.set(record.text, count);
		if (count > 1) record.text = `${String(record.text)} (${count})`;
	}
	return records;
};

describe('a safety rule', () => {
	it('changes what a read returns and leaves the stored records and the log unchanged', async () => {
		const indexedDB = new IDBFactory();
		const sent: SyncRequest[] = [];
		const fetch = (_url: string, init?: RequestInit) => {
			sent.push(JSON.parse(init?.body as string) as SyncRequest);
			const answer: SyncResponse = {
				changes: [],
				nextSeq: 0,
				more: false,
				restoreNumber: 0,
				changeLogId: '0193b3a0-0000-7000-8000-0000000010a0',
				freshStart: false
			};
			return Promise.resolve(Response.json(answer));
		};
		const store = await openStore({
			indexedDB,
			IDBKeyRange,
			recordTypes: [note],
			fetch,
			safetyRules: { note: numberDuplicates }
		});
		const [first, second] = [newId(1_800_000_000_000), newId(1_800_000_000_001)];
		await store.write('note', first, { text: 'Bench Press' });
		await store.write('note', second, { text: 'Bench Press' });

		expect(await store.read('note')).toEqual([
			{ id: first, text: 'Bench Press' },
			{ id: second, text: 'Bench Press (2)' }
		]);
		expect(await store.read('note')).toEqual([
			{ id: first, text: 'Bench Press' },
			{ id: second, text: 'Bench Press (2)' }
		]);

		await store.sync();
		expect(
			sent[0].changes.map(({ recordId, field, value }) => ({ recordId, field, value }))
		).toEqual([
			{ recordId: first, field: 'text', value: 'Bench Press' },
			{ recordId: second, field: 'text', value: 'Bench Press' }
		]);
		store.close();

		const withoutRule = await openStore({ indexedDB, IDBKeyRange, recordTypes: [note], fetch });
		expect(await withoutRule.read('note')).toEqual([
			{ id: first, text: 'Bench Press' },
			{ id: second, text: 'Bench Press' }
		]);
		withoutRule.close();
	});
});

describe('a safety rule and deleted records', () => {
	const offline = () => Promise.reject(new Error('offline'));

	it('gets the deleted records too, and what it keeps of them is shown', async () => {
		const got: Shown[][] = [];
		// A test rule like the Exercises' "deleted but used" rule: it keeps one deleted note.
		const keepOne: SafetyRule = (records) => {
			got.push(structuredClone(records));
			return records.map((record) =>
				record.text === 'Kept' ? { id: record.id, text: 'Kept', kept: true } : record
			);
		};
		const store = await openStore({
			indexedDB: new IDBFactory(),
			IDBKeyRange,
			recordTypes: [note],
			fetch: offline,
			safetyRules: { note: keepOne }
		});
		const [kept, gone, shown] = [
			newId(1_800_000_000_000),
			newId(1_800_000_000_001),
			newId(1_800_000_000_002)
		];
		await store.write('note', kept, { text: 'Kept' });
		await store.write('note', gone, { text: 'Gone' });
		await store.write('note', shown, { text: 'Shown' });
		await store.remove('note', kept);
		await store.remove('note', gone);

		expect(await store.read('note')).toEqual([
			{ id: kept, text: 'Kept', kept: true },
			{ id: shown, text: 'Shown' }
		]);
		expect(got.at(-1)).toEqual([
			{ id: kept, text: 'Kept', deleted: true },
			{ id: gone, text: 'Gone', deleted: true },
			{ id: shown, text: 'Shown' }
		]);
		store.close();
	});
});
