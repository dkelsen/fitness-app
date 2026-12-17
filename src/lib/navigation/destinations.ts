/*
 * The app's top-level destinations: the one list the navigation bar, the back rules
 * (navigation.ts) and the page titles read. Nothing else names them. Add, remove or reorder
 * a destination here and every part follows. The navigation bar takes three to five
 * (tabs-and-navigation-bar.md); a sixth goes in a hub page or in the top app bar.
 *
 * To move a destination such as Settings to the top app bar later: take its entry out of
 * this list and give the pages a trailing action that links to it (DESIGN.md, "Shell").
 */
import { resolve } from '$app/paths';

/** A 24px icon: an outline path drawn with a 2px stroke, or a filled path. */
export interface Icon {
	/** The SVG path. */
	d: string;
	/** The path's view box; '0 0 24 24' when left out. */
	viewBox?: string;
	/** Draw the path filled, not stroked. */
	filled?: boolean;
}

export interface Destination {
	/** The first segment of its path; Home, at '/', is 'home'. */
	id: string;
	/** The name in the navigation bar, and the page's title. */
	label: string;
	/** The page's resolved path. */
	href: string;
	icon: Icon;
	/** The small dot that asks for attention: 'sync-problem' shows when changes can't sync. */
	badge?: 'sync-problem';
}

const list = [
	{
		id: 'home',
		label: 'Home',
		href: resolve('/'),
		icon: { d: 'M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z' }
	},
	{
		id: 'programs',
		label: 'Programs',
		href: resolve('/programs'),
		icon: { d: 'M6 4h12v16H6zM9 9h6M9 13h6M9 17h3' }
	},
	{
		id: 'exercises',
		label: 'Exercises',
		href: resolve('/exercises'),
		icon: { d: 'M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12' }
	},
	{
		id: 'history',
		label: 'History',
		href: resolve('/history'),
		icon: { d: 'M12 7v5l3 2M4 12a8 8 0 1 0 2.3-5.6M4 4v3h3' }
	},
	{
		id: 'settings',
		label: 'Settings',
		href: resolve('/settings'),
		badge: 'sync-problem',
		/*
		 * The gear: Material Symbols "settings", Outlined, weight 400, 24px. Source:
		 * https://fonts.google.com/icons?selected=Material+Symbols+Outlined:settings (Apache
		 * License 2.0). A filled outline whose line is 2px wide at 24px, as our strokes.
		 */
		icon: {
			viewBox: '0 -960 960 960',
			filled: true,
			d: 'm370-80-16-128q-13-5-24.5-12T307-235l-119 50L78-375l103-78q-1-7-1-13.5v-27q0-6.5 1-13.5L78-585l110-190 119 50q11-8 23-15t24-12l16-128h220l16 128q13 5 24.5 12t22.5 15l119-50 110 190-103 78q1 7 1 13.5v27q0 6.5-2 13.5l103 78-110 190-118-50q-11 8-23 15t-24 12L590-80H370Zm70-80h79l14-106q31-8 57.5-23.5T639-327l99 41 39-68-86-65q5-14 7-29.5t2-31.5q0-16-2-31.5t-7-29.5l86-65-39-68-99 42q-22-23-48.5-38.5T533-694l-13-106h-79l-14 106q-31 8-57.5 23.5T321-633l-99-41-39 68 86 64q-5 15-7 30t-2 32q0 16 2 31t7 30l-86 65 39 68 99-42q22 23 48.5 38.5T427-266l13 106Zm42-180q58 0 99-41t41-99q0-58-41-99t-99-41q-59 0-99.5 41T342-480q0 58 40.5 99t99.5 41Zm-2-140Z'
		}
	}
] as const satisfies readonly Destination[];

/** A top-level destination's id. */
export type Page = (typeof list)[number]['id'];

/** The destinations, in the navigation bar's order. */
export const destinations: readonly (Destination & { id: Page })[] = list;

/** The destination `pathname` is on or under; Home for any path outside them. */
export function destinationOf(pathname: string): Destination & { id: Page } {
	const first = pathname.split('/').filter(Boolean)[0] ?? 'home';
	return destinations.find((destination) => destination.id === first) ?? destinations[0];
}

/** The destination with `id`. */
export function destination(id: Page): Destination & { id: Page } {
	return destinations.find((candidate) => candidate.id === id)!;
}
