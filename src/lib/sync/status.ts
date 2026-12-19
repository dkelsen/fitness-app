// What Settings ("Account & sync") and the navigation bar dot show for the sync status. Pure functions,
// so the words and the rules are tested here; the components only place them.
import type { SyncStatus } from './auto-sync.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const count = (n: number) => n.toLocaleString('en-US');
const plural = (n: number, one: string, many: string) => `${count(n)} ${n === 1 ? one : many}`;

/** The line that asks the Owner to sign in. Settings shows it signed out too. */
export const SIGN_IN_LINE = 'Sign in to sync';

/**
 * The line that asks the Owner for attention, or undefined when sync needs nothing:
 * - "Sign in to sync": signed out on this Device, or the server refused the Auth Session
 *   (expired) or the account. Signing in comes first, whatever the last sync did.
 * - "Sync stopped because of an error": the last sync failed in a way it doesn't expect.
 * Only being offline asks for nothing: sync tries again by itself.
 */
export function alertLine(status: SyncStatus, signedIn: boolean): string | undefined {
	if (!signedIn || status.state === 'sign-in') return SIGN_IN_LINE;
	if (status.state === 'error') return 'Sync stopped because of an error';
	return undefined;
}

/**
 * Whether Settings in the navigation bar shows a dot: changes are waiting and can't go up until the Owner acts (signs in,
 * or sees the error). Only being offline shows no dot: those changes go up by themselves.
 */
export function showsDot(status: SyncStatus, signedIn: boolean): boolean {
	return status.waiting > 0 && alertLine(status, signedIn) !== undefined;
}

/** "Last synced 5 min ago", or "Syncing… 3,400 changes" during a catch-up. `now` in ms. */
export function syncedLine(status: SyncStatus, now: number): string {
	if (status.state === 'syncing') {
		return status.pulled ? `Syncing… ${plural(status.pulled, 'change', 'changes')}` : 'Syncing…';
	}
	if (status.lastSyncedAt === undefined) return 'Not synced yet';
	return `Last synced ${ago(now - status.lastSyncedAt)}`;
}

/** The small line under the last sync: "OFFLINE, TRIES AGAIN LATER" while offline. */
export function syncedNote(status: SyncStatus): string | undefined {
	return status.state === 'offline' ? 'OFFLINE, TRIES AGAIN LATER' : undefined;
}

/** "3 changes waiting", or "All changes synced". */
export function waitingLine(waiting: number): string {
	return waiting === 0 ? 'All changes synced' : `${plural(waiting, 'change', 'changes')} waiting`;
}

function ago(ms: number): string {
	if (ms < MINUTE) return 'just now';
	if (ms < HOUR) return `${Math.floor(ms / MINUTE)} min ago`;
	if (ms < DAY) return `${Math.floor(ms / HOUR)} h ago`;
	return `${plural(Math.floor(ms / DAY), 'day', 'days')} ago`;
}
