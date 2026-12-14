// The body of `POST /api/sync`, shared by the Device and the server.

/** The most changes a Device may send in one request: the server refuses more. */
export const MAX_CHANGES_PER_REQUEST = 500;

/**
 * The most bytes a Device puts in one request body (the JSON). The server (SvelteKit
 * adapter-node) refuses bodies over 512 KB by default (BODY_SIZE_LIMIT), so this leaves
 * room. A request always has at least one change: one value is at most 64 KB.
 */
export const MAX_REQUEST_BYTES = 400 * 1024;

/** One change: it sets one field of one record (ADR 0001). */
export interface Change {
	/** UUIDv7, made by the Device. The server stores each change once. */
	changeId: string;
	/** The Device that made the change (UUID). */
	deviceId: string;
	recordType: string;
	/** UUIDv7. */
	recordId: string;
	field: string;
	/** Any JSON. A delete is the change `deleted = true`. */
	value: unknown;
	/** The hybrid logical clock, as a fixed-width string. */
	clock: string;
}

/** A change as the server has it: `seq` is its place in the change log. */
export interface LoggedChange extends Change {
	seq: number;
}

export interface SyncRequest {
	deviceId: string;
	/** The last `seq` the Device has. 0 for a new Device. */
	since: number;
	/**
	 * The change log ID the Device synced with last, if any. When the server's log has another
	 * one, the server stores none of `changes`: they were meant for the old log.
	 */
	changeLogId?: string;
	/** The Device's changes that the server may not have yet. */
	changes: Change[];
}

export interface SyncResponse {
	/** The changes with `seq > since`, in `seq` order, the Device's own included. */
	changes: LoggedChange[];
	/** The `seq` to send as `since` next time. */
	nextSeq: number;
	/** True when there are more changes to pull. */
	more: boolean;
	/**
	 * Goes up by one with each backup restore. After a restore the server may have lost
	 * changes and gives new changes `seq`s a Device already saw. So a Device that sees it
	 * change sends its whole log again and pulls from the start.
	 */
	restoreNumber: number;
	/**
	 * The identity of the server's change log. It changes only when the log starts again
	 * empty, as after a staging reset. Then the `seq`s the Device saw belong to another log.
	 */
	changeLogId: string;
	/**
	 * Whether a Device that sees a new change log ID may delete its synced data, keep its outbox,
	 * and pull from the start. Only staging allows it. Elsewhere the Device stops syncing
	 * with an error and deletes nothing.
	 */
	freshStart: boolean;
}
