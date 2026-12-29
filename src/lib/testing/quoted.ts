export const quoted = (list: string): string[] =>
	[...list.matchAll(/"([^"]*)"/g)].map(([, text]) => text);
