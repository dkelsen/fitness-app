// POST /api/sync: the Device sends its new changes and gets back the changes after `since`.
// The server knows nothing about the domain: it appends what it gets and returns the log.
import { asc, gt, sql } from 'drizzle-orm';
import type { LoggedChange, SyncResponse } from '../../sync/protocol.js';
import { isAllowedEmail } from '../auth/allowed-email.js';
import type { Auth } from '../auth/auth.js';
import { schema, type Db } from '../db/index.js';
import { checkSyncRequest } from './shape.js';

export interface SyncOptions {
	db: Db;
	auth: Auth;
	/** The one account that may sync (ALLOWED_EMAIL). Any capitals. */
	allowedEmail: string;
	/**
	 * Whether a Device that sees a new change log ID may delete its synced data and start again
	 * from this log (SYNC_FRESH_START, staging only). Off by default: production never
	 * allows it, so a Device there stops syncing with an error instead.
	 */
	freshStart?: boolean;
}

const { changeLog, syncMeta } = schema;

/** The most changes the server returns in one response. */
export const MAX_CHANGES_OUT = 1000;

// Any constant: it names the lock that appends to the change log take.
const APPEND_LOCK = 340_001;

export function createSyncHandler({ db, auth, allowedEmail, freshStart = false }: SyncOptions) {
	return async (request: Request): Promise<Response> => {
		const authSession = await auth.api.getSession({ headers: request.headers });
		if (!authSession) return new Response(null, { status: 401 });
		// Checked on every request: an auth session from before ALLOWED_EMAIL changed can't sync.
		if (!isAllowedEmail(authSession.user.email, allowedEmail))
			return new Response(null, { status: 403 });

		// One bad change refuses the whole batch, and nothing is stored.
		const checked = checkSyncRequest(await request.json().catch(() => undefined));
		if (!checked) return new Response(null, { status: 400 });
		const { since, changes } = checked;
		const meta = await readSyncMeta(db);

		// Changes for another log (the Device synced with a log that has since started again
		// empty) are not stored: the answer has the new change log ID, and the Device decides.
		const forThisLog =
			checked.changeLogId === undefined || checked.changeLogId === meta.changeLogId;
		if (changes.length > 0 && forThisLog) {
			await db.transaction(async (tx) => {
				// One append at a time, so the rows commit in `seq` order. Without it, a Device
				// could read seq 6 while seq 5 is not committed yet, and never see seq 5.
				await tx.execute(sql`select pg_advisory_xact_lock(${APPEND_LOCK})`);
				// A change the log already has is skipped, so sending again is safe.
				await tx
					.insert(changeLog)
					.values(changes)
					.onConflictDoNothing({ target: changeLog.changeId });
			});
		}

		const rows: LoggedChange[] = await db
			.select({
				seq: changeLog.seq,
				changeId: changeLog.changeId,
				deviceId: changeLog.deviceId,
				recordType: changeLog.recordType,
				recordId: changeLog.recordId,
				field: changeLog.field,
				value: changeLog.value,
				clock: changeLog.clock
			})
			.from(changeLog)
			.where(gt(changeLog.seq, since))
			.orderBy(asc(changeLog.seq))
			// One more than a page: if it is there, the Device has more to pull.
			.limit(MAX_CHANGES_OUT + 1);

		const page = rows.slice(0, MAX_CHANGES_OUT);
		const body: SyncResponse = {
			changes: page,
			nextSeq: page.at(-1)?.seq ?? since,
			more: rows.length > MAX_CHANGES_OUT,
			restoreNumber: meta.restoreNumber,
			changeLogId: meta.changeLogId,
			freshStart
		};
		return Response.json(body, { headers: { 'cache-control': 'no-store' } });
	};
}

/**
 * The one row of `sync_meta`. A database that has no row yet gets it here, with the
 * defaults (restore number 0, a new change log ID). Two requests that make it at once both get
 * the same row.
 */
async function readSyncMeta(db: Db): Promise<{ restoreNumber: number; changeLogId: string }> {
	const read = () =>
		db
			.select({ restoreNumber: syncMeta.restoreNumber, changeLogId: syncMeta.changeLogId })
			.from(syncMeta);
	const [found] = await read();
	if (found) return found;
	await db.insert(syncMeta).values({}).onConflictDoNothing();
	const [made] = await read();
	return made;
}
