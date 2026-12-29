import { beforeEach, expect, it, vi } from 'vitest';
import type { InProgress } from '#lib/problem/finish-first.js';
import { askToFinishFirst, currentProblem } from '#lib/problem/problem.svelte.js';
import { goToSession } from './go-to-session.js';

const seen = vi.hoisted(() => ({
	inProgress: () => Promise.resolve<unknown>(null),
	opened: [] as string[],
	leaving: () => {}
}));

vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
vi.mock('#lib/device-store.js', () => ({
	deviceTraining: () => Promise.resolve({ inProgress: { read: () => seen.inProgress() } })
}));
vi.mock('#lib/navigation/navigation.js', () => ({
	openAfreshAboveHome: (url: string) => {
		seen.leaving();
		seen.opened.push(url);
		return Promise.resolve();
	}
}));

const PUSH: InProgress = { cycleId: 'c', week: 1, day: 1, name: 'Push' };
const LOGGING = '/logging?cycle=c&week=1&day=1';
const CYCLE_DAY = '/cycle-day?cycle=c&week=1&day=1';

beforeEach(() => {
	seen.opened = [];
	seen.leaving = () => {};
});

it.each([
	['its logging page', PUSH, LOGGING],
	['its redo', { ...PUSH, redoOf: 'old' }, `${LOGGING}&redo=old`],
	['its Cycle Day when it is finished', null, CYCLE_DAY],
	['its Cycle Day when another one is in progress', { ...PUSH, day: 2, name: 'Pull' }, CYCLE_DAY]
])('opens %s', async (_what, now, url) => {
	seen.inProgress = () => Promise.resolve(now);
	await goToSession(PUSH);
	expect(seen.opened).toEqual([url]);
});

it('opens the logging page when the Device cannot read', async () => {
	seen.inProgress = () => Promise.reject(new Error('closed'));
	await goToSession(PUSH);
	expect(seen.opened).toEqual([LOGGING]);
});

it('closes the question before it leaves, so that the next page does not ask again', async () => {
	seen.leaving = () => expect(currentProblem()).toBeUndefined();
	askToFinishFirst(PUSH, 'end the Cycle');
	await goToSession(PUSH);
	expect(seen.opened).toHaveLength(1);
});
