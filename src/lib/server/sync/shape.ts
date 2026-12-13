// The shape check of a sync request. The server checks only the shape of what a Device
// sends, never the domain: any record type, any field, any JSON value.
import { CLOCK_PATTERN } from '../../sync/clock.js';
import type { Change, SyncRequest } from '../../sync/protocol.js';

/** The most changes a Device may send in one request. */
export const MAX_CHANGES_IN = 500;
/** The longest `record_type` and `field`, in characters. */
export const MAX_NAME_LENGTH = 64;
/** The largest `value`, in bytes of UTF-8 JSON. */
export const MAX_VALUE_BYTES = 64 * 1024;

// Lower case only, as Devices make them: the change comes back exactly as it was sent,
// so the Device finds it by its `change_id`.
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const encoder = new TextEncoder();

/**
 * The request, with only the keys the protocol has, or undefined when any part of it has
 * a bad shape. One bad change makes the whole request bad.
 */
export function checkSyncRequest(body: unknown): SyncRequest | undefined {
	if (!isObject(body)) return undefined;
	const { deviceId, since, changes } = body;
	if (!isUuid(deviceId)) return undefined;
	if (!Number.isSafeInteger(since) || (since as number) < 0) return undefined;
	if (!Array.isArray(changes) || changes.length > MAX_CHANGES_IN) return undefined;
	const checked: Change[] = [];
	for (const change of changes) {
		const good = checkChange(change);
		if (!good) return undefined;
		checked.push(good);
	}
	return { deviceId, since: since as number, changes: checked };
}

function checkChange(change: unknown): Change | undefined {
	if (!isObject(change)) return undefined;
	const { changeId, deviceId, recordType, recordId, field, value, clock } = change;
	if (!isUuid(changeId) || !isUuid(deviceId) || !isUuid(recordId)) return undefined;
	if (!isName(recordType) || !isName(field)) return undefined;
	if (typeof clock !== 'string' || !CLOCK_PATTERN.test(clock)) return undefined;
	if (encoder.encode(JSON.stringify(value) ?? '').length > MAX_VALUE_BYTES) return undefined;
	return { changeId, deviceId, recordType, recordId, field, value, clock };
}

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

function isUuid(value: unknown): value is string {
	return typeof value === 'string' && UUID_PATTERN.test(value);
}

function isName(value: unknown): value is string {
	return typeof value === 'string' && value.length > 0 && value.length <= MAX_NAME_LENGTH;
}
