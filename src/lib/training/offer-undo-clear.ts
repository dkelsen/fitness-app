import { showProblem } from '#lib/problem/problem.svelte.js';
import { closeSnackbar, currentSnackbar, showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import type { ClearedSet, TrainingLog } from './training.js';

type Undoing = Pick<TrainingLog, 'canUndoClear' | 'undoClear'>;

let offered: { snackbar: number | undefined; cleared: ClearedSet } | undefined;

export function offerUndoClear(log: Undoing, exercise: string, cleared: ClearedSet): void {
	const undo = async () => {
		const undone = await log.undoClear(cleared);
		if (undone.ok) return;
		showProblem({ headline: "Couldn't undo", text: undone.problem });
		if (!undone.final) offerUndoClear(log, exercise, cleared);
	};
	showSnackbar({
		text: `${exercise} Set ${cleared.number} cleared`,
		subject: exercise,
		action: { label: 'Undo', run: undo }
	});
	offered = { snackbar: currentSnackbar()?.id, cleared };
}

export async function dropUndoClear(log: Undoing): Promise<void> {
	if (!offered || currentSnackbar()?.id !== offered.snackbar) return;
	const { snackbar, cleared } = offered;
	const allowed = await log.canUndoClear(cleared);
	if (!allowed.ok && allowed.final) closeSnackbar(snackbar);
}
