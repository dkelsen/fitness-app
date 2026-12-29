import type { PlannedDay } from '#lib/programs/programs.js';
import type { ClockOf, Shown } from '#lib/sync/store.js';
import type {
	Cycle,
	CycleDayPlace,
	LiftingSession,
	LoggedSet,
	SkippedCycleDay
} from './records.js';

export interface CycleDay {
	week: number;
	day: number;
	name: string;
	exercises: number;
	state: 'next' | 'open' | 'done' | 'skipped';
	redoOf?: string;
}

export interface MaybeArchived {
	id: string;
	archived?: unknown;
}

interface Started {
	id: string;
	startedAt: number;
}

export function laterThan(earlier: readonly number[], now: number): number {
	return earlier.filter(Number.isFinite).reduce((time, one) => Math.max(time, one + 1), now);
}

function byStartTime(a: Started, b: Started): number {
	return a.startedAt - b.startedAt || (a.id < b.id ? -1 : 1);
}

export function startedLast<T extends Started>(all: readonly T[]): T | undefined {
	return [...all].sort(byStartTime).at(-1);
}

export function hasProgram(cycle: Cycle, programs: readonly MaybeArchived[]): boolean {
	return programs.some(({ id, archived }) => id === cycle.programId && archived !== true);
}

function trainableCycle(
	cycles: readonly Cycle[],
	programs: readonly MaybeArchived[]
): Cycle | undefined {
	const last = startedLast(cycles);
	if (!last || last.endedEarlyInWeek !== undefined) return undefined;
	return hasProgram(last, programs) ? last : undefined;
}

function openSession(
	cycle: Cycle,
	sessions: readonly LiftingSession[]
): LiftingSession | undefined {
	const last = startedLast(sessions.filter(({ cycleId }) => cycleId === cycle.id));
	return last?.finishedAt === undefined ? last : undefined;
}

export function sessionInProgress(
	cycles: readonly Cycle[],
	programs: readonly MaybeArchived[],
	sessions: readonly LiftingSession[]
): LiftingSession | undefined {
	const cycle = trainableCycle(cycles, programs);
	return cycle && openSession(cycle, sessions);
}

function allClosed(cycle: Cycle, { skips, finished }: Trained): boolean {
	const closed = new Set([...skips, ...finished].map(placeKey));
	return placesIn(cycle).every((place) => closed.has(placeKey(place)));
}

export function isFinished(cycle: Cycle, trained: Trained): boolean {
	const { finished, session } = trained;
	if (openSession(cycle, session ? [...finished, session] : finished)) return false;
	return allClosed(cycle, trained);
}

export function runningCycle(
	programs: readonly MaybeArchived[],
	trained: Trained
): Cycle | undefined {
	const cycle = trainableCycle(trained.cycles, programs);
	return cycle && !isFinished(cycle, trained) ? cycle : undefined;
}

type JoinedSet = LoggedSet & { joined?: boolean };

export function shownSets(sets: readonly JoinedSet[]): Map<string, LoggedSet> {
	const byAge = [...sets].sort(
		(a, b) =>
			a.savedAt - b.savedAt ||
			Number(b.joined ?? false) - Number(a.joined ?? false) ||
			(a.id < b.id ? -1 : 1)
	);
	return new Map(byAge.map((set) => [setKey(set.prescriptionCopyId, set.number), set]));
}

export function sameTraining(
	earlier: LiftingSession,
	later: Pick<LiftingSession, 'startedAt'>
): boolean {
	return earlier.finishedAt === undefined || earlier.finishedAt > later.startedAt;
}

export function joinedInto(sessions: readonly LiftingSession[]): Map<string, string> {
	const joined = new Map<string, string>();
	const next = new Map<string, LiftingSession>();
	for (const session of [...sessions].sort(byStartTime).reverse()) {
		const later = next.get(placeKey(session));
		if (later && sameTraining(session, later)) {
			joined.set(session.id, joined.get(later.id) ?? later.id);
		}
		next.set(placeKey(session), session);
	}
	return joined;
}

export function emptiedAfter(
	sessions: readonly LiftingSession[],
	emptied: readonly LiftingSession[]
): Map<string, string> {
	const joined = joinedInto(sessions);
	return new Map(
		emptied.flatMap((session): [string, string][] => {
			const before = startedLast(
				sessions.filter((one) => samePlace(one, session) && byStartTime(one, session) < 0)
			);
			const goesOn = before && !joined.has(before.id) && sameTraining(before, session);
			return goesOn ? [[session.id, before.id]] : [];
		})
	);
}

export function hideClearedSets(records: Shown[], clockOf: ClockOf): Shown[] {
	const clearedAt = new Map<string, string>();
	const boxOf = (set: Shown) => setKey(String(set.prescriptionCopyId), Number(set.number));
	for (const set of records) {
		if (set.deleted !== true) continue;
		const clock = clockOf(set.id, 'deleted') ?? '';
		if (clock > (clearedAt.get(boxOf(set)) ?? '')) clearedAt.set(boxOf(set), clock);
	}
	if (!clearedAt.size) return records;
	return records.filter((set) => {
		const cleared = clearedAt.get(boxOf(set));
		return !cleared || Object.keys(set).some((field) => (clockOf(set.id, field) ?? '') > cleared);
	});
}

export function setKey(prescriptionCopyId: string, number: number): string {
	return `${prescriptionCopyId} ${number}`;
}

export function endedEarly(trained: Trained): Cycle[] {
	const { cycles } = trained;
	const last = startedLast(cycles);
	return cycles.filter((cycle) =>
		cycle.endedEarlyInWeek === undefined
			? cycle !== last && !allClosed(cycle, trained)
			: !isFinished(cycle, trained)
	);
}

export function latestByKey<T>(
	all: readonly T[],
	keyOf: (one: T) => string,
	isLater: (a: T, b: T) => boolean
): Map<string, T> {
	const latest = new Map<string, T>();
	for (const one of all) {
		const other = latest.get(keyOf(one));
		if (!other || isLater(one, other)) latest.set(keyOf(one), one);
	}
	return latest;
}

export function samePlace(a: CycleDayPlace | Shown, b: CycleDayPlace): boolean {
	return a.cycleId === b.cycleId && a.week === b.week && a.day === b.day;
}

export function blockerOf<T extends CycleDayPlace>(
	place: CycleDayPlace,
	inProgress: T | undefined
): T | undefined {
	return inProgress && !samePlace(inProgress, place) ? inProgress : undefined;
}

function placeKey({ cycleId, week, day }: CycleDayPlace): string {
	return `${cycleId} ${week} ${day}`;
}

function placesIn({ id, weeks, perWeek }: Cycle): CycleDayPlace[] {
	return Array.from({ length: weeks * perWeek }, (_, place) => ({
		cycleId: id,
		week: Math.floor(place / perWeek) + 1,
		day: (place % perWeek) + 1
	}));
}

export function shownSkips(skips: readonly SkippedCycleDay[]): SkippedCycleDay[] {
	const byAge = [...skips].sort((a, b) => (a.id < b.id ? -1 : 1));
	return byAge.filter((skip, at) => byAge.findIndex((other) => samePlace(other, skip)) === at);
}

export function resultsOf(finished: readonly LiftingSession[]): LiftingSession[] {
	const byStart = [...finished].sort(byStartTime);
	return [...new Map(byStart.map((session) => [placeKey(session), session])).values()];
}

export interface Trained {
	cycles: readonly Cycle[];
	skips: readonly SkippedCycleDay[];
	finished: readonly LiftingSession[];
	session?: LiftingSession;
}

interface Closed {
	state: 'done' | 'skipped';
	copy: LiftingSession | SkippedCycleDay;
}

function closedPlaces({ skips, finished }: Trained): Map<string, Closed> {
	const skipped = shownSkips(skips).map((copy): Closed => ({ state: 'skipped', copy }));
	const done = resultsOf(finished).map((copy): Closed => ({ state: 'done', copy }));
	return new Map([...skipped, ...done].map((closed) => [placeKey(closed.copy), closed]));
}

export function closedBy(place: CycleDayPlace, trained: Trained): string | undefined {
	return closedPlaces(trained).get(placeKey(place))?.copy.id;
}

export interface PlacedDay {
	week: number;
	day: number;
	name: string;
	workoutDayId: string;
	copyId: string | undefined;
	closedBy: string | undefined;
	now: { name: string; workoutDayId: string };
	state: CycleDay['state'];
}

export function placedDays(
	cycle: Cycle,
	rotation: readonly PlannedDay[],
	trained: Trained
): PlacedDay[] {
	const { session } = trained;
	const closedAt = closedPlaces(trained);
	const days = placesIn(cycle).map((here, place): PlacedDay => {
		const { week, day } = here;
		const closed = closedAt.get(placeKey(here));
		const copy = session && samePlace(session, here) ? session : closed?.copy;
		const workoutDay = rotation[place % rotation.length];
		const now = { name: workoutDay?.name ?? '', workoutDayId: workoutDay?.id ?? '' };
		return {
			week,
			day,
			name: copy?.name ?? now.name,
			workoutDayId: copy?.workoutDayId ?? now.workoutDayId,
			copyId: copy?.id,
			closedBy: closed?.copy.id,
			now,
			state: closed?.state ?? 'open'
		};
	});
	const next = days.find((day) => day.state === 'open');
	if (next) next.state = 'next';
	return days;
}

export function currentWeekOf(cycle: Cycle, days: readonly PlacedDay[]): number {
	return days.find((day) => day.state === 'next')?.week ?? cycle.weeks;
}

export function weekReached(cycle: Cycle, trained: Trained): number {
	return cycle.endedEarlyInWeek ?? currentWeekOf(cycle, placedDays(cycle, [], trained));
}
