import { Before, BeforeAll, type QuickPickleWorld } from 'quickpickle';
import { existsSync } from 'node:fs';
import { vi } from 'vitest';
import { authServer } from '../server/auth/auth.steps.js';
import { newServer, sharedServer, type DeviceWorld } from './device-world.js';
import { sharedSyncWorld } from './exercise-world.js';
import { featureFile } from './feature-file.js';
import { FEATURE_SETUPS, type ServerSetup } from './feature-setups.js';
import { migratedDataDir } from './fresh-db.js';

import.meta.glob(['/src/**/*.steps.ts', '!/src/**/*.component.steps.ts'], { eager: true });

Before('@component', () => {
	throw new Error('Put @component Scenarios in <rule>.component.feature.');
});

const START: Record<ServerSetup, () => Promise<unknown>> = {
	'shared server': sharedServer,
	'shared Exercise server': sharedSyncWorld,
	'shared sign-in server': authServer,
	'server per scenario': migratedDataDir,
	'server made in the steps': migratedDataDir
};

const stale = Object.keys(FEATURE_SETUPS).filter((path) => !existsSync(path));
if (stale.length) {
	throw new Error(
		`Remove from src/lib/testing/feature-setups.ts the files that do not exist: ${stale.join(', ')}.`
	);
}

const feature = featureFile();
const setup = FEATURE_SETUPS[feature.path];

if (feature.syncs && !setup) {
	throw new Error(
		`Add ${feature.path} to src/lib/testing/feature-setups.ts: it has @sync Scenarios.`
	);
}

const stepTimeout = (ms: number) =>
	Before((world: QuickPickleWorld) => {
		world.info.config.stepTimeout = ms;
		return Promise.resolve();
	});

if (setup) {
	vi.setConfig({ hookTimeout: 60_000, testTimeout: 15_000 });
	stepTimeout(10_000);
	BeforeAll(async () => {
		await START[setup.server]();
	});
}

if (setup?.server === 'server per scenario') {
	Before(async (world: DeviceWorld) => {
		await newServer(world);
	});
}

if (setup?.slow) {
	vi.setConfig({ testTimeout: 60_000 });
	stepTimeout(30_000);
}
