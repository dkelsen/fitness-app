import type { Attachment } from 'svelte/attachments';
import { giveFocus } from './focus.js';

const STOPS = 'a[href], [data-list-stop], button[aria-haspopup="menu"]';

function stopsIn(row: Element): HTMLElement[] {
	return [...row.querySelectorAll<HTMLElement>(STOPS)].filter(
		(stop) => !stop.closest('[role=menu]')
	);
}

export function listKeys(rows: string): Attachment<HTMLElement> {
	return (row) => {
		function keydown(event: KeyboardEvent) {
			const from = event.target as HTMLElement;
			if (event.defaultPrevented) return;
			if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
			const stops = stopsIn(row);
			const at = stops.indexOf(from);
			if (at < 0) return;
			if (event.key === ' ' && from instanceof HTMLAnchorElement) {
				event.preventDefault();
				from.click();
				return;
			}
			let to: HTMLElement | undefined;
			if (event.key === 'ArrowRight') to = stops[at + 1];
			else if (event.key === 'ArrowLeft') to = stops[at - 1];
			else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
				const region = row.closest('main, [role=dialog]') ?? document;
				const all = [...region.querySelectorAll(rows)];
				const next = all[all.indexOf(row.closest(rows)!) + (event.key === 'ArrowDown' ? 1 : -1)];
				to = next && stopsIn(next)[0];
			} else return;
			if (!to) return;
			event.preventDefault();
			giveFocus(to);
		}
		row.addEventListener('keydown', keydown);
		return () => row.removeEventListener('keydown', keydown);
	};
}
