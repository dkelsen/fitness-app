const routeFiles = Object.keys(
	import.meta.glob(['/src/routes/**/+page.{svelte,ts,js}', '/src/routes/**/+server.{ts,js}'])
);

export const NOT_FOUND_ROUTE = '/[...missing]';

function routeOf(file: string): string {
	const segments = file
		.replace(/^\/src\/routes/, '')
		.split('/')
		.slice(0, -1)
		.filter((segment) => segment && !/^\(.*\)$/.test(segment));
	return `/${segments.join('/')}`;
}

export function routes(): string[] {
	return [...new Set(routeFiles.map(routeOf))];
}

function matches(route: string[], path: string[]): boolean {
	const [head, ...rest] = route;
	if (head === undefined) return path.length === 0;
	if (/^\[\.\.\..+\]$/.test(head)) {
		return path.some((_, at) => matches(rest, path.slice(at))) || matches(rest, []);
	}
	if (/^\[\[.+\]\]$/.test(head)) {
		return matches(rest, path) || (path.length > 0 && matches(rest, path.slice(1)));
	}
	if (path.length === 0) return false;
	if (/^\[.+\]$/.test(head) || head === path[0]) return matches(rest, path.slice(1));
	return false;
}

const segmentsOf = (path: string) => path.split('/').filter(Boolean);

export function routesServing(path: string): string[] {
	return routes().filter((route) => matches(segmentsOf(route), segmentsOf(path)));
}
