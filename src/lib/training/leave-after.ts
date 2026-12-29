import type { CommandResult } from '#lib/commands.js';
import { back } from '#lib/navigation/browser-history.js';
import { showProblem } from '#lib/problem/problem.svelte.js';

export async function leaveAfter(
	run: () => Promise<CommandResult>,
	{ headline, beforeBack }: { headline: string; beforeBack: () => unknown }
): Promise<boolean> {
	const result = await run();
	if (!result.ok) {
		showProblem({ headline, text: result.problem });
		return false;
	}
	await beforeBack();
	await back();
	return true;
}
