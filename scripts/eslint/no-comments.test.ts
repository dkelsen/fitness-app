import { RuleTester } from 'eslint';
import svelteParser from 'svelte-eslint-parser';
import tsParser from '@typescript-eslint/parser';
import { describe, expect, it } from 'vitest';
import rule from './no-comments.ts';

RuleTester.describe = describe;
RuleTester.it = (name: string, run: () => void) => it(name, () => expect(run).not.toThrow());
RuleTester.itOnly = (name: string, run: () => void) =>
	it.only(name, () => expect(run).not.toThrow());

const ts = new RuleTester({ languageOptions: { parser: tsParser } });
const svelte = new RuleTester({
	languageOptions: { parser: svelteParser, parserOptions: { parser: tsParser } }
});
const error = { messageId: 'comment' };

ts.run('no-comments in TypeScript', rule, {
	valid: [
		'const a = 1;',
		'const url = "https://example.com // not a comment";',
		'// eslint-disable-next-line no-console -- a reason\nconsole.log(1);',
		'/* eslint-disable no-console */\nconsole.log(1);',
		'// @ts-expect-error the library type is wrong\nconst a: number = "x";',
		'/// <reference lib="webworker" />\nconst a = 1;',
		'// prettier-ignore\nconst a = [1,2];',
		'// Stryker disable next-line all\nconst a = 1;',
		'/* v8 ignore next */\nconst a = 1;',
		'const a = /* @__PURE__ */ f();',
		'// PLACEHOLDER(Program): shows 0 until Programs exist.\nconst count = 0;',
		'#!/usr/bin/env node\nconst a = 1;'
	],
	invalid: [
		{ code: '// says what the code says\nconst a = 1;', errors: [error] },
		{ code: 'const a = 1; // trailing', errors: [error] },
		{ code: '/* block */\nconst a = 1;', errors: [error] },
		{ code: '/**\n * JSDoc\n */\nfunction f() {}', errors: [error] },
		{ code: '// one\n// two\nconst a = 1;', errors: [error, error] },
		{ code: '// TODO: eslint-disable this later\nconst a = 1;', errors: [error] },
		{ code: '// a PLACEHOLDER(Program): in the middle\nconst a = 1;', errors: [error] }
	]
});

svelte.run('no-comments in Svelte', rule, {
	valid: [
		'<p>hi</p>',
		'<!-- svelte-ignore a11y_click_events_have_key_events -->\n<div onclick={() => {}}></div>',
		'<script lang="ts">\n\t// svelte-ignore state_referenced_locally\n\tconst a = 1;\n</script>'
	],
	invalid: [
		{ code: '<!-- a note -->\n<p>hi</p>', errors: [error] },
		{ code: '<script lang="ts">\n\t// a note\n\tconst a = 1;\n</script>', errors: [error] }
	]
});
