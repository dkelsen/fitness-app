import { Before } from 'quickpickle';

import.meta.glob('/src/**/*.component.steps.ts', { eager: true });

Before(({ info }: { info: { tags: string[] } }) => {
	if (!info.tags.includes('@component')) {
		throw new Error('A <rule>.component.feature holds only @component Scenarios.');
	}
	return Promise.resolve();
});
