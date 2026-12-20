import type { BrowserCommand } from 'vitest/node';

export const emulateMotion: BrowserCommand<[motion: 'reduce' | 'no-preference']> = async (
	context,
	motion
) => {
	await context.page.emulateMedia({ reducedMotion: motion });
};

declare module 'vitest/browser' {
	interface BrowserCommands {
		emulateMotion: (motion: 'reduce' | 'no-preference') => Promise<void>;
	}
}
