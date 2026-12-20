import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { compare, type Counts, type Difference } from './check-comments.ts';

type Suite = {
	file?: string;
	title?: string;
	specs?: { title: string; tests: unknown[] }[];
	suites?: Suite[];
};
type Report = { suites: Suite[]; errors?: { message?: string }[] };

function titlesIn(suite: Suite, path: string[], into: Set<string>) {
	for (const spec of suite.specs ?? []) {
		if (spec.tests.length > 0) into.add(JSON.stringify([...path, spec.title]));
	}
	for (const inner of suite.suites ?? []) titlesIn(inner, [...path, inner.title ?? ''], into);
}

export function countTests(report: Report): Counts {
	const errors = (report.errors ?? []).map((error) => error.message ?? JSON.stringify(error));
	if (errors.length > 0) {
		throw new Error(`Playwright could not list the end-to-end tests: ${errors.join('\n')}`);
	}
	const titles = new Map<string, Set<string>>();
	for (const suite of report.suites) {
		if (!suite.file) continue;
		const set = titles.get(suite.file) ?? new Set<string>();
		titlesIn(suite, [], set);
		titles.set(suite.file, set);
	}
	const counts: Counts = {};
	for (const [file, set] of titles) if (set.size > 0) counts[file] = set.size;
	return counts;
}

const overBudget = (row: Difference) =>
	`${row.file}: ${row.count} end-to-end test(s), the budget allows ${row.baseline}. Put the check at a faster level (docs/adr/0003-test-levels.md), or ask the owner to raise the budget in e2e/budget.json.`;

const underBudget = (row: Difference) =>
	`${row.file}: ${row.count} end-to-end test(s), but the budget still allows ${row.baseline}. Run \`pnpm lint:e2e --prune\` to lower the budget.`;

export function problems(budget: Counts, counts: Counts): string[] {
	const { over, under } = compare(budget, counts);
	return [...over.map(overBudget), ...under.map(underBudget)];
}

export function prune(budget: Counts, counts: Counts): { next?: Counts; problems: string[] } {
	const { over } = compare(budget, counts);
	if (over.length > 0) {
		return { problems: ['Not pruned: some files are over budget.', ...over.map(overBudget)] };
	}
	const next: Counts = {};
	for (const file of Object.keys(counts).sort()) next[file] = counts[file];
	return { next, problems: [] };
}

function listTests(root: string): Report {
	try {
		const listed = execFileSync(
			'pnpm',
			['exec', 'playwright', 'test', '--list', '--reporter=json'],
			{
				cwd: root,
				encoding: 'utf8',
				maxBuffer: 64 * 1024 * 1024,
				stdio: ['ignore', 'pipe', 'pipe']
			}
		);
		return JSON.parse(listed) as Report;
	} catch (error) {
		const detail = (error as { stderr?: string }).stderr || (error as Error).message;
		throw new Error(`Playwright could not list the end-to-end tests: ${detail}`, { cause: error });
	}
}

function main() {
	const root = resolve(import.meta.dirname, '..');
	const budgetPath = resolve(root, 'e2e/budget.json');
	let counts: Counts;
	try {
		counts = countTests(listTests(root));
	} catch (error) {
		console.error((error as Error).message);
		process.exit(1);
	}
	const budget = JSON.parse(readFileSync(budgetPath, 'utf8')) as Counts;

	if (process.argv.includes('--prune')) {
		const result = prune(budget, counts);
		for (const problem of result.problems) console.error(problem);
		if (!result.next) process.exit(1);
		writeFileSync(budgetPath, `${JSON.stringify(result.next, null, '\t')}\n`);
		console.log('e2e/budget.json: lowered to the tests that exist.');
		process.exit(0);
	}

	const found = problems(budget, counts);
	for (const problem of found) console.error(problem);
	if (found.length > 0) process.exit(1);
	const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
	console.log(
		`E2E budget passed: ${total} end-to-end test(s) in ${Object.keys(counts).length} file(s).`
	);
}

if (import.meta.filename === resolve(process.argv[1] ?? '')) main();
