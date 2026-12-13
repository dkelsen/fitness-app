// The app's one Device store, opened on launch, with sync running by itself.
// The logic is in `#lib/sync/` (tested there); this file only wires it to the browser.
import { authSession, refreshAuthSession } from '#lib/auth/auth-session.svelte.js';
import { autoSync, type SyncingStore } from '#lib/sync/auto-sync.js';
import { openStore, type RecordType } from '#lib/sync/store.js';

/** The record types this app version knows. Later slices add theirs. */
const recordTypes: RecordType[] = [];

let opened: Promise<SyncingStore> | undefined;

/** The Device store. The first call opens it and starts sync (the launch trigger). */
export function deviceStore(): Promise<SyncingStore> {
	opened ??= openStore({ recordTypes }).then((store) =>
		autoSync(store, { signedIn: () => authSession.signedIn, window, document })
	);
	return opened;
}

/**
 * Asks the server who is signed in, then syncs if signed in. Right after sign-in, the launch
 * sync runs before the app knows it is signed in; this sync sends what waited.
 */
export async function refreshAuthSessionAndSync(): Promise<void> {
	await refreshAuthSession();
	if (authSession.signedIn) await (await deviceStore()).sync();
}
