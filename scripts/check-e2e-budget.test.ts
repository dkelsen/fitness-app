import { describe, expect, it } from 'vitest';
import { countTests, problems, prune } from './check-e2e-budget.ts';

const spec = (title: string, projects = ['firefox']) => ({
	title,
	tests: projects.map((projectName) => ({ projectName }))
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
			suites: [
				{ file: 'pages.e2e.ts', specs: ['/', '/exercises', '/settings'].map((path) => spec(path)) }
			]
		};
		expect(countTests(report)).toEqual({ 'pages.e2e.ts': 3 });
	});

	it('counts a test once when it runs in two projects', () => {
		const report = {
			suites: [{ file: 'a.e2e.ts', specs: [spec('one', ['chromium', 'firefox'])] }]
		};
		expect(countTests(report)).toEqual({ 'a.e2e.ts': 1 });
	});

	it('counts a test that only one project runs', () => {
		const report = {
			suites: [
				{
					file: 'a.e2e.ts',
					specs: [spec('everywhere', ['chromium', 'firefox']), spec('weekly', ['chromium'])]
				}
			]
		};
		expect(countTests(report)).toEqual({ 'a.e2e.ts': 2 });
	});

	it('counts a test once when two projects list it in separate suites', () => {
		const report = {
			suites: [
				{ file: 'a.e2e.ts', specs: [spec('one', ['chromium'])] },
				{ file: 'a.e2e.ts', specs: [spec('one', ['firefox']), spec('two', ['firefox'])] }
			]
		};
		expect(countTests(report)).toEqual({ 'a.e2e.ts': 2 });
	});

	it('keeps tests with the same title in different describe blocks apart', () => {
		const report = {
			suites: [
				{
					file: 'a.e2e.ts',
					suites: [
						{ title: 'signed in', specs: [spec('opens')] },
						{ title: 'signed out', specs: [spec('opens')] }
					]
				}
			]
		};
		expect(countTests(report)).toEqual({ 'a.e2e.ts': 2 });
	});

	it('fails with a clear message when Playwright reports errors', () => {
		expect(() =>
			countTests({ suites: [], errors: [{ message: 'SyntaxError in a.e2e.ts' }] })
		).toThrow('Playwright could not list the end-to-end tests: SyntaxError in a.e2e.ts');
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

describe('pruning the budget', () => {
	it('lowers the budget to the counts, with the files in sorted order', () => {
		const result = prune({ 'b.e2e.ts': 3, 'a.e2e.ts': 2 }, { 'b.e2e.ts': 1, 'a.e2e.ts': 2 });
		expect(result).toEqual({ next: { 'a.e2e.ts': 2, 'b.e2e.ts': 1 }, problems: [] });
		expect(Object.keys(result.next ?? {})).toEqual(['a.e2e.ts', 'b.e2e.ts']);
	});

	it('writes nothing and says why when a file is over budget', () => {
		expect(prune({ 'a.e2e.ts': 1 }, { 'a.e2e.ts': 2 })).toEqual({
			problems: [
				'Not pruned: some files are over budget.',
				'a.e2e.ts: 2 end-to-end test(s), the budget allows 1. Put the check at a faster level (docs/adr/0003-test-levels.md), or ask the owner to raise the budget in e2e/budget.json.'
			]
		});
	});
});
