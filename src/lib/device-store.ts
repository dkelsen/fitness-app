import {
	authSession,
	forgetAuthSession,
	refreshAuthSession
} from '#lib/auth/auth-session.svelte.js';
import { autoSync, type SyncingStore, type SyncStatus } from '#lib/sync/auto-sync.js';
import { keepData } from '#lib/sync/keep-data.js';
import { recordTypes, safetyRules, schemaVersion } from '#lib/device-records.js';
import { exerciseLibrary, type ExerciseLibrary } from '#lib/exercises/exercises.js';
import { programLibrary, type ProgramLibrary } from '#lib/programs/programs.js';
import { openStore } from '#lib/sync/store.js';
import { exerciseSources } from '#lib/training/sources.js';
import { trainingLog, type TrainingLog } from '#lib/training/training.js';
import { readable, type Readable } from 'svelte/store';

export type { SyncStatus };

let opened: Promise<SyncingStore> | undefined;
let resetting: Promise<void> | undefined;
let authSessionRefreshed: Promise<void> | undefined;

function refreshAuthSessionOnce(): Promise<void> {
	authSessionRefreshed ??= refreshAuthSession().then((answered) => {
		if (!answered) authSessionRefreshed = undefined;
	});
	return authSessionRefreshed;
}

export function deviceStore(): Promise<SyncingStore> {
	opened ??= (resetting ?? Promise.resolve())
		.then(() => openStore({ recordTypes, schemaVersion, safetyRules }))
		.then((store) =>
			autoSync(store, {
				signedIn: () => authSession.signedIn,
				signedOut: forgetAuthSession,
				ready: refreshAuthSessionOnce,
				window,
				document
			})
		);
	return opened;
}

const libraries = new WeakMap<SyncingStore, ExerciseLibrary>();

export async function deviceExercises(): Promise<ExerciseLibrary> {
	const store = await deviceStore();
	let library = libraries.get(store);
	if (!library) {
		library = exerciseLibrary(store, exerciseSources(store));
		libraries.set(store, library);
	}
	return library;
}

const programLibraries = new WeakMap<SyncingStore, ProgramLibrary>();

export async function devicePrograms(): Promise<ProgramLibrary> {
	const store = await deviceStore();
	let library = programLibraries.get(store);
	if (!library) {
		library = programLibrary(store);
		programLibraries.set(store, library);
	}
	return library;
}

const trainingLogs = new WeakMap<SyncingStore, TrainingLog>();

export async function deviceTraining(): Promise<TrainingLog> {
	const store = await deviceStore();
	let training = trainingLogs.get(store);
	if (!training) {
		training = trainingLog(store, { now: () => Date.now() });
		trainingLogs.set(store, training);
	}
	return training;
}

export async function refreshAuthSessionAndSync(): Promise<void> {
	await refreshAuthSessionOnce();
	if (authSession.signedIn) await (await deviceStore()).sync();
}

export const syncStatus: Readable<SyncStatus> = readable<SyncStatus>(
	{ state: 'idle', waiting: 0, lastSyncedAt: undefined },
	(set) => {
		let unsubscribe: (() => void) | undefined;
		let stopped = false;
		void deviceStore().then((store) => {
			if (!stopped) unsubscribe = store.status.subscribe(set);
		});
		return () => {
			stopped = true;
			unsubscribe?.();
		};
	}
);

const ASKED_TO_KEEP_DATA = 'fitally.storage.asked';

let kept: Promise<boolean | undefined> | undefined;

export function keepDeviceData(): Promise<boolean | undefined> {
	kept ??= keepData(navigator.storage, {
		get: () => localStorage.getItem(ASKED_TO_KEEP_DATA) !== null,
		set: () => localStorage.setItem(ASKED_TO_KEEP_DATA, '1')
	}).catch(() => undefined);
	return kept;
}

export function resetDeviceStore(): Promise<void> {
	const closing = opened;
	opened = undefined;
	kept = undefined;
	const reset = (async () => {
		(await closing?.catch(() => undefined))?.close();
	})();
	resetting = reset;
	return reset.finally(() => {
		if (resetting === reset) resetting = undefined;
	});
}

export function deviceTimeZone(): string {
	return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
