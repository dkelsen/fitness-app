import { Before, BeforeAll, type QuickPickleWorld } from 'quickpickle';
import { vi } from 'vitest';
import { newServer, type DeviceWorld } from './device-world.js';
import { featureFile } from './feature-file.js';
import { migratedDataDir } from './fresh-db.js';

import.meta.glob(['/src/**/*.steps.ts', '!/src/**/*.component.steps.ts'], { eager: true });

Before('@component', () => {
	throw new Error('Put @component Scenarios in <rule>.component.feature.');
});

const SHARED_SERVER_TAGS = ['@shared-server', '@shared-exercise-server', '@shared-auth-server'];
const SERVER_PER_SCENARIO_TAGS = ['@server-per-scenario', '@own-server'];
const SERVER_TAGS = [...SHARED_SERVER_TAGS, ...SERVER_PER_SCENARIO_TAGS];

const feature = featureFile();
const has = (tags: string[]) => feature.tags.some((tag) => tags.includes(tag));

if (feature.syncs && feature.tags.filter((tag) => SERVER_TAGS.includes(tag)).length !== 1) {
	throw new Error(
		`Give a Feature File with @sync Scenarios one of these tags on its Feature line: ${SERVER_TAGS.join(', ')}.`
	);
}

if (has(SERVER_TAGS)) vi.setConfig({ hookTimeout: 60_000 });

if (has(SERVER_PER_SCENARIO_TAGS)) {
	vi.setConfig({ testTimeout: 15_000 });
	BeforeAll(async () => {
		await migratedDataDir();
	});
	Before((world: QuickPickleWorld) => {
		world.info.config.stepTimeout = 10_000;
		return Promise.resolve();
	});
}

Before('@server-per-scenario', async (world: DeviceWorld) => {
	await newServer(world);
});

if (feature.tags.includes('@slow')) {
	vi.setConfig({ testTimeout: 60_000 });
	Before((world: QuickPickleWorld) => {
		world.info.config.stepTimeout = 30_000;
		return Promise.resolve();
	});
}
