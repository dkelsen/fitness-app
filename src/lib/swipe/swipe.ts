export const DECIDE_AFTER = 10;
export const FLING_PX_PER_MS = 0.4;

export function fullSwipeAt(rowWidth: number, openWidth: number): number {
	return Math.max(0.6 * rowWidth, openWidth + 48);
}

export function settle(
	distance: number,
	rowWidth: number,
	openWidth: number,
	velocity = 0
): 'full' | 'open' | 'closed' {
	if (distance >= fullSwipeAt(rowWidth, openWidth)) return 'full';
	if (velocity >= FLING_PX_PER_MS && distance > openWidth) return 'full';
	if (velocity <= -FLING_PX_PER_MS) return 'closed';
	return distance > openWidth / 2 ? 'open' : 'closed';
}

export function direction(dx: number, dy: number): 'sideways' | 'scroll' | undefined {
	if (Math.max(Math.abs(dx), Math.abs(dy)) < DECIDE_AFTER) return undefined;
	return Math.abs(dx) > Math.abs(dy) ? 'sideways' : 'scroll';
}
