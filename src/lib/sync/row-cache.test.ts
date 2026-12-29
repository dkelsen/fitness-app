import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { failStorageAfterRecords } from '#lib/testing/failing-storage.js';
import { openStore, type RecordType } from './store.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const note: RecordType = { name: 'note', fields: ['text'] };

const tab = (indexedDB: IDBFactory) => openStore({ indexedDB, IDBKeyRange, recordTypes: [note] });

type Tab = Awaited<ReturnType<typeof tab>>;

const texts = async (store: Tab) => (await store.read('note')).map(({ id, text }) => [id, text]);

type Load = (this: IDBObjectStore, ...args: unknown[]) => IDBRequest;

function countLoads() {
	const loads = { count: 0 };
	const proto = IDBObjectStore.prototype as unknown as Record<'getAll' | 'openCursor', Load>;
	for (const method of ['getAll', 'openCursor'] as const) {
		const original = proto[method];
		vi.spyOn(proto, method).mockImplementation(function (this: IDBObjectStore, ...args) {
			if (this.name === 'record_note') loads.count += 1;
			return original.apply(this, args);
		});
	}
	return loads;
}

afterEach(() => vi.restoreAllMocks());

describe('reading records again', () => {
	it('loads a table once, also after changes, new records and deletes', async () => {
		const store = await tab(new IDBFactory());
		await store.write('note', 'b', { text: 'one' });
		const loads = countLoads();
		expect(await texts(store)).toEqual([['b', 'one']]);
		expect(loads.count).toBe(1);

		await store.write('note', 'b', { text: 'two' });
		await store.write('note', 'c', { text: 'last' });
		await store.write('note', 'a', { text: 'first' });
		expect(await texts(store)).toEqual([
			['a', 'first'],
			['b', 'two'],
			['c', 'last']
		]);
		await store.remove('note', 'b');
		expect(await texts(store)).toEqual([
			['a', 'first'],
			['c', 'last']
		]);
		expect(loads.count).toBe(1);
		store.close();
	});

	it('shows what another tab wrote', async () => {
		const indexedDB = new IDBFactory();
		const [one, two] = [await tab(indexedDB), await tab(indexedDB)];
		await one.write('note', 'a', { text: 'one' });
		expect(await texts(one)).toEqual(await texts(two));

		await two.write('note', 'a', { text: 'two' });
		expect(await texts(one)).toEqual([['a', 'two']]);
		await one.write('note', 'b', { text: 'three' });
		expect(await texts(two)).toEqual([
			['a', 'two'],
			['b', 'three']
		]);
		one.close();
		two.close();
	});

	it('keeps a list as it was written, whoever changes their copy later', async () => {
		const store = await tab(new IDBFactory());
		await texts(store);
		const written = ['chest'];
		await store.write('note', 'a', { text: written });
		written.push('back');
		const [read] = await store.read('note');
		expect(() => (read.text as string[]).push('legs')).toThrow(TypeError);
		expect(await texts(store)).toEqual([['a', ['chest']]]);
		await store.write('note', 'a', { text: written });
		expect(await texts(store)).toEqual([['a', ['chest', 'back']]]);
		store.close();
	});

	it('shows nothing of a write that failed', async () => {
		const store = await tab(new IDBFactory());
		await store.write('note', 'a', { text: 'one' });
		await texts(store);
		const restore = failStorageAfterRecords(1);
		const both = ['a', 'b'].map((id) => ({ recordType: 'note', id, fields: { text: 'two' } }));
		await expect(store.writeMany(both)).rejects.toThrow();
		restore();
		expect(await texts(store)).toEqual([['a', 'one']]);
		await store.write('note', 'b', { text: 'three' });
		expect(await texts(store)).toEqual([
			['a', 'one'],
			['b', 'three']
		]);
		store.close();
	});
});
