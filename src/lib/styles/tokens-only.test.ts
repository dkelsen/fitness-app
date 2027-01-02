import { existsSync, readdirSync, readFileSync } from 'node:fs';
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
	return path.endsWith('.css') ? source : styleBlocks(source);
}

function styleBlocks(source: string): string {
	return [...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)]
		.map((block) => block[1])
		.join('\n');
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

const SPACING =
	/(?<=^|[;{}]\s*)(?:(?:row-|column-)?gap|(?:margin|padding)(?:-[a-z-]+)?)\s*:[^;{}]*/g;

function typedSpacing(css: string): string[] {
	return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(SPACING)]
		.map(([declaration]) =>
			declaration
				.replace(/\s+/g, ' ')
				.replace(/\( /g, '(')
				.replace(/ \)/g, ')')
				.replace(/ ?: ?/, ': ')
				.trim()
		)
		.filter((declaration) =>
			[...declaration.matchAll(/(\d*\.?\d+)px/g)].some(([, px]) => Number(px) !== 0)
		);
}

const STYLE_ATTRIBUTE = /\sstyle=(["'])([\s\S]*?)\1/g;
const STYLE_DIRECTIVE = /\sstyle:([a-z-]+)(?:\|important)?=(?:\{\s*)?(["'`])([\s\S]*?)\2/g;

function componentCss(source: string): string {
	return [
		styleBlocks(source),
		...[...source.matchAll(STYLE_ATTRIBUTE)].map(([, , css]) => css),
		...[...source.matchAll(STYLE_DIRECTIVE)].map(([, property, , value]) => `${property}: ${value}`)
	].join(';\n');
}

describe('the spacing check finds typed-in pixels', () => {
	it.each([
		['<style lang="postcss">\n\ta {\n\t\tgap: 13px;\n\t}\n</style>', 'gap: 13px'],
		['<div style="gap: 13px"></div>', 'gap: 13px'],
		["<div style='color: red; margin: 0 13px'></div>", 'margin: 0 13px'],
		['<div style:gap="13px"></div>', 'gap: 13px'],
		["<div style:margin={'13px'}></div>", 'margin: 13px'],
		['<div style:padding-top={"13px"}></div>', 'padding-top: 13px'],
		['<div style:row-gap|important={`13px`}></div>', 'row-gap: 13px']
	])('finds typed-in spacing in %s', (source, declaration) => {
		expect(typedSpacing(componentCss(source))).toEqual([declaration]);
	});

	it.each([
		'gap: 12px',
		'row-gap: 8px',
		'column-gap: 0.5px',
		'margin: -8px 0 0',
		'margin-inline: 4px',
		'padding-block-start: 4px',
		'margin: 0 calc(-1 * var(--page-margin) + 4px)'
	])('finds %s', (declaration) => {
		expect(typedSpacing(`a {\n\t${declaration};\n}`)).toEqual([declaration]);
	});

	it('reads a declaration over several lines, and the last one without a semicolon', () => {
		expect(
			typedSpacing('a {\n\tpadding:\n\t\tcalc(\n\t\t\t8px + var(--safe-top)\n\t\t)\n\t\t0;gap:4px}')
		).toEqual(['padding: calc(8px + var(--safe-top)) 0', 'gap: 4px']);
	});

	it.each([
		'gap: var(--space-sm)',
		'margin: 0px auto',
		'padding: 10.0rem',
		'scroll-padding: 8px',
		'scroll-margin-block: 8px',
		'--page-margin: 24px',
		'width: 12px',
		'/* gap: 12px; */'
	])('passes %s', (declaration) => {
		expect(typedSpacing(`a {\n\t${declaration};\n}`)).toEqual([]);
	});
});

const BASELINE = 'src/lib/styles/spacing-baseline.json';

const baseline = JSON.parse(readFileSync(BASELINE, 'utf8')) as Record<
	string,
	Record<string, number>
>;

const exceptions: { file: string; declaration: string; reason: string }[] = [];

function spacingCss(file: string): string {
	const source = readFileSync(file, 'utf8');
	return file.endsWith('.css') ? source : componentCss(source);
}

const USE_INSTEAD =
	'Use a spacing variable: --space-xs (8px), --space-sm (12px), --space-md (20px), ' +
	'--space-lg (28px), --page-margin (24px, page sides) or --card-gap (12px, between cards). ' +
	`Add nothing to ${BASELINE}: it only gets shorter.`;

function spacingProblems(file: string): string[] {
	const found = existsSync(file) ? typedSpacing(spacingCss(file)) : [];
	const excepted = exceptions.filter((entry) => entry.file === file);
	const declarations = new Set([
		...found,
		...Object.keys(baseline[file] ?? {}),
		...excepted.map((entry) => entry.declaration)
	]);
	return [...declarations].flatMap((declaration) => {
		const count = found.filter((other) => other === declaration).length;
		const accepted =
			(baseline[file]?.[declaration] ?? 0) +
			excepted.filter((entry) => entry.declaration === declaration).length;
		const where = `${file} "${declaration}": ${count} in the code, ${accepted} accepted.`;
		if (count > accepted) return [`${where} ${USE_INSTEAD}`];
		if (count < accepted) {
			return [`${where} Delete the stale entry or lower its count in ${BASELINE} or exceptions.`];
		}
		return [];
	});
}

describe('styles type in no new spacing, and the baseline only gets shorter', () => {
	const checked = new Set([
		...stylesheets('src'),
		...Object.keys(baseline),
		...exceptions.map((entry) => entry.file)
	]);

	it.each([...checked])('%s uses spacing variables', (file) => {
		const problems = spacingProblems(file);
		expect(problems, problems.join('\n')).toEqual([]);
	});

	it('has a baseline total no higher than when the check started', () => {
		const total = Object.values(baseline)
			.flatMap((declarations) => Object.values(declarations))
			.reduce((sum, count) => sum + count, 0);
		expect(
			total,
			`${BASELINE} grew. Use a spacing variable, or add an entry to exceptions with a written reason.`
		).toBeLessThanOrEqual(184);
	});

	it('has a written reason for each exception', () => {
		expect(exceptions.filter((entry) => !entry.reason.trim())).toEqual([]);
	});
});

function designSpacing(): [string, string][] {
	const front = readFileSync('DESIGN.md', 'utf8').split(/^---$/m)[1];
	const block = front.split(/^spacing:$/m)[1].split(/^\S/m)[0];
	return [...block.matchAll(/^ {2}([\w-]+): (.+)$/gm)].map(([, name, value]) => [
		name,
		value.trim()
	]);
}

describe('the spacing variables are the DESIGN.md spacing steps', () => {
	const steps = designSpacing().filter(([name]) => name !== 'page');

	it('finds the steps in DESIGN.md', () => {
		expect(steps.map(([name]) => name)).toEqual(['xs', 'sm', 'md', 'lg']);
	});

	it.each(steps)('--space-%s is %s', (name, value) => {
		expect(cssToken(`--space-${name}`)).toBe(value);
	});

	it('--page-margin is the page step', () => {
		const global = readFileSync('src/lib/styles/global.css', 'utf8');
		expect(/--page-margin: (.+);/.exec(global)?.[1]).toBe(Object.fromEntries(designSpacing()).page);
	});

	it('--card-gap is the sm step', () => {
		expect(cssToken('--card-gap')).toBe(Object.fromEntries(designSpacing()).sm);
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
