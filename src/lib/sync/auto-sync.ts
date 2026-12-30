import { derived, writable, type Readable } from 'svelte/store';
import { ServerUnreachable, SyncError, type Store, type SyncProgress } from './store.js';

export type SyncState = 'idle' | 'syncing' | 'sign-in' | 'offline' | 'error';

export interface SyncStatus extends SyncProgress {
	state: SyncState;
	pulled?: number;
}

export interface Timers {
	setTimeout(run: () => void, ms: number): unknown;
	clearTimeout(id: unknown): void;
	setInterval(run: () => void, ms: number): unknown;
	clearInterval(id: unknown): void;
}

export interface AutoSyncOptions {
	signedIn: () => boolean;
	signedOut?: () => void;
	ready?: () => Promise<void>;
	timers?: Timers;
	window?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;
	document?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> & {
		readonly visibilityState: DocumentVisibilityState;
	};
}

export interface SyncingStore extends Store {
	readonly syncState: Readable<SyncState>;
	readonly status: Readable<SyncStatus>;
}

export const SYNC_AFTER_CHANGE_MS = 2000;
export const SYNC_EVERY_MS = 5 * 60_000;

export function autoSync(store: Store, options: AutoSyncOptions): SyncingStore {
	const { timers = globalThis, window, document } = options;
	const state = writable<SyncState>('idle');
	let afterChange: unknown;
	let running: Promise<void> | undefined;
	let again = false;
	let cameOnline = false;

	async function runSync(): Promise<boolean> {
		try {
			if (options.ready) await options.ready();
			if (!options.signedIn()) {
				state.set('sign-in');
				return false;
			}
			state.set('syncing');
			await store.sync();
			state.set('idle');
			return true;
		} catch (error) {
			if (error instanceof SyncError && error.status === 401) options.signedOut?.();
			state.set(stateAfter(error));
			return false;
		}
	}

	async function syncUntilNoneAsked() {
		try {
			let worked: boolean;
			do {
				again = false;
				cameOnline = false;
				worked = await runSync();
			} while (worked ? again : cameOnline);
		} finally {
			running = undefined;
		}
	}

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
	const onOnline = () => {
		cameOnline = true;
		void requestSync();
	};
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
		deviceId: store.deviceId,
		read: (recordType) => store.read(recordType),
		live: (recordType) => store.live(recordType),
		snapshot: (query) => store.snapshot(query),
		watch: (query) => store.watch(query),
		progress: store.progress,
		pulling: store.pulling,
		sync: requestSync,
		async write(recordType, id, fields) {
			await store.write(recordType, id, fields);
			changed();
		},
		async writeMany(writes) {
			await store.writeMany(writes);
			changed();
		},
		async remove(recordType, id) {
			await store.remove(recordType, id);
			changed();
		},
		async removeMany(records) {
			await store.removeMany(records);
			changed();
		},
		syncState: { subscribe: state.subscribe },
		status: derived([state, store.progress, store.pulling], ([state, progress, pulled]) =>
			pulled === undefined ? { state, ...progress } : { state, ...progress, pulled }
		),
		close() {
			stop();
			store.close();
		}
	};
}

function stateAfter(error: unknown): SyncState {
	if (error instanceof ServerUnreachable) return 'offline';
	if (!(error instanceof SyncError)) return 'error';
	if (error.status === 401 || error.status === 403) return 'sign-in';
	return error.status >= 500 ? 'offline' : 'error';
}
