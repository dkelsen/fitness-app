// Sync runs by itself (spec #34, "Sync loop"): the triggers, one sync at a time, and the
// sync state that the status in Settings and the navigation bar dot read.
import { derived, writable, type Readable } from 'svelte/store';
import { ServerUnreachable, SyncError, type Store, type SyncProgress } from './store.js';

/**
 * What sync is doing.
 * - `idle`: the last sync worked, or none has run yet.
 * - `syncing`: a sync runs now.
 * - `sign-in`: signed out, or the server refused the Auth Session (401) or the account
 *   (403). Changes wait in the outbox. Settings shows "Sign in to sync".
 * - `offline`: the server could not be reached, or failed (5xx). Sync waits for the next
 *   trigger. This is not an error the Owner must handle.
 * - `error`: sync stopped on a failure it doesn't expect, such as a 400 or an answer it
 *   can't read. Changes wait in the outbox, triggers keep trying, and the next sync that
 *   works clears it. Settings says so: no failure is silent.
 */
export type SyncState = 'idle' | 'syncing' | 'sign-in' | 'offline' | 'error';

/** The sync status: what Settings and the navigation bar dot show. */
export interface SyncStatus extends SyncProgress {
	state: SyncState;
	/** While `syncing`, how many changes this sync has pulled so far, to show a catch-up. */
	pulled?: number;
}

/** The timers the triggers use. The browser's by default; tests pass fake ones. */
export interface Timers {
	setTimeout(run: () => void, ms: number): unknown;
	clearTimeout(id: unknown): void;
	setInterval(run: () => void, ms: number): unknown;
	clearInterval(id: unknown): void;
}

export interface AutoSyncOptions {
	/** Whether the Owner is signed in. Signed out, no sync runs. */
	signedIn: () => boolean;
	/** The browser's timers by default. */
	timers?: Timers;
	/** Gives `online`, when the connection returns. Without it, that trigger is off. */
	window?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;
	/**
	 * Gives `visibilitychange` and `visibilityState`. Without it, the app counts as always
	 * visible and the "visible again" trigger is off.
	 */
	document?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> & {
		readonly visibilityState: DocumentVisibilityState;
	};
}

/** The store, with `sync()` run by itself and its state. */
export interface SyncingStore extends Store {
	/** What sync is doing now. */
	readonly syncState: Readable<SyncState>;
	/** The sync status: the state, the changes waiting, and when the last sync ended. */
	readonly status: Readable<SyncStatus>;
}

/** How long after a local change sync runs. More changes in this time wait with it. */
export const SYNC_AFTER_CHANGE_MS = 2000;
/** How often sync runs while the app is visible. */
export const SYNC_EVERY_MS = 5 * 60_000;

export function autoSync(store: Store, options: AutoSyncOptions): SyncingStore {
	const { timers = globalThis, window, document } = options;
	const state = writable<SyncState>('idle');
	let afterChange: unknown;
	/** The syncs running now, with the one more asked for meanwhile. */
	let running: Promise<void> | undefined;
	let again = false;

	/** Runs one sync, unless signed out. Never throws. Returns whether it worked. */
	async function runSync(): Promise<boolean> {
		if (!options.signedIn()) {
			state.set('sign-in');
			return false;
		}
		state.set('syncing');
		try {
			await store.sync();
			state.set('idle');
			return true;
		} catch (error) {
			state.set(stateAfter(error));
			return false;
		}
	}

	/** On a failure, stops, even if one more was asked for: the next trigger tries again. */
	async function syncUntilNoneAsked() {
		try {
			let worked: boolean;
			do {
				again = false;
				worked = await runSync();
			} while (worked && again);
		} finally {
			running = undefined;
		}
	}

	/**
	 * Asks for a sync. Only one runs at a time: asked for while one runs, one more runs after
	 * it. Resolves when that is done.
	 */
	function requestSync(): Promise<void> {
		if (running) {
			again = true;
			return running;
		}
		running = syncUntilNoneAsked();
		return running;
	}

	function changed() {
		timers.clearTimeout(afterChange);
		afterChange = timers.setTimeout(() => void requestSync(), SYNC_AFTER_CHANGE_MS);
	}

	const isVisible = () => document?.visibilityState !== 'hidden';
	let every: unknown;
	function syncEveryFewMinutesWhileVisible() {
		timers.clearInterval(every);
		every = isVisible() ? timers.setInterval(() => void requestSync(), SYNC_EVERY_MS) : undefined;
	}

	const onVisibilityChange = () => {
		syncEveryFewMinutesWhileVisible();
		if (isVisible()) void requestSync();
	};
	const onOnline = () => void requestSync();
	document?.addEventListener('visibilitychange', onVisibilityChange);
	window?.addEventListener('online', onOnline);
	syncEveryFewMinutesWhileVisible();

	function stop() {
		document?.removeEventListener('visibilitychange', onVisibilityChange);
		window?.removeEventListener('online', onOnline);
		timers.clearInterval(every);
		timers.clearTimeout(afterChange);
	}

	void requestSync();
	return {
		...store,
		sync: requestSync,
		async write(recordType, id, fields) {
			await store.write(recordType, id, fields);
			changed();
		},
		async remove(recordType, id) {
			await store.remove(recordType, id);
			changed();
		},
		syncState: { subscribe: state.subscribe },
		// `pulled` comes only while a sync runs: the store sets it then, and clears it after.
		status: derived([state, store.progress, store.pulling], ([state, progress, pulled]) =>
			pulled === undefined ? { state, ...progress } : { state, ...progress, pulled }
		),
		close() {
			stop();
			store.close();
		}
	};
}

/**
 * The state a failed sync leaves.
 * - 401 (no Auth Session, or expired) or 403 (not the allowed email): `sign-in`.
 * - The server can't be reached, or failed (5xx): `offline`, quietly.
 * - Anything else, such as a 400 or an answer that can't be read: `error`.
 */
function stateAfter(error: unknown): SyncState {
	if (error instanceof ServerUnreachable) return 'offline';
	if (!(error instanceof SyncError)) return 'error';
	if (error.status === 401 || error.status === 403) return 'sign-in';
	return error.status >= 500 ? 'offline' : 'error';
}
