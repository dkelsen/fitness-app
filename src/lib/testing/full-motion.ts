import { commands } from 'vitest/browser';

export async function useFullMotion(): Promise<void> {
	await commands.emulateMotion('no-preference');
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
		throw new Error('The browser still reduces motion.');
	}
}
