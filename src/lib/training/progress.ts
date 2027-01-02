import { EXERCISE } from '#lib/exercises/exercises.js';
import { searchExercises } from '#lib/exercises/search.js';
import { PROGRAM } from '#lib/programs/programs.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { loggedSets, readLogged, type LiftingSession, type LoggedSet } from './records.js';
import { readSessions } from './running.js';
import { boxOf, type SetBox } from './set-boxes.js';
import { setText } from './set-values.js';
import { resultsOf, setKey, shownSets } from './state.js';

export interface ProgressRow {
	exerciseId: string;
	name: string;
	archived: boolean;
	since: string;
	line: ProgressLine;
}

export interface ProgressLine {
	trend: 'up' | 'down' | 'flat';
	points: { day: string; value: number }[];
}

export interface ProgressDay {
	date: string;
	sessions: { name?: string; boxes: SetBox[] }[];
}

interface ChartPoint {
	day: string;
	date: string;
	value: number;
	text: string;
}

export interface ProgressChart {
	name: string;
	points: ChartPoint[];
}

export interface ExerciseProgress {
	name: string;
	archived: boolean;
	latest: string;
	best: string;
	chart: ProgressChart;
	days: ProgressDay[];
}

export interface Today {
	now: number;
	timeZone: string;
}

const DAY_MS = 24 * 3_600_000;
export const CHART_PERIODS = ['3 months', '6 months', '1 year', 'All'] as const;
export type ChartPeriod = (typeof CHART_PERIODS)[number];
export const DEFAULT_CHART_PERIOD: ChartPeriod = '3 months';
const PERIOD_MONTHS = { '3 months': 3, '6 months': 6, '1 year': 12, All: undefined };
const LINE_DAYS = 12;
const RECENT_DAYS = 4;

function dayIn(timeZone: string): (time: number) => string {
	const format = new Intl.DateTimeFormat('en-CA', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	});
	return (time) => format.format(time);
}

function sinceText(days: number): string {
	if (days <= 0) return 'Today';
	if (days === 1) return 'Yesterday';
	if (days < 14) return `${days} days ago`;
	if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
	return `${Math.floor(days / 30)} months ago`;
}

function finishTime(session: LiftingSession, sets: readonly LoggedSet[]): number {
	return session.finishedAt ?? Math.max(...sets.map((set) => set.savedAt));
}

interface Logged {
	set: LoggedSet;
	loggedAt: number;
}

function inLoggedOrder(sets: readonly LoggedSet[]): Logged[] {
	const first = new Map<string, number>();
	for (const { prescriptionCopyId, number, savedAt } of sets) {
		const key = setKey(prescriptionCopyId, number);
		first.set(key, Math.min(savedAt, first.get(key) ?? savedAt));
	}
	return [...shownSets(sets)]
		.map(([key, set]) => ({ set, loggedAt: first.get(key)! }))
		.sort((a, b) => a.loggedAt - b.loggedAt || a.set.number - b.set.number);
}

interface Result {
	name: string;
	time: number;
	sets: Map<string, Logged[]>;
}

async function readResults(read: ReadRecords): Promise<Result[]> {
	const [{ finished }, logged] = await Promise.all([
		read(PROGRAM.name).then((programs) => readSessions(read, programs)),
		readLogged(read)
	]);
	const copyOf = new Map(logged.copies.map((copy) => [copy.id, copy]));
	const setsOf = Map.groupBy(
		logged.sets,
		(set) => copyOf.get(String(set.prescriptionCopyId))?.parentId
	);
	return resultsOf(finished).flatMap((session) => {
		const own = loggedSets(setsOf.get(session.id) ?? []);
		if (!own.length) return [];
		const sets = new Map<string, LoggedSet[]>();
		for (const set of own) {
			const exerciseId = String(copyOf.get(set.prescriptionCopyId)?.exerciseId);
			sets.set(exerciseId, [...(sets.get(exerciseId) ?? []), set]);
		}
		const shown = new Map([...sets].map(([id, done]) => [id, inLoggedOrder(done)]));
		return [{ name: session.name, time: finishTime(session, own), sets: shown }];
	});
}

function heaviest(sets: readonly LoggedSet[], timed: boolean): LoggedSet {
	const ranks = ({ weight, count }: LoggedSet) =>
		timed ? [count, weight ?? 0] : [weight ?? 0, count];
	return sets.reduce((best, set) => {
		const [first, second] = ranks(set);
		const [firstOfBest, secondOfBest] = ranks(best);
		return (first - firstOfBest || second - secondOfBest) > 0 ? set : best;
	});
}

function dateText(time: number, { now, timeZone }: Today): string {
	const yearOf = (one: number) => dayIn(timeZone)(one).slice(0, 4);
	return new Intl.DateTimeFormat('en-GB', {
		timeZone,
		weekday: 'short',
		day: 'numeric',
		month: 'long',
		year: yearOf(time) === yearOf(now) ? undefined : 'numeric'
	})
		.format(time)
		.replace(',', '');
}

interface Day {
	day: string;
	sessions: { name: string; time: number; logged: Logged[] }[];
	heaviest: LoggedSet;
}

function daysOf(
	results: readonly Result[],
	exerciseId: string,
	timed: boolean,
	timeZone: string
): Day[] {
	const own = results
		.flatMap(({ name, time, sets }) => {
			const logged = sets.get(exerciseId);
			return logged ? [{ name, time, logged }] : [];
		})
		.sort((a, b) => a.logged[0].loggedAt - b.logged[0].loggedAt);
	const dayOf = dayIn(timeZone);
	return [...Map.groupBy(own, ({ time }) => dayOf(time))]
		.sort(([a], [b]) => b.localeCompare(a))
		.map(([day, sessions]) => {
			const sets = sessions.flatMap(({ logged }) => logged.map(({ set }) => set));
			return { day, sessions, heaviest: heaviest(sets, timed) };
		});
}

function byWeight(days: readonly Day[], timed: boolean): boolean {
	return !timed && days.some((day) => Boolean(day.heaviest.weight));
}

function beats(set: LoggedSet, other: LoggedSet, timed: boolean): boolean {
	const reps = set.count - other.count;
	if (timed) return reps > 0;
	const weight = (set.weight ?? 0) - (other.weight ?? 0);
	return (weight > 0 && reps >= 0) || (weight === 0 && reps > 0);
}

function trendOf(days: readonly Day[], timed: boolean): ProgressLine['trend'] {
	if (days.length <= RECENT_DAYS) return 'flat';
	const heaviestOf = (some: readonly Day[]) =>
		heaviest(
			some.map((day) => day.heaviest),
			timed
		);
	const recent = heaviestOf(days.slice(0, RECENT_DAYS));
	const before = heaviestOf(days.slice(RECENT_DAYS));
	if (beats(recent, before, timed)) return 'up';
	return beats(before, recent, timed) ? 'down' : 'flat';
}

function lineOf(days: readonly Day[], timed: boolean): ProgressLine {
	const weighted = byWeight(days, timed);
	const shown = days.slice(0, LINE_DAYS);
	return {
		trend: trendOf(shown, timed),
		points: shown.toReversed().map(({ day, heaviest: { weight, count } }) => ({
			day,
			value: weighted ? (weight ?? 0) : count
		}))
	};
}

export async function readProgress(
	read: ReadRecords,
	{ now, timeZone }: Today
): Promise<ProgressRow[]> {
	const [results, exercises] = await Promise.all([readResults(read), read(EXERCISE.name)]);
	const dayOf = dayIn(timeZone);
	const today = Date.parse(dayOf(now));
	return exercises
		.flatMap((exercise) => {
			if (typeof exercise.name !== 'string') return [];
			const timed = exercise.timed === true;
			const days = daysOf(results, exercise.id, timed, timeZone);
			if (!days.length) return [];
			const time = Math.max(...days[0].sessions.map((session) => session.time));
			const row = {
				exerciseId: exercise.id,
				name: exercise.name,
				archived: exercise.archived === true,
				since: sinceText((today - Date.parse(days[0].day)) / DAY_MS),
				line: lineOf(days, timed)
			};
			return [{ row, time }];
		})
		.sort((a, b) => b.time - a.time || a.row.name.localeCompare(b.row.name))
		.map(({ row }) => row);
}

function monthsBefore(day: string, months: number): string {
	const [year, month, date] = day.split('-').map(Number);
	const lastDate = new Date(Date.UTC(year, month - months, 0)).getUTCDate();
	const before = Date.UTC(year, month - 1 - months, Math.min(date, lastDate));
	return new Date(before).toISOString().slice(0, 10);
}

function daysInPeriod<T extends Day>(days: readonly T[], period: ChartPeriod): readonly T[] {
	const months = PERIOD_MONTHS[period];
	if (!months) return days;
	const start = monthsBefore(days[0].day, months);
	return days.filter(({ day }) => day >= start);
}

function chartOf(
	days: readonly (Day & { date: string })[],
	timed: boolean,
	period: ChartPeriod
): ProgressChart {
	const weighted = byWeight(days, timed);
	return {
		name: timed ? 'Longest Set (s)' : weighted ? 'Heaviest Set (kg)' : 'Most reps',
		points: daysInPeriod(days, period)
			.toReversed()
			.map(({ day, date, heaviest }) => ({
				day,
				date,
				value: weighted ? (heaviest.weight ?? 0) : heaviest.count,
				text: setText(heaviest, timed)
			}))
	};
}

export async function readExerciseProgress(
	read: ReadRecords,
	exerciseId: string,
	today: Today,
	period: ChartPeriod = DEFAULT_CHART_PERIOD
): Promise<ExerciseProgress | null> {
	const [results, exercises] = await Promise.all([readResults(read), read(EXERCISE.name)]);
	const exercise = exercises.find((one) => one.id === exerciseId);
	if (typeof exercise?.name !== 'string') return null;
	const timed = exercise.timed === true;
	const days = daysOf(results, exerciseId, timed, today.timeZone).map((day) => ({
		...day,
		date: dateText(day.sessions[0].time, today)
	}));
	if (!days.length) return null;
	const best = heaviest(
		days.map((day) => day.heaviest),
		timed
	);
	return {
		name: exercise.name,
		archived: exercise.archived === true,
		latest: setText(days[0].heaviest, timed),
		best: setText(best, timed),
		chart: chartOf(days, timed, period),
		days: days.map(({ date, sessions }) => ({
			date,
			sessions: sessions.map(({ name, logged }) => ({
				name: sessions.length > 1 ? name : undefined,
				boxes: logged.map(({ set }, at) => boxOf(at + 1, set, timed))
			}))
		}))
	};
}

export function searchProgress(rows: readonly ProgressRow[], query: string): ProgressRow[] {
	const { found, archived } = searchExercises(rows, query);
	const matches = new Set([...found, ...archived]);
	return rows.filter((row) => matches.has(row));
}
