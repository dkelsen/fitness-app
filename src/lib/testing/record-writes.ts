import { isRecordTable } from '#lib/sync/database.js';

type Write = (this: IDBObjectStore, ...args: unknown[]) => IDBRequest;

export function beforeEachRecordWrite(store: IDBObjectStore, act: () => void): () => void {
	const proto = store as unknown as Record<'put' | 'add', Write>;
	const original = { put: proto.put, add: proto.add };
	for (const method of ['put', 'add'] as const) {
		proto[method] = function (this: IDBObjectStore, ...args: unknown[]) {
			if (isRecordTable(this.name)) act();
			return original[method].apply(this, args);
		};
	}
	return () => Object.assign(proto, original);
}
