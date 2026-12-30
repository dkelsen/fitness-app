import { describe, expect, it } from 'vitest';
import { checkSteps } from './check-steps.ts';

const steps = (...definitions: string[]) =>
	`import { Given, Then, When, defineParameterType } from 'quickpickle';\n${definitions.join('\n')}\n`;

const feature = (...lines: string[]) =>
	['Feature: a', '  Scenario: b', ...lines.map((line) => `    ${line}`), ''].join('\n');

const check = (files: Record<string, string>) =>
	checkSteps(Object.entries(files).map(([path, text]) => ({ path, text })));

const unused = (files: Record<string, string>) =>
	check(files).unused.map(({ path, line, text }) => `${path}:${line} ${text}`);

describe('finding unused step definitions', () => {
	it('passes a definition that a step matches', () => {
		const result = check({
			'src/a.steps.ts': steps("Given('the Owner has {int} sets', () => {});"),
			'src/a.feature': feature('Given the Owner has 3 sets')
		});
		expect(result).toMatchObject({ unused: [], problems: [], definitions: 1, featureFiles: 1 });
	});

	it('names a definition that no step matches', () => {
		expect(
			unused({
				'src/a.steps.ts': steps(
					"Given('a used step', () => {});",
					"Then(\n\t'an unused step',\n\t() => {}\n);"
				),
				'src/a.feature': feature('Given a used step')
			})
		).toEqual(["src/a.steps.ts:3 'an unused step'"]);
	});

	it('does not share a definition with the other project', () => {
		expect(
			unused({
				'src/a.steps.ts': steps("Given('a component step', () => {});"),
				'src/a.component.steps.ts': steps("Given('a domain step', () => {});"),
				'src/a.feature': feature('Given a domain step'),
				'src/a.component.feature': feature('Given a component step')
			})
		).toEqual([
			"src/a.component.steps.ts:2 'a domain step'",
			"src/a.steps.ts:2 'a component step'"
		]);
	});

	it('shares a definition between the folders of one project', () => {
		expect(
			unused({
				'src/one/a.steps.ts': steps("Given('a shared step', () => {});"),
				'src/two/b.feature': feature('Given a shared step')
			})
		).toEqual([]);
	});

	it('matches a step of a Scenario Outline through an Examples row', () => {
		expect(
			unused({
				'src/a.steps.ts': steps(
					"When('the Owner archives', () => {});",
					"When('the Owner restores', () => {});",
					"When('the Owner deletes', () => {});"
				),
				'src/a.feature': [
					'Feature: a',
					'  Scenario Outline: b',
					'    When the Owner <command>',
					'    Examples:',
					'      | command  |',
					'      | archives |',
					'      | restores |',
					''
				].join('\n')
			})
		).toEqual(["src/a.steps.ts:4 'the Owner deletes'"]);
	});

	it('matches Background and Rule steps', () => {
		expect(
			unused({
				'src/a.steps.ts': steps(
					"Given('a background step', () => {});",
					"Given('a rule background step', () => {});",
					"Then('a rule step', () => {});"
				),
				'src/a.feature': [
					'Feature: a',
					'  Background:',
					'    Given a background step',
					'  Rule: r',
					'    Background:',
					'      Given a rule background step',
					'    Scenario: s',
					'      Then a rule step',
					''
				].join('\n')
			})
		).toEqual([]);
	});

	it('matches a regular expression pattern', () => {
		expect(
			unused({
				'src/a.steps.ts': steps(
					'When(/^the Owner presses (ArrowUp|ArrowDown)$/, () => {});',
					'When(/^the Owner holds (\\d+)$/, () => {});'
				),
				'src/a.feature': feature('When the Owner presses ArrowUp')
			})
		).toEqual(['src/a.steps.ts:3 /^the Owner holds (\\d+)$/']);
	});

	it('knows a parameter type that another file of the project defines, and {should}', () => {
		const result = check({
			'src/a.steps.ts': steps("defineParameterType({ name: 'device', regexp: /phone|laptop/ });"),
			'src/b.steps.ts': steps("Then('the {device} {should} sync', () => {});"),
			'src/a.feature': feature('Then the phone should not sync')
		});
		expect(result).toMatchObject({ unused: [], problems: [] });
	});

	it('reads an aliased import and a template string', () => {
		expect(
			unused({
				'src/a.steps.ts':
					"import { Given as Suppose } from 'quickpickle';\nSuppose(`an unused step`, () => {});\n",
				'src/a.feature': feature('Given another step')
			})
		).toEqual(['src/a.steps.ts:2 `an unused step`']);
	});
});

describe('definitions that cannot be read', () => {
	it.each([
		['a variable', 'Given(pattern, () => {});'],
		['a template string with a value', 'Given(`the ${pattern}`, () => {});'],
		['a joined string', "Given('the ' + pattern, () => {});"],
		['a function passed on', 'const define = Given;'],
		['an unknown parameter type', "Given('the {nothing}', () => {});"],
		['a computed parameter type', "defineParameterType({ name: 'x', regexp: pattern });"]
	])('reports %s with its file and line', (_name, source) => {
		const { problems } = check({ 'src/a.steps.ts': steps(source) });
		expect(problems.map(({ path, line }) => `${path}:${line}`)).toEqual(['src/a.steps.ts:2']);
	});

	it('reports a definition outside a *.steps.ts file', () => {
		const { problems } = check({ 'src/helper.ts': steps("Given('a step', () => {});") });
		expect(problems).toMatchObject([{ path: 'src/helper.ts', line: 2 }]);
	});

	it.each([
		["import * as pickle from 'quickpickle';"],
		["import { withStepStyle } from 'quickpickle';"],
		["export { Given } from 'quickpickle';"]
	])('reports %s', (source) => {
		const { problems } = check({ 'src/a.steps.ts': source });
		expect(problems).toMatchObject([{ path: 'src/a.steps.ts', line: 1 }]);
	});
});

describe('loading quickpickle without an import statement', () => {
	it.each([
		["const { Given } = await import('quickpickle');"],
		["const { Given } = require('quickpickle');"]
	])('reports %s with its file and line', (source) => {
		const { problems } = check({ 'src/a.steps.ts': `\n${source}\n` });
		expect(problems).toMatchObject([{ path: 'src/a.steps.ts', line: 2 }]);
	});
});

describe('Feature Files that cannot be read', () => {
	it('reports a syntax error with its path, and calls no step unused', () => {
		const result = check({
			'src/a.steps.ts': steps("Given('a used step', () => {});"),
			'src/b.steps.ts': steps("Given('a step', () => {});"),
			'src/broken.feature': feature('Given a step', 'nonsense', '| a |', 'Feature: again'),
			'src/good.feature': feature('Given a used step')
		});
		expect(result.problems).toMatchObject([{ path: 'src/broken.feature', line: 4 }]);
		expect(result.unused).toEqual([]);
	});
});
