export const MAX_CHANGES_PER_REQUEST = 500;

export const MAX_REQUEST_BYTES = 400 * 1024;

export interface Change {
	changeId: string;
	deviceId: string;
	recordType: string;
	recordId: string;
	field: string;
	value: unknown;
	clock: string;
}

export interface LoggedChange extends Change {
	seq: number;
}

export interface SyncRequest {
	deviceId: string;
	since: number;
	changeLogId?: string;
	changes: Change[];
}

export interface SyncResponse {
	changes: LoggedChange[];
	nextSeq: number;
	more: boolean;
	restoreNumber: number;
	changeLogId: string;
	freshStart: boolean;
}
