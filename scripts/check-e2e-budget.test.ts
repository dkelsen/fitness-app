import { describe, expect, it } from 'vitest';
import { countTests, problems } from './check-e2e-budget.ts';

const spec = (title: string, projects = 1) => ({
	title,
	tests: Array.from({ length: projects }, () => ({}))
});

describe('counting end-to-end tests per file', () => {
	it('counts the tests in each spec file', () => {
		const report = {
			suites: [
				{ file: 'a.e2e.ts', specs: [spec('one'), spec('two')] },
				{ file: 'b.e2e.ts', specs: [spec('three')] }
			]
		};
		expect(countTests(report)).toEqual({ 'a.e2e.ts': 2, 'b.e2e.ts': 1 });
	});

	it('counts the tests inside describe blocks', () => {
		const report = {
			suites: [
				{
					file: 'a.e2e.ts',
					specs: [spec('top')],
					suites: [
						{ specs: [spec('inner')], suites: [{ specs: [spec('deeper'), spec('deepest')] }] }
					]
				}
			]
		};
		expect(countTests(report)).toEqual({ 'a.e2e.ts': 4 });
	});

	it('counts each test a loop makes', () => {
		const report = {
			suites: [{ file: 'pages.e2e.ts', specs: ['/', '/exercises', '/settings'].map(spec) }]
		};
		expect(countTests(report)).toEqual({ 'pages.e2e.ts': 3 });
	});

	it('counts a test once for each project it runs in', () => {
		const report = { suites: [{ file: 'a.e2e.ts', specs: [spec('one', 2)] }] };
		expect(countTests(report)).toEqual({ 'a.e2e.ts': 2 });
	});

	it('leaves out a spec file with no tests', () => {
		expect(countTests({ suites: [{ file: 'empty.e2e.ts', specs: [] }] })).toEqual({});
	});
});

describe('checking the counts against the budget', () => {
	it('passes when every file has exactly its budget', () => {
		expect(problems({ 'a.e2e.ts': 2 }, { 'a.e2e.ts': 2 })).toEqual([]);
	});

	it('fails a file that has more tests than its budget', () => {
		expect(problems({ 'a.e2e.ts': 2 }, { 'a.e2e.ts': 3 })).toEqual([
			'a.e2e.ts: 3 end-to-end test(s), the budget allows 2. Put the check at a faster level (docs/adr/0003-test-levels.md), or ask the owner to raise the budget in e2e/budget.json.'
		]);
	});

	it('fails a new spec file that is not in the budget', () => {
		expect(problems({}, { 'new.e2e.ts': 1 })).toEqual([
			'new.e2e.ts: 1 end-to-end test(s), the budget allows 0. Put the check at a faster level (docs/adr/0003-test-levels.md), or ask the owner to raise the budget in e2e/budget.json.'
		]);
	});

	it('fails a file with fewer tests than its budget, so the budget goes down', () => {
		expect(problems({ 'a.e2e.ts': 3, 'gone.e2e.ts': 1 }, { 'a.e2e.ts': 1 })).toEqual([
			'a.e2e.ts: 1 end-to-end test(s), but the budget still allows 3. Run `pnpm lint:e2e --prune` to lower the budget.',
			'gone.e2e.ts: 0 end-to-end test(s), but the budget still allows 1. Run `pnpm lint:e2e --prune` to lower the budget.'
		]);
	});
});
