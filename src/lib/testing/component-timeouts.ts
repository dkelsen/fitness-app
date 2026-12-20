import { Before, type QuickPickleWorld } from 'quickpickle';
import { expect, vi } from 'vitest';

const PAGE_FLOWS = [
	'src/lib/exercises/edit-exercise.component.feature',
	'src/lib/exercises/discard-changes.component.feature',
	'src/lib/exercises/close-matches.component.feature',
	'src/lib/exercises/list-search.component.feature'
];

const testPath = expect.getState().testPath ?? '';

if (PAGE_FLOWS.some((path) => testPath.endsWith(path))) {
	vi.setConfig({ testTimeout: 15_000 });
	Before((world: QuickPickleWorld) => {
		world.info.config.stepTimeout = 10_000;
		return Promise.resolve();
	});
}
