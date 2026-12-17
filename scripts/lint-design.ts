// Runs Google's DESIGN.md linter (`pnpm lint:design`). The linter exits 0 on
// warnings, so this script reads its JSON summary and exits 1 on any error or
// warning. It prints only the errors and warnings.
import { execFileSync } from 'node:child_process';

type Finding = { severity: string; path?: string; message: string; rule: string };
type Report = { findings: Finding[]; summary: { errors: number; warnings: number } };

const file = process.argv[2] ?? 'DESIGN.md';

let output: string;
try {
	output = execFileSync('pnpm', ['exec', 'design.md', 'lint', file], { encoding: 'utf8' });
} catch (caught) {
	const error = caught as Error & { stdout?: string };
	output = error.stdout ?? '';
	if (!output) {
		console.error(`design.md lint failed to run: ${error.message}`);
		process.exit(1);
	}
}

const { findings, summary } = JSON.parse(output) as Report;
const problems = findings.filter((f) => f.severity === 'error' || f.severity === 'warning');

if (summary.errors > 0 || summary.warnings > 0) {
	console.error(
		`${file}: ${summary.errors} error(s), ${summary.warnings} warning(s) from design.md lint`
	);
	for (const f of problems) {
		console.error(`- ${f.severity}${f.path ? ` at ${f.path}` : ''}: ${f.message} (${f.rule})`);
	}
	process.exit(1);
}

console.log(`${file}: design.md lint passed, 0 errors, 0 warnings`);
