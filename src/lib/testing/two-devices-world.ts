import { deviceSafetyRules, safetyRules, schemaVersion } from '#lib/device-records.js';
import { exerciseLibrary } from '#lib/exercises/exercises.js';
import { programLibrary } from '#lib/programs/programs.js';
import { exerciseSources, programSources } from '#lib/training/sources.js';
import { trainingLog } from '#lib/training/training.js';
import { at, bothSync, sharedSyncWorld } from './exercise-world.js';
import { createSyncWorld, type Fetch, type SyncWorld } from './sync-world.js';
import type { LastTimeWorld } from './last-time-world.js';
import { mustLog, openLogging } from './logging-world.js';
import { TEST_RECORD_TYPES, serverChanges } from './program-world.js';
import { givenRunningCycle, givenTrainableProgram, startCycle } from './training-world.js';

export interface TwoDevicesWorld {
	devices: Record<string, LastTimeWorld>;
	changes: number;
}

export interface OfflineSet {
	day: number;
	weight: number;
	count: number;
}

export const PUSH_SET = { weight: 20, count: 12 };
export const PULL_SET = { weight: 25, count: 8 };

const BEFORE = at('09:00:00');

export async function openDevice(ids: Map<string, string>, fetch?: Fetch): Promise<LastTimeWorld> {
	const device = { ids, time: BEFORE } as LastTimeWorld;
	const now = () => device.time;
	device.store = await (
		await sharedSyncWorld()
	).device({
		now,
		fetch,
		recordTypes: TEST_RECORD_TYPES,
		safetyRules: deviceSafetyRules(programSources)
	});
	device.programs = programLibrary(device.store);
	device.exercises = exerciseLibrary(device.store, exerciseSources(device.store));
	device.training = trainingLog(device.store, { now });
	return device;
}

export const createTrainingSyncWorld = () =>
	createSyncWorld({ recordTypes: TEST_RECORD_TYPES, safetyRules });

export async function openTrainingDevice(world: SyncWorld) {
	const clock = { time: 1000 };
	const store = await world.device({ schemaVersion });
	const training = trainingLog(store, { now: () => clock.time });
	return { clock, store, programs: programLibrary(store), training };
}

export async function openBoth(
	world: TwoDevicesWorld,
	prepare: (phone: LastTimeWorld) => Promise<void>
) {
	if (world.devices) return;
	await (await sharedSyncWorld()).resetLog();
	const ids = new Map<string, string>();
	world.devices = { phone: await openDevice(ids), laptop: await openDevice(ids) };
	await prepare(world.devices.phone);
	await bothSync(world);
	world.changes = await changesOnServer();
}

export const both = ({ devices }: TwoDevicesWorld) => [devices.phone, devices.laptop];

export const changesOnServer = () => serverChanges('true', []);

async function waiting({ store }: LastTimeWorld): Promise<number> {
	let stop = () => {};
	const count = await new Promise<number>((resolve) => {
		stop = store.progress.subscribe(({ waiting, lastSyncedAt }) => {
			if (lastSyncedAt !== undefined) resolve(waiting);
		});
	});
	stop();
	return count;
}

export async function startsOffline(
	world: TwoDevicesWorld,
	on: string,
	program: string,
	time: string
) {
	await openBoth(world, async (phone) => {
		for (const name of ['Push Pull Legs', 'Upper Lower']) await givenTrainableProgram(phone, name);
	});
	const device = world.devices[on];
	device.time = at(time);
	const started = await startCycle(device, program, 10);
	if (!started.ok) throw new Error(`the ${on} could not start ${program}: ${started.problem}`);
	world.changes += await waiting(device);
	return device;
}

export async function logsFirstSet(
	device: LastTimeWorld,
	{ day, weight, count }: OfflineSet,
	exercise = 'Cable Fly'
) {
	await openLogging(device, day);
	await mustLog(device, { exercise, number: 1, weight: String(weight), count: String(count) });
}

export function openOnBoth(world: TwoDevicesWorld, weeks?: number) {
	return openBoth(world, (phone) => givenRunningCycle(phone, 'Push Pull Legs', weeks));
}

export async function logsOffline(
	world: TwoDevicesWorld,
	on: string,
	time: string,
	set: OfflineSet,
	exercise?: string,
	weeks?: number
) {
	await openOnBoth(world, weeks);
	const device = world.devices[on];
	device.time = at(time);
	await logsFirstSet(device, set, exercise);
}
