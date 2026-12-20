import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { expect } from 'vitest';

export interface FeatureFile {
	path: string;
	syncs: boolean;
}

export function featureFile(): FeatureFile {
	const path = expect.getState().testPath ?? '';
	const text = path.endsWith('.feature') ? readFileSync(path, 'utf8') : '';
	return { path: relative(process.cwd(), path), syncs: /@sync\b/.test(text) };
}
