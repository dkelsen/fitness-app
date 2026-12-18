import type { Change } from './protocol.js';

export interface FieldState {
	value: unknown;
	clock: string;
}

export type RecordFields = Record<string, FieldState>;

export type State = Record<string, Record<string, RecordFields>>;

export type FieldChange = Pick<Change, 'recordType' | 'recordId' | 'field' | 'value' | 'clock'>;

export function merge(state: State, changes: Iterable<FieldChange>): State {
	const next: State = { ...state };
	const made = new WeakSet<object>();
	for (const change of changes) {
		const records = ownCopy(next, change.recordType, made);
		const fields = ownCopy(records, change.recordId, made);
		const current = own(fields, change.field);
		if (current && current.clock >= change.clock) continue;
		put(fields, change.field, { value: change.value, clock: change.clock });
	}
	return next;
}

export function own<T>(object: Record<string, T>, key: string): T | undefined {
	return Object.hasOwn(object, key) ? object[key] : undefined;
}

export function put<T>(object: Record<string, T>, key: string, value: T): void {
	Object.defineProperty(object, key, {
		value,
		enumerable: true,
		writable: true,
		configurable: true
	});
}

function ownCopy<T extends object>(
	parent: Record<string, T>,
	key: string,
	made: WeakSet<object>
): T {
	const existing = own(parent, key);
	if (existing && made.has(existing)) return existing;
	const copy = { ...existing } as T;
	made.add(copy);
	put(parent, key, copy);
	return copy;
}
