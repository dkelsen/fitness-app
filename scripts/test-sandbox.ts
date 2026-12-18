import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export type Sandbox = {
	dir: string;
	bin: string;
	responses: string;
	fake(name: string, body: string): Promise<void>;
	respond(name: string, body: unknown): Promise<void>;
	calls(): Promise<string[]>;
	remove(): Promise<void>;
};

export async function sandbox(prefix: string): Promise<Sandbox> {
	const dir = await mkdtemp(join(tmpdir(), prefix));
	const bin = join(dir, 'bin');
	const responses = join(dir, 'responses');
	await mkdir(bin);
	await mkdir(responses);
	return {
		dir,
		bin,
		responses,
		async fake(name, body) {
			const path = join(bin, name);
			await writeFile(path, `#!/bin/bash\n${body}\n`);
			await chmod(path, 0o755);
		},
		async respond(name, body) {
			await writeFile(
				join(responses, name),
				typeof body === 'string' ? body : JSON.stringify(body)
			);
		},
		async calls() {
			const log = await readFile(join(dir, 'calls'), 'utf8').catch(() => '');
			return log.split('\n').filter(Boolean);
		},
		async remove() {
			await rm(dir, { recursive: true, force: true });
		}
	};
}
