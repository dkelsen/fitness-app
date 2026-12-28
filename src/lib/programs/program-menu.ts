import type { ProgramMenuItem } from './programs.js';

export interface RemoveMenuItem extends ProgramMenuItem {
	danger: boolean;
}

export function programMenu(items: {
	cycle?: ProgramMenuItem;
	duplicate: () => unknown;
	remove: RemoveMenuItem;
}): (ProgramMenuItem & { danger?: boolean })[] {
	return [
		...(items.cycle ? [items.cycle] : []),
		{ label: 'Duplicate', run: items.duplicate },
		items.remove
	];
}
