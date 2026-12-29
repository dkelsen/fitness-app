import { showProblem } from '#lib/problem/problem.svelte.js';
import { showSnackbar, type SnackbarMessage } from '#lib/snackbar/snackbar.svelte.js';
import type { CycleDayPlace, TrainingLog, UndoResult } from './training.js';

interface Undo {
	run: () => Promise<UndoResult>;
	spent: () => Promise<boolean>;
}

export function offerUndo(message: Pick<SnackbarMessage, 'text' | 'subject'>, undo: Undo): void {
	const run = async () => {
		const undone = await undo.run();
		if (undone.ok) return;
		showProblem({ headline: "Couldn't undo", text: undone.problem });
		if (!undone.final && !(await undo.spent())) offerUndo(message, undo);
	};
	showSnackbar({ ...message, action: { label: 'Undo', run, spent: undo.spent } });
}

export async function anotherCycleRuns(
	log: Pick<TrainingLog, 'home'>,
	{ cycleId }: Pick<CycleDayPlace, 'cycleId'>
): Promise<boolean> {
	const home = await log.home.read().catch(() => undefined);
	return !!home?.cycle && home.cycle.id !== cycleId;
}
