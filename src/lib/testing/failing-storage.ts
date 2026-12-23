import { IDBObjectStore } from 'fake-indexeddb';

type Write = (this: IDBObjectStore, ...args: unknown[]) => IDBRequest;

export class StorageFailed extends Error {
	constructor() {
		super('The Device storage failed');
	}
}

export function failStorageAfterRecords(kept: number): () => void {
	const proto = IDBObjectStore.prototype as unknown as Record<'put' | 'add', Write>;
	const original = { put: proto.put, add: proto.add };
	let left = kept;
	const restore = () => Object.assign(proto, original);
	for (const method of ['put', 'add'] as const) {
		proto[method] = function (this: IDBObjectStore, ...args: unknown[]) {
			if (this.name.startsWith('record_')) {
				if (left === 0) {
					restore();
					throw new StorageFailed();
				}
				left -= 1;
			}
			return original[method].apply(this, args);
		};
	}
	return restore;
}
