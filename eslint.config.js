import prettier from 'eslint-config-prettier';
import path from 'node:path';
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';
import noComments from './scripts/eslint/no-comments.ts';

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
