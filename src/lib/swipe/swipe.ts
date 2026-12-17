/*
 * The numbers behind a swipeable list row (SwipeRow). The Owner swipes a row from right to
 * left to show its actions. Let go past half the open width and the row stays open; past
 * the full-swipe point, the end-most action happens. Distances are in px, measured leftward.
 */

/** How far (px) the finger moves before the app decides between a swipe and a scroll. */
export const DECIDE_AFTER = 10;

/**
 * Where a full swipe starts: 60% of the row width, or 48px past the open position when
 * that is further (list-swipe-and-item-menu.md).
 */
export function fullSwipeAt(rowWidth: number, openWidth: number): number {
	return Math.max(0.6 * rowWidth, openWidth + 48);
}

/** Where the row goes when the finger lets go at `distance`. */
export function settle(
	distance: number,
	rowWidth: number,
	openWidth: number
): 'full' | 'open' | 'closed' {
	if (distance >= fullSwipeAt(rowWidth, openWidth)) return 'full';
	return distance > openWidth / 2 ? 'open' : 'closed';
}

/**
 * Whether a finger that moved (dx, dy) from where it touched swipes the row or scrolls the
 * list; undefined until it moved far enough to tell. A tie is a scroll, so a scroll never
 * swipes a row.
 */
export function direction(dx: number, dy: number): 'sideways' | 'scroll' | undefined {
	if (Math.max(Math.abs(dx), Math.abs(dy)) < DECIDE_AFTER) return undefined;
	return Math.abs(dx) > Math.abs(dy) ? 'sideways' : 'scroll';
}
