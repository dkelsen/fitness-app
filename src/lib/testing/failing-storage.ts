import { IDBObjectStore } from 'fake-indexeddb';
import { beforeEachRecordWrite } from './record-writes.js';

export class StorageFailed extends Error {
	constructor() {
		super('The Device storage failed');
	}
}

export function failStorageAfterRecords(kept: number): () => void {
	let left = kept;
	const restore = beforeEachRecordWrite(IDBObjectStore.prototype, () => {
		if (left === 0) {
			restore();
			throw new StorageFailed();
		}
		left -= 1;
	});
	return restore;
}
