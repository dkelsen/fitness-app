// Sign-in with Better Auth: Google only, no email and password, no sign-up page.
//
// This file takes every setting as an argument and imports nothing from SvelteKit, so the
// Better Auth CLI and Vitest can load it too. The app's instance is in ./index.ts.
import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { eq } from 'drizzle-orm';
import { schema, type Db } from '../db/index.js';
import { isAllowedEmail } from './allowed-email.js';

export interface AuthOptions {
	db: Db;
	/** The public URL of the app (ORIGIN). */
	baseURL: string;
	/** Signs auth sessions and cookies (BETTER_AUTH_SECRET). */
	secret: string;
	googleClientId: string;
	googleClientSecret: string;
	/** The one Google account that may sign in (ALLOWED_EMAIL). Any capitals. */
	allowedEmail: string;
	/** Off only in tests, which sign in many times in a row from one address. */
	rateLimit?: boolean;
}

const DAY = 60 * 60 * 24;

// The email-and-password endpoints answer 404. Email and password sign-in is off as
// well, so they could never work, but this way they don't exist at all.
const EMAIL_AND_PASSWORD_PATHS = [
	'/sign-up/email',
	'/sign-in/email',
	'/request-password-reset',
	'/reset-password',
	'/change-password',
	'/verify-password',
	'/send-verification-email',
	'/verify-email',
	'/change-email'
];

/** The `error` Settings finds after a refused sign-in (src/routes/settings/+page.svelte). */
const ACCOUNT_NOT_ALLOWED = 'ACCOUNT_NOT_ALLOWED';

export function createAuth(options: AuthOptions) {
	// eslint-disable-next-line @typescript-eslint/require-await -- the hooks must return a promise
	const refuseOthers = async (email: string) => {
		if (!isAllowedEmail(email, options.allowedEmail)) {
			throw new APIError('FORBIDDEN', {
				code: ACCOUNT_NOT_ALLOWED,
				message: "This account can't sync here"
			});
		}
	};
	return betterAuth({
		baseURL: options.baseURL,
		secret: options.secret,
		database: drizzleAdapter(options.db, { provider: 'pg', schema }),
		emailAndPassword: { enabled: false },
		disabledPaths: EMAIL_AND_PASSWORD_PATHS,
		socialProviders: {
			google: {
				clientId: options.googleClientId,
				clientSecret: options.googleClientSecret,
				// Lets the owner pick the right account if the device has several.
				prompt: 'select_account'
			}
		},
		// A year, renewed when the app asks for the auth session more than a day after the
		// last renewal. So the owner almost never signs in again.
		session: { expiresIn: 365 * DAY, updateAge: DAY },
		rateLimit: { enabled: options.rateLimit ?? true },
		// Behind Dokploy's proxy, the client's address is in X-Forwarded-For.
		advanced: { ipAddress: { ipAddressHeaders: ['x-forwarded-for'] } },
		// A failed sign-in without its own error page (for example a stale callback)
		// lands on Settings.
		onAPIError: { errorURL: '/settings' },
		// Only the owner's account can sign in. Any other Google account is refused before
		// its user row exists, so the database only ever holds the owner. The callback then
		// sends the browser to Settings with ?error=ACCOUNT_NOT_ALLOWED.
		databaseHooks: {
			user: {
				create: {
					before: (user) => refuseOthers(user.email)
				}
			},
			// A user row from before ALLOWED_EMAIL changed gets no new auth session either.
			session: {
				create: {
					before: async (session) => {
						const [user] = await options.db
							.select({ email: schema.user.email })
							.from(schema.user)
							.where(eq(schema.user.id, session.userId));
						await refuseOthers(user?.email ?? '');
					}
				}
			}
		}
	});
}

export type Auth = ReturnType<typeof createAuth>;
