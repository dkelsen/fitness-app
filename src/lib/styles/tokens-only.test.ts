import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const BRAND_MARK = 'src/lib/components/GoogleG.svelte';
const WAITS_FOR_SHEET_DRAG_121 = 'src/lib/components/Sheet.svelte';

function stylesheets(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return stylesheets(path);
		return /\.(svelte|css)$/.test(entry.name) && !path.endsWith('tokens.css') ? [path] : [];
	});
}

function styleOf(path: string): string {
	const source = readFileSync(path, 'utf8');
	if (path.endsWith('.css')) return source;
	return [...source.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((block) => block[1]).join('\n');
}

const files = stylesheets('src').filter(
	(path) => path !== BRAND_MARK && path !== WAITS_FOR_SHEET_DRAG_121
);

describe('styles use the DESIGN.md tokens', () => {
	it.each(files)('%s hard-codes no colour', (path) => {
		expect(styleOf(path).match(/#[0-9a-f]{3,8}\b/gi) ?? []).toEqual([]);
	});

	it.each(files)('%s times every transition and animation with a motion token', (path) => {
		const timed = styleOf(path)
			.split('\n')
			.filter((line) => /^\s*(transition|animation)(-duration)?\s*:/.test(line))
			.filter((line) => /\b\d+(\.\d+)?m?s\b/.test(line.replace(/\b0m?s\b/g, '')));
		expect(timed).toEqual([]);
	});
});
