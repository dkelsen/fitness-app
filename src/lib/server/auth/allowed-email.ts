export function isAllowedEmail(email: string, allowedEmail: string): boolean {
	return email.toLowerCase() === allowedEmail.trim().toLowerCase();
}
