import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { eq } from 'drizzle-orm';
import { schema, type Db } from '../db/index.js';
import { isAllowedEmail } from './allowed-email.js';
import { googleApiAt } from './google.js';

export interface AuthOptions {
	db: Db;
	baseURL: string;
	secret: string;
	googleClientId: string;
	googleClientSecret: string;
	allowedEmail: string;
	rateLimit?: boolean;
	googleApiUrl?: string;
}

const DAY = 60 * 60 * 24;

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
				prompt: 'select_account'
			}
		},
		session: { expiresIn: 365 * DAY, updateAge: DAY },
		rateLimit: { enabled: options.rateLimit ?? true },
		advanced: { ipAddress: { ipAddressHeaders: ['x-forwarded-for'] } },
		onAPIError: { errorURL: '/settings' },
		plugins: options.googleApiUrl
			? [
					googleApiAt(options.googleApiUrl, {
						clientId: options.googleClientId,
						clientSecret: options.googleClientSecret
					})
				]
			: [],
		databaseHooks: {
			user: {
				create: {
					before: (user) => refuseOthers(user.email)
				}
			},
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
