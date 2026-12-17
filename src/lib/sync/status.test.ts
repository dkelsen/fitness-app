// What Settings and the navigation bar dot show for a sync status.
import { describe, expect, it } from 'vitest';
import type { SyncStatus } from './auto-sync.js';
import { alertLine, showsDot, syncedLine, syncedNote, waitingLine } from './status.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const NOW = 1_800_000_000_000;

const status = (changes: Partial<SyncStatus> = {}): SyncStatus => ({
	state: 'idle',
	waiting: 0,
	lastSyncedAt: NOW,
	...changes
});

describe('the navigation bar dot', () => {
	it('shows when changes are waiting and the Owner is signed out', () => {
		expect(showsDot(status({ waiting: 1 }), false)).toBe(true);
	});

	it('shows when changes are waiting and the server asks to sign in again', () => {
		expect(showsDot(status({ state: 'sign-in', waiting: 3 }), true)).toBe(true);
	});

	it('does not show when no change is waiting, even signed out', () => {
		expect(showsDot(status({ state: 'sign-in', waiting: 0 }), false)).toBe(false);
	});

	it('shows when changes are waiting and sync stopped with an error', () => {
		expect(showsDot(status({ state: 'error', waiting: 1 }), true)).toBe(true);
		expect(showsDot(status({ state: 'error', waiting: 0 }), true)).toBe(false);
	});

	it('does not show while only offline, or while syncing or idle', () => {
		expect(showsDot(status({ state: 'offline', waiting: 5 }), true)).toBe(false);
		expect(showsDot(status({ state: 'syncing', waiting: 5 }), true)).toBe(false);
		expect(showsDot(status({ state: 'idle', waiting: 5 }), true)).toBe(false);
	});
});

describe('the line that asks for attention', () => {
	it('asks to sign in when signed out, or when the server refused the Auth Session', () => {
		expect(alertLine(status(), false)).toBe('Sign in to sync');
		expect(alertLine(status({ state: 'sign-in' }), true)).toBe('Sign in to sync');
	});

	it('says sync stopped when it failed with an error', () => {
		expect(alertLine(status({ state: 'error' }), true)).toBe('Sync stopped because of an error');
	});

	it('asks to sign in first when signed out, whatever the last sync did', () => {
		expect(alertLine(status({ state: 'error' }), false)).toBe('Sign in to sync');
	});

	it('says nothing when signed in and sync works, waits offline, or runs', () => {
		expect(alertLine(status({ state: 'idle' }), true)).toBeUndefined();
		expect(alertLine(status({ state: 'offline' }), true)).toBeUndefined();
		expect(alertLine(status({ state: 'syncing' }), true)).toBeUndefined();
	});
});

describe('the last-synced line', () => {
	it('says how long ago the last sync ended', () => {
		const ago = (ms: number) => syncedLine(status({ lastSyncedAt: NOW - ms }), NOW);
		expect(ago(0)).toBe('Last synced just now');
		expect(ago(MINUTE - 1)).toBe('Last synced just now');
		expect(ago(MINUTE)).toBe('Last synced 1 min ago');
		expect(ago(59 * MINUTE + 59_999)).toBe('Last synced 59 min ago');
		expect(ago(HOUR)).toBe('Last synced 1 h ago');
		expect(ago(DAY - 1)).toBe('Last synced 23 h ago');
		expect(ago(DAY)).toBe('Last synced 1 day ago');
		expect(ago(2 * DAY - 1)).toBe('Last synced 1 day ago');
		expect(ago(40 * DAY)).toBe('Last synced 40 days ago');
	});

	it('says just now when the last sync seems later than now (a clock moved back)', () => {
		expect(syncedLine(status({ lastSyncedAt: NOW + HOUR }), NOW)).toBe('Last synced just now');
	});

	it('says when this Device has never synced', () => {
		expect(syncedLine(status({ lastSyncedAt: undefined }), NOW)).toBe('Not synced yet');
	});

	it('says syncing while a sync runs, with the count of changes pulled during a catch-up', () => {
		expect(syncedLine(status({ state: 'syncing' }), NOW)).toBe('Syncing…');
		expect(syncedLine(status({ state: 'syncing', pulled: 0 }), NOW)).toBe('Syncing…');
		expect(syncedLine(status({ state: 'syncing', pulled: 1 }), NOW)).toBe('Syncing… 1 change');
		expect(syncedLine(status({ state: 'syncing', pulled: 3400 }), NOW)).toBe(
			'Syncing… 3,400 changes'
		);
	});

	it('keeps the last sync while offline, asked to sign in, or stopped with an error', () => {
		expect(syncedLine(status({ state: 'offline', lastSyncedAt: NOW - HOUR }), NOW)).toBe(
			'Last synced 1 h ago'
		);
		expect(syncedLine(status({ state: 'sign-in', lastSyncedAt: NOW - HOUR }), NOW)).toBe(
			'Last synced 1 h ago'
		);
		expect(syncedLine(status({ state: 'error', lastSyncedAt: NOW - HOUR }), NOW)).toBe(
			'Last synced 1 h ago'
		);
	});
});

describe('the waiting line', () => {
	it('counts the changes waiting', () => {
		expect(waitingLine(0)).toBe('All changes synced');
		expect(waitingLine(1)).toBe('1 change waiting');
		expect(waitingLine(2)).toBe('2 changes waiting');
		expect(waitingLine(1234)).toBe('1,234 changes waiting');
	});
});

describe('the note under the last sync', () => {
	it('says sync tries again later while offline, and nothing otherwise', () => {
		expect(syncedNote(status({ state: 'offline' }))).toBe('OFFLINE, TRIES AGAIN LATER');
		for (const state of ['idle', 'syncing', 'sign-in', 'error'] as const)
			expect(syncedNote(status({ state }))).toBeUndefined();
	});
});
