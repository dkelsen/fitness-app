import { createAuthClient } from 'better-auth/client';
import { leaveAppFor } from '#lib/navigation/navigation.js';

const client = createAuthClient();

const AUTH_SESSION_STORAGE_KEY = 'fitally.session.email';

function readCachedEmail(): string | null {
	try {
		return localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
	} catch {
		return null;
	}
}

function rememberEmail(value: string | null): boolean {
	try {
		if (value === null) localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
		else localStorage.setItem(AUTH_SESSION_STORAGE_KEY, value);
		return true;
	} catch {
		return false;
	}
}

function setEmail(value: string | null) {
	email = value;
	rememberEmail(value);
}

let email = $state<string | null>(readCachedEmail());

export const authSession = {
	get email() {
		return email;
	},
	get signedIn() {
		return email !== null;
	}
};

export async function refreshAuthSession(): Promise<boolean> {
	const answer = await client.getSession().catch(() => null);
	if (answer?.error?.status === 401) forgetAuthSession();
	else if (!answer || answer.error) return false;
	else setEmail(answer.data?.user.email ?? null);
	return true;
}

export function forgetAuthSession(): void {
	setEmail(null);
}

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
