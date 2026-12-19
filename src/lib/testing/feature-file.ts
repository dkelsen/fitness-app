import { readFileSync } from 'node:fs';
import { expect } from 'vitest';

export interface FeatureFile {
	tags: string[];
	syncs: boolean;
}

export function featureFile(): FeatureFile {
	const path = expect.getState().testPath ?? '';
	const text = path.endsWith('.feature') ? readFileSync(path, 'utf8') : '';
	const header = text.slice(0, Math.max(0, text.search(/^\s*Feature:/m)));
	return { tags: header.match(/@[\w-]+/g) ?? [], syncs: /@sync\b/.test(text) };
}
