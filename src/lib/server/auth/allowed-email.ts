/**
 * Whether `email` is the allowed email (ALLOWED_EMAIL). Capitals don't matter, and spaces
 * around the allowed email are ignored. Sign-in and sync both use this check.
 */
export function isAllowedEmail(email: string, allowedEmail: string): boolean {
	return email.toLowerCase() === allowedEmail.trim().toLowerCase();
}
