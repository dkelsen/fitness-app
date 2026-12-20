import { After, Given, Then, When } from 'quickpickle';
import { expect, vi } from 'vitest';
import * as fake from '#lib/testing/fake-router.svelte.js';

type BrowserHistory = typeof import('./browser-history.js');

interface World {
	adapter: BrowserHistory;
	restore?: string;
	popped: boolean;
}

const real = () => vi.importActual<BrowserHistory>('/src/lib/navigation/browser-history.ts');

async function openEntries(world: World, adapter: string, paths: string[]) {
	if (adapter === 'real') {
		world.adapter = await real();
		world.restore = location.href;
		for (const path of paths) history.pushState(null, '', path);
	} else {
		world.adapter = fake;
		await fake.resetRouter();
		for (const path of paths) fake.openEntry(path);
	}
	world.popped = false;
	addEventListener('popstate', () => (world.popped = true), { once: true });
}

After((world: World) => {
	if (world.restore) history.replaceState(null, '', world.restore);
	return Promise.resolve();
});

Given(
	'the {word} history, with the Owner on {string}',
	(world: World, adapter: string, path: string) => openEntries(world, adapter, [path])
);

Given(
	'the {word} history, with the Owner on {string}, then {string}',
	(world: World, adapter: string, ...paths: string[]) => openEntries(world, adapter, paths)
);

Given(
	'the {word} history, with the Owner on {string}, then {string}, then {string}',
	(world: World, adapter: string, ...paths: string[]) => openEntries(world, adapter, paths)
);

Then('the entry is new, at {string}', (world: World, path: string) => {
	expect(world.adapter.isNewEntry()).toBe(true);
	expect(world.adapter.entryUrl().pathname).toBe(path);
});

When('the app replaces the entry with {string}', (world: World, path: string) => {
	world.adapter.replaceEntry(path);
});

When('the app goes {int} back', (world: World, steps: number) => world.adapter.go(-steps));

When('the app goes back', (world: World) => world.adapter.back());

Then('a popstate came first, and the entry is at {string}', (world: World, path: string) => {
	expect(world.popped).toBe(true);
	expect(world.adapter.entryUrl().pathname).toBe(path);
});

Then(
	'going {int} forward has not ended after {int} ms, and the entry is at {string}',
	async (world: World, steps: number, ms: number, path: string) => {
		const ended = await Promise.race([
			world.adapter.go(steps).then(() => true),
			new Promise<boolean>((resolve) => setTimeout(() => resolve(false), ms))
		]);
		expect(ended).toBe(false);
		expect(world.popped).toBe(false);
		expect(world.adapter.entryUrl().pathname).toBe(path);
	}
);
