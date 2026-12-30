import {
	plusDays,
	sessionsOf,
	shortDate,
	TODAY,
	withoutThisYear,
	type Data,
	type Session
} from './fixtures.js';

export interface LiftSet {
	weight: number | null;
	count: number;
	text: string;
}

export interface Time {
	session: Session;
	sets: LiftSet[];
	range: string;
}

export interface Lift {
	id: string;
	name: string;
	measure: 'weight' | 'reps' | 'seconds';
	ranged: boolean;
	times: Time[];
}

const slug = (name: string) => name.toLowerCase().replaceAll(/[^a-z]+/g, '-');

export function liftsOf(data: Data): Lift[] {
	const found: Record<string, Lift> = {};
	for (const session of sessionsOf(data)) {
		for (const row of session.rows.flatMap((one) => [
			one,
			...one.swappedOut.map((old) => ({ ...old, range: one.range }))
		])) {
			const sets = row.boxes.flatMap((box) =>
				box.logged
					? [
							{
								weight: box.logged.weight ? Number(box.logged.weight) : null,
								count: Number(box.logged.count),
								text: box.text
							}
						]
					: []
			);
			if (!sets.length) continue;
			const timed = sets[0].text.endsWith(' s');
			const lift = (found[row.exercise] ??= {
				id: slug(row.exercise),
				name: row.exercise,
				measure: timed ? 'seconds' : sets[0].weight === null ? 'reps' : 'weight',
				ranged: false,
				times: []
			});
			const range = row.range
				? `Rep Range ${row.range}`.replace(/^Rep (.* s)$/, 'Time $1')
				: 'No Rep Range';
			lift.times.push({ session, sets, range });
		}
	}
	return Object.values(found).map((lift) => ({
		...lift,
		ranged: new Set(lift.times.map((time) => time.range)).size > 1
	}));
}

export const liftById = (data: Data, id: string | undefined) =>
	liftsOf(data).find((lift) => lift.id === id);

export function heaviest({ sets }: Time): LiftSet {
	return sets.reduce((best, set) =>
		(set.weight ?? 0) > (best.weight ?? 0) ||
		((set.weight ?? 0) === (best.weight ?? 0) && set.count > best.count)
			? set
			: best
	);
}

export const valueOf = (lift: Lift, time: Time) =>
	lift.measure === 'weight' ? heaviest(time).weight! : heaviest(time).count;

export const amount = (lift: Lift, value: number) =>
	`${value}${lift.measure === 'weight' ? ' kg' : lift.measure === 'reps' ? ' reps' : ' s'}`;

export function bestOf(lift: Lift): Time {
	return lift.times.reduce((best, time) => {
		const by = valueOf(lift, time) - valueOf(lift, best);
		return by > 0 || (by === 0 && heaviest(time).count > heaviest(best).count) ? time : best;
	});
}

type Unit = 'kg' | 'rep' | 's' | 'Set';

function arrow(by: number, unit: Unit): string {
	const size = Math.abs(by);
	const plural = size !== 1 && (unit === 'rep' || unit === 'Set') ? 's' : '';
	return `${by > 0 ? '▲' : '▼'} ${size} ${unit}${plural}`;
}

const unitOf = (lift: Lift): Unit =>
	lift.measure === 'weight' ? 'kg' : lift.measure === 'seconds' ? 's' : 'rep';

export function changeFrom(lift: Lift, time: Time, before: Time | undefined): string {
	if (!before) return 'First time';
	const changes: string[] = [];
	const total = ({ sets }: Time) => sets.reduce((sum, set) => sum + set.count, 0);
	if (lift.measure === 'weight') {
		const weight = heaviest(time).weight! - heaviest(before).weight!;
		if (weight) changes.push(arrow(weight, 'kg'));
	}
	const sets = time.sets.length - before.sets.length;
	const count = total(time) - total(before);
	if (count && !sets) changes.push(arrow(count, lift.measure === 'seconds' ? 's' : 'rep'));
	if (sets) changes.push(arrow(sets, 'Set'));
	return changes.join(' · ') || '= Same';
}

export function trendOf(lift: Lift): string {
	if (lift.times.length === 1) return 'Done once';
	const back = lift.times[Math.min(5, lift.times.length - 1)];
	const by = valueOf(lift, lift.times[0]) - valueOf(lift, back);
	const since = `since ${withoutThisYear(shortDate(back.session.date))}`;
	return `${by ? arrow(by, unitOf(lift)) : '= Same'} ${since}`;
}

export type Period = '3' | '12' | 'all';

const AGO: Record<Period, string> = { '3': '3 months ago', '12': '1 year ago', all: 'First time' };
const IN: Record<Period, string> = { '3': '3 months', '12': '1 year', all: 'all time' };

const performance = (time: Time) => heaviest(time).text.replaceAll(' ', '\u00a0');

function claimOf(lift: Lift, from: Time, to: Time): string | undefined {
	const a = heaviest(from);
	const b = heaviest(to);
	const weight = (b.weight ?? 0) - (a.weight ?? 0);
	const count = b.count - a.count;
	if (weight * count < 0) return;
	if (weight) return arrow(weight, 'kg');
	if (!count) return '= Same';
	return arrow(count, lift.measure === 'seconds' ? 's' : 'rep');
}

export function progressOf(lift: Lift, period: Period) {
	const times = lift.times.toReversed();
	const first = times[0];
	const latest = times.at(-1)!;
	const cutoff =
		period === 'all' ? first.session.date : plusDays(TODAY, period === '3' ? -91 : -365);
	const day = (date: string) => Date.parse(date);
	const inPeriod = times.filter((time) => time.session.date >= cutoff);

	if (times.length === 1) {
		return {
			shown: times,
			answer: `Done once: ${performance(latest)}`,
			dates: shortDate(latest.session.date)
		};
	}
	if (!inPeriod.length) {
		return {
			shown: [],
			answer: `Not done in the last ${IN[period]}`,
			dates: `Last time ${performance(latest)}, ${shortDate(latest.session.date)}`
		};
	}
	const newer = first.session.date >= cutoff;
	const from = newer
		? first
		: times
				.slice(0, -1)
				.reduce((near, time) =>
					Math.abs(day(time.session.date) - day(cutoff)) <
					Math.abs(day(near.session.date) - day(cutoff))
						? time
						: near
				);
	const recent = latest.session.date >= plusDays(TODAY, -28);
	const near = (date: string) => Math.abs(day(date) - day(cutoff)) <= 14 * 86_400_000;
	const ago =
		near(from.session.date) && !near(latest.session.date)
			? AGO[period]
			: withoutThisYear(shortDate(from.session.date));
	const ranges =
		from.range === latest.range
			? ''
			: ` · ${from.range}, then ${latest.range.replace(/^(Rep|Time) Range /, '')}`;
	return {
		shown: times.filter(
			(time) => time.session.date >= cutoff || time.session.date >= from.session.date
		),
		from,
		answer: `${period === 'all' ? AGO.all : ago} ${performance(from)}, ${recent ? 'now' : 'last time'} ${performance(latest)}`,
		claim: claimOf(lift, from, latest),
		dates: `${shortDate(from.session.date)} and ${shortDate(latest.session.date)}${ranges}`
	};
}

export function periodsOf(lift: Lift): Period[] {
	const result = (period: Period) => {
		const { shown, from } = progressOf(lift, period);
		return [from, ...shown].map((time) => time?.session.id).join();
	};
	const [short, year, all] = (['3', '12', 'all'] as const).map(result);
	const periods: Period[] = ['3'];
	if (year !== short && year !== all) periods.push('12');
	if (all !== short) periods.push('all');
	return periods;
}
