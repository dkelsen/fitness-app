// The body of `POST /api/sync`, shared by the Device and the server.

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
}
