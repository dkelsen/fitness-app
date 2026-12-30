import { plusDays, sessionsOf, shortDate, TODAY, type Data, type Session } from './fixtures.js';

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

const arrow = (by: number, unit: string) =>
	`${by > 0 ? '▲' : '▼'} ${Math.abs(by)}${unit} ${by > 0 ? 'more' : 'fewer'}`;

export function changeFrom(lift: Lift, time: Time, before: Time | undefined): string {
	if (!before) return 'First time';
	const changes: string[] = [];
	const shared = Math.min(time.sets.length, before.sets.length);
	const total = ({ sets }: Time) => sets.slice(0, shared).reduce((sum, set) => sum + set.count, 0);
	if (lift.measure === 'weight') {
		const weight = heaviest(time).weight! - heaviest(before).weight!;
		if (weight) changes.push(arrow(weight, ' kg'));
	}
	const count = total(time) - total(before);
	if (count)
		changes.push(
			arrow(
				count,
				lift.measure === 'seconds' ? ' s' : count === 1 || count === -1 ? ' rep' : ' reps'
			)
		);
	const sets = time.sets.length - before.sets.length;
	if (sets) changes.push(arrow(sets, Math.abs(sets) === 1 ? ' Set' : ' Sets'));
	return changes.join(' · ') || '= Same';
}

export function trendOf(lift: Lift): string {
	if (lift.times.length === 1) return 'Done once';
	const back = lift.times[Math.min(5, lift.times.length - 1)];
	const by = valueOf(lift, lift.times[0]) - valueOf(lift, back);
	const unit = amount(lift, Math.abs(by));
	const since = `since ${shortDate(back.session.date).replace(/ \d{4}$/, '')}`;
	return by ? `${by > 0 ? '▲' : '▼'} ${unit} ${since}` : `= No change ${since}`;
}

export type Period = '3' | '12' | 'all';

const AGO: Record<Period, string> = { '3': '3 months ago', '12': '1 year ago', all: 'First time' };
const IN: Record<Period, string> = { '3': '3 months', '12': '12 months', all: 'all time' };

function performance(lift: Lift, time: Time): string {
	const { weight, count } = heaviest(time);
	return lift.measure === 'weight'
		? `${weight}\u00a0×\u00a0${count}`
		: amount(lift, count).replace(' ', '\u00a0');
}

function claimOf(lift: Lift, from: Time, to: Time): string | undefined {
	const a = heaviest(from);
	const b = heaviest(to);
	const weight = (b.weight ?? 0) - (a.weight ?? 0);
	const count = b.count - a.count;
	if (weight * count < 0) return;
	if (weight) return `${weight > 0 ? '▲' : '▼'} ${Math.abs(weight)} kg`;
	if (!count) return '= Same';
	const unit = lift.measure === 'seconds' ? 's' : Math.abs(count) === 1 ? 'rep' : 'reps';
	return `${count > 0 ? '▲' : '▼'} ${Math.abs(count)} ${unit}`;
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
			answer: `Done once: ${performance(lift, latest)}`,
			dates: shortDate(latest.session.date)
		};
	}
	if (!inPeriod.length) {
		return {
			shown: [],
			answer: `Not done in the last ${IN[period]}`,
			dates: `Last time ${performance(lift, latest)}, ${shortDate(latest.session.date)}`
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
	const ranges =
		from.range === latest.range
			? ''
			: ` · ${from.range}, then ${latest.range.replace(/^(Rep|Time) Range /, '')}`;
	return {
		shown: times.filter(
			(time) => time.session.date >= cutoff || time.session.date >= from.session.date
		),
		answer: `${newer ? 'First time' : AGO[period]} ${performance(lift, from)}, ${recent ? 'now' : 'last time'} ${performance(lift, latest)}`,
		claim: claimOf(lift, from, latest),
		dates: `${shortDate(from.session.date)} and ${shortDate(latest.session.date)}${ranges}`
	};
}
