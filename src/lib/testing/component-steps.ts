import { Before } from 'quickpickle';
import { vi } from 'vitest';
import '#lib/styles/global.css';
import { resetRouter } from './fake-router.svelte.js';

vi.mock('$app/state', () => import('./fake-router.svelte.js'));
vi.mock('$app/navigation', () => import('./fake-router.svelte.js'));

import.meta.glob('/src/**/*.component.steps.ts', { eager: true });

Before(() => resetRouter());

Before('not @component', () => {
	throw new Error('A <rule>.component.feature holds only @component Scenarios.');
});
