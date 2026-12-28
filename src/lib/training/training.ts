import type { Readable } from 'svelte/store';
import type { Query, Store } from '#lib/sync/store.js';
import { readStartable, startCycle, type CycleDraft } from './cycles.js';
import { readHome } from './home.js';

export {
	MAX_CYCLE_WEEKS,
	STARTING_CYCLE_WEEKS,
	startProblems,
	type CycleDraft,
	type CycleProblems,
	type StartableProgram,
	type StartResult
} from './cycles.js';
export type { Home, RunningCycle } from './home.js';
export type { CycleDay } from './state.js';

export type TrainingStore = Pick<Store, 'write' | 'snapshot' | 'watch'>;

export interface View<T> {
	read(): Promise<T>;
	live(): Readable<T | undefined>;
}

function view<T>(store: TrainingStore, query: Query<T>): View<T> {
	return { read: () => store.snapshot(query), live: () => store.watch(query) };
}

export function trainingLog(store: TrainingStore, { now }: { now: () => number }) {
	return {
		home: view(store, readHome),
		startable: view(store, readStartable),
		start: (draft: CycleDraft) => startCycle(store, now, draft)
	};
}

export type TrainingLog = ReturnType<typeof trainingLog>;
