import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const html = readFileSync(new URL('./app.html', import.meta.url), 'utf8');
const viewport = html.match(/<meta\s+name="viewport"\s+content="([^"]*)"/)?.[1] ?? '';

it('shrinks the page above the on-screen keyboard, so the keyboard never covers a snackbar', () => {
	expect(viewport.split(/,\s*/)).toContain('interactive-widget=resizes-content');
});
