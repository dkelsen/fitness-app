import { After, Before } from 'quickpickle';
import { afterEach, beforeEach, expect, vi, type TestContext } from 'vitest';
import { commands } from 'vitest/browser';
import { cleanup } from 'vitest-browser-svelte';
import '#lib/styles/global.css';
import { resetDeviceStore } from '#lib/device-store.js';
import { resetKeptDrafts } from '#lib/exercises/kept-draft.js';
import { closeProblem } from '#lib/problem/problem.svelte.js';
import { DATABASE_NAME } from '#lib/sync/database.js';
import { resetRouter } from './fake-router.svelte.js';
import { forgetMotions } from './motion-recorder.js';
import { releasePress } from './press.js';

vi.mock('$app/state', () => import('./fake-router.svelte.js'));
vi.mock('$app/navigation', () => import('./fake-router.svelte.js'));
vi.mock('#lib/navigation/browser-history.js', () => import('./fake-router.svelte.js'));

const instantReducedMotion = document.createElement('style');
instantReducedMotion.textContent = ':root:root { --motion-reduced-duration: 0ms; }';
document.head.append(instantReducedMotion);

await Promise.all([...document.fonts].map((face) => face.load()));

import.meta.glob('/src/**/*.component.steps.ts', { eager: true });

Before('not @motion', () => commands.emulateMotion('reduce'));

Before('@motion', async () => {
	await commands.emulateMotion('no-preference');
	expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(false);
});

After('@motion', () => commands.emulateMotion('reduce'));

const DELETE_TIMEOUT_MS = 2000;

function deleteDeviceDatabase(): Promise<void> {
	return new Promise((resolve, reject) => {
		const deleting = indexedDB.deleteDatabase(DATABASE_NAME);
		const timer = setTimeout(
			() =>
				reject(
					new Error(
						`Can't delete the fitally database in ${DELETE_TIMEOUT_MS} ms: a connection is still open`
					)
				),
			DELETE_TIMEOUT_MS
		);
		deleting.onsuccess = () => {
			clearTimeout(timer);
			resolve();
		};
		deleting.onerror = () => {
			clearTimeout(timer);
			reject(new Error(`Can't delete the fitally database: ${deleting.error}`));
		};
		deleting.onblocked = () =>
			console.warn('The fitally database delete waits for an open connection to close.');
	});
}

async function resetScenarioState() {
	forgetMotions();
	resetKeptDrafts();
	closeProblem();
	await resetRouter();
}

async function startFresh() {
	await resetScenarioState();
	await resetDeviceStore();
	await deleteDeviceDatabase();
}

async function cleanUp() {
	await releasePress();
	cleanup();
	await resetDeviceStore();
	await new Promise((resolve) => setTimeout(resolve));
	await resetScenarioState();
}

Before(startFresh);

After(cleanUp);

const isPlainTest = ({ task }: TestContext) => !task.file.name.endsWith('.feature');

beforeEach(async (context) => {
	if (isPlainTest(context)) await startFresh();
});

afterEach(async (context) => {
	if (!isPlainTest(context)) return;
	await cleanUp();
	await commands.emulateMotion('reduce');
});

Before('not @component', () => {
	throw new Error('A <rule>.component.feature holds only @component Scenarios.');
});
