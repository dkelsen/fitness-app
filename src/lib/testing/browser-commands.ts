import type { BrowserCommand } from 'vitest/node';

const answerRequests: BrowserCommand<[url: string, body: unknown]> = async (
	{ context },
	url,
	body
) => {
	await context.route(url, (route) =>
		route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
	);
};

const stopAnswering: BrowserCommand<[url: string]> = async ({ context }, url) => {
	await context.unroute(url);
};

export const browserCommands = { answerRequests, stopAnswering };

declare module 'vitest/browser' {
	interface BrowserCommands {
		answerRequests: (url: string, body: unknown) => Promise<void>;
		stopAnswering: (url: string) => Promise<void>;
	}
}
