// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	// Replaced at build time (see vite.config.ts). Read it through #lib/version.
	const __APP_VERSION__: string;
	const __APP_BUILD_DATE__: string;

	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		interface PageState {
			/** The open sheet, set by #lib/navigation/navigation.js. */
			sheet?: string;
		}
		// interface Platform {}
	}
}

export {};
