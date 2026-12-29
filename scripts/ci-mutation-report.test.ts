import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { report, type MutationJson } from './ci-mutation-report.ts';
import { sandbox, type Sandbox } from './test-sandbox';

const script = resolve(import.meta.dirname, 'ci-mutation-report.ts');
const run = promisify(execFile);
const url = 'https://github.com/the-owner/repo/actions/runs/7';

function mutants(counts: Record<string, number>) {
	return {
		mutants: Object.entries(counts).flatMap(([status, count]) =>
			Array.from({ length: count }, () => ({ status }))
		)
	};
}

function part(number: number, files: MutationJson['files']) {
	return { part: number, files: Object.keys(files).join(','), json: { files } };
}

describe('report', () => {
	it('scores all parts together', () => {
		const parts = [
			part(1, { 'a.ts': mutants({ Killed: 10 }) }),
			part(2, { 'b.ts': mutants({ Killed: 7, Survived: 3 }) })
		];

		const result = report(parts, 85, url);

		expect(result.summary).toContain('Score: 85.00% (20 mutants, 3 missed)');
		expect(result.fail).toBe(false);
	});

	it('fails when the score is below the break value', () => {
		const result = report([part(1, { 'a.ts': mutants({ Killed: 8, Survived: 2 }) })], 85, url);

		expect(result.fail).toBe(true);
		expect(result.summary).toContain('below the break value of 85%');
		expect(result.issue).toContain('below the break value of 85%');
	});

	it('counts timeouts as caught and no coverage as missed, and ignores other statuses', () => {
		const files = {
			'a.ts': mutants({ Killed: 7, Timeout: 1, Survived: 1, NoCoverage: 1, Ignored: 3 })
		};

		expect(report([part(1, files)], 85, url).summary).toContain(
			'Score: 80.00% (10 mutants, 2 missed)'
		);
	});

	it('scores a file only from its own part, because a report can hold old results of other files', () => {
		const stale = part(2, { 'b.ts': mutants({ Killed: 10 }) });
		stale.json.files['a.ts'] = mutants({ Survived: 30 });

		const result = report([part(1, { 'a.ts': mutants({ Killed: 10 }) }), stale], 85, url);

		expect(result.summary).toContain('Score: 100.00% (20 mutants, 0 missed)');
	});

	it('fails and names the part when a part has no complete report', () => {
		const parts = [part(1, { 'a.ts': mutants({ Killed: 10 }) }), { part: 2, files: 'b.ts' }];

		const result = report(parts, 85, url);

		expect(result.fail).toBe(true);
		expect(result.summary).toContain('No complete report from part: 2.');
		expect(result.issue).toContain('No complete report from part: 2.');
	});

	it('names a mutated file that has no mutants in any part report', () => {
		const files = { 'a.ts': mutants({ Killed: 10 }), 'empty.ts': mutants({}) };
		const parts = [
			{ ...part(1, files), files: 'a.ts,types.ts,empty.ts' },
			{ part: 2, files: 'b.ts' }
		];

		const result = report(parts, 85, url);

		expect(result.summary).toContain('No mutants in: `types.ts`, `empty.ts`\n');
		expect(result.issue).toContain('No mutants in: `types.ts`, `empty.ts`\n');
		expect(report(parts.slice(0, 1), 85, url).fail).toBe(false);
	});

	it('fails when there are no parts', () => {
		const result = report([], 85, url);

		expect(result.fail).toBe(true);
		expect(result.issue).toContain('There is no list of parts.');
	});

	it('lists every file with missed mutants in the summary, and the ten worst in the issue', () => {
		const files = Object.fromEntries(
			Array.from({ length: 11 }, (_, i) => [
				`f${i + 1}.ts`,
				mutants({ Killed: 1, Survived: i + 1 })
			])
		);

		const result = report([part(1, files)], 85, url);

		expect(result.summary).toContain('| `f1.ts` | 1 | 2 |');
		expect(result.issue).not.toContain('`f1.ts`');
		expect(result.issue.match(/`f\d+\.ts`/g)?.slice(0, 2)).toEqual(['`f11.ts`', '`f10.ts`']);
		expect(result.issue).toContain(`(${url})`);
	});
});

describe('ci-mutation-report.ts', () => {
	let box: Sandbox;

	async function reported(plan: string) {
		const env = {
			PATH: process.env.PATH,
			GITHUB_SERVER_URL: 'https://github.com',
			GITHUB_REPOSITORY: 'the-owner/repo',
			GITHUB_RUN_ID: '7',
			GITHUB_STEP_SUMMARY: join(box.dir, 'summary.md')
		};
		const code = await run('node', [script, plan, box.dir, join(box.dir, 'issue.md')], {
			env
		}).then(
			() => 0,
			(error: { code: number }) => error.code
		);
		const [summary, issue] = await Promise.all(
			['summary.md', 'issue.md'].map((name) => readFile(join(box.dir, name), 'utf8'))
		);
		return { code, summary, issue };
	}

	beforeEach(async () => {
		box = await sandbox('fitally-mutation-report-');
		await mkdir(join(box.dir, 'mutation-report-1'));
		await writeFile(
			join(box.dir, 'mutation-report-1/mutation.json'),
			JSON.stringify({ files: { 'a.ts': mutants({ Killed: 9, Survived: 1 }) } })
		);
	});

	afterEach(async () => {
		await box.remove();
	});

	it('writes the summary and the issue text, and passes when every part has a good report', async () => {
		const { code, summary, issue } = await reported('[{"part":1,"files":"a.ts"}]');

		expect(code).toBe(0);
		expect(summary).toContain('Score: 90.00% (10 mutants, 1 missed)');
		expect(issue).toContain(`[Open the run](${url})`);
	});

	it('fails when the report of a part is missing', async () => {
		const plan = '[{"part":1,"files":"a.ts"},{"part":2,"files":"b.ts"}]';

		const { code, issue } = await reported(plan);

		expect(code).toBe(1);
		expect(issue).toContain('No complete report from part: 2.');
	});

	it('fails with an issue text when the plan is empty', async () => {
		const { code, issue } = await reported('');

		expect(code).toBe(1);
		expect(issue).toContain('There is no list of parts.');
	});
});
