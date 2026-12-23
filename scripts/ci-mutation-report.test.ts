import { describe, expect, it } from 'vitest';
import { merge, report, type MutationJson } from './ci-mutation-report.ts';

function mutants(killed: number, survived: number, extra: Record<string, number> = {}) {
	const list: MutationJson['files'][string]['mutants'] = [];
	const add = (status: string, count: number) => {
		for (let i = 0; i < count; i++) {
			list.push({
				status,
				mutatorName: 'ConditionalExpression',
				location: { start: { line: list.length + 1 } }
			});
		}
	};
	add('Killed', killed);
	add('Survived', survived);
	for (const [status, count] of Object.entries(extra)) add(status, count);
	return { files: { 'src/lib/sync/merge.ts': { mutants: list } } };
}

describe('ci-mutation-report.ts', () => {
	it('passes with a warning when there are fewer than 10 mutants, even with a low score', () => {
		const result = report(mutants(4, 5), 85);

		expect(result.fail).toBe(false);
		expect(result.summary).toContain('Score: 44.44% (9 mutants)');
		expect(result.summary).toContain('Fewer than 10 mutants');
	});

	it('fails when there are 10 mutants and the score is below the break value', () => {
		const result = report(mutants(8, 2), 85);

		expect(result.fail).toBe(true);
		expect(result.summary).toContain('Score: 80.00% (10 mutants)');
		expect(result.summary).toContain('below the break value of 85%');
	});

	it('passes when there are 10 mutants and the score reaches the break value', () => {
		const result = report(mutants(9, 1), 85);

		expect(result.fail).toBe(false);
		expect(result.summary).toContain('Score: 90.00% (10 mutants)');
	});

	it('counts timeouts as detected and no coverage as missed, and ignores other statuses', () => {
		const result = report(mutants(7, 1, { Timeout: 1, NoCoverage: 1, CompileError: 3 }), 85);

		expect(result.summary).toContain('Score: 80.00% (10 mutants)');
		expect(result.fail).toBe(true);
	});

	it('lists each surviving mutant and makes an annotation for it', () => {
		const result = report(mutants(9, 1, { NoCoverage: 1 }), 85);

		expect(result.summary).toContain(
			'| `src/lib/sync/merge.ts:10` | ConditionalExpression | Survived |'
		);
		expect(result.summary).toContain(
			'| `src/lib/sync/merge.ts:11` | ConditionalExpression | NoCoverage |'
		);
		expect(result.annotations).toEqual([
			'::warning file=src/lib/sync/merge.ts,line=10::ConditionalExpression survived',
			'::warning file=src/lib/sync/merge.ts,line=11::ConditionalExpression survived (no test covers it)'
		]);
	});

	it('writes None when no mutant survived', () => {
		const result = report(mutants(12, 0), 85);

		expect(result.summary).toContain('Score: 100.00% (12 mutants)');
		expect(result.summary).toContain('Surviving mutants: None');
		expect(result.annotations).toEqual([]);
		expect(result.fail).toBe(false);
	});

	it('scores and lists only the mutated files when it gets their list', () => {
		const json: MutationJson = {
			files: {
				...mutants(9, 1).files,
				'src/lib/exercises/starters.ts': mutants(0, 20).files['src/lib/sync/merge.ts']
			}
		};

		const result = report(json, 85, ['src/lib/sync/merge.ts']);

		expect(result.summary).toContain('Score: 90.00% (10 mutants)');
		expect(result.summary).not.toContain('starters.ts');
		expect(result.annotations).toEqual([
			'::warning file=src/lib/sync/merge.ts,line=10::ConditionalExpression survived'
		]);
		expect(result.fail).toBe(false);
	});

	it('merges the shard reports into one report and scores them together', () => {
		const first = mutants(9, 1);
		const second: MutationJson = {
			files: { 'src/lib/programs/drag.ts': mutants(0, 10).files['src/lib/sync/merge.ts'] }
		};

		const result = report(
			merge([
				{ files: ['src/lib/sync/merge.ts'], json: first },
				{ files: ['src/lib/programs/drag.ts'], json: second }
			]),
			85
		);

		expect(result.summary).toContain('Score: 45.00% (20 mutants)');
		expect(result.fail).toBe(true);
	});

	it('scores each file only from the shard that mutated it', () => {
		const fresh = mutants(9, 1);
		const stale: MutationJson = {
			files: {
				...mutants(0, 30).files,
				'src/lib/programs/drag.ts': mutants(10, 0).files['src/lib/sync/merge.ts']
			}
		};

		const result = report(
			merge([
				{ files: ['src/lib/sync/merge.ts'], json: fresh },
				{ files: ['src/lib/programs/drag.ts'], json: stale }
			]),
			85,
			['src/lib/sync/merge.ts', 'src/lib/programs/drag.ts']
		);

		expect(result.summary).toContain('Score: 95.00% (20 mutants)');
		expect(result.fail).toBe(false);
	});

	it('names a mutated file that has no mutants in any shard report', () => {
		const result = report(merge([{ files: ['src/lib/sync/merge.ts'], json: mutants(12, 0) }]), 85, [
			'src/lib/sync/merge.ts',
			'src/lib/server/db/schema.ts'
		]);

		expect(result.summary).toContain('No mutants in: `src/lib/server/db/schema.ts`');
		expect(result.fail).toBe(false);
	});

	it('scores an empty list of shard reports as no mutants', () => {
		expect(merge([])).toEqual({ files: {} });
	});
});
