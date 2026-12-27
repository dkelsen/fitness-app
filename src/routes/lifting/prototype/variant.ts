interface Item {
	label: string;
	run: () => unknown;
}

import type { Slot } from './state.svelte.js';

export interface VariantProps {
	menu: (slot: Slot) => Item[];
	onfinish: () => void;
}
