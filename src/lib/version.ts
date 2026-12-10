/*
 * What the app was built from, fixed at build time from the APP_VERSION and APP_BUILD_DATE
 * environment variables (see vite.config.ts and docs/deploy.md).
 */

/** The version the app was built with: the short commit SHA in production, "dev" locally. */
export const version: string = __APP_VERSION__;

const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** The build date as Settings shows it, for example "9 DEC 2026". The day is the UTC day. */
export const builtOn: string = (() => {
	const date = new Date(__APP_BUILD_DATE__);
	return `${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
})();
