import { readFileSync } from 'node:fs';
import { basename, dirname, relative } from 'node:path';
import { expect } from 'vitest';

export interface FeatureFile {
	name: string;
	folder: string;
	syncs: boolean;
}

export function featureFile(): FeatureFile {
	const path = expect.getState().testPath ?? '';
	return {
		name: basename(path, '.feature'),
		folder: relative(process.cwd(), dirname(path)),
		syncs: path.endsWith('.feature') && readFileSync(path, 'utf8').includes('@sync')
	};
}
