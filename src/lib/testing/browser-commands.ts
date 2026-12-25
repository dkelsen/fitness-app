import type { BrowserCommand } from 'vitest/node';
import * as fakeAuthServer from './fake-auth-server.commands.js';
import * as motion from './motion.commands.js';
import * as pointer from './pointer.commands.js';

export const commandFiles = { fakeAuthServer, motion, pointer };

export const browserCommands = { ...fakeAuthServer, ...motion, ...pointer };

type InTheBrowser<Commands> = {
	[Name in keyof Commands]: Commands[Name] extends BrowserCommand<infer Payload, infer Result>
		? (...payload: Payload) => Promise<Awaited<Result>>
		: never;
};

declare module 'vitest/browser' {
	// eslint-disable-next-line @typescript-eslint/no-empty-object-type
	interface BrowserCommands extends InTheBrowser<typeof browserCommands> {}
}
