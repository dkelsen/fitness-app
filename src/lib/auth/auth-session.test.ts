import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const EMAIL_KEY = 'fitally.session.email';
const OWNER = 'owner@example.com';

const getSession = vi.fn();
const signOut = vi.fn();

vi.mock('better-auth/client', () => ({
	createAuthClient: () => ({ getSession, signOut, signIn: { social: vi.fn() } })
}));
vi.mock('#lib/navigation/navigation.js', () => ({ leaveAppFor: vi.fn() }));

function memoryStorage(): Storage {
	const items = new Map<string, string>();
	return {
		get length() {
			return items.size;
		},
		clear: () => items.clear(),
		getItem: (key) => items.get(key) ?? null,
		key: (index) => [...items.keys()][index] ?? null,
		removeItem: (key) => void items.delete(key),
		setItem: (key, value) => void items.set(key, value)
	};
}

function brokenStorage(): Storage {
	const fail = () => {
		throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
	};
	return { ...memoryStorage(), setItem: fail, removeItem: fail };
}

async function openAuthSession(storage: Storage) {
	vi.stubGlobal('localStorage', storage);
	vi.resetModules();
	return import('./auth-session.svelte.js');
}

beforeEach(() => {
	getSession.mockReset();
	signOut.mockReset();
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('the auth session on this Device', () => {
	it('keeps the email when storage fails', async () => {
		const { authSession, refreshAuthSession } = await openAuthSession(brokenStorage());
		getSession.mockResolvedValue({ data: { user: { email: OWNER } }, error: null });

		await refreshAuthSession();

		expect(authSession.email).toBe(OWNER);
		expect(authSession.signedIn).toBe(true);
	});

	it('keeps the email when the server cannot be reached', async () => {
		const storage = memoryStorage();
		storage.setItem(EMAIL_KEY, OWNER);
		const { authSession, refreshAuthSession } = await openAuthSession(storage);
		getSession.mockRejectedValue(new TypeError('Failed to fetch'));

		await refreshAuthSession();

		expect(authSession.email).toBe(OWNER);
		expect(storage.getItem(EMAIL_KEY)).toBe(OWNER);
	});

	it('keeps the email when the server answers with an error', async () => {
		const storage = memoryStorage();
		storage.setItem(EMAIL_KEY, OWNER);
		const { authSession, refreshAuthSession } = await openAuthSession(storage);
		getSession.mockResolvedValue({ data: null, error: { status: 500 } });

		await refreshAuthSession();

		expect(authSession.email).toBe(OWNER);
	});

	it('forgets the email when the server says signed out', async () => {
		const storage = memoryStorage();
		storage.setItem(EMAIL_KEY, OWNER);
		const { authSession, refreshAuthSession } = await openAuthSession(storage);
		getSession.mockResolvedValue({ data: null, error: null });

		await refreshAuthSession();

		expect(authSession.signedIn).toBe(false);
		expect(storage.getItem(EMAIL_KEY)).toBeNull();
	});
});
