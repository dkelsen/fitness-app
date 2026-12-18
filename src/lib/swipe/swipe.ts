export const DECIDE_AFTER = 10;

export function fullSwipeAt(rowWidth: number, openWidth: number): number {
	return Math.max(0.6 * rowWidth, openWidth + 48);
}

export function settle(
	distance: number,
	rowWidth: number,
	openWidth: number
): 'full' | 'open' | 'closed' {
	if (distance >= fullSwipeAt(rowWidth, openWidth)) return 'full';
	return distance > openWidth / 2 ? 'open' : 'closed';
}

export function direction(dx: number, dy: number): 'sideways' | 'scroll' | undefined {
	if (Math.max(Math.abs(dx), Math.abs(dy)) < DECIDE_AFTER) return undefined;
	return Math.abs(dx) > Math.abs(dy) ? 'sideways' : 'scroll';
}
