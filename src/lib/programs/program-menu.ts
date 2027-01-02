import type { ProgramMenuItem } from './programs.js';

interface RemoveMenuItem extends ProgramMenuItem {
	danger: boolean;
}

export function programMenu(items: {
	cycle?: ProgramMenuItem;
	rename?: ProgramMenuItem;
	duplicate: () => unknown;
	remove: RemoveMenuItem;
}): (ProgramMenuItem & { danger?: boolean })[] {
	return [
		...(items.cycle ? [items.cycle] : []),
		...(items.rename ? [items.rename] : []),
		{ label: 'Duplicate', run: items.duplicate },
		items.remove
	];
}
