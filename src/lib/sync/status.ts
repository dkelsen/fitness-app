import type { SyncStatus } from './auto-sync.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const count = (n: number) => n.toLocaleString('en-US');
const plural = (n: number, one: string, many: string) => `${count(n)} ${n === 1 ? one : many}`;

export const SIGN_IN_LINE = 'Sign in to sync';

export function alertLine(status: SyncStatus, signedIn: boolean): string | undefined {
	if (!signedIn || status.state === 'sign-in') return SIGN_IN_LINE;
	if (status.state === 'error') return 'Sync stopped because of an error';
	return undefined;
}

export function showsDot(status: SyncStatus, signedIn: boolean): boolean {
	return status.waiting > 0 && alertLine(status, signedIn) !== undefined;
}

export function syncedLine(status: SyncStatus, now: number): string {
	if (status.state === 'syncing') {
		return status.pulled ? `Syncing… ${plural(status.pulled, 'change', 'changes')}` : 'Syncing…';
	}
	if (status.lastSyncedAt === undefined) return 'Not synced yet';
	return `Last synced ${ago(now - status.lastSyncedAt)}`;
}

export function syncedNote(status: SyncStatus): string | undefined {
	return status.state === 'offline' ? 'Offline, tries again later' : undefined;
}

export function waitingLine(waiting: number): string {
	return waiting === 0 ? 'All changes synced' : `${plural(waiting, 'change', 'changes')} waiting`;
}

function ago(ms: number): string {
	if (ms < MINUTE) return 'just now';
	if (ms < HOUR) return `${Math.floor(ms / MINUTE)} min ago`;
	if (ms < DAY) return `${Math.floor(ms / HOUR)} h ago`;
	return `${plural(Math.floor(ms / DAY), 'day', 'days')} ago`;
}
