import {
	ExpressionFactory,
	ParameterType,
	ParameterTypeRegistry,
	type Expression
} from '@cucumber/cucumber-expressions';
import { AstBuilder, GherkinClassicTokenMatcher, Parser, compile } from '@cucumber/gherkin';
import { IdGenerator } from '@cucumber/messages';
import ts from 'typescript';

export interface SourceFile {
	path: string;
	text: string;
}

interface StepDefinition {
	label: string;
	pattern: string | RegExp;
}

const stepKeywords = new Set(['Given', 'When', 'Then']);

function regExpOf(literal: string): RegExp {
	const end = literal.lastIndexOf('/');
	return new RegExp(literal.slice(1, end), literal.slice(end + 1));
}

function patternOf(node: ts.Expression | undefined): string | RegExp | undefined {
	if (node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))) {
		return node.text;
	}
	if (node && ts.isRegularExpressionLiteral(node)) return regExpOf(node.text);
	return undefined;
}

function calls(file: SourceFile): ts.CallExpression[] {
	const source = ts.createSourceFile(file.path, file.text, ts.ScriptTarget.Latest);
	const found: ts.CallExpression[] = [];
	const visit = (node: ts.Node) => {
		if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) found.push(node);
		ts.forEachChild(node, visit);
	};
	visit(source);
	return found;
}

function property(literal: ts.ObjectLiteralExpression, name: string) {
	const found = literal.properties.find(
		(entry): entry is ts.PropertyAssignment =>
			ts.isPropertyAssignment(entry) && ts.isIdentifier(entry.name) && entry.name.text === name
	);
	return patternOf(found?.initializer);
}

function readStepFiles(files: SourceFile[]) {
	const registry = new ParameterTypeRegistry();
	const definitions: StepDefinition[] = [];
	for (const file of files) {
		for (const call of calls(file)) {
			const callee = (call.expression as ts.Identifier).text;
			const [first] = call.arguments;
			if (callee === 'defineParameterType' && first && ts.isObjectLiteralExpression(first)) {
				const name = property(first, 'name');
				const regexp = property(first, 'regexp');
				if (typeof name !== 'string' || !regexp) {
					throw new Error(`${file.path}: write the parameter type name and regexp as literals`);
				}
				registry.defineParameterType(
					new ParameterType(name, regexp, null, (value: string) => value, true, false)
				);
			}
			if (stepKeywords.has(callee)) {
				const pattern = patternOf(first);
				if (pattern === undefined) {
					throw new Error(
						`${file.path}: write the step pattern as a string or a regular expression literal`
					);
				}
				const shown = typeof pattern === 'string' ? `'${pattern}'` : String(pattern);
				definitions.push({ label: `${file.path}: ${callee}(${shown})`, pattern });
			}
		}
	}
	return { registry, definitions };
}

function featureSteps(text: string): string[] {
	const newId = IdGenerator.uuid();
	const document = new Parser(new AstBuilder(newId), new GherkinClassicTokenMatcher()).parse(text);
	return compile(document, 'feature', newId).flatMap((pickle) =>
		pickle.steps.map((step) => step.text)
	);
}

export function unusedSteps(stepFiles: SourceFile[], features: string[]): string[] {
	const { registry, definitions } = readStepFiles(stepFiles);
	const factory = new ExpressionFactory(registry);
	const steps = features.flatMap(featureSteps);
	return definitions
		.filter(({ pattern }) => {
			const expression: Expression = factory.createExpression(pattern);
			return !steps.some((step) => expression.match(step));
		})
		.map(({ label }) => label);
}
