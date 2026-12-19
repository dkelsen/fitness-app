import { CLOCK_PATTERN, isClockOf } from '../../sync/clock.js';
import { MAX_CHANGES_PER_REQUEST, type Change, type SyncRequest } from '../../sync/protocol.js';
import { UUID_PATTERN } from '../../sync/uuid.js';
export const MAX_NAME_LENGTH = 64;
export const MAX_VALUE_BYTES = 64 * 1024;

const encoder = new TextEncoder();

export function checkSyncRequest(body: unknown): SyncRequest | undefined {
	if (!isObject(body)) return undefined;
	const { deviceId, since, changeLogId, changes } = body;
	if (!isUuid(deviceId)) return undefined;
	if (!Number.isSafeInteger(since) || (since as number) < 0) return undefined;
	if (changeLogId !== undefined && !isUuid(changeLogId)) return undefined;
	if (!Array.isArray(changes) || changes.length > MAX_CHANGES_PER_REQUEST) return undefined;
	const checked: Change[] = [];
	for (const change of changes) {
		const good = checkChange(change);
		if (!good) return undefined;
		checked.push(good);
	}
	return { deviceId, since: since as number, changeLogId, changes: checked };
}

function checkChange(change: unknown): Change | undefined {
	if (!isObject(change)) return undefined;
	const { changeId, deviceId, recordType, recordId, field, value, clock } = change;
	if (!isUuid(changeId) || !isUuid(deviceId) || !isUuid(recordId)) return undefined;
	if (!isName(recordType) || !isName(field)) return undefined;
	if (typeof clock !== 'string' || !CLOCK_PATTERN.test(clock)) return undefined;
	if (!isClockOf(clock, deviceId)) return undefined;
	if (!isStorableValue(value)) return undefined;
	return { changeId, deviceId, recordType, recordId, field, value, clock };
}

function isStorableValue(value: unknown): boolean {
	let storable = true;
	let json: string | undefined;
	try {
		json = JSON.stringify(value, (key: string, part: unknown) => {
			if (!isStorable(key) || (typeof part === 'string' && !isStorable(part))) storable = false;
			return part;
		});
	} catch {
		return false;
	}
	return storable && encoder.encode(json ?? '').length <= MAX_VALUE_BYTES;
}

function isStorable(text: string): boolean {
	return text.isWellFormed() && !text.includes('\u0000');
}

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

function isUuid(value: unknown): value is string {
	return typeof value === 'string' && UUID_PATTERN.test(value);
}

function isName(value: unknown): value is string {
	return (
		typeof value === 'string' &&
		value.length > 0 &&
		value.length <= MAX_NAME_LENGTH &&
		isStorable(value)
	);
}
