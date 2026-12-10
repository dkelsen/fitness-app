// Who is signed in on this device, for the pages that show it (Settings, the menu).
//
// Sign-in is only needed to sync. Nothing here sends anyone to a sign-in page: signed
// out is a normal state.
//
// The last known state is kept on the device, so it shows at once, even offline. Losing
// signal never makes the owner look signed out. The server's answer replaces it.
import { createAuthClient } from 'better-auth/client';
import { leaveAppFor } from '#lib/navigation/navigation.js';

const client = createAuthClient();

/** Where the last known state lives: the email, or nothing when signed out. */
const STORAGE_KEY = 'fitally.session.email';

function readCachedEmail(): string | null {
	try {
		return localStorage.getItem(STORAGE_KEY);
	} catch {
		return null;
	}
}

function setEmail(value: string | null) {
	email = value;
	try {
		if (value === null) localStorage.removeItem(STORAGE_KEY);
		else localStorage.setItem(STORAGE_KEY, value);
	} catch {
		// Storage is off or full: the state still holds until the app closes.
	}
}

let email = $state<string | null>(readCachedEmail());

export const session = {
	/** The signed-in account's email, or null when signed out. */
	get email() {
		return email;
	},
	get signedIn() {
		return email !== null;
	}
};

/** Asks the server who is signed in. Keeps the current state if the server can't answer. */
export async function refreshSession(): Promise<void> {
	try {
		const { data, error } = await client.getSession();
		if (error) return;
		setEmail(data?.user.email ?? null);
	} catch {
		// Offline: keep what we have.
	}
}

/**
 * Leaves the app for Google's sign-in page. Google sends the browser back to Settings, which
 * opens with Today under it (see leaveAppFor).
 */
export async function signIn(): Promise<void> {
	const { data } = await client.signIn.social({
		provider: 'google',
		callbackURL: '/settings',
		errorCallbackURL: '/settings',
		disableRedirect: true
	});
	if (data?.url) await leaveAppFor(data.url);
}

export async function signOut(): Promise<void> {
	const { error } = await client.signOut();
	if (!error) setEmail(null);
}
