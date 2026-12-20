import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { compare, type Counts } from './check-comments.ts';

type Suite = { file?: string; specs?: { tests: unknown[] }[]; suites?: Suite[] };
type Report = { suites: Suite[] };

function testsIn(suite: Suite): number {
	const own = (suite.specs ?? []).reduce((sum, spec) => sum + spec.tests.length, 0);
	return (suite.suites ?? []).reduce((sum, inner) => sum + testsIn(inner), own);
}

export function countTests(report: Report): Counts {
	const counts: Counts = {};
	for (const suite of report.suites) {
		const count = testsIn(suite);
		if (suite.file && count > 0) counts[suite.file] = (counts[suite.file] ?? 0) + count;
	}
	return counts;
}

export function problems(budget: Counts, counts: Counts): string[] {
	const { over, under } = compare(budget, counts);
	return [
		...over.map(
			(row) =>
				`${row.file}: ${row.count} end-to-end test(s), the budget allows ${row.baseline}. Put the check at a faster level (docs/adr/0003-test-levels.md), or ask the owner to raise the budget in e2e/budget.json.`
		),
		...under.map(
			(row) =>
				`${row.file}: ${row.count} end-to-end test(s), but the budget still allows ${row.baseline}. Run \`pnpm lint:e2e --prune\` to lower the budget.`
		)
	];
}

function main() {
	const root = resolve(import.meta.dirname, '..');
	const budgetPath = resolve(root, 'e2e/budget.json');
	const listed = execFileSync(
		'pnpm',
		['exec', 'playwright', 'test', '--list', '--reporter=json', '--project=firefox'],
		{ cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
	);
	const counts = countTests(JSON.parse(listed) as Report);
	const budget = JSON.parse(readFileSync(budgetPath, 'utf8')) as Counts;

	if (process.argv.includes('--prune')) {
		const { over } = compare(budget, counts);
		if (over.length === 0) {
			writeFileSync(budgetPath, `${JSON.stringify(counts, null, '\t')}\n`);
			console.log('e2e/budget.json: lowered to the tests that exist.');
			process.exit(0);
		}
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
