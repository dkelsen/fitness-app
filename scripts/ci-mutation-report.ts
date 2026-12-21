import { appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type MutationJson = {
	files: Record<
		string,
		{ mutants: { status: string; mutatorName: string; location: { start: { line: number } } }[] }
	>;
};

export type Report = { fail: boolean; summary: string; annotations: string[] };

const minimum = 10;

export function report(json: MutationJson, breakAt: number, mutated?: string[]): Report {
	let detected = 0;
	let missed = 0;
	const rows: string[] = [];
	const annotations: string[] = [];
	for (const [file, { mutants }] of Object.entries(json.files)) {
		if (mutated && !mutated.includes(file)) continue;
		for (const mutant of mutants) {
			if (mutant.status === 'Killed' || mutant.status === 'Timeout') detected++;
			if (mutant.status !== 'Survived' && mutant.status !== 'NoCoverage') continue;
			missed++;
			const line = mutant.location.start.line;
			rows.push(`| \`${file}:${line}\` | ${mutant.mutatorName} | ${mutant.status} |`);
			const reason = mutant.status === 'NoCoverage' ? ' (no test covers it)' : '';
			annotations.push(
				`::warning file=${file},line=${line}::${mutant.mutatorName} survived${reason}`
			);
		}
	}
	const total = detected + missed;
	const score = total === 0 ? 100 : (detected / total) * 100;
	const fail = total >= minimum && score < breakAt;

	const lines = ['### Mutation testing (changed files)', ''];
	lines.push(`Score: ${score.toFixed(2)}% (${total} mutants)`, '');
	if (total < minimum) {
		lines.push(
			`Fewer than ${minimum} mutants: the score is not reliable, so this check only warns.`,
			''
		);
	} else if (fail) {
		lines.push(`The score is below the break value of ${breakAt}%.`, '');
	}
	if (rows.length === 0) {
		lines.push('Surviving mutants: None');
	} else {
		lines.push('Surviving mutants:', '', '| Where | Mutator | Status |', '| --- | --- | --- |');
		lines.push(...rows);
	}
	return { fail, summary: `${lines.join('\n')}\n`, annotations };
}

function main() {
	const root = resolve(import.meta.dirname, '..');
	const path = process.argv[2] ?? 'reports/mutation/mutation.json';
	const json = JSON.parse(readFileSync(path, 'utf8')) as MutationJson;
	const config = JSON.parse(readFileSync(resolve(root, 'stryker.config.json'), 'utf8')) as {
		thresholds: { break: number };
	};
	const mutated = process.argv[3]?.split(',').filter(Boolean);
	const result = report(json, config.thresholds.break, mutated);
	for (const annotation of result.annotations) console.log(annotation);
	const summaryFile = process.env.GITHUB_STEP_SUMMARY;
	if (summaryFile) appendFileSync(summaryFile, result.summary);
	else console.log(result.summary);
	if (result.fail) process.exit(1);
}

if (import.meta.filename === resolve(process.argv[1] ?? '')) main();
