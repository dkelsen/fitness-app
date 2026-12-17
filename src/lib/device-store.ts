// The app's one Device store, opened on launch, with sync running by itself.
// The logic is in `#lib/sync/` (tested there); this file only wires it to the browser.
import { authSession, refreshAuthSession } from '#lib/auth/auth-session.svelte.js';
import { autoSync, type SyncingStore, type SyncStatus } from '#lib/sync/auto-sync.js';
import { keepData } from '#lib/sync/keep-data.js';
import { recordTypes, safetyRules, schemaVersion } from '#lib/device-records.js';
import { devToolsOn, withDevReferred } from '#lib/dev/dev-tools.js';
import { exerciseLibrary, isReferredTo, type ExerciseLibrary } from '#lib/exercises/exercises.js';
import { openStore } from '#lib/sync/store.js';
import { readable, type Readable } from 'svelte/store';

let opened: Promise<SyncingStore> | undefined;

/** The Device store. The first call opens it and starts sync (the launch trigger). */
export function deviceStore(): Promise<SyncingStore> {
	opened ??= openStore({ recordTypes, schemaVersion, safetyRules }).then((store) =>
		autoSync(store, { signedIn: () => authSession.signedIn, window, document })
	);
	return opened;
}

/**
 * The Exercise module on the Device store. Pages use it, never the store, for Exercises.
 * With the dev-only tools on, an Exercise marked as used on /dev/components counts as
 * referred to, so the lists show Archive for it.
 */
export async function deviceExercises(): Promise<ExerciseLibrary> {
	const store = await deviceStore();
	if (!devToolsOn) return exerciseLibrary(store);
	return exerciseLibrary(store, { isReferredTo: withDevReferred(isReferredTo, localStorage) });
}

/**
 * Asks the server who is signed in, then syncs if signed in. Right after sign-in, the launch
 * sync runs before the app knows it is signed in; this sync sends what waited.
 */
export async function refreshAuthSessionAndSync(): Promise<void> {
	await refreshAuthSession();
	if (authSession.signedIn) await (await deviceStore()).sync();
}

/** The sync status of the Device store, for Settings and the Settings dot in the navigation bar. Opens the store. */
export const syncStatus: Readable<SyncStatus> = readable<SyncStatus>(
	{ state: 'idle', waiting: 0, lastSyncedAt: undefined },
	(set) => {
		let unsubscribe: (() => void) | undefined;
		let stopped = false;
		void deviceStore().then((store) => {
			if (!stopped) unsubscribe = store.status.subscribe(set);
		});
		return () => {
			stopped = true;
			unsubscribe?.();
		};
	}
);

const ASKED_TO_KEEP_DATA = 'fitally.storage.asked';

let kept: Promise<boolean | undefined> | undefined;

/**
 * Asks the browser to keep the data, on first launch only (see `keepData`). Resolves to
 * false when the browser refused, and Settings says so.
 */
export function keepDeviceData(): Promise<boolean | undefined> {
	kept ??= keepData(navigator.storage, {
		get: () => localStorage.getItem(ASKED_TO_KEEP_DATA) !== null,
		set: () => localStorage.setItem(ASKED_TO_KEEP_DATA, '1')
	}).catch(() => undefined);
	return kept;
}
