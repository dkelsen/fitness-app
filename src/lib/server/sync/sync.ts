import { asc, gt, sql } from 'drizzle-orm';
import type { Change, LoggedChange, SyncResponse } from '../../sync/protocol.js';
import { isAllowedEmail } from '../auth/allowed-email.js';
import type { Auth } from '../auth/auth.js';
import { schema, type Db } from '../db/index.js';
import { checkSyncRequest } from './shape.js';

export interface SyncOptions {
	db: Db;
	auth: Auth;
	allowedEmail: string;
	freshStart?: boolean;
}

const { changeLog, syncMeta } = schema;

export const MAX_CHANGES_OUT = 1000;

const APPEND_LOCK = 340_001;

export async function appendInSeqOrder(db: Db, changes: Change[]): Promise<void> {
	await db.transaction(async (tx) => {
		await tx.execute(sql`select pg_advisory_xact_lock(${APPEND_LOCK})`);
		await tx.insert(changeLog).values(changes).onConflictDoNothing({ target: changeLog.changeId });
	});
}

export function createSyncHandler({ db, auth, allowedEmail, freshStart = false }: SyncOptions) {
	return async (request: Request): Promise<Response> => {
		const authSession = await auth.api.getSession({ headers: request.headers });
		if (!authSession) return new Response(null, { status: 401 });
		if (!isAllowedEmail(authSession.user.email, allowedEmail))
			return new Response(null, { status: 403 });

		const checked = checkSyncRequest(await request.json().catch(() => undefined));
		if (!checked) return new Response(null, { status: 400 });
		const { since, changes } = checked;
		const meta = await readSyncMeta(db);

		const forThisLog =
			checked.changeLogId === undefined || checked.changeLogId === meta.changeLogId;
		if (changes.length > 0 && forThisLog) {
			await appendInSeqOrder(db, changes);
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
