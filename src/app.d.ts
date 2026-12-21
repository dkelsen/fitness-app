declare global {
	const __APP_VERSION__: string;
	const __APP_BUILD_DATE__: string;
	const __E2E_BUILD__: boolean;

	namespace App {
		interface PageState {
			sheets?: import('#lib/navigation/navigation.js').Sheet[];
			search?: string;
			searchResult?: string;
		}
	}
}

export {};
