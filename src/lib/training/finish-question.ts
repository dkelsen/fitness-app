import type { LoggingPage } from './training.js';

export function finishQuestion(
	page: Pick<LoggingPage, 'inProgress' | 'missing'> | null
): string | undefined {
	if (!page?.inProgress || !page.missing) return undefined;
	return `Finish with ${page.missing} ${page.missing === 1 ? 'Set' : 'Sets'} missing?`;
}
