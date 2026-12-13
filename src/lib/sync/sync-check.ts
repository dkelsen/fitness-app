// The Sync check page: a hidden page with test notes, to watch sync work between real
// Devices on staging. It is on only when the server sets SYNC_CHECK (staging and the
// end-to-end build, never production). Slice 2 deletes it.
import type { RecordType } from './database.js';

/** The one record type of the Sync check page: a note with a text field. */
export const NOTE: RecordType = { name: 'note', fields: ['text'] };

/** Where the Device keeps the server's last answer, for when it is offline. */
const STORAGE_KEY = 'fitally.syncCheck';

export interface SyncCheckDeps {
	fetch: (url: string) => Promise<Response>;
	/** Keeps the last answer: `localStorage` in the browser. */
	storage: Pick<Storage, 'getItem' | 'setItem'>;
}

/**
 * Whether the Sync check page is on. Asks the server (`GET /api/sync-check`). When the
 * server can't answer, for example offline, it is the last answer the server gave, and off
 * if the server never answered.
 */
export async function syncCheckOn({ fetch, storage }: SyncCheckDeps): Promise<boolean> {
	try {
		const response = await fetch('/api/sync-check');
		if (response.ok) {
			const { on } = (await response.json()) as { on?: unknown };
			storage.setItem(STORAGE_KEY, on === true ? 'on' : 'off');
		}
	} catch {
		// Offline: keep the last answer.
	}
	return storage.getItem(STORAGE_KEY) === 'on';
}
