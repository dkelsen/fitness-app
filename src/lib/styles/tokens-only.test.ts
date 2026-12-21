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

function designMotion(): Record<string, { duration: string; timingFunction: string }> {
	const front = readFileSync('DESIGN.md', 'utf8').split(/^---$/m)[1];
	const block = front.split(/^motion:$/m)[1].split(/^\S/m)[0];
	return Object.fromEntries(
		[...block.matchAll(/^ {2}([\w-]+):\n((?: {4}.*\n)+)/gm)].map(([, name, body]) => [
			name,
			{
				duration: /duration: (.+)/.exec(body)![1].trim(),
				timingFunction: /timingFunction: (.+)/.exec(body)![1].trim()
			}
		])
	);
}

function cssToken(name: string): string {
	const tokens = readFileSync('src/lib/styles/tokens.css', 'utf8');
	const value = new RegExp(`^\\s*${name}:\\s*(.+);$`, 'm').exec(tokens)?.[1].trim();
	const alias = value && /^var\((--[\w-]+)\)$/.exec(value);
	return alias ? cssToken(alias[1]) : (value ?? `${name} is missing`);
}

describe('tokens.css has each DESIGN.md enter motion', () => {
	const enters = Object.entries(designMotion()).filter(([name]) => name.endsWith('-enter'));

	it('finds the enter motions in DESIGN.md', () => {
		expect(enters.map(([name]) => name).sort()).toEqual([
			'full-screen-enter',
			'search-enter',
			'sheet-enter'
		]);
	});

	it.each(enters)('--motion-%s has the DESIGN.md curve and duration', (name, motion) => {
		expect({
			duration: cssToken(`--motion-${name}-duration`),
			timingFunction: cssToken(`--motion-${name}`)
		}).toEqual(motion);
	});
});
