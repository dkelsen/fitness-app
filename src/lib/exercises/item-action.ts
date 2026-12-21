import type { Icon } from '#lib/navigation/destinations.js';
import { showProblem } from '#lib/problem/problem.svelte.js';
import { showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import { markReturning } from './row-motion.js';
import type { CommandResult, Exercise, ExerciseAction, ExerciseLibrary } from './exercises.js';

export interface ItemAction {
	kind: ExerciseAction;
	label: string;
	danger: boolean;
	run: () => Promise<boolean>;
}

export const EDIT_ICON: Icon = {
	d: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
	filled: true
};

export const ACTION_ICONS: Record<ExerciseAction, Icon> = {
	delete: {
		d: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
		filled: true
	},
	archive: {
		d: 'M20.54 5.23l-1.39-1.68C18.88 3.21 18.47 3 18 3H6c-.47 0-.88.21-1.16.55L3.46 5.23C3.17 5.57 3 6.02 3 6.5V19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6.5c0-.48-.17-.93-.46-1.27zM12 17.5L6.5 12H10v-2h4v2h3.5L12 17.5zM5.12 5l.81-1h12l.94 1H5.12z',
		filled: true
	},
	restore: {
		d: 'M20.55 5.22l-1.39-1.68C18.88 3.21 18.47 3 18 3H6c-.47 0-.88.21-1.15.55L3.46 5.22C3.17 5.57 3 6.01 3 6.5V19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6.5c0-.49-.17-.93-.45-1.28zM12 9.5l5.5 5.5H14v2h-4v-2H6.5L12 9.5zM5.12 5l.82-1h12l.93 1H5.12z',
		filled: true
	}
};

const LABEL: Record<ExerciseAction, string> = {
	delete: 'Delete',
	archive: 'Archive',
	restore: 'Restore'
};
const DONE: Record<ExerciseAction, string> = {
	delete: 'deleted',
	archive: 'Archived',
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
				showProblem({ headline: `Couldn't ${LABEL[kind].toLowerCase()}`, text: result.problem });
				return false;
			}
			const undo = kind === 'restore' ? () => library.undoRestore(id) : act.restore;
			showSnackbar({
				text: `${name} ${DONE[kind]}`,
				subject: name,
				action: {
					label: 'Undo',
					async run() {
						markReturning(id);
						const undone = await undo();
						if (!undone.ok) showProblem({ headline: "Couldn't undo", text: undone.problem });
					}
				}
			});
			return true;
		}
	};
}
