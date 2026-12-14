// One sync round with the server: send the outbox, merge the answer. See rounds.ts for a
// whole sync.
import { CLOCK_PATTERN, isClockOf } from './clock.js';
import { inOutbox, type DeviceDb, type StoredChange } from './database.js';
import {
	MAX_CHANGES_PER_REQUEST,
	MAX_REQUEST_BYTES,
	type Change,
	type SyncRequest,
	type SyncResponse
} from './protocol.js';

/** The server answered with an error status, such as 401 when the Auth Session expired. */
export class SyncError extends Error {
	constructor(readonly status: number) {
		super(`Sync failed with status ${status}`);
		this.name = 'SyncError';
	}
}

/**
 * The server's answer has a change whose clock is not well formed, or names another Device
 * than the change. The round takes nothing of the answer, and sync stops with an error.
 */
export class BadPulledChange extends Error {
	constructor(readonly changeId: string) {
		super(`The server sent change ${changeId}, whose clock is bad or of another Device`);
		this.name = 'BadPulledChange';
	}
}

/** The server could not be reached: no connection, or the request failed on the way. */
export class ServerUnreachable extends Error {
	constructor(cause: unknown) {
		super(`The sync server could not be reached: ${String(cause)}`, { cause });
		this.name = 'ServerUnreachable';
	}
}

/**
 * The server's log has a new change log ID, and the server does not allow a fresh start (as on
 * production). Sync stops and deletes nothing: the Owner must find out why the log changed.
 */
export class ChangeLogChanged extends Error {
	constructor(
		readonly was: string,
		readonly now: string
	) {
		super(
			`The server's change log changed from ${was} to ${now}, and a fresh start is not allowed`
		);
		this.name = 'ChangeLogChanged';
	}
}

export interface SyncDeps {
	db: DeviceDb;
	fetch: (input: string, init?: RequestInit) => Promise<Response>;
	url: string;
	now: () => number;
}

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
	/**
	 * True when the answer had a new restore number or a new change log ID. The round merged
	 * nothing, and the next rounds pull from the start. They must not skip what earlier
	 * rounds sent: after a restore the whole log is in the outbox again, and after a fresh
	 * start the outbox is all that is left.
	 */
	pullFromStart?: true;
}

/**
 * Sends a batch of outbox changes (see `batch`) with the last `seq`, merges the changes
 * the server returns, sets the `seq` of the sent changes that came back, and saves the new last `seq`.
 * Outbox changes in `skip` are not sent: an earlier round of the same sync sent them.
 * When the answer has a new change log ID, it starts fresh if the server allows it (see
 * `startFresh`), and else throws `ChangeLogChanged`. When the answer has a new restore number, it
 * puts the whole log back in the outbox and merges nothing (see `sendAllAgain`); the next
 * rounds send it.
 * Throws a `SyncError` when the server refuses, and `ServerUnreachable` when it can't be
 * reached.
 * Either way nothing changes on the Device, so the outbox waits for the next sync.
 */
export async function syncOnce(
	{ db, fetch, url, now }: SyncDeps,
	skip: ReadonlySet<string>
): Promise<Round> {
	const deviceId = await db.deviceId();
	const [since, changeLogId, inOutbox] = await db.transaction(
		'r',
		db.meta,
		db.changes,
		async () => [
			(await db.getMeta('lastSeq')) ?? 0,
			await db.getMeta('changeLogId'),
			// The whole outbox, then filtered here: a Dexie filter walks a cursor, one change at
			// a time, which is many times slower.
			await db.outbox().toArray()
		]
	);
	const waiting = inOutbox.filter((change) => !skip.has(change.changeId));

	// With the change log ID, so the server stores no change when its log is another one.
	const request: SyncRequest = { deviceId, since, changeLogId, changes: [] };
	const outbox = batch(request, waiting);
	const response = await fetch(url, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(request)
	}).catch((cause: unknown) => {
		throw new ServerUnreachable(cause);
	});
	if (!response.ok) throw new SyncError(response.status);
	const answer = (await response.json()) as SyncResponse;
	const bad = answer.changes.find(
		(change) => !CLOCK_PATTERN.test(change.clock) || !isClockOf(change.clock, change.deviceId)
	);
	if (bad) throw new BadPulledChange(bad.changeId);

	// Checked before the restore number: a fresh start also starts the restore number again.
	if (changeLogId !== undefined && changeLogId !== answer.changeLogId) {
		if (!answer.freshStart) throw new ChangeLogChanged(changeLogId, answer.changeLogId);
		await startFresh(db, answer);
		return { sent: [], pulled: 0, more: true, outboxLeft: true, pullFromStart: true };
	}

	const restoreNumber = await db.getMeta('restoreNumber');
	if (restoreNumber !== undefined && restoreNumber !== answer.restoreNumber) {
		await sendAllAgain(db, answer.restoreNumber);
		// The next rounds send the whole log again, the changes earlier rounds sent too.
		return { sent: [], pulled: 0, more: true, outboxLeft: true, pullFromStart: true };
	}

	await db.transaction('rw', db.tables, async () => {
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
		await db.setMeta('restoreNumber', answer.restoreNumber);
		await db.setMeta('changeLogId', answer.changeLogId);
		await db.setMeta('lastSyncedAt', now());
	});
	return {
		sent: outbox.map((change) => change.changeId),
		pulled: answer.changes.length,
		more: answer.more,
		outboxLeft: waiting.length > outbox.length
	};
}

/**
 * The server was restored from a backup: it may have lost changes, and it gives new changes
 * `seq`s this Device already saw. So the whole log goes back in the outbox, to be sent
 * again (the server skips the changes it has), and the next pull starts from the start.
 * Nothing is deleted. This answer is not merged: its `seq`s belong to the old count.
 */
async function sendAllAgain(db: DeviceDb, restoreNumber: number): Promise<void> {
	await db.transaction('rw', db.meta, db.changes, async () => {
		const all = await db.changes.toArray();
		await db.changes.bulkPut(all.map((change) => inOutbox(toChange(change))));
		await db.setMeta('lastSeq', 0);
		await db.setMeta('restoreNumber', restoreNumber);
	});
}

/**
 * The server's log started again empty, as after a staging reset, and the server allows a
 * fresh start. The synced changes belong to the old log, so they and the records built from
 * them are deleted. The outbox stays, to be sent to the new log, and the next pull starts
 * from the start. This answer is not merged: its `seq`s may already be in the new log.
 */
async function startFresh(db: DeviceDb, answer: SyncResponse): Promise<void> {
	await db.transaction('rw', db.tables, async () => {
		await db.rebuildFrom(await db.outbox().toArray());
		await db.setMeta('lastSeq', 0);
		await db.setMeta('restoreNumber', answer.restoreNumber);
		await db.setMeta('changeLogId', answer.changeLogId);
	});
}

const encoder = new TextEncoder();

/**
 * Fills `request.changes` from the front of `waiting`: up to `MAX_CHANGES_PER_REQUEST`
 * changes, while the request body stays within `MAX_REQUEST_BYTES`. It always takes the
 * first change, so a sync never gets stuck. Returns the outbox changes it took.
 */
function batch(request: SyncRequest, waiting: StoredChange[]): StoredChange[] {
	let bytes = encoder.encode(JSON.stringify(request)).length;
	const taken: StoredChange[] = [];
	for (const stored of waiting.slice(0, MAX_CHANGES_PER_REQUEST)) {
		const change = toChange(stored);
		// The change's JSON, and a comma between changes.
		const size = encoder.encode(JSON.stringify(change)).length + (taken.length > 0 ? 1 : 0);
		if (taken.length > 0 && bytes + size > MAX_REQUEST_BYTES) break;
		bytes += size;
		taken.push(stored);
		request.changes.push(change);
	}
	return taken;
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
