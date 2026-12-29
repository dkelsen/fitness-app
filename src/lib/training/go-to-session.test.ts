import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
	deviceExercises,
	devicePrograms,
	deviceStore,
	deviceTraining,
	resetDeviceStore
} from '#lib/device-store.js';
import type { InProgress } from '#lib/problem/finish-first.js';
import { askToFinishFirst, currentProblem } from '#lib/problem/problem.svelte.js';
import { goto, navigations, resetRouter } from '#lib/testing/fake-router.svelte.js';
import { goToSession } from './go-to-session.js';
import type { LoggingPlace } from './training.js';

vi.hoisted(() => {
	const window = new EventTarget();
	vi.stubGlobal('window', window);
	vi.stubGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }));
	vi.stubGlobal('location', new URL('http://app.test/'));
	vi.stubGlobal('addEventListener', window.addEventListener.bind(window));
	vi.stubGlobal('dispatchEvent', window.dispatchEvent.bind(window));
	vi.stubGlobal('PopStateEvent', Event);
	vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
	vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
});

vi.mock('$app/paths', () => ({
	resolve: (path: string) => path,
	match: ({ pathname }: URL) => Promise.resolve({ id: pathname })
}));
vi.mock('$app/state', () => import('#lib/testing/fake-router.svelte.js'));
vi.mock('$app/navigation', () => import('#lib/testing/fake-router.svelte.js'));
vi.mock('#lib/navigation/browser-history.js', () => import('#lib/testing/fake-router.svelte.js'));

let push: InProgress;

beforeEach(async () => {
	Dexie.dependencies.indexedDB = new IDBFactory();
	Dexie.dependencies.IDBKeyRange = IDBKeyRange;
	await resetRouter();
	push = await startCycle();
});

afterEach(() => resetDeviceStore());

type Refusal = { ok: false; problem: string };

async function must<Result extends { ok: true } | Refusal>(result: Promise<Result>) {
	const done = await result;
	if (!done.ok) throw new Error((done).problem);
	return done as Extract<Result, { ok: true }>;
}

async function startCycle(): Promise<InProgress> {
	const programs = await devicePrograms();
	const { id: programId } = await must(programs.create({ name: 'Push Pull', perWeek: 2 }));
	const [first] = await programs.workoutDays(programId);
	await must(programs.renameWorkoutDay(first.id, 'Push'));
	await must(programs.addWorkoutDay(programId, 'Pull'));
	const [exercise] = await (await deviceExercises()).list();
	for (const day of await programs.workoutDays(programId))
		await must(programs.addPrescriptions(day, [exercise.id]));
	const { id } = await must((await deviceTraining()).start({ programId, weeks: 1 }));
	return { cycleId: id, week: 1, day: 1, name: 'Push' };
}

async function logs(place: LoggingPlace) {
	const training = await deviceTraining();
	const page = await training.logging(place).read();
	const [box] = page!.exercises[0].boxes;
	await must(training.log(place, { ...box.place, weight: '20', count: '12' }));
}

async function finishes({ cycleId, week, day }: InProgress) {
	const place = { cycleId, week, day };
	await logs(place);
	const training = await deviceTraining();
	await must(training.finish(place, (await training.logging(place).read())?.sessionId));
}

async function redoes({ cycleId, week, day }: InProgress) {
	const place = { cycleId, week, day };
	const redoOf = (await (await deviceTraining()).cycleDay(place).read())?.redoOf;
	if (!redoOf) throw new Error('the Cycle Day offers no redo');
	await logs({ ...place, redoOf });
	return redoOf;
}

const on = (path: string) => `${path}?cycle=${push.cycleId}&week=1&day=1`;

it.each([
	['its logging page', () => logs(push), () => on('/logging')],
	[
		'its redo',
		async () => {
			await finishes(push);
			return redoes(push);
		},
		(redoOf: unknown) => `${on('/logging')}&redo=${String(redoOf)}`
	],
	['its Cycle Day when it is finished', () => finishes(push), () => on('/cycle-day')],
	[
		'its Cycle Day when another one is in progress',
		() => logs({ ...push, day: 2 }),
		() => on('/cycle-day')
	]
])('opens %s', async (_what, prepare, url) => {
	const prepared = await prepare();
	await goToSession(push);
	expect(navigations).toEqual([url(prepared)]);
});

it('opens the logging page when the Device cannot read', async () => {
	(await deviceStore()).close();
	await goToSession(push);
	expect(navigations).toEqual([on('/logging')]);
});

it('closes the question before it leaves, so that the next page does not ask again', async () => {
	await logs(push);
	await goto('/programs');
	askToFinishFirst(push, 'end the Cycle');
	const asked: unknown[] = [];
	addEventListener('popstate', () => asked.push(currentProblem()), { once: true });
	await goToSession(push);
	expect(asked).toEqual([undefined]);
	expect(navigations).toEqual(['/programs', on('/logging')]);
});
