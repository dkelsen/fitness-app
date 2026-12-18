// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	// Replaced at build time (see vite.config.ts). Read it through #lib/version.
	const __APP_VERSION__: string;
	const __APP_BUILD_DATE__: string;
	// True only in the end-to-end test build (E2E_BUILD=1, see vite.config.ts).
	const __E2E_BUILD__: boolean;

	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		interface PageState {
			/** The open sheets, the topmost last, set by #lib/navigation/navigation.js. */
			sheets?: import('#lib/navigation/navigation.js').Sheet[];
			/** The search text to open search with again, set when a search result was opened. */
			search?: string;
		}
		// interface Platform {}
	}
}

export {};
