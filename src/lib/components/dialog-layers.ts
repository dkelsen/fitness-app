const BOTTOM = 12;
const STEP = 2;
const taken = new Set<number>();

export function takeDialogLayer(): { layer: number; release: () => void } {
	const layer = taken.size ? Math.max(...taken) + STEP : BOTTOM;
	taken.add(layer);
	return { layer, release: () => void taken.delete(layer) };
}
