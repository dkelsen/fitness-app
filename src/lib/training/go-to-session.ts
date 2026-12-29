import { resolve } from '$app/paths';
import { deviceTraining } from '#lib/device-store.js';
import { openAfreshAboveHome } from '#lib/navigation/navigation.js';
import type { InProgress } from '#lib/problem/finish-first.js';
import { closeProblem } from '#lib/problem/problem.svelte.js';
import { pathTo } from './cycle-day-address.js';
import { samePlace } from './state.js';

async function pathNow(asked: InProgress) {
	const { inProgress } = await deviceTraining();
	const now = await inProgress.read().catch(() => asked);
	return now && samePlace(now, asked) ? pathTo('/logging', now) : pathTo('/cycle-day', asked);
}

export async function goToSession(asked: InProgress): Promise<void> {
	const path = await pathNow(asked);
	closeProblem();
	await openAfreshAboveHome(resolve(path));
}
