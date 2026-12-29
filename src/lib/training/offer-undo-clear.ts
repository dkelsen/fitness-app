import { closeSnackbar, currentSnackbar, showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import { undoAction } from './offer-undo.js';
import type { ClearedSet, TrainingLog } from './training.js';

type Undoing = Pick<TrainingLog, 'canUndoClear' | 'undoClear'>;

let offered: { snackbar: number | undefined; cleared: ClearedSet } | undefined;

export function offerUndoClear(log: Undoing, exercise: string, cleared: ClearedSet): void {
	showSnackbar({
		text: `${exercise} Set ${cleared.number} cleared`,
		subject: exercise,
		action: undoAction(
			() => log.undoClear(cleared),
			() => offerUndoClear(log, exercise, cleared)
		)
	});
	offered = { snackbar: currentSnackbar()?.id, cleared };
}

export async function dropUndoClear(log: Undoing): Promise<void> {
	if (!offered || currentSnackbar()?.id !== offered.snackbar) return;
	const { snackbar, cleared } = offered;
	const allowed = await log.canUndoClear(cleared);
	if (!allowed.ok && allowed.final) closeSnackbar(snackbar);
}
