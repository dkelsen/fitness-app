import { beforeEach, expect, it, vi } from 'vitest';
import {
	closeEmptySheets,
	closeSheet,
	goToPage,
	isPassingPages,
	leaveAppFor,
	openAboveHome,
	openAfreshAboveHome
} from './navigation.js';

const history = vi.hoisted(() => ({
	entries: ['/'],
	forward: [] as string[],
	shown: [] as string[],
	loading: false,
	whileCodeLoads: () => {},
	page: { url: new URL('http://app.test/'), state: {} }
}));

function show() {
	if (history.loading) return;
	history.page.state = {};
	history.page.url = new URL(history.entries.at(-1)!, 'http://app.test');
}

vi.mock('$app/state', () => ({ page: history.page }));
vi.mock('$app/paths', () => ({
	resolve: (path: string) => path,
	match: ({ pathname }: URL) => Promise.resolve({ id: pathname })
}));
vi.mock('$app/navigation', () => ({
	preloadCode: (id: string) => {
		history.shown.push(`code of ${id}`);
		history.whileCodeLoads();
		return Promise.resolve();
	},
	goto: (url: string, { replace = false } = {}) => {
		if (replace) history.entries.pop();
		else history.forward = [];
		history.entries.push(url);
		history.shown.push(url);
		show();
		return Promise.resolve();
	}
}));
vi.mock('./browser-history.js', () => ({
	entryUrl: () => new URL(history.entries.at(-1)!, 'http://app.test'),
	leaveFor: (url: string) => {
		history.entries.pop();
		history.entries.push(url);
	},
	go: async (delta: number) => {
		await new Promise((resolve) => setTimeout(resolve));
		history.forward.unshift(...history.entries.splice(delta));
		show();
	}
}));

const EXERCISE = '/exercises/0193b3a0-0000-7000-8000-000000000001';
const FROM_GROUP = ['/', '/exercises', '/exercises/chest', EXERCISE];
const LOGGING = '/logging?cycle=c&week=1&day=2';

beforeEach(() => {
	history.page.state = {};
	history.forward = [];
	history.shown = [];
	history.loading = false;
	history.whileCodeLoads = () => {};
});

it.each([
	[['/']],
	[['/', '/programs']],
	[['/', '/exercises', '/exercises/all']],
	[['/', '/exercises', EXERCISE]],
	[FROM_GROUP]
])('from %j a page above Home opens with only Home behind it', async (entries) => {
	history.entries = [...entries];
	show();
	await openAboveHome(LOGGING);
	expect(history.entries).toEqual(['/', LOGGING]);
});

it('a page opened afresh leaves nothing to go Forward to', async () => {
	history.entries = ['/', '/programs', '/programs'];
	show();
	history.page.state = { sheets: ['problem'] };
	await openAfreshAboveHome(LOGGING);
	expect(history).toMatchObject({ entries: ['/', LOGGING], forward: [] });
});

it('a page opened afresh from the same page with another address shows Home between', async () => {
	history.entries = ['/', '/logging?cycle=c&week=1&day=1'];
	show();
	await openAfreshAboveHome(LOGGING);
	expect(history).toMatchObject({
		entries: ['/', LOGGING],
		shown: ['code of /logging', '/', LOGGING]
	});
});

it('says that it passes pages until the page is open', async () => {
	history.entries = ['/', '/programs'];
	show();
	const opening = openAfreshAboveHome(LOGGING);
	await Promise.resolve();
	expect(isPassingPages()).toBe(true);
	await opening;
	expect(isPassingPages()).toBe(false);
});

it('closes an open sheet on the way', async () => {
	history.entries = ['/', '/programs', '/programs'];
	show();
	history.page.state = { sheets: ['program-add'] };
	await openAboveHome(LOGGING);
	expect(history.entries).toEqual(['/', LOGGING]);
});

it.each([
	['home', ['/']],
	['programs', ['/', '/programs']],
	['exercises', ['/', '/exercises']]
] as const)(
	'from an Exercise opened in a group, %s has only Home behind it',
	async (name, left) => {
		history.entries = [...FROM_GROUP];
		show();
		await goToPage(name);
		expect(history.entries).toEqual(left);
	}
);

it('two taps at once on a destination still keep Home behind it', async () => {
	history.entries = ['/', '/exercises', '/exercises/all'];
	show();
	await Promise.all([goToPage('programs'), goToPage('programs')]);
	expect(history.entries).toEqual(['/', '/programs']);
});

it('leaving the app from an Exercise opened in a group replaces Home', async () => {
	history.entries = [...FROM_GROUP];
	show();
	await leaveAppFor('http://elsewhere.test/');
	expect(history.entries).toEqual(['http://elsewhere.test/']);
});

it.each([
	['a destination', () => goToPage('programs')],
	['a close', closeSheet]
])('%s counts no sheet of a page that Back just left', async (_what, act) => {
	history.entries = ['/', '/cycle-day'];
	show();
	history.page.state = { sheets: ['row-menu:cycle-day'] };
	history.loading = true;
	history.entries = ['/'];
	await act();
	expect(history.entries[0]).toBe('/');
});

it.each([openAboveHome, openAfreshAboveHome])(
	'the page to open stays closed when the Owner goes Back while its code loads',
	async (open) => {
		history.entries = ['/', '/cycle-day'];
		show();
		history.whileCodeLoads = () => {
			history.entries = ['/'];
			show();
		};
		await open(LOGGING);
		expect(history.entries).toEqual(['/']);
	}
);

it.each([
	['closes a sheet without content and all above it', false, ['/', '/logging']],
	['keeps a sheet with content', true, ['/', '/logging', '/logging', '/logging']]
])('%s', async (_what, content, left) => {
	history.entries = ['/', '/logging', '/logging', '/logging'];
	show();
	history.page.state = { sheets: ['exercise-picker', 'exercise-picker-group'] };
	closeEmptySheets({ 'exercise-picker': content });
	await new Promise((resolve) => setTimeout(resolve, 5));
	expect(history.entries).toEqual(left);
});
