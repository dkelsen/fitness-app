import type { Icon } from '#lib/navigation/destinations.js';
import type { FinishFirst } from '#lib/problem/finish-first.js';
import { showRefused } from '#lib/problem/problem.svelte.js';
import { showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import { markReturning } from './row-motion.js';
import type { CommandResult } from '#lib/commands.js';
import type { ExerciseAction } from './exercises.js';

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

export interface ItemLibrary<T> {
	actionFor(item: T): ExerciseAction;
	remove(id: string): Promise<CommandResult>;
	archive(id: string): Promise<CommandResult | FinishFirst>;
	restore(id: string): Promise<CommandResult>;
	undoRestore(id: string): Promise<CommandResult | FinishFirst>;
}

export function itemAction<T extends { id: string; name: string }>(
	library: ItemLibrary<T>,
	item: T,
	done: Record<ExerciseAction, string> = DONE
): ItemAction {
	const kind = library.actionFor(item);
	const { id, name } = item;
	const act: Record<ExerciseAction, () => Promise<CommandResult | FinishFirst>> = {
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
				showRefused(`Couldn't ${LABEL[kind].toLowerCase()}`, result);
				return false;
			}
			const undo = kind === 'restore' ? () => library.undoRestore(id) : act.restore;
			showSnackbar({
				text: `${name} ${done[kind]}`,
				subject: name,
				action: {
					label: 'Undo',
					async run() {
						markReturning(id);
						const undone = await undo();
						if (!undone.ok) showRefused("Couldn't undo", undone);
					}
				}
			});
			return true;
		}
	};
}
