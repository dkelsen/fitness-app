import { save, type CommandResult } from '#lib/commands.js';
import type { ReadRecords } from '#lib/sync/store.js';
import { EXERCISE } from '#lib/exercises/exercises.js';
import type { MuscleKey } from '#lib/exercises/muscles.js';
import { PROGRAM, WORKOUT_DAY } from '#lib/programs/programs.js';
import { keyBetween } from '#lib/sync/sort-key.js';
import type { RecordWrite, Store } from '#lib/sync/store.js';
import { derivedId } from '#lib/sync/uuid.js';
import { CYCLE, LIFTING_SESSION, PRESCRIPTION_COPY, readCycles, SET } from './records.js';

interface SampleDay {
	ago: number;
	weight: number | null;
	count: number;
	minute?: number;
}

interface SampleLift {
	name: string;
	muscle: MuscleKey;
	archived?: boolean;
	days: SampleDay[];
}

const FIVE_MONTHS = 155;

function weekly(lastAgo: number, weights: readonly (number | null)[]): SampleDay[] {
	return weights.map((weight, at) => ({
		ago: lastAgo + 7 * (weights.length - 1 - at),
		weight,
		count: 8
	}));
}

const RISING = [40, 40, 42.5, 42.5, 45, 45, 47.5, 47.5, 50, 50, 52.5, 55];

const LIFTS: SampleLift[] = [
	{
		name: 'Sample Two Sessions',
		muscle: 'chest',
		days: [
			{ ago: 1, weight: 50, count: 8 },
			{ ago: 1, weight: 45, count: 10, minute: 1 }
		]
	},
	{
		name: 'Sample Comeback',
		muscle: 'quads',
		days: [...weekly(2 + FIVE_MONTHS, RISING), { ago: 2, weight: 45, count: 8 }]
	},
	{
		name: 'Sample Weight Added',
		muscle: 'lats',
		days: weekly(3, [...Array<null>(8).fill(null), 5, 7.5, 7.5, 10])
	},
	{ name: 'Sample One Day', muscle: 'biceps', days: [{ ago: 5, weight: 12.5, count: 10 }] },
	{ name: 'Sample Archived', muscle: 'triceps', archived: true, days: weekly(40, RISING) },
	{ name: 'Sample Stopped', muscle: 'hamstrings', days: weekly(5 + FIVE_MONTHS, RISING) }
];

const PER_WEEK = 2;
const BEFORE_EVERY_CYCLE = 0;

const sampleId = (...parts: (string | number)[]) => derivedId('sample', ...parts.map(String));

function timeBefore(now: number, { ago, minute = 0 }: SampleDay): number {
	const date = new Date(now);
	date.setDate(date.getDate() - ago);
	return date.setHours(12, minute, 0, 0);
}

async function sampleWrites(now: number): Promise<RecordWrite[]> {
	const programId = await sampleId('program');
	const cycleId = await sampleId('cycle');
	const workoutDays = await Promise.all(
		Array.from({ length: PER_WEEK }, async (_, at) => ({
			id: await sampleId('workoutDay', at),
			name: `Sample Day ${at + 1}`
		}))
	);
	const sessions = LIFTS.flatMap((lift) =>
		lift.days.map((day, at) => ({ lift, day, at, time: timeBefore(now, day) }))
	).sort((a, b) => a.time - b.time);
	const lastWeek = Math.ceil(sessions.length / PER_WEEK);
	const writes: RecordWrite[] = [];
	const write = (recordType: string, id: string, fields: RecordWrite['fields']) =>
		writes.push({ recordType, id, fields });

	write(PROGRAM.name, programId, {
		name: 'Sample training',
		perWeek: PER_WEEK,
		sortKey: keyBetween(undefined, undefined),
		archived: true
	});
	let sortKey: string | undefined;
	for (const { id, name } of workoutDays) {
		sortKey = keyBetween(sortKey, undefined);
		write(WORKOUT_DAY.name, id, { programId, name, sortKey });
	}
	write(CYCLE.name, cycleId, {
		programId,
		weeks: lastWeek + 1,
		perWeek: PER_WEEK,
		startedAt: BEFORE_EVERY_CYCLE,
		endedEarlyInWeek: lastWeek
	});
	for (const lift of LIFTS)
		write(EXERCISE.name, await sampleId('exercise', lift.name), {
			name: lift.name,
			primaryMuscle: lift.muscle,
			secondaryMuscles: [],
			timed: false,
			archived: lift.archived === true
		});

	for (const [index, { lift, day, at, time }] of sessions.entries()) {
		const sessionId = await sampleId('session', lift.name, at);
		const copyId = await sampleId('copy', lift.name, at);
		const workoutDay = workoutDays[index % PER_WEEK];
		write(LIFTING_SESSION.name, sessionId, {
			cycleId,
			week: Math.floor(index / PER_WEEK) + 1,
			day: (index % PER_WEEK) + 1,
			programId,
			workoutDayId: workoutDay.id,
			name: workoutDay.name,
			startedAt: time,
			finishedAt: time
		});
		write(PRESCRIPTION_COPY.name, copyId, {
			parentId: sessionId,
			prescriptionId: await sampleId('prescription', lift.name),
			exerciseId: await sampleId('exercise', lift.name),
			sets: 1,
			from: 8,
			to: 12,
			sortKey: keyBetween(undefined, undefined),
			supersetId: ''
		});
		write(SET.name, await sampleId('set', lift.name, at), {
			prescriptionCopyId: copyId,
			number: 1,
			weight: day.weight,
			count: day.count,
			savedAt: time
		});
	}
	return writes;
}

export async function readSampleLoaded(read: ReadRecords): Promise<boolean> {
	const cycleId = await sampleId('cycle');
	return (await readCycles(read)).some(({ id }) => id === cycleId);
}

export function loadSampleTraining(
	store: Pick<Store, 'writeMany' | 'snapshot'>,
	now: () => number
): Promise<CommandResult> {
	return save(async () => {
		if (await store.snapshot(readSampleLoaded)) return;
		await store.writeMany(await sampleWrites(now()));
	});
}
