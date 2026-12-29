import { beforeEach, expect, it, vi } from 'vitest';
import { openAboveHome } from './navigation.js';

const history = vi.hoisted(() => ({
	entries: ['/'],
	page: { url: new URL('http://app.test/'), state: {} as { sheets?: string[] } }
}));

function show() {
	history.page.url = new URL(history.entries.at(-1)!, 'http://app.test');
}

vi.mock('$app/state', () => ({ page: history.page }));
vi.mock('$app/navigation', () => ({
	goto: (url: string, { replace = false } = {}) => {
		if (replace) history.entries.pop();
		history.entries.push(url);
		show();
		return Promise.resolve();
	}
}));
vi.mock('./browser-history.js', () => ({
	go: (delta: number) => {
		history.entries.splice(delta);
		history.page.state = {};
		show();
		return Promise.resolve();
	}
}));

const LOGGING = '/logging?cycle=c&week=1&day=2';

beforeEach(() => {
	history.page.state = {};
});

it.each([
	[['/']],
	[['/', '/programs']],
	[['/', '/exercises', '/exercises/all']],
	[['/', '/exercises', '/exercises/chest', '/exercises/chest/bench']]
])('from %j a page above Home opens with only Home behind it', async (entries) => {
	history.entries = [...entries];
	show();
	await openAboveHome(LOGGING);
	expect(history.entries).toEqual(['/', LOGGING]);
});

it('closes an open sheet on the way', async () => {
	history.entries = ['/', '/programs', '/programs'];
	show();
	history.page.state = { sheets: ['program-add'] };
	await openAboveHome(LOGGING);
	expect(history.entries).toEqual(['/', LOGGING]);
});
