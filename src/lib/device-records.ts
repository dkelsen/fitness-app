// What the app's Device store registers. Kept apart from device-store.ts, which needs the
// browser, so tests can open a store with the same record types and schema version.
import { EXERCISE } from '#lib/exercises/exercises.js';
import type { RecordType } from '#lib/sync/store.js';

/**
 * The record types this app version knows. Later slices add theirs, and raise
 * `schemaVersion`. Changes of a record type that an older version had (the notes of the
 * old Sync check page) stay in the log, and the store leaves them out.
 */
export const recordTypes: RecordType[] = [EXERCISE];
export const schemaVersion = 4;
