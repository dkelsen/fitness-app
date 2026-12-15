// Merge: the rule that turns a log of changes into records (ADR 0001).
//
// Per field, the change with the larger clock wins. The order the changes arrive in
// doesn't matter, and a change applied twice changes nothing, so every Device that has
// the same changes shows the same records. This file is pure: no Dexie and no I/O.
import type { Change } from './protocol.js';

/** The current value of one field, and the clock of the change that set it. */
export interface FieldState {
	value: unknown;
	clock: string;
}

/** The fields of one record, by field name. */
export type RecordFields = Record<string, FieldState>;

/** Records by record type, then by record id. */
export type State = Record<string, Record<string, RecordFields>>;

export type FieldChange = Pick<Change, 'recordType' | 'recordId' | 'field' | 'value' | 'clock'>;

/** `state` with `changes` applied. `state` itself is not changed. */
export function merge(state: State, changes: Iterable<FieldChange>): State {
	const next: State = { ...state };
	// Objects this call made: only these may be changed in place.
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

/** The own property `key` of `object`. Names come from the log, so `__proto__` is a name too. */
export function own<T>(object: Record<string, T>, key: string): T | undefined {
	return Object.hasOwn(object, key) ? object[key] : undefined;
}

/** Sets the own property `key`, even when `key` is `__proto__`. */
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
