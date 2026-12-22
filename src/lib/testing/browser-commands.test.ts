import { expect, it } from 'vitest';
import { browserCommands, commandFiles } from './browser-commands.js';

it.each(Object.entries(commandFiles))('%s.commands.ts exports only commands', (_, file) => {
	for (const [name, value] of Object.entries(file)) {
		expect(typeof value, `${name} is not a function`).toBe('function');
	}
});

it('no two command files export the same name', () => {
	const names = Object.values(commandFiles).flatMap((file) => Object.keys(file));
	expect(names.length).toBeGreaterThan(0);
	expect(Object.keys(browserCommands)).toHaveLength(names.length);
});
