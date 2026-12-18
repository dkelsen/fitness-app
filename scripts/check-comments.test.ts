import { describe, expect, it } from 'vitest';
import { checks, compare, countComments } from './check-comments.ts';

describe('which files the comment ratchet reads', () => {
	it.each([
		'scripts/backup.sh',
		'scripts/lib/names.sh',
		'.github/workflows/ci.yml',
		'Dockerfile',
		'backup.Dockerfile',
		'src/lib/styles/tokens.css',
		'src/lib/components/Sheet.svelte'
	])('reads %s', (file) => {
		expect(checks(file)).toBe(true);
	});

	it.each([
		'src/lib/sync/sync.ts',
		'eslint.config.js',
		'pnpm-lock.yaml',
		'.agents/skills/tdd/agents/openai.yaml',
		'drizzle/0000_init.sql',
		'README.md'
	])('leaves %s to ESLint or to no check', (file) => {
		expect(checks(file)).toBe(false);
	});
});

describe('counting comments', () => {
	it('counts each full-line # comment in a shell script', () => {
		const text = '#!/usr/bin/env bash\n# one\nset -e\n  # two\necho "# not a comment"\n';
		expect(countComments('scripts/a.sh', text)).toBe(2);
	});

	it('does not count shellcheck directives', () => {
		const text = '# shellcheck disable=SC2034\n# shellcheck source=lib/names.sh\nx=1\n';
		expect(countComments('scripts/a.sh', text)).toBe(0);
	});

	it('counts # comments in YAML', () => {
		const text = 'on: push\n# why\njobs:\n  a:\n    # how\n    runs-on: x\n';
		expect(countComments('.github/workflows/a.yml', text)).toBe(2);
	});

	it('counts # comments in a Dockerfile but not the syntax directive', () => {
		const text = '# syntax=docker/dockerfile:1\n# base image\nFROM node:24\n';
		expect(countComments('Dockerfile', text)).toBe(1);
	});

	it('counts each /* */ block in CSS, even over many lines', () => {
		const text = '/* a */\n:root {\n\t/* b\n\t   c */\n\t--x: 1;\n}\n';
		expect(countComments('src/lib/styles/a.css', text)).toBe(2);
	});

	it('counts /* */ only inside the style block of a Svelte file', () => {
		const text =
			'<script>\n\tconst a = 1; /* ESLint sees this */\n</script>\n\n<p>/* text */</p>\n\n<style>\n\t/* one */\n\tp { color: red; }\n</style>\n';
		expect(countComments('src/A.svelte', text)).toBe(1);
	});

	it('counts nothing in a Svelte file with no style block', () => {
		expect(countComments('src/A.svelte', '<script>\n\t/* x */\n</script>\n')).toBe(0);
	});
});

describe('comparing with the baseline', () => {
	it('passes when every file has as many comments as its baseline', () => {
		expect(compare({ 'a.sh': 2 }, { 'a.sh': 2 })).toEqual({ over: [], under: [] });
	});

	it('fails a file that has more comments than its baseline', () => {
		expect(compare({ 'a.sh': 2 }, { 'a.sh': 3 }).over).toEqual([
			{ file: 'a.sh', baseline: 2, count: 3 }
		]);
	});

	it('fails a new file that has any comment', () => {
		expect(compare({}, { 'b.css': 1 }).over).toEqual([{ file: 'b.css', baseline: 0, count: 1 }]);
	});

	it('reports a file with fewer comments than its baseline, so the baseline goes down', () => {
		expect(compare({ 'a.sh': 2 }, { 'a.sh': 1 }).under).toEqual([
			{ file: 'a.sh', baseline: 2, count: 1 }
		]);
	});

	it('reports a baseline entry for a file that no longer exists or has no comments', () => {
		expect(compare({ 'gone.sh': 1 }, {}).under).toEqual([
			{ file: 'gone.sh', baseline: 1, count: 0 }
		]);
	});
});
