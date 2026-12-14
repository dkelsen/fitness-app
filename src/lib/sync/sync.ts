// One sync round with the server: send the outbox, merge the answer. See rounds.ts for a
// whole sync.
import type { DeviceDb, StoredChange } from './database.js';
import type { Change, SyncRequest, SyncResponse } from './protocol.js';

/** The server answered with an error status, such as 401 when the Auth Session expired. */
export class SyncError extends Error {
	constructor(readonly status: number) {
		super(`Sync failed with status ${status}`);
		this.name = 'SyncError';
	}
}

/** The server could not be reached: no connection, or the request failed on the way. */
export class ServerUnreachable extends Error {
	constructor(cause: unknown) {
		super(`The sync server could not be reached: ${String(cause)}`, { cause });
		this.name = 'ServerUnreachable';
	}
}

export interface SyncDeps {
	db: DeviceDb;
	fetch: (input: string, init?: RequestInit) => Promise<Response>;
	url: string;
	now: () => number;
}

/** The most outbox changes one request sends: the server refuses more. */
export const MAX_CHANGES_UP = 500;

/** What one round did. */
export interface Round {
	/** The ids of the outbox changes this round sent. */
	sent: string[];
	/** How many changes the server returned. */
	pulled: number;
	/** True when the server has more changes to pull. */
	more: boolean;
	/** True when the outbox has changes this round did not send, and that are not in `skip`. */
	outboxLeft: boolean;
}

/**
 * Sends up to 500 outbox changes with the last `seq`, merges the changes the server returns,
 * sets the `seq` of the sent changes that came back, and saves the new last `seq`.
 * Outbox changes in `skip` are not sent: an earlier round of the same sync sent them.
 * Throws a `SyncError` when the server refuses, and `ServerUnreachable` when it can't be
 * reached.
 * Either way nothing changes on the Device, so the outbox waits for the next sync.
 */
export async function syncOnce(
	{ db, fetch, url, now }: SyncDeps,
	skip: ReadonlySet<string>
): Promise<Round> {
	const deviceId = await db.deviceId();
	const [since, inOutbox] = await db.transaction('r', db.meta, db.changes, async () => [
		(await db.getMeta('lastSeq')) ?? 0,
		// The whole outbox, then filtered here: a Dexie filter walks a cursor, one change at
		// a time, which is many times slower.
		await db.changes.where('outbox').equals(1).toArray()
	]);
	const waiting = inOutbox.filter((change) => !skip.has(change.changeId));
	const outbox = waiting.slice(0, MAX_CHANGES_UP);

	const request: SyncRequest = { deviceId, since, changes: outbox.map(toChange) };
	const response = await fetch(url, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(request)
	}).catch((cause: unknown) => {
		throw new ServerUnreachable(cause);
	});
	if (!response.ok) throw new SyncError(response.status);
	const answer = (await response.json()) as SyncResponse;

	await db.transaction('rw', db.allTables(), async () => {
		const stored = await db.changes.bulkGet(answer.changes.map((change) => change.changeId));
		const rows: StoredChange[] = [];
		const pulled: StoredChange[] = [];
		answer.changes.forEach((change, i) => {
			const own = stored[i];
			if (own) {
				// A change this Device has: the server confirms it, so it leaves the outbox.
				if (own.seq === undefined) rows.push({ ...toChange(own), seq: change.seq });
			} else {
				rows.push(change);
				pulled.push(change);
			}
		});
		await db.changes.bulkPut(rows);
		await db.applyChanges(pulled);
		await db.setMeta('lastSeq', answer.nextSeq);
		await db.setMeta('lastSyncedAt', now());
	});
	return {
		sent: outbox.map((change) => change.changeId),
		pulled: answer.changes.length,
		more: answer.more,
		outboxLeft: waiting.length > MAX_CHANGES_UP
	};
}

/** The change as the protocol has it, without the Device's own bookkeeping. */
function toChange({
	changeId,
	deviceId,
	recordType,
	recordId,
	field,
	value,
	clock
}: Change): Change {
	return { changeId, deviceId, recordType, recordId, field, value, clock };
}
