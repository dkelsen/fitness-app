import { Before } from 'quickpickle';

import.meta.glob(['/src/**/*.steps.ts', '!/src/**/*.component.steps.ts'], { eager: true });

Before('@component', () => {
	throw new Error('Put @component Scenarios in <rule>.component.feature.');
});
