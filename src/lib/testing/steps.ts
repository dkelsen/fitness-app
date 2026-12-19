import { Before, BeforeAll, type QuickPickleWorld } from 'quickpickle';
import { vi } from 'vitest';
import { authServer } from '../server/auth/auth.steps.js';
import { sharedServer } from './device-world.js';
import { sharedSyncWorld } from './exercise-world.js';
import { featureFile } from './feature-file.js';

import.meta.glob(['/src/**/*.steps.ts', '!/src/**/*.component.steps.ts'], { eager: true });

Before('@component', () => {
	throw new Error('Put @component Scenarios in <rule>.component.feature.');
});

const SHARED_SERVER_OF_FOLDER: Record<string, () => Promise<unknown>> = {
	'src/lib/sync': sharedServer,
	'src/lib/server/sync': sharedServer,
	'src/lib/server/auth': authServer,
	'src/lib/exercises': sharedSyncWorld
};

const SLOW = new Set(['catch-up-in-pages', 'backup-restore', 'sync-in-rounds']);

const feature = featureFile();

if (feature.syncs) {
	vi.setConfig({ hookTimeout: 60_000 });
	BeforeAll(async () => {
		await SHARED_SERVER_OF_FOLDER[feature.folder]?.();
	});
}

if (SLOW.has(feature.name)) {
	vi.setConfig({ testTimeout: 60_000 });
	Before((world: QuickPickleWorld) => {
		world.info.config.stepTimeout = 30_000;
		return Promise.resolve();
	});
}
