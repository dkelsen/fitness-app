import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = resolve(import.meta.dirname, 'ci-mutation-shards.sh');
const run = promisify(execFile);

let dir: string;

type Shard = { shard: number; weight: number; files: string };

async function write(path: string, tokens: number) {
	await writeFile(join(dir, path), 'a && b\n'.repeat(tokens));
}

async function shards(count: number, list: string): Promise<Shard[]> {
	const { stdout } = await run('bash', [script, String(count), list], { cwd: dir });
	return JSON.parse(stdout) as Shard[];
}

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-mutation-shards-'));
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

describe('ci-mutation-shards.sh', () => {
	it('gives each file to the shard with the least work, the heaviest file first', async () => {
		await write('a.ts', 50);
		await write('b.ts', 40);
		await write('c.ts', 30);
		await write('d.ts', 20);
		await write('e.ts', 10);

		expect(await shards(3, 'e.ts,d.ts,c.ts,b.ts,a.ts')).toEqual([
			{ shard: 1, weight: 50, files: 'a.ts' },
			{ shard: 2, weight: 50, files: 'b.ts,e.ts' },
			{ shard: 3, weight: 50, files: 'c.ts,d.ts' }
		]);
	});

	it('weighs a file by the code that Stryker can change, not by its lines', async () => {
		await writeFile(join(dir, 'blank.ts'), '\n'.repeat(100));
		await writeFile(join(dir, 'code.ts'), "if (a === 'x' || b) return [1];\n");

		const result = await shards(2, 'blank.ts,code.ts');

		expect(result).toEqual([
			{ shard: 1, weight: 4, files: 'code.ts' },
			{ shard: 2, weight: 1, files: 'blank.ts' }
		]);
	});

	it('prints every shard with no files when there is no file to mutate', async () => {
		expect(await shards(2, '')).toEqual([
			{ shard: 1, weight: 0, files: '' },
			{ shard: 2, weight: 0, files: '' }
		]);
	});

	it('leaves a shard empty when there are fewer files than shards', async () => {
		await write('a.ts', 5);

		expect(await shards(2, 'a.ts')).toEqual([
			{ shard: 1, weight: 5, files: 'a.ts' },
			{ shard: 2, weight: 0, files: '' }
		]);
	});

	it('weighs a line range by the code inside the range only', async () => {
		await writeFile(
			join(dir, 'a.ts'),
			'a && b\n'.repeat(2) + 'a\n'.repeat(3) + 'a && b\n'.repeat(10)
		);

		expect(await shards(1, 'a.ts:1-5')).toEqual([{ shard: 1, weight: 2, files: 'a.ts:1-5' }]);
	});

	it('splits the ranges of one file across shards', async () => {
		await write('a.ts', 30);

		expect(await shards(2, 'a.ts:1-10,a.ts:11-30')).toEqual([
			{ shard: 1, weight: 20, files: 'a.ts:11-30' },
			{ shard: 2, weight: 10, files: 'a.ts:1-10' }
		]);
	});
});
