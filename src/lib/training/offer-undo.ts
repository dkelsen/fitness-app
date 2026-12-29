import { showProblem } from '#lib/problem/problem.svelte.js';
import type { SnackbarAction } from '#lib/snackbar/snackbar.svelte.js';
import type { UndoResult } from './training.js';

export function undoAction(
	undo: () => Promise<UndoResult>,
	offerAgain: () => void
): SnackbarAction {
	return {
		label: 'Undo',
		run: async () => {
			const undone = await undo();
			if (undone.ok) return;
			showProblem({ headline: "Couldn't undo", text: undone.problem });
			if (!undone.final) offerAgain();
		}
	};
}
