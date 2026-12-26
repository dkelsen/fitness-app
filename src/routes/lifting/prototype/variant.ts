import type { MenuItem } from '#lib/components/OverflowMenu.svelte';
import type { Slot } from './state.svelte.js';

export interface VariantProps {
	menu: (slot: Slot) => MenuItem[];
	onfinish: () => void;
}
