import { defineConfig, type TestProjectConfiguration } from 'vitest/config';
import base from './vite.config.js';

function runsInNode(project: TestProjectConfiguration): boolean {
	return typeof project === 'object' && 'test' in project && !project.test?.browser?.enabled;
}

export default defineConfig({
	...base,
	test: { ...base.test, projects: base.test?.projects?.filter(runsInNode) }
});
