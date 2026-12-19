import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type Counts = Record<string, number>;
export type Difference = { file: string; baseline: number; count: number };

const hashFile = /(\.sh|\.ya?ml|(^|\/|\.)Dockerfile)$/;
const hashDirective = /^\s*#\s*(shellcheck\s|syntax=)/;
const notChecked = /^(\.agents|\.claude|docs|drizzle|node_modules)\/|(^|\/)pnpm-[^/]*\.yaml$/;
const blockComment = /\/\*[\s\S]*?\*\//g;

export function checks(file: string): boolean {
	if (notChecked.test(file)) return false;
	return hashFile.test(file) || file.endsWith('.css') || file.endsWith('.svelte');
}

function styleBlocks(text: string): string {
	return [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
}

export function countComments(file: string, text: string): number {
	if (hashFile.test(file)) {
		return text
			.split('\n')
			.filter((line) => /^\s*#/.test(line) && !line.startsWith('#!') && !hashDirective.test(line))
			.length;
	}
	const css = file.endsWith('.svelte') ? styleBlocks(text) : text;
	return css.match(blockComment)?.length ?? 0;
}

export function compare(
	baseline: Counts,
	counts: Counts
): { over: Difference[]; under: Difference[] } {
	const files = [...new Set([...Object.keys(baseline), ...Object.keys(counts)])].sort();
	const rows = files.map((file) => ({
		file,
		baseline: baseline[file] ?? 0,
		count: counts[file] ?? 0
	}));
	return {
		over: rows.filter((row) => row.count > row.baseline),
		under: rows.filter((row) => row.count < row.baseline)
	};
}

function main() {
	const root = resolve(import.meta.dirname, '..');
	const baselinePath = resolve(root, 'comments-baseline.json');
	const prune = process.argv.includes('--prune');

	const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
		.split('\n')
		.filter((file) => file && checks(file));
	const counts: Counts = {};
	for (const file of files) {
		const count = countComments(file, readFileSync(resolve(root, file), 'utf8'));
		if (count > 0) counts[file] = count;
	}

	const baseline = JSON.parse(readFileSync(baselinePath, 'utf8')) as Counts;
	const { over, under } = compare(baseline, counts);

	for (const row of over) {
		console.error(
			`${row.file}: ${row.count} comment(s), the baseline allows ${row.baseline}. Comments are banned: make the code say it, or move a decision to docs/adr/.`
		);
	}

	if (prune && over.length === 0) {
		const next: Counts = {};
		for (const [file, count] of Object.entries(baseline)) {
			const now = counts[file] ?? 0;
			if (now > 0) next[file] = Math.min(count, now);
		}
		writeFileSync(baselinePath, `${JSON.stringify(next, null, '\t')}\n`);
		console.log(`comments-baseline.json: pruned ${under.length} file(s).`);
		process.exit(0);
	}

	for (const row of under) {
		console.error(
			`${row.file}: ${row.count} comment(s), but the baseline still allows ${row.baseline}. Run \`pnpm lint:comments --prune\` to lower the baseline.`
		);
	}

	if (over.length > 0 || under.length > 0) process.exit(1);
	const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
	console.log(
		`Comment ratchet passed: ${total} comment(s) left in ${Object.keys(counts).length} file(s).`
	);
}

if (import.meta.filename === resolve(process.argv[1] ?? '')) main();
