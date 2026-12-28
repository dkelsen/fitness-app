import type { Exercise } from '#lib/exercises/exercises.js';
import type { MuscleKey } from '#lib/exercises/muscles.js';

export interface Rx {
	id: string;
	exerciseId: string;
	sets: number;
	from: number;
	to: number;
	note: string;
	supersetWithNext?: boolean;
}

export interface Day {
	id: string;
	name: string;
	rx: Rx[];
}

export interface Program {
	id: string;
	name: string;
	perWeek: number;
	archived?: boolean;
	days: Day[];
}

export interface Value {
	weight?: number;
	reps: number;
}

export interface Past {
	exerciseId: string;
	from: number;
	to: number;
	free?: boolean;
	sets: Value[];
	note?: string;
}

const STARTERS: Record<string, string> = {
	bench: 'e51438cc-c0db-49d9-b39d-3b27d46a2225',
	shoulder: 'b857c08b-3d0d-4143-b95d-4cd3c052c3af',
	lateral: '7d2fadcc-e429-4965-a973-84163850a1c6',
	plank: '387fae34-1304-4d78-a906-e16770b4642d',
	'machine-press': '969e0e4f-1972-4a7f-8c86-6fe86d055572',
	'db-bench': '0036e8b3-cd46-484a-b9b7-a720eaa0f811',
	pushdown: '869e5321-32dc-4ade-9d17-e12950e09da8',
	'db-lateral': 'f5772284-b142-40c6-91f7-d82c180e89bb',
	'side-plank': 'f54303eb-0837-42f4-9ca3-2a10801dec92',
	pullup: '0d144f7b-e660-45a3-8710-e3d92004c21a',
	curl: '450114ea-aa66-4329-a605-629a33623e3f',
	squat: '4bcb3e5c-595f-45a0-9f9c-cb583c6ec53f',
	'leg-press': '90a7ce1d-9392-4d9c-b91d-8371e2a61814',
	calf: '39a1c35b-5277-4577-a8fc-f824a81ecaef'
};

const exerciseId = (key: string) => STARTERS[key] ?? `prototype-${key}`;

export const isStarter = (id: string) => Object.values(STARTERS).includes(id);

function exercise(key: string, name: string, primaryMuscle: MuscleKey, timed = false): Exercise {
	const id = exerciseId(key);
	return { id, name, primaryMuscle, secondaryMuscles: [], timed, archived: false };
}

const LONG = 'long-triceps';

export const exercises = (): Exercise[] => [
	exercise('bench', 'Barbell Bench Press', 'chest'),
	exercise('incline', 'Incline Dumbbell Press', 'upper-chest'),
	exercise('lateral', 'Cable Lateral Raise', 'side-delts'),
	exercise('shoulder', 'Dumbbell Shoulder Press', 'front-delts'),
	exercise('dip', 'Dip', 'triceps'),
	exercise('plank', 'Plank', 'abs', true),
	exercise(
		LONG,
		'Single-Arm Half-Kneeling Cable Overhead Triceps Extension with Rope Attachment',
		'triceps'
	),
	exercise('machine-press', 'Machine Chest Press', 'chest'),
	exercise('db-bench', 'Dumbbell Bench Press', 'chest'),
	exercise('pushdown', 'Cable Triceps Pushdown', 'triceps'),
	exercise('db-lateral', 'Dumbbell Lateral Raise', 'side-delts'),
	exercise('side-plank', 'Side Plank', 'obliques', true),
	exercise('pullup', 'Pull-Up', 'lats'),
	exercise('row', 'Barbell Row', 'upper-back'),
	exercise('pulldown', 'Lat Pulldown', 'lats'),
	exercise('curl', 'Dumbbell Curl', 'biceps'),
	exercise('squat', 'Barbell Squat', 'quads'),
	exercise('rdl', 'Romanian Deadlift', 'hamstrings'),
	exercise('leg-press', 'Leg Press', 'quads'),
	exercise('calf', 'Seated Calf Raise', 'calves')
];

function rx(
	id: string,
	key: string,
	sets: number,
	from: number,
	to: number,
	note = '',
	supersetWithNext = false
): Rx {
	return { id, exerciseId: exerciseId(key), sets, from, to, note, supersetWithNext };
}

export const programs = (): Program[] => [
	{
		id: 'ppl',
		name: 'Push/Pull/Legs',
		perWeek: 4,
		days: [
			{
				id: 'push',
				name: 'Push',
				rx: [
					rx('p1', 'bench', 3, 6, 8, 'Pause at the bottom'),
					rx('p2', 'incline', 3, 10, 12, '', true),
					rx('p3', 'lateral', 3, 12, 15, 'Lead with the elbow'),
					rx('p4', 'shoulder', 3, 8, 10),
					rx('p5', 'dip', 3, 8, 12),
					rx('p6', 'plank', 2, 30, 45),
					rx('p7', LONG, 2, 12, 15)
				]
			},
			{
				id: 'pull',
				name: 'Pull',
				rx: [
					rx('l1', 'pullup', 3, 6, 10),
					rx('l2', 'row', 3, 8, 10),
					rx('l3', 'pulldown', 3, 10, 12),
					rx('l4', 'curl', 3, 10, 12)
				]
			},
			{
				id: 'legs',
				name: 'Legs',
				rx: [
					rx('g1', 'squat', 3, 5, 5),
					rx('g2', 'rdl', 3, 8, 10),
					rx('g3', 'leg-press', 3, 10, 15),
					rx('g4', 'calf', 4, 12, 15)
				]
			}
		]
	},
	{
		id: 'ul',
		name: 'Upper/Lower',
		perWeek: 3,
		days: [
			{
				id: 'upper',
				name: 'Upper',
				rx: [rx('u1', 'db-bench', 4, 8, 10), rx('u2', 'row', 4, 8, 10)]
			},
			{
				id: 'lower',
				name: 'Lower',
				rx: [rx('o1', 'squat', 4, 6, 8), rx('o2', 'calf', 3, 12, 15)]
			}
		]
	}
];

const at = (weight: number | undefined, ...reps: number[]) =>
	reps.map((r) => ({ weight, reps: r }));

export const past = (): Past[] => [
	{
		exerciseId: exerciseId('bench'),
		from: 6,
		to: 8,
		sets: at(80, 8, 7, 6),
		note: 'Last Set was a grinder. Stay at 80.'
	},
	{ exerciseId: exerciseId('incline'), from: 8, to: 10, sets: at(28, 10, 9, 8) },
	{ exerciseId: exerciseId('lateral'), from: 12, to: 15, sets: at(7.5, 15, 13, 12) },
	{ exerciseId: exerciseId('shoulder'), from: 8, to: 10, free: true, sets: at(22.5, 10, 10, 9) },
	{ exerciseId: exerciseId('dip'), from: 8, to: 12, sets: at(undefined, 12, 10, 9) },
	{ exerciseId: exerciseId('plank'), from: 30, to: 45, sets: at(undefined, 45, 35) },
	{ exerciseId: exerciseId('machine-press'), from: 6, to: 8, free: true, sets: at(60, 8, 8, 8) },
	{ exerciseId: exerciseId('pullup'), from: 6, to: 10, sets: at(undefined, 9, 8, 7) },
	{ exerciseId: exerciseId('row'), from: 8, to: 10, sets: at(70, 10, 9, 9) },
	{ exerciseId: exerciseId('squat'), from: 5, to: 5, sets: at(110, 5, 5, 5) }
];

export const exerciseNotes = (): Record<string, string> => ({
	[exerciseId('bench')]: 'Grip: ring finger on the knurl.',
	[exerciseId('machine-press')]: 'Seat 4, pads at chest height.\nHandles on the narrow grip.',
	[exerciseId('shoulder')]: 'Bench one notch below upright.',
	[exerciseId('dip')]:
		'Lean forward a little, elbows close to the body. Go down until the upper arm is level with the floor, no deeper, because the right shoulder hurts below that. Lock out softly at the top. Use the belt from 12 clean reps and add 2.5 kg at a time, not 5 kg.'
});
