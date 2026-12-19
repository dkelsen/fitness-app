import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { unusedSteps } from './unused-steps.js';

const feature = `Feature: Adding

  Background:
    Given an empty calculator

  Scenario: Two small numbers
    Given the numbers 1 and 2
    When the phone adds them
    Then the sum is 3
    And the sum is shown as "3"

  Scenario Outline: Adding zero
    Given the number <n>
    When 0 is added
    Then the total reads <n>

    Examples:
      | n |
      | 7 |
`;

const steps = `import { Given, Then, When, defineParameterType } from 'quickpickle';

defineParameterType({ name: 'device', regexp: /phone|laptop/ });

Given('an empty calculator', () => {});
Given('the numbers {int} and {int}', () => {});
Given('the number {int}', () => {});
When('the {device} adds them', () => {});
When(/^(\\d+) is added$/, () => {});
Then('the sum is {int}', () => {});
Then('the sum is shown as {string}', () => {});
Then('the total reads {int}', () => {});
`;

const check = (stepsText: string, featureText = feature) =>
	unusedSteps([{ path: 'adding.steps.ts', text: stepsText }], [featureText]);

describe('unusedSteps', () => {
	it('finds no unused step when every step matches a feature step', () => {
		expect(check(steps)).toEqual([]);
	});

	it('reports a step that matches no feature step', () => {
		const unused = `${steps}Then('the sum is negative', () => {});\n`;

		expect(check(unused)).toEqual(["adding.steps.ts: Then('the sum is negative')"]);
	});

	it('reports a step whose only match was an Examples row that is gone', () => {
		const noRows = feature.replace('      | 7 |\n', '');

		expect(check(steps, noRows)).toEqual(
			expect.arrayContaining(["adding.steps.ts: Given('the number {int}')"])
		);
	});

	it('reports a regular expression step that matches nothing', () => {
		const unused = `${steps}When(/^it is (halved|doubled)$/, () => {});\n`;

		expect(check(unused)).toEqual(['adding.steps.ts: When(/^it is (halved|doubled)$/)']);
	});

	it('reports a custom parameter type value that no feature step uses', () => {
		expect(check(steps, feature.replace('the phone adds', 'the tablet adds'))).toEqual([
			"adding.steps.ts: When('the {device} adds them')"
		]);
	});

	it('refuses a step pattern that is not a literal', () => {
		expect(() => check(`${steps}const text = 'x';\nGiven(text, () => {});\n`)).toThrow(
			'adding.steps.ts: write the step pattern as a string or a regular expression literal'
		);
	});
});

describe('the step definitions in src', () => {
	const root = resolve(import.meta.dirname, '..');
	const read = (pattern: string, exclude?: string) =>
		globSync(pattern, { cwd: root, exclude: exclude ? [exclude] : [] }).map((path) => ({
			path,
			text: readFileSync(resolve(root, path), 'utf8')
		}));

	it('in the features project all match a step in a feature file of that project', () => {
		expect(
			unusedSteps(
				read('src/**/*.steps.ts', 'src/**/*.component.steps.ts'),
				read('src/**/*.feature', 'src/**/*.component.feature').map(({ text }) => text)
			)
		).toEqual([]);
	});

	it('in the component project all match a step in a component feature file', () => {
		expect(
			unusedSteps(
				read('src/**/*.component.steps.ts'),
				read('src/**/*.component.feature').map(({ text }) => text)
			)
		).toEqual([]);
	});
});
