import { SvelteSet } from 'svelte/reactivity';
import { closeSheetIfOnTop, openSheetName, type Sheet } from '#lib/navigation/navigation.js';

const onPage = new SvelteSet<Sheet>();

export function registerMenu(name: Sheet): () => void {
	onPage.add(name);
	return () => void onPage.delete(name);
}

export function closeMenuOfNoRow(): void {
	const name = openSheetName();
	if (name?.startsWith('row-menu:') && !onPage.has(name)) void closeSheetIfOnTop(name);
}
