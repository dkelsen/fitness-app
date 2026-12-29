import type { InProgress } from '#lib/problem/finish-first.js';
import { askToFinishFirst } from '#lib/problem/problem.svelte.js';

export function startUnlessBlocked(blockedBy: InProgress | undefined, name: string) {
	return (event: MouseEvent) => {
		if (!blockedBy) return;
		event.preventDefault();
		askToFinishFirst(blockedBy, `start ${name}`);
	};
}
