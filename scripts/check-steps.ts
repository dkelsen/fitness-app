import {
	ExpressionFactory,
	ParameterType,
	ParameterTypeRegistry
} from '@cucumber/cucumber-expressions';
import { AstBuilder, compile, GherkinClassicTokenMatcher, Parser } from '@cucumber/gherkin';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';

export type Source = { path: string; text: string };
export type Finding = { path: string; line: number; text: string };

type Project = 'features' | 'component';
type Definition = Finding & { pattern: string | RegExp };
type ParameterDefinition = Finding & { name: string; regexps: (string | RegExp)[] };
type Found = { definitions: Definition[]; types: ParameterDefinition[]; problems: Finding[] };

const PROJECTS: Project[] = ['features', 'component'];
const DEFINERS = ['Given', 'When', 'Then', 'defineParameterType'];
const QUICKPICKLE_SHOULD = /should not|should NOT|SHOULD NOT|should|SHOULD/;

const projectOf = (path: string): Project =>
	/\.component\.(steps\.ts|feature)$/.test(path) ? 'component' : 'features';

function literal(node: ts.Node | undefined): string | RegExp | undefined {
	if (!node) return undefined;
	if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
	if (ts.isRegularExpressionLiteral(node)) {
		const end = node.text.lastIndexOf('/');
		return new RegExp(node.text.slice(1, end), node.text.slice(end + 1));
	}
	return undefined;
}

function parameterType(node: ts.Node | undefined) {
	if (!node || !ts.isObjectLiteralExpression(node)) return undefined;
	const value = (key: string) =>
		node.properties
			.filter(ts.isPropertyAssignment)
			.find((property) => property.name.getText() === key)?.initializer;
	const name = literal(value('name'));
	const regexp = value('regexp');
	const regexps = (
		regexp && ts.isArrayLiteralExpression(regexp) ? [...regexp.elements] : [regexp]
	).map(literal);
	if (typeof name !== 'string' || regexps.some((r) => r === undefined)) return undefined;
	return { name, regexps: regexps as (string | RegExp)[] };
}

function read({ path, text }: Source, found: Found) {
	const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
	const bindings = new Map<string, string>();
	const at = (node: ts.Node, message: string): Finding => ({
		path,
		line: file.getLineAndCharacterOfPosition(node.getStart()).line + 1,
		text: message
	});
	const problem = (node: ts.Node, message: string) => found.problems.push(at(node, message));
	const fromQuickpickle = (node: ts.Expression | undefined) =>
		!!node && ts.isStringLiteral(node) && node.text === 'quickpickle';

	for (const statement of file.statements) {
		if (ts.isExportDeclaration(statement) && fromQuickpickle(statement.moduleSpecifier)) {
			if (!statement.isTypeOnly) problem(statement, 'do not re-export from quickpickle');
		}
		if (!ts.isImportDeclaration(statement) || !fromQuickpickle(statement.moduleSpecifier)) continue;
		const named = statement.importClause?.namedBindings;
		if (!named) continue;
		if (ts.isNamespaceImport(named)) {
			problem(statement, 'import Given, When and Then by name from quickpickle');
			continue;
		}
		for (const element of named.elements) {
			const imported = (element.propertyName ?? element.name).text;
			if (imported === 'withStepStyle') problem(element, 'withStepStyle cannot be checked');
			if (DEFINERS.includes(imported)) bindings.set(element.name.text, imported);
		}
	}

	function define(call: ts.CallExpression, definer: string) {
		if (!path.endsWith('.steps.ts')) {
			problem(call, 'define steps and parameter types only in a *.steps.ts file');
			return;
		}
		const [first] = call.arguments;
		if (definer === 'defineParameterType') {
			const type = parameterType(first);
			if (type) found.types.push({ ...at(call, type.name), ...type });
			else problem(call, 'cannot read this parameter type: write its name and regexp as literals');
			return;
		}
		const pattern = literal(first);
		if (pattern === undefined) {
			problem(call, 'cannot read this step pattern: write it as a string or a regular expression');
		} else {
			found.definitions.push({ ...at(call, first.getText()), pattern });
		}
	}

	function visit(node: ts.Node) {
		if (ts.isImportDeclaration(node)) return;
		if (
			ts.isCallExpression(node) &&
			(node.expression.kind === ts.SyntaxKind.ImportKeyword ||
				node.expression.getText() === 'require') &&
			literal(node.arguments[0]) === 'quickpickle'
		) {
			problem(node, 'import Given, When and Then by name from quickpickle');
		}
		const definer = ts.isIdentifier(node) ? bindings.get(node.text) : undefined;
		const parent = node.parent;
		const isMemberName =
			!!parent &&
			(ts.isPropertyAccessExpression(parent) || ts.isPropertyAssignment(parent)) &&
			parent.name === node;
		if (definer && !isMemberName) {
			if (ts.isCallExpression(parent) && parent.expression === node) define(parent, definer);
			else problem(node, `call ${definer} directly, so that its pattern can be read`);
		}
		ts.forEachChild(node, visit);
	}
	visit(file);
}

function stepTexts({ path, text }: Source): string[] {
	let id = 0;
	const newId = () => String(id++);
	const parser = new Parser(new AstBuilder(newId), new GherkinClassicTokenMatcher());
	return compile(parser.parse(text), path, newId).flatMap((pickle) =>
		pickle.steps.map((step) => step.text)
	);
}

function syntaxError(path: string, error: unknown): Finding {
	const { errors, message } = error as Error & { errors?: { location?: { line: number } }[] };
	const reason = message.replace(/\s+/g, ' ').trim();
	return { path, line: errors?.[0]?.location?.line ?? 1, text: `cannot read: ${reason}` };
}

function expressions(found: Found) {
	const registry = new ParameterTypeRegistry();
	const add = (name: string, regexps: (string | RegExp)[]) =>
		registry.defineParameterType(new ParameterType(name, regexps, null, undefined, true, false));
	for (const type of found.types) {
		if (!registry.lookupByTypeName(type.name)) add(type.name, type.regexps);
	}
	if (!registry.lookupByTypeName('should')) add('should', [QUICKPICKLE_SHOULD]);
	const factory = new ExpressionFactory(registry);
	return found.definitions.flatMap((definition) => {
		let expression: ReturnType<ExpressionFactory['createExpression']>;
		try {
			expression = factory.createExpression(definition.pattern);
		} catch (error) {
			const { path, line, text } = definition;
			const reason = (error as Error).message.replace(/\s+/g, ' ').trim();
			found.problems.push({ path, line, text: `cannot read ${text}: ${reason}` });
			return [];
		}
		return [{ definition, expression }];
	});
}

export function checkSteps(files: Source[]) {
	const unused: Finding[] = [];
	const problems: Finding[] = [];
	let definitions = 0;
	const features = files.filter((file) => file.path.endsWith('.feature'));
	const code = files
		.filter((file) => file.path.endsWith('.ts') && file.text.includes('quickpickle'))
		.sort((a, b) => a.path.localeCompare(b.path));

	for (const project of PROJECTS) {
		const found: Found = { definitions: [], types: [], problems: [] };
		for (const file of code.filter((file) => projectOf(file.path) === project)) read(file, found);
		const texts = new Set<string>();
		for (const file of features.filter((file) => projectOf(file.path) === project)) {
			try {
				for (const text of stepTexts(file)) texts.add(text);
			} catch (error) {
				problems.push(syntaxError(file.path, error));
			}
		}
		for (const { definition, expression } of expressions(found)) {
			if (![...texts].some((text) => expression.match(text) !== null)) {
				const { path, line, text } = definition;
				unused.push({ path, line, text });
			}
		}
		definitions += found.definitions.length;
		problems.push(...found.problems);
	}

	unused.sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line);
	return {
		unused: problems.length > 0 ? [] : unused,
		problems,
		definitions,
		featureFiles: features.length
	};
}

function main() {
	const root = resolve(import.meta.dirname, '..');
	const files = execFileSync(
		'git',
		['ls-files', '--cached', '--others', '--exclude-standard', 'src'],
		{ cwd: root, encoding: 'utf8' }
	)
		.split('\n')
		.filter((path) => /\.(ts|feature)$/.test(path) && existsSync(resolve(root, path)))
		.map((path) => ({ path, text: readFileSync(resolve(root, path), 'utf8') }));

	const { unused, problems, definitions, featureFiles } = checkSteps(files);

	for (const { path, line, text } of [...problems, ...unused]) {
		console.error(`${path}:${line} ${text.replace(/\s*\n\s*/g, ' ')}`);
	}
	if (unused.length > 0) {
		console.error(
			'No step in a Feature File of the same Vitest project matches these step definitions: delete them.'
		);
	}
	if (unused.length > 0 || problems.length > 0) process.exit(1);
	console.log(
		`Step check passed: ${definitions} step definitions, ${featureFiles} Feature Files, 0 unused.`
	);
}

if (import.meta.filename === resolve(process.argv[1] ?? '')) main();
