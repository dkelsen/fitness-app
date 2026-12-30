import { setParts, setText } from '#lib/training/set-values.js';
import type { SetBox } from '#lib/training/training.js';

export const TODAY = '2026-12-30';

export interface Row {
	id: string;
	exercise: string;
	supersetId: string;
	label: string;
	boxes: SetBox[];
	swappedOut: { id: string; exercise: string; boxes: SetBox[] }[];
	note?: string;
	range?: string;
}

export interface Session {
	id: string;
	name: string;
	date: string;
	cycleId?: string;
	week?: number;
	day?: number;
	redone?: boolean;
	rows: Row[];
}

export interface Cycle {
	id: string;
	program: string;
	archived: boolean;
	status: 'Running' | 'Finished' | 'Ended early';
	weeks: number;
	rotation: string[];
	skipped: string[];
	start: string;
	end?: string;
}

interface Planned {
	exercise: string;
	weight?: number;
	reps: number;
	sets?: number;
	timed?: boolean;
	superset?: string;
}

const press = (exercise: string, weight: number, reps = 8, superset = ''): Planned => ({
	exercise,
	weight,
	reps,
	superset
});
const body = (exercise: string, reps: number, superset = ''): Planned => ({
	exercise,
	reps,
	superset
});
const held = (exercise: string, seconds: number, superset = ''): Planned => ({
	exercise,
	reps: seconds,
	timed: true,
	superset
});

const DAYS: Record<string, Planned[]> = {
	Push: [
		press('Barbell Bench Press', 70, 6),
		press('Seated Dumbbell Shoulder Press', 22, 8),
		press('Cable Lateral Raise', 10, 12, 's1'),
		body('Dip', 9, 's1')
	],
	Pull: [
		body('Pull-up', 7),
		press('Barbell Row', 60, 8),
		press('Face Pull', 25, 12, 's1'),
		press('Dumbbell Curl', 14, 10, 's1')
	],
	Legs: [
		press('Barbell Back Squat', 90, 5),
		press('Romanian Deadlift', 80, 8),
		press('Leg Press', 150, 10),
		held('Plank', 45)
	],
	'Full Body A': [
		press('Barbell Back Squat', 95, 5),
		press('Barbell Bench Press', 72.5, 6),
		press('Barbell Row', 62.5, 8),
		held('Plank', 50)
	],
	'Full Body B': [
		press('Deadlift', 120, 4),
		press('Overhead Press', 45, 6),
		body('Chin-up', 6),
		body('Hanging Leg Raise', 10)
	],
	'Posterior Chain, Grip and Everything I Skipped Earlier in the Week': [
		press('Romanian Deadlift', 85, 8),
		press('Chest-Supported Incline Dumbbell Row with Neutral Grip', 28, 10),
		held('Dead Hang', 35, 's1'),
		body('Back Extension', 12, 's1')
	],
	'Upper A': [
		press('Barbell Bench Press', 77.5, 6),
		press('Barbell Row', 70, 8),
		press('Seated Dumbbell Shoulder Press', 24, 8),
		press('Triceps Pushdown', 30, 12, 's1'),
		press('Dumbbell Curl', 15, 10, 's1')
	],
	'Lower A': [
		press('Barbell Back Squat', 102.5, 5),
		press('Romanian Deadlift', 90, 8),
		press('Leg Curl', 45, 12),
		held('Plank', 60)
	],
	'Upper B': [
		press('Overhead Press', 47.5, 6),
		body('Pull-up', 8),
		press('Incline Dumbbell Press', 28, 8),
		press('Cable Row', 60, 10)
	],
	'Lower B': [
		press('Deadlift', 132.5, 4),
		press('Leg Press', 170, 10),
		press('Standing Calf Raise', 80, 12),
		body('Hanging Leg Raise', 12)
	]
};

export const CYCLES: Cycle[] = [
	{
		id: 'ul',
		program: 'Upper / Lower',
		archived: false,
		status: 'Running',
		weeks: 8,
		rotation: ['Upper A', 'Lower A', 'Upper B', 'Lower B'],
		skipped: [],
		start: '2026-11-16'
	},
	{
		id: 'fb',
		program: 'Full Body Strength Foundation with Extra Posterior Chain and Grip Work',
		archived: false,
		status: 'Ended early',
		weeks: 8,
		rotation: [
			'Full Body A',
			'Full Body B',
			'Posterior Chain, Grip and Everything I Skipped Earlier in the Week'
		],
		skipped: ['3-2'],
		start: '2026-08-31',
		end: '2026-10-05'
	},
	{
		id: 'ppl',
		program: 'Push Pull Legs',
		archived: true,
		status: 'Finished',
		weeks: 6,
		rotation: ['Push', 'Pull', 'Legs'],
		skipped: [],
		start: '2026-01-12',
		end: '2026-02-21'
	}
];

export function plusDays(date: string, days: number): string {
	const at = new Date(`${date}T12:00:00Z`);
	at.setUTCDate(at.getUTCDate() + days);
	return at.toISOString().slice(0, 10);
}

function boxes(plan: Planned, progress: number, logged: number): SetBox[] {
	const sets = plan.sets ?? 3;
	return Array.from({ length: sets }, (_, at) => {
		if (at >= logged) return { number: at + 1, logged: undefined, text: '–' };
		const weight = plan.weight === undefined ? null : plan.weight + progress * 2.5;
		const count = plan.reps + (at === 0 ? 1 : at === 2 ? -1 : 0) + (plan.timed ? progress * 2 : 0);
		const set = { weight, count };
		return {
			number: at + 1,
			logged: { weight: String(weight ?? ''), count: String(count) },
			text: setText(set, !!plan.timed),
			parts: setParts(set, !!plan.timed)
		};
	});
}

interface Twist {
	missing?: boolean;
	swap?: boolean;
	note?: boolean;
}

function rowsOf(id: string, name: string, progress: number, twist: Twist): Row[] {
	const plan = DAYS[name];
	let single = 0;
	return plan.map((planned, at) => {
		const letter = String.fromCharCode(65 + (planned.superset ? plan.length - 2 : single++));
		const label = planned.superset ? `${letter}${at === plan.length - 2 ? 1 : 2}` : letter;
		const logged = twist.missing && at >= plan.length - 2 ? (at === plan.length - 2 ? 1 : 0) : 3;
		const swapped = twist.swap && at === 1;
		return {
			id: `${id}-${at}`,
			exercise: swapped ? `Machine ${planned.exercise.replace(/^\w+ /, '')}` : planned.exercise,
			supersetId: planned.superset ?? '',
			label,
			range: planned.timed ? '40–60 s' : `${planned.reps - 1}–${planned.reps + 1}`,
			boxes: boxes(planned, progress, logged),
			swappedOut: swapped
				? [{ id: `${id}-old`, exercise: planned.exercise, boxes: boxes(planned, progress, 1) }]
				: [],
			note:
				twist.note && at === 0
					? 'Felt easy, go heavier next time. Keep the elbows tucked and pause at the bottom.'
					: undefined
		};
	});
}

function cycleSessions(
	cycle: Cycle,
	weekdays: number[],
	count: number,
	extra: (at: number) => Twist
): Session[] {
	const perWeek = cycle.rotation.length;
	const result: Session[] = [];
	for (let at = 0; result.length < count; at++) {
		const week = Math.floor(at / perWeek) + 1;
		const day = (at % perWeek) + 1;
		if (cycle.skipped.includes(`${week}-${day}`)) continue;
		const name = cycle.rotation[day - 1];
		const id = `${cycle.id}-${week}-${day}`;
		result.push({
			id,
			name,
			date: plusDays(cycle.start, (week - 1) * 7 + weekdays[day - 1]),
			cycleId: cycle.id,
			week,
			day,
			rows: rowsOf(id, name, Math.floor((week - 1) / 2), extra(result.length))
		});
	}
	return result;
}

function free(id: string, date: string, from: string): Session {
	const rows = rowsOf(id, from, 0, {})
		.slice(0, 2)
		.map((row) => ({ ...row, range: undefined }));
	return { id, name: 'Free Lifting Session', date, rows };
}

const twists = (at: number): Twist => ({
	missing: at % 9 === 4,
	swap: at % 11 === 6,
	note: at % 5 === 2
});

function allSessions(): Session[] {
	const [ul, fb, ppl] = CYCLES;
	const first = cycleSessions(ppl, [0, 2, 4], 18, twists);
	const redone = first.find((session) => session.id === 'ppl-4-2')!;
	redone.redone = true;
	redone.rows = rowsOf(redone.id, redone.name, 0, { missing: true });
	const again: Session = {
		...redone,
		id: 'ppl-4-2-redo',
		redone: false,
		date: plusDays(redone.date, 3),
		rows: rowsOf('ppl-4-2-redo', redone.name, 1, { note: true })
	};
	const running = cycleSessions(ul, [0, 1, 3, 4], 26, twists);
	running.at(-1)!.rows = rowsOf('ul-7-2', 'Lower A', 3, { missing: true, swap: true, note: true });
	return [
		...first,
		again,
		...cycleSessions(fb, [0, 2, 5], 13, twists),
		...running,
		free('free-1', '2026-07-04', 'Push'),
		free('free-2', '2026-10-10', 'Pull'),
		free('free-3', '2026-12-01', 'Push')
	].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

type Shape = (at: number, set: number, session: Session) => [number | null, number];

function reshape(sessions: Session[], exercise: string, shape: Shape, timed = false) {
	const rows = sessions.toReversed().flatMap((session) =>
		session.rows
			.flatMap((row) => [row, ...row.swappedOut])
			.filter((row) => row.exercise === exercise && row.boxes.some((box) => box.logged))
			.map((row) => ({ session, row }))
	);
	rows.forEach(({ session, row }, at) => {
		row.boxes = row.boxes.map((box, set) => {
			if (!box.logged) return box;
			const [weight, count] = shape(at, set, session);
			const values = { weight, count };
			return {
				number: box.number,
				logged: { weight: String(weight ?? ''), count: String(count) },
				text: setText(values, timed),
				parts: setParts(values, timed)
			};
		});
	});
}

function shaped(sessions: Session[]): Session[] {
	const down = (set: number) => (set === 2 ? 1 : 0);
	reshape(sessions, 'Barbell Bench Press', (at, set) => [
		65 + Math.floor(at / 2) * 1.25,
		(at % 2 ? 7 : 6) - down(set)
	]);
	reshape(sessions, 'Overhead Press', (at, set) =>
		at < 6 ? [40 + at * 1.5, 6 - down(set)] : [47.5, 6 - down(set)]
	);
	let back = 0;
	reshape(sessions, 'Barbell Back Squat', (at, set, session) => {
		if (session.date < '2026-06-01') return [90 + at * 2.5, 5 - down(set)];
		if (set === 0) back += 1;
		return [80 + back * 1.25, 5 - down(set)];
	});
	reshape(sessions, 'Pull-up', (at, set) => [null, 5 + Math.floor(at / 3) - set]);
	reshape(sessions, 'Plank', (at, set) => [null, 40 + at * 2 - set * 3], true);

	for (const session of sessions) {
		for (const row of session.rows) {
			const target = [row, ...row.swappedOut].find((one) => one.exercise === 'Romanian Deadlift');
			if (!target || !row.range) continue;
			const [range, weight, reps] =
				session.cycleId === 'ul'
					? ['5–7', 102.5, 6]
					: session.cycleId === 'fb'
						? ['10–12', 75, 11]
						: ['8–10', 80, 9];
			row.range = range;
			target.boxes = target.boxes.map((box, set) => {
				if (!box.logged) return box;
				const heavier = weight + Math.floor(((session.week ?? 1) - 1) / 2) * 2.5;
				const values = { weight: heavier, count: reps + 1 - set };
				return {
					number: box.number,
					logged: { weight: String(values.weight), count: String(values.count) },
					text: setText(values, false),
					parts: setParts(values, false)
				};
			});
		}
	}

	const once = sessions.find((session) => session.id === 'free-3')!;
	once.rows.push({
		id: 'free-3-once',
		exercise: 'Hip Thrust',
		supersetId: '',
		label: 'C',
		swappedOut: [],
		boxes: [8, 8, 7].map((count, set) => ({
			number: set + 1,
			logged: { weight: '100', count: String(count) },
			text: setText({ weight: 100, count }, false),
			parts: setParts({ weight: 100, count }, false)
		}))
	});
	for (const [date, weight] of [
		['2025-12-29', 55],
		['2025-09-16', 50],
		['2025-06-10', 45]
	] as const) {
		const id = `free-${date}`;
		sessions.push({
			id,
			name: 'Free Lifting Session',
			date,
			rows: [
				{
					id: `${id}-row`,
					exercise: 'Barbell Row',
					supersetId: '',
					label: 'A',
					swappedOut: [],
					boxes: [9, 8, 7].map((count, set) => ({
						number: set + 1,
						logged: { weight: String(weight), count: String(count) },
						text: setText({ weight, count }, false),
						parts: setParts({ weight, count }, false)
					}))
				}
			]
		});
	}
	return sessions;
}

export type Data = 'empty' | 'one' | 'many';

const MANY = shaped(allSessions());
const SETS: Record<Data, Session[]> = { empty: [], one: MANY.slice(0, 1), many: MANY };

export const sessionsOf = (data: Data) => SETS[data];
export const sessionById = (id: string | null) => MANY.find((session) => session.id === id);
export const cycleById = (id: string | null | undefined) => CYCLES.find((cycle) => cycle.id === id);

export function cyclesOf(data: Data): Cycle[] {
	return CYCLES.filter((cycle) => SETS[data].some((session) => session.cycleId === cycle.id));
}

const format = (options: Intl.DateTimeFormatOptions) => {
	const formatter = new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' });
	return (date: string) => formatter.format(new Date(`${date}T12:00:00Z`)).replace(',', '');
};

export const shortDate = format({ day: 'numeric', month: 'short', year: 'numeric' });
export const longDate = format({
	weekday: 'short',
	day: 'numeric',
	month: 'long',
	year: 'numeric'
});
export const monthName = format({ month: 'long', year: 'numeric' });
export const weekday = format({ weekday: 'short' });

export const withoutThisYear = (date: string) =>
	date.replace(new RegExp(` ${TODAY.slice(0, 4)}$`), '');

export const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;

export function summaryOf({ rows }: Session): string {
	const all = rows.flatMap((row) => [...row.boxes, ...row.swappedOut.flatMap((old) => old.boxes)]);
	const logged = all.filter((box) => box.logged).length;
	const missing = rows.flatMap((row) => row.boxes).filter((box) => !box.logged).length;
	const sets = `${plural(rows.length, 'Exercise')} · ${plural(logged, 'Set')}`;
	return missing ? `${sets} · ${plural(missing, 'Set')} missing` : sets;
}

export function rowOf(session: Session) {
	const cycle = cycleById(session.cycleId);
	return {
		program: cycle?.program,
		archived: !!cycle?.archived,
		lines: [placeOf(session) + (session.redone ? ' · Redone later' : ''), summaryOf(session)]
	};
}

export function placeOf({ week, day }: Session): string {
	return week
		? `Cycle\u00a0Week\u00a0${week} ·\u00a0Cycle\u00a0Day\u00a0${day}`
		: 'Not part of a Cycle';
}
