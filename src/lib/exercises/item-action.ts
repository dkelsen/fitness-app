/*
 * The one item action of an Exercise, the same in its row's swipe, its row's ⋮ menu and its
 * page's top app bar: Delete when nothing refers to it, Archive when something does, Restore when
 * it is Archived. Never two of them, never one disabled. Each happens at once, with Undo in
 * a snackbar.
 */
import { showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import type { CommandResult, Exercise, ExerciseAction, ExerciseLibrary } from './exercises.js';

export interface ItemAction {
	kind: ExerciseAction;
	label: string;
	danger: boolean;
	/** Does the action and shows the snackbar; true when it happened. */
	run: () => Promise<boolean>;
}

/** 24px icon paths for each action, drawn with a 2px stroke: a bin, a box, a box with ↑. */
export const ACTION_ICONS: Record<ExerciseAction, string> = {
	delete: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
	archive: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4',
	restore: 'M3 4h18v4H3zM5 8v12h14V8M12 18v-6M9 14l3-3 3 3'
};

const LABEL: Record<ExerciseAction, string> = {
	delete: 'Delete',
	archive: 'Archive',
	restore: 'Restore'
};
const DONE: Record<ExerciseAction, string> = {
	delete: 'deleted',
	archive: 'archived',
	restore: 'restored'
};

export function itemAction(library: ExerciseLibrary, exercise: Exercise): ItemAction {
	const kind = library.actionFor(exercise);
	const { id, name } = exercise;
	const act: Record<ExerciseAction, () => Promise<CommandResult>> = {
		delete: () => library.remove(id),
		archive: () => library.archive(id),
		restore: () => library.restore(id)
	};
	return {
		kind,
		label: LABEL[kind],
		danger: kind === 'delete',
		async run() {
			const result = await act[kind]();
			if (!result.ok) {
				showSnackbar({ text: result.problem });
				return false;
			}
			// Restore brings back a deleted or archived Exercise; Archive undoes a Restore.
			const undo = kind === 'restore' ? act.archive : act.restore;
			showSnackbar({ text: `${name} ${DONE[kind]}`, action: { label: 'Undo', run: undo } });
			return true;
		}
	};
}
