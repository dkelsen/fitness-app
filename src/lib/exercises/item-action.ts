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

export const EDIT_ICON: Icon = { d: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4' };

export const ACTION_ICONS: Record<ExerciseAction, Icon> = {
	delete: { d: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3' },
	archive: { d: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4' },
	restore: { d: 'M3 4h18v4H3zM5 8v12h14V8M12 18v-6M9 14l3-3 3 3' }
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
