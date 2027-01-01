import { setText } from '#lib/training/set-values.js';

export const TODAY = '2026-12-31';

export type Measure = 'weight' | 'reps' | 'seconds';

export interface Performed {
	weight: number | null;
	count: number;
}

export interface Time {
	date: string;
	sets: Performed[];
}

export interface Lift {
	slug: string;
	name: string;
	measure: Measure;
	times: Time[];
}

function daysBefore(days: number): string {
	const at = new Date(`${TODAY}T12:00:00Z`);
	at.setUTCDate(at.getUTCDate() - days);
	return at.toISOString().slice(0, 10);
}

const ago = (date: string) =>
	Math.round((Date.parse(TODAY) - Date.parse(date)) / (24 * 60 * 60 * 1000));

function written(date: string, sets: string): Time {
	return {
		date,
		sets: sets.split(' ').map((set) => {
			const [count, weight] = set.split('x').reverse().map(Number);
			return { weight: weight ?? null, count };
		})
	};
}

function lift(name: string, measure: Measure, times: Time[]): Lift {
	return {
		slug: name.toLowerCase().replaceAll(/[^a-z]+/g, '-'),
		name,
		measure,
		times: times.toSorted((a, b) => a.date.localeCompare(b.date))
	};
}

function weekly(latest: number, every: number, sets: string[]): Time[] {
	return sets.toReversed().map((one, at) => written(daysBefore(latest + at * every), one));
}

const SQUAT: [string, string][] = [
	['2025-10-14', '40x10 40x10 40x9'],
	['2025-11-18', '42.5x10 42.5x9'],
	['2026-02-10', '45x10 45x10 45x8'],
	['2026-05-12', '47.5x8 47.5x8'],
	['2026-07-28', '47.5x10 47.5x9 47.5x9'],
	['2026-08-11', '50x10 50x10'],
	['2026-08-25', '50x11 50x10 50x9'],
	['2026-09-08', '52.5x10 52.5x9'],
	['2026-09-22', '55x9 55x8 52.5x10'],
	['2026-10-06', '55x10 55x10 55x9'],
	['2026-10-20', '60x8 60x8 57.5x8'],
	['2026-11-03', '62.5x7 62.5x6 60x7'],
	['2026-11-17', '65x6 65x5 62.5x6'],
	['2026-11-24', '67.5x5 67.5x5 65x5'],
	['2026-12-01', '70x5 70x4 67.5x5 67.5x5 65x5'],
	['2026-12-15', '55x9 55x8 52.5x9 52.5x8'],
	['2026-12-22', '55x10 55x9'],
	['2026-12-29', '57.5x9 57.5x8 55x9']
];

const rows = Array.from({ length: 64 }, (_, at) => {
	const weight = 40 + Math.floor(at / 5) * 2.5;
	const reps = 8 + ([0, 1, 2, 0, 1][at % 5] ?? 0);
	return `${weight}x${reps} ${weight}x${reps - 1} ${weight - 2.5}x${reps}`;
});

const LIFTS: Lift[] = [
	lift(
		'Barbell Back Squat',
		'weight',
		SQUAT.map(([date, sets]) => written(date, sets))
	),
	lift(
		'Barbell Bench Press',
		'weight',
		weekly(3, 7, [
			'40x8 40x8 40x7',
			'42.5x8 42.5x7',
			'42.5x8 42.5x8 42.5x7',
			'45x7 45x7 42.5x8',
			'45x8 45x8 45x7',
			'47.5x7 47.5x6 45x8',
			'47.5x8 47.5x7',
			'47.5x8 47.5x8 47.5x8',
			'50x7 50x6 47.5x8',
			'50x8 50x7 50x6',
			'52.5x8 52.5x7 50x8'
		])
	),
	lift(
		'Romanian Deadlift',
		'weight',
		weekly(2, 7, [
			'60x10 60x10 60x9',
			'65x9 65x9 65x8',
			'65x10 65x9',
			'70x8 70x8 70x8',
			'72.5x8 72.5x8',
			'75x8 75x7 70x10',
			'72.5x10 72.5x9',
			'77.5x8 77.5x8 75x8',
			'80x8 80x7'
		])
	),
	lift(
		'Leg Curl',
		'weight',
		weekly(2, 7, [
			'37.5x10 37.5x9 35x10',
			'37.5x11 37.5x10',
			'37.5x11 37.5x10 35x12',
			'37.5x10 37.5x10',
			'35x13 35x12',
			'37.5x10 37.5x9 35x10',
			'37.5x11 37.5x10',
			'37.5x11 37.5x11 35x11',
			'37.5x11 37.5x9'
		])
	),
	lift(
		'Pull-up',
		'reps',
		weekly(5, 7, [
			'5 4 4',
			'5 5 4 4 3 3',
			'6',
			'6 5 5',
			'6 6 5',
			'7 5 5 4',
			'7 6 5',
			'8 6 6',
			'9 7 6'
		])
	),
	lift(
		'Seated Dumbbell Shoulder Press',
		'weight',
		weekly(3, 7, [
			'20x10 20x9',
			'20x10 20x10 20x8',
			'22x8 22x7 20x9',
			'22x8 22x8 22x7',
			'22x7 22x7',
			'22x8 22x7 20x10',
			'22x8 22x8',
			'22x7 22x6 20x9',
			'22x8 22x7 22x6'
		])
	),
	lift('Dumbbell Curl', 'weight', [
		written(daysBefore(190), '16x8 16x7 14x9'),
		written(daysBefore(160), '17.5x8 17.5x6 16x8'),
		written(daysBefore(130), '16x10 16x9'),
		...weekly(5, 9, [
			'16x10 16x9 16x8',
			'16x10 16x8',
			'15x10 15x10 14x10',
			'15x10 15x9',
			'14x11 14x10 14x9',
			'14x10 14x10',
			'12.5x11 12.5x10 12.5x9',
			'12.5x10 12.5x9'
		])
	]),
	lift(
		'Plank',
		'seconds',
		weekly(9, 7, [
			'60 50 45',
			'70 55 50',
			'75 60',
			'65 60 50',
			'60 50 45',
			'55 50 45',
			'50 45 40',
			'45 40 35'
		])
	),
	lift('Barbell Row', 'weight', weekly(6, 7, rows)),
	lift('Hip Thrust', 'weight', [written(daysBefore(12), '100x8 100x8 100x7')])
];

export type Data = 'many' | 'empty';

export const liftsOf = (data: Data): Lift[] =>
	data === 'empty'
		? []
		: LIFTS.toSorted((a, b) => b.times.at(-1)!.date.localeCompare(a.times.at(-1)!.date));

export const liftBySlug = (slug: string | undefined) => LIFTS.find((one) => one.slug === slug);

export function heaviest(sets: Performed[]): Performed {
	return sets.reduce((best, set) => {
		const more = (set.weight ?? 0) - (best.weight ?? 0) || set.count - best.count;
		return more > 0 ? set : best;
	});
}

export const heaviestOf = (times: Time[]) => heaviest(times.flatMap((time) => time.sets));

export const valueOf = (lift: Lift, time: Time) => {
	const set = heaviest(time.sets);
	return lift.measure === 'weight' ? set.weight! : set.count;
};

export const textOf = (lift: Lift, set: Performed) => setText(set, lift.measure === 'seconds');

export type Direction = 'up' | 'down' | 'flat';

const beats = (a: Performed, b: Performed) => {
	const weight = (a.weight ?? 0) - (b.weight ?? 0);
	const count = a.count - b.count;
	return (weight > 0 && count >= 0) || (weight === 0 && count > 0);
};

const within = (lift: Lift, from: number, to: number) =>
	lift.times.filter((time) => ago(time.date) >= from && ago(time.date) < to);

export function comparisonOf(lift: Lift) {
	const recentTimes = within(lift, 0, 28);
	const earlierTimes = within(lift, 28, 84);
	const recent = recentTimes.length ? heaviestOf(recentTimes) : undefined;
	const earlier = earlierTimes.length ? heaviestOf(earlierTimes) : undefined;
	let direction: Direction = 'flat';
	if (recent && earlier) {
		if (beats(recent, earlier)) direction = 'up';
		else if (beats(earlier, recent)) direction = 'down';
	}
	return { recent, earlier, direction };
}

export const lineOf = (lift: Lift) => within(lift, 0, 84);

const PERIODS = [
	{ label: '3 months', days: 92 },
	{ label: '6 months', days: 183 },
	{ label: '1 year', days: 366 }
];

export interface Period {
	label: string;
	times: Time[];
}

export function periodsOf(lift: Lift): Period[] {
	const shorter = PERIODS.map(({ label, days }) => ({
		label,
		times: within(lift, 0, days)
	})).filter(({ times }) => times.length > 0 && times.length < lift.times.length);
	return [...shorter, { label: 'All', times: lift.times }];
}

const format = (options: Intl.DateTimeFormatOptions) => {
	const formatter = new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' });
	return (date: string) => formatter.format(new Date(`${date}T12:00:00Z`)).replace(',', '');
};

const thisYear = format({ weekday: 'short', day: 'numeric', month: 'long' });
const otherYear = format({ weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });

export const dayOf = (date: string) =>
	date.startsWith(TODAY.slice(0, 4)) ? thisYear(date) : otherYear(date);

export function agoOf(date: string): string {
	const days = ago(date);
	if (days === 0) return 'Today';
	if (days === 1) return 'Yesterday';
	if (days < 14) return `${days} days ago`;
	if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
	return `${Math.floor(days / 30)} months ago`;
}
