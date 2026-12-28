import type { CycleDayPlace } from './training.js';

export function searchOf({ cycleId, week, day }: CycleDayPlace): string {
	return `cycle=${encodeURIComponent(cycleId)}&week=${week}&day=${day}`;
}

type TrainingPage = '/cycle-day' | '/logging';

export function pathTo<Page extends TrainingPage>(page: Page, place: CycleDayPlace) {
	return `${page}?${searchOf(place)}` as const;
}

export function placeIn(search: Pick<URLSearchParams, 'get'>): CycleDayPlace {
	return {
		cycleId: search.get('cycle') ?? '',
		week: Number(search.get('week')),
		day: Number(search.get('day'))
	};
}
