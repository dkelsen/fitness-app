import { Before } from 'quickpickle';
import { vi } from 'vitest';

vi.mock('$app/navigation', () => import('./fake-router.svelte.js'));
vi.mock('$app/state', () => import('./fake-router.svelte.js'));

import.meta.glob('/src/**/*.component.steps.ts', { eager: true });

Before('not @component', () => {
	throw new Error('A <rule>.component.feature holds only @component Scenarios.');
});
