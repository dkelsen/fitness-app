import type { BrowserContext } from '@playwright/test';

export async function goOffline(context: BrowserContext) {
	await context.unrouteAll();
	await context.setOffline(true);
}
