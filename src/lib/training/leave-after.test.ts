import { beforeEach, expect, it, vi } from 'vitest';
import { refused } from '#lib/commands.js';
import { closeProblem, currentProblem } from '#lib/problem/problem.svelte.js';
import { goto, page, resetRouter } from '#lib/testing/fake-router.svelte.js';
import { leaveAfter } from './leave-after.js';

vi.hoisted(() => {
	vi.stubGlobal('location', new URL('http://app.test/'));
	const window = new EventTarget();
	vi.stubGlobal('addEventListener', window.addEventListener.bind(window));
	vi.stubGlobal('dispatchEvent', window.dispatchEvent.bind(window));
	vi.stubGlobal('PopStateEvent', Event);
});

vi.mock('#lib/navigation/browser-history.js', () => import('#lib/testing/fake-router.svelte.js'));

const pathsBeforeBack: string[] = [];
const options = {
	headline: "Couldn't skip",
	beforeBack: () => pathsBeforeBack.push(page.url.pathname)
};

beforeEach(async () => {
	closeProblem();
	pathsBeforeBack.length = 0;
	await resetRouter();
	await goto('/cycle-day');
});

it('goes back after the command, once the page did its last work', async () => {
	expect(await leaveAfter(() => Promise.resolve({ ok: true }), options)).toBe(true);
	expect(pathsBeforeBack).toEqual(['/cycle-day']);
	expect(page.url.pathname).toBe('/');
	expect(currentProblem()).toBeUndefined();
});

it('stays on the page and says why when the command is refused', async () => {
	expect(await leaveAfter(() => Promise.resolve(refused('Not now.')), options)).toBe(false);
	expect(pathsBeforeBack).toEqual([]);
	expect(page.url.pathname).toBe('/cycle-day');
	expect(currentProblem()).toMatchObject({ headline: "Couldn't skip", text: 'Not now.' });
});
