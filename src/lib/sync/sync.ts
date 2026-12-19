import { CLOCK_PATTERN, isClockOf } from './clock.js';
import { inOutbox, type DeviceDb, type StoredChange } from './database.js';
import {
	MAX_CHANGES_PER_REQUEST,
	MAX_REQUEST_BYTES,
	type Change,
	type SyncRequest,
	type SyncResponse
} from './protocol.js';

export class SyncError extends Error {
	constructor(readonly status: number) {
		super(`Sync failed with status ${status}`);
		this.name = 'SyncError';
	}
}

export class BadPulledChange extends Error {
	constructor(readonly changeId: string) {
		super(`The server sent change ${changeId}, whose clock is bad or of another Device`);
		this.name = 'BadPulledChange';
	}
}

export class ServerUnreachable extends Error {
	constructor(cause: unknown) {
		super(`The sync server could not be reached: ${String(cause)}`, { cause });
		this.name = 'ServerUnreachable';
	}
}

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

export interface Round {
	sent: string[];
	pulled: number;
	more: boolean;
	outboxLeft: boolean;
	pullFromStart?: true;
}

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
			await db.outbox().sortBy('clock')
		]
	);
	const waiting = inOutbox.filter((change) => !skip.has(change.changeId));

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

	if (changeLogId !== undefined && changeLogId !== answer.changeLogId) {
		if (!answer.freshStart) throw new ChangeLogChanged(changeLogId, answer.changeLogId);
		await startFresh(db, answer);
		return { sent: [], pulled: 0, more: true, outboxLeft: true, pullFromStart: true };
	}

	const restoreNumber = await db.getMeta('restoreNumber');
	if (restoreNumber !== undefined && restoreNumber !== answer.restoreNumber) {
		await sendAllAgain(db, answer.restoreNumber);
		return { sent: [], pulled: 0, more: true, outboxLeft: true, pullFromStart: true };
	}

	await db.transaction('rw', db.tables, async () => {
		const stored = await db.changes.bulkGet(answer.changes.map((change) => change.changeId));
		const rows: StoredChange[] = [];
		const pulled: StoredChange[] = [];
		answer.changes.forEach((change, i) => {
			const own = stored[i];
			if (own) {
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

async function sendAllAgain(db: DeviceDb, restoreNumber: number): Promise<void> {
	await db.transaction('rw', db.meta, db.changes, async () => {
		const all = await db.changes.toArray();
		await db.changes.bulkPut(all.map((change) => inOutbox(toChange(change))));
		await db.setMeta('lastSeq', 0);
		await db.setMeta('restoreNumber', restoreNumber);
	});
}

async function startFresh(db: DeviceDb, answer: SyncResponse): Promise<void> {
	await db.transaction('rw', db.tables, async () => {
		await db.rebuildFrom(await db.outbox().sortBy('clock'));
		await db.setMeta('lastSeq', 0);
		await db.setMeta('restoreNumber', answer.restoreNumber);
		await db.setMeta('changeLogId', answer.changeLogId);
	});
}

const encoder = new TextEncoder();

function batch(request: SyncRequest, waiting: StoredChange[]): StoredChange[] {
	let bytes = encoder.encode(JSON.stringify(request)).length;
	const taken: StoredChange[] = [];
	for (const stored of waiting.slice(0, MAX_CHANGES_PER_REQUEST)) {
		const change = toChange(stored);
		const size = encoder.encode(JSON.stringify(change)).length + (taken.length > 0 ? 1 : 0);
		if (taken.length > 0 && bytes + size > MAX_REQUEST_BYTES) break;
		bytes += size;
		taken.push(stored);
		request.changes.push(change);
	}
	return taken;
}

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
