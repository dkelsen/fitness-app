import prettier from 'eslint-config-prettier';
import path from 'node:path';
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';
import noComments from './scripts/eslint/no-comments.ts';

const BROWSER_HISTORY =
	'Use src/lib/navigation/browser-history.ts, so that component tests can replace it with the fake router.';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	js.configs.recommended,
	ts.configs.recommendedTypeChecked,
	svelte.configs.recommended,
	prettier,
	svelte.configs.prettier,
	{
		languageOptions: {
			parserOptions: { projectService: true },
			globals: { ...globals.browser, ...globals.node }
		},
		rules: {
			'no-undef': 'off'
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser
			}
		}
	},
	{
		plugins: { local: { rules: { 'no-comments': noComments } } },
		rules: {
			'local/no-comments': 'error',
			'no-empty': 'error'
		}
	},
	{
		files: ['src/**/*.{ts,js,svelte}'],
		ignores: [
			'src/lib/navigation/browser-history.ts',
			'src/lib/navigation/browser-history.component.steps.ts',
			'src/lib/testing/**',
			'src/service-worker/**'
		],
		rules: {
			'no-restricted-globals': [
				'error',
				{ name: 'history', message: BROWSER_HISTORY },
				{ name: 'location', message: BROWSER_HISTORY }
			],
			'no-restricted-properties': [
				'error',
				...['window', 'globalThis', 'self', 'document'].flatMap((object) =>
					['history', 'location'].map((property) => ({
						object,
						property,
						message: BROWSER_HISTORY
					}))
				)
			]
		}
	},
	{
		files: ['src/routes/**/*.{ts,js,svelte}'],
		ignores: ['src/routes/**/*.{test,spec}.{ts,js}'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							regex: '(^#|/)lib/sync/(?!status\\.js$)',
							message: 'Pages reach synced data only through #lib/device-store.js.'
						},
						{
							regex: '^dexie(/|$)',
							message: 'Pages reach synced data only through #lib/device-store.js.'
						}
					]
				}
			]
		}
	}
);
