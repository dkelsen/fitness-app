import { expect, it } from 'vitest';
import { NOT_FOUND_ROUTE, routesServing } from './routes.js';

it.each([
	['/settings', ['/settings', NOT_FOUND_ROUTE]],
	['/exercises/arms', ['/exercises/[group=muscleGroup]', '/exercises/[id]', NOT_FOUND_ROUTE]],
	[
		'/exercises/all',
		['/exercises/all', '/exercises/[group=muscleGroup]', '/exercises/[id]', NOT_FOUND_ROUTE]
	],
	['/no/such/page', [NOT_FOUND_ROUTE]]
])('%s is served by %j', (path, served) => {
	expect(routesServing(path).sort()).toEqual([...served].sort());
});
