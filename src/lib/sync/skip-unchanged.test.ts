import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { changeLog } from '../testing/change-log.js';
import { openStore, type RecordType } from './store.js';
import { newId } from './uuid.js';

const note: RecordType = { name: 'note', fields: ['text', 'tags', 'pinned'] };

async function open() {
	const indexedDB = new IDBFactory();
	const store = await openStore({ indexedDB, IDBKeyRange, recordTypes: [note] });
	const written = async () =>
		(await changeLog(indexedDB)).map(({ field, value }) => ({ field, value }));
	return { store, written };
}

describe('the store skips unchanged fields', () => {
	it('adds a change only for a field whose value differs from the stored value', async () => {
		const { store, written } = await open();
		const id = newId();
		await store.write('note', id, { text: 'Bench', tags: ['chest', 'push'], pinned: false });

		await store.write('note', id, { text: 'Bench', tags: ['chest', 'push'], pinned: true });

		expect(await written()).toEqual([
			{ field: 'text', value: 'Bench' },
			{ field: 'tags', value: ['chest', 'push'] },
			{ field: 'pinned', value: false },
			{ field: 'pinned', value: true }
		]);
		store.close();
	});

	it('compares lists by their content and their order', async () => {
		const { store, written } = await open();
		const id = newId();
		await store.write('note', id, { tags: ['chest', 'push'] });

		await store.write('note', id, { tags: ['chest', 'push'] });
		await store.write('note', id, { tags: ['push', 'chest'] });
		await store.write('note', id, { tags: ['push'] });

		expect(await written()).toEqual([
			{ field: 'tags', value: ['chest', 'push'] },
			{ field: 'tags', value: ['push', 'chest'] },
			{ field: 'tags', value: ['push'] }
		]);
		store.close();
	});

	it('writes a field that was never stored, even when the value is empty', async () => {
		const { store, written } = await open();
		const id = newId();

		await store.write('note', id, { text: '', tags: [] });

		expect(await written()).toEqual([
			{ field: 'text', value: '' },
			{ field: 'tags', value: [] }
		]);
		store.close();
	});

	it('counts "not deleted" on a deleted record as a change, and on a shown one as none', async () => {
		const { store, written } = await open();
		const [deleted, shown] = [newId(), newId()];
		await store.write('note', deleted, { text: 'Bench' });
		await store.write('note', shown, { text: 'Squat' });
		await store.remove('note', deleted);

		await store.write('note', deleted, { deleted: false });
		await store.write('note', shown, { deleted: false });

		expect(await written()).toEqual([
			{ field: 'text', value: 'Bench' },
			{ field: 'text', value: 'Squat' },
			{ field: 'deleted', value: true },
			{ field: 'deleted', value: false }
		]);
		store.close();
	});

	it('does not delete a deleted record again', async () => {
		const { store, written } = await open();
		const id = newId();
		await store.write('note', id, { text: 'Bench' });
		await store.remove('note', id);

		await store.remove('note', id);

		expect(await written()).toEqual([
			{ field: 'text', value: 'Bench' },
			{ field: 'deleted', value: true }
		]);
		store.close();
	});
});
