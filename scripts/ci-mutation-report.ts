import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Part } from './ci-mutation-plan.ts';

export type MutationJson = { files: Record<string, { mutants: { status: string }[] }> };

export type PartResult = Part & { json?: MutationJson };

export type Report = { fail: boolean; summary: string; issue: string };

const topFiles = 10;

export function report(parts: PartResult[], breakAt: number, runUrl: string): Report {
	let detected = 0;
	let missed = 0;
	const empty: string[] = [];
	const rows: { file: string; missed: number; total: number }[] = [];
	for (const { files, json } of parts) {
		for (const file of files.split(',')) {
			const statuses = json?.files[file]?.mutants.map(({ status }) => status) ?? [];
			if (json && statuses.length === 0) empty.push(`\`${file}\``);
			const caught = statuses.filter((s) => s === 'Killed' || s === 'Timeout').length;
			const lost = statuses.filter((s) => s === 'Survived' || s === 'NoCoverage').length;
			detected += caught;
			missed += lost;
			if (lost > 0) rows.push({ file, missed: lost, total: caught + lost });
		}
	}
	rows.sort((a, b) => b.missed - a.missed || a.file.localeCompare(b.file));

	const total = detected + missed;
	const score = total === 0 ? 0 : (detected / total) * 100;
	const incomplete = parts.filter(({ json }) => !json);
	const result = [`Score: ${score.toFixed(2)}% (${total} mutants, ${missed} missed)`, ''];
	if (score < breakAt) result.push(`The score is below the break value of ${breakAt}%.`, '');
	if (parts.length === 0) result.push('There is no list of parts.', '');
	if (incomplete.length > 0) {
		const names = incomplete.map(({ part }) => part).join(', ');
		result.push(`No complete report from part: ${names}. The score leaves out their files.`, '');
	}
	if (empty.length > 0) result.push(`No mutants in: ${empty.join(', ')}`, '');

	const table = (list: typeof rows) =>
		list.length === 0
			? []
			: [
					'| File | Missed | Mutants |',
					'| --- | --- | --- |',
					...list.map((row) => `| \`${row.file}\` | ${row.missed} | ${row.total} |`),
					''
				];
	return {
		fail: score < breakAt || incomplete.length > 0,
		summary: ['### Mutation testing', '', ...result, ...table(rows)].join('\n'),
		issue: [
			...result,
			...(rows.length > 0 ? ['Files with the most missed mutants:', ''] : []),
			...table(rows.slice(0, topFiles)),
			`[Open the run](${runUrl}) for the full list and the reports.`,
			''
		].join('\n')
	};
}

function read(path: string): MutationJson | undefined {
	try {
		return JSON.parse(readFileSync(path, 'utf8')) as MutationJson;
	} catch (error) {
		console.log(`Cannot read ${path}: ${String(error)}`);
		return undefined;
	}
}

function main() {
	const [plan, reports, issueFile] = process.argv.slice(2);
	if (!reports || !issueFile) throw new Error('Give the plan, the reports and the issue file.');
	const root = resolve(import.meta.dirname, '..');
	const config = JSON.parse(readFileSync(resolve(root, 'stryker.config.json'), 'utf8')) as {
		thresholds: { break: number };
	};
	const parts = (JSON.parse(plan || '[]') as Part[]).map((part) => ({
		...part,
		json: read(join(reports, `mutation-report-${part.part}`, 'mutation.json'))
	}));
	const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_STEP_SUMMARY } = process.env;
	const runUrl = `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`;
	const result = report(parts, config.thresholds.break, runUrl);
	writeFileSync(issueFile, result.issue);
	if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, result.summary);
	else console.log(result.summary);
	if (result.fail) process.exit(1);
}

if (import.meta.filename === resolve(process.argv[1] ?? '')) main();
