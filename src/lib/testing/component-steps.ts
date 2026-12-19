import { Before } from 'quickpickle';

import.meta.glob('/src/**/*.component.steps.ts', { eager: true });

Before('not @component', () => {
	throw new Error('A <rule>.component.feature holds only @component Scenarios.');
});
