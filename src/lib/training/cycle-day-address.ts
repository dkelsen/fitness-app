import type { CycleDayPlace } from './training.js';

export function searchOf({ cycleId, week, day }: CycleDayPlace): string {
	return `cycle=${encodeURIComponent(cycleId)}&week=${week}&day=${day}`;
}

export function placeIn(search: Pick<URLSearchParams, 'get'>): CycleDayPlace {
	return {
		cycleId: search.get('cycle') ?? '',
		week: Number(search.get('week')),
		day: Number(search.get('day'))
	};
}
