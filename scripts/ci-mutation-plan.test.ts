import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { plan, weigh, type Part } from './ci-mutation-plan.ts';
import { sandbox, type Sandbox } from './test-sandbox';

const script = resolve(import.meta.dirname, 'ci-mutation-plan.ts');
const run = promisify(execFile);

describe('plan', () => {
	it('gives each file to the part with the least work, the heaviest file first', () => {
		expect(plan({ e: 10, d: 20, c: 30, b: 40, a: 50 }, 3)).toEqual([
			{ part: 1, files: 'a' },
			{ part: 2, files: 'b,e' },
			{ part: 3, files: 'c,d' }
		]);
	});

	it('keeps each file in its earlier part when sizes change, and adds a new file to the lightest part', () => {
		const previous = [
			{ part: 1, files: 'a' },
			{ part: 2, files: 'b,c' }
		];

		expect(plan({ a: 10, b: 60, c: 50, new: 5 }, 2, previous)).toEqual([
			{ part: 1, files: 'a,new' },
			{ part: 2, files: 'b,c' }
		]);
	});

	it('drops a deleted file, and moves the files of a part that no longer exists', () => {
		const previous = [
			{ part: 1, files: 'a,gone' },
			{ part: 2, files: 'b' },
			{ part: 3, files: 'c' }
		];

		expect(plan({ a: 10, b: 20, c: 5 }, 2, previous)).toEqual([
			{ part: 1, files: 'a,c' },
			{ part: 2, files: 'b' }
		]);
	});

	it('leaves out a part that has no files', () => {
		expect(plan({ a: 1 }, 2)).toEqual([{ part: 1, files: 'a' }]);
	});
});

describe('weigh', () => {
	it('counts the code that Stryker can change, not the lines', () => {
		expect(weigh("if (a === 'x' || b) return [1];\n")).toBe(4);
		expect(weigh('\n'.repeat(100))).toBe(1);
	});
});

describe('ci-mutation-plan.ts', () => {
	let box: Sandbox;

	async function planned() {
		const { stdout } = await run('node', [script, '2', 'reports/plan.json'], { cwd: box.dir });
		return JSON.parse(stdout) as Part[];
	}

	beforeEach(async () => {
		box = await sandbox('fitally-mutation-plan-');
		await mkdir(join(box.dir, 'src'));
		const mutate = ['src/**/*.ts', '!**/*.test.ts'];
		await writeFile(join(box.dir, 'stryker.config.json'), JSON.stringify({ mutate }));
		await writeFile(join(box.dir, 'src/a.ts'), 'a && b\n'.repeat(9));
		await writeFile(join(box.dir, 'src/b.ts'), 'a && b\n'.repeat(5));
		await writeFile(join(box.dir, 'src/a.test.ts'), 'a && b\n');
	});

	afterEach(async () => {
		await box.remove();
	});

	it('plans the files that stryker.config.json mutates, and keeps that plan in the next run', async () => {
		const first = await planned();

		expect(first).toEqual([
			{ part: 1, files: 'src/a.ts' },
			{ part: 2, files: 'src/b.ts' }
		]);
		expect(JSON.parse(await readFile(join(box.dir, 'reports/plan.json'), 'utf8'))).toEqual(first);

		await writeFile(join(box.dir, 'src/b.ts'), 'a && b\n'.repeat(50));

		expect(await planned()).toEqual(first);
	});
});
