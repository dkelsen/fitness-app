import type { CycleDayPlace, LoggingPlace } from './training.js';

export function searchOf({ cycleId, week, day, redoOf }: LoggingPlace): string {
	const search = `cycle=${encodeURIComponent(cycleId)}&week=${week}&day=${day}`;
	return redoOf ? `${search}&redo=${encodeURIComponent(redoOf)}` : search;
}

interface PlaceOn {
	'/cycle-day': CycleDayPlace;
	'/logging': LoggingPlace;
}

export function pathTo<Page extends keyof PlaceOn>(page: Page, place: PlaceOn[Page]) {
	return `${page}?${searchOf(place)}` as const;
}

export function placeIn(search: Pick<URLSearchParams, 'get'>): LoggingPlace {
	return {
		cycleId: search.get('cycle') ?? '',
		week: Number(search.get('week')),
		day: Number(search.get('day')),
		redoOf: search.get('redo') ?? undefined
	};
}
