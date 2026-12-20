const routeFiles = Object.keys(
	import.meta.glob(['/src/routes/**/+page.{svelte,ts,js}', '/src/routes/**/+server.{ts,js}'])
);

function pathOf(file: string): string {
	const segments = file
		.replace(/^\/src\/routes/, '')
		.split('/')
		.slice(0, -1)
		.filter((segment) => segment && !/^\(.*\)$/.test(segment));
	return `/${segments.join('/')}`;
}

export function staticRoutes(): string[] {
	return [...new Set(routeFiles.map(pathOf))].filter((path) => !path.includes('['));
}

export function routeServes(path: string): boolean {
	return staticRoutes().includes(path);
}
