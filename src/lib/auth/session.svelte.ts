// Who is signed in on this device, for the pages that show it (Settings, the menu).
//
// Sign-in is only needed to sync. Nothing here sends anyone to a sign-in page: signed
// out is a normal state.
import { createAuthClient } from 'better-auth/client';

const client = createAuthClient();

let email = $state<string | null>(null);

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
		email = data?.user.email ?? null;
	} catch {
		// Offline: keep what we have.
	}
}

/** Leaves the app for Google's sign-in page. Google sends the browser back to Settings. */
export async function signIn(): Promise<void> {
	await client.signIn.social({
		provider: 'google',
		callbackURL: '/settings',
		errorCallbackURL: '/settings'
	});
}

export async function signOut(): Promise<void> {
	const { error } = await client.signOut();
	if (!error) email = null;
}
