import { Dexie } from 'dexie';
import { IDBKeyRange, type IDBFactory } from 'fake-indexeddb';
import type { Change } from '#lib/sync/protocol.js';

export async function changeLog(indexedDB: IDBFactory, name = 'fitally'): Promise<Change[]> {
	const db = new Dexie(name, { indexedDB, IDBKeyRange });
	try {
		await db.open();
		return await db.table<Change>('changes').toArray();
	} finally {
		db.close();
	}
}

export async function changesSince(indexedDB: IDBFactory, before: readonly Change[]) {
	const seen = new Set(before.map((change) => change.changeId));
	return (await changeLog(indexedDB)).filter((change) => !seen.has(change.changeId));
}
