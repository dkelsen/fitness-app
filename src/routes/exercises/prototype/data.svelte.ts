/*
 * PROTOTYPE, throwaway (issue #10). In-memory sample data for the Exercise library
 * prototype. Nothing is saved: a reload resets it. The Muscle list is a first draft of the
 * app-owned list; the Exercises are a sample of the curated free-exercise-db fork.
 */

export type Group = 'Chest' | 'Back' | 'Shoulders' | 'Arms' | 'Legs' | 'Core';

export const groups: Group[] = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core'];

export const muscles: Record<Group, string[]> = {
	Chest: ['Chest', 'Upper chest'],
	Back: ['Lats', 'Upper back', 'Traps', 'Lower back'],
	Shoulders: ['Front delts', 'Side delts', 'Rear delts'],
	Arms: ['Biceps', 'Triceps', 'Forearms'],
	Legs: ['Quads', 'Hamstrings', 'Glutes', 'Calves', 'Adductors', 'Abductors'],
	Core: ['Abs', 'Obliques']
};

export function groupOf(muscle: string): Group {
	return groups.find((g) => muscles[g].includes(muscle)) ?? 'Core';
}

export type Exercise = {
	id: string;
	name: string;
	primary?: string;
	secondary: string[];
	timed: boolean;
	archived: boolean;
	/** Added by the Owner, not part of the starter set. Only used to filter. */
	custom: boolean;
	/** Sample only: Workout Days that use it. */
	usedIn: string[];
	/** Sample only: has logged Sets. Then it can only be archived, and "Logged as" is fixed. */
	logged?: boolean;
};

let n = 0;
function ex(
	name: string,
	primary: string,
	secondary: string[] = [],
	more: Partial<Exercise> = {}
): Exercise {
	return {
		id: `e${++n}`,
		name,
		primary,
		secondary,
		timed: false,
		archived: false,
		custom: false,
		usedIn: [],
		...more
	};
}

const upperA = 'Upper/Lower · Upper A';
const upperB = 'Upper/Lower · Upper B';
const lowerA = 'Upper/Lower · Lower A';
const lowerB = 'Upper/Lower · Lower B';

const seed: Exercise[] = [
	ex('Barbell Bench Press', 'Chest', ['Front delts', 'Triceps'], {
		usedIn: [upperA],
		logged: true
	}),
	ex('Incline Barbell Bench Press', 'Upper chest', ['Front delts', 'Triceps']),
	ex('Incline Dumbbell Press', 'Upper chest', ['Front delts', 'Triceps'], {
		usedIn: [upperB],
		logged: true
	}),
	ex('Dumbbell Bench Press', 'Chest', ['Front delts', 'Triceps']),
	ex('Cable Fly', 'Chest', ['Front delts'], {
		usedIn: [upperA, upperB],
		logged: true
	}),
	ex('Pec Deck', 'Chest'),
	ex('Machine Chest Press', 'Chest', ['Front delts', 'Triceps'], {
		archived: true,
		logged: true
	}),
	ex('Dips', 'Chest', ['Triceps', 'Front delts']),
	ex('Push-Up', 'Chest', ['Triceps', 'Front delts']),
	ex('Pull-Up', 'Lats', ['Biceps', 'Upper back'], {
		usedIn: [upperB],
		logged: true
	}),
	ex('Assisted Pull-Up', 'Lats', ['Biceps', 'Upper back'], {
		logged: true
	}),
	ex('Chin-Up', 'Lats', ['Biceps']),
	ex('Lat Pulldown', 'Lats', ['Biceps'], {
		usedIn: [upperA],
		logged: true
	}),
	ex('Barbell Row', 'Upper back', ['Lats', 'Biceps', 'Rear delts']),
	ex('Seated Cable Row', 'Upper back', ['Lats', 'Biceps'], { usedIn: [upperB] }),
	ex('Chest-Supported T-Bar Row', 'Upper back', ['Lats', 'Rear delts']),
	ex('One-Arm Dumbbell Row', 'Lats', ['Upper back', 'Biceps']),
	ex('Straight-Arm Pulldown', 'Lats'),
	ex('Barbell Shrug', 'Traps'),
	ex('Back Extension', 'Lower back', ['Glutes', 'Hamstrings']),
	ex('Deadlift', 'Lower back', ['Glutes', 'Hamstrings', 'Traps']),
	ex('Overhead Press', 'Front delts', ['Triceps', 'Side delts']),
	ex('Seated Dumbbell Shoulder Press', 'Front delts', ['Triceps'], { usedIn: [upperB] }),
	ex('Lateral Raise', 'Side delts', [], {
		usedIn: [upperA, upperB],
		logged: true
	}),
	ex('Cable Lateral Raise', 'Side delts'),
	ex('Reverse Pec Deck', 'Rear delts', ['Upper back']),
	ex('Face Pull', 'Rear delts', ['Upper back', 'Traps'], { usedIn: [upperA] }),
	ex('Barbell Curl', 'Biceps', ['Forearms']),
	ex('Incline Dumbbell Curl', 'Biceps', [], { usedIn: [upperA] }),
	ex('Hammer Curl', 'Biceps', ['Forearms'], { usedIn: [upperB] }),
	ex('Preacher Curl', 'Biceps'),
	ex('Triceps Pushdown', 'Triceps', [], { usedIn: [upperA] }),
	ex('Overhead Cable Triceps Extension', 'Triceps', [], { usedIn: [upperB] }),
	ex('Skull Crusher', 'Triceps'),
	ex('Close-Grip Bench Press', 'Triceps', ['Chest', 'Front delts']),
	ex('Wrist Curl', 'Forearms'),
	ex('Back Squat', 'Quads', ['Glutes', 'Adductors', 'Lower back'], {
		usedIn: [lowerA],
		logged: true
	}),
	ex('Front Squat', 'Quads', ['Glutes']),
	ex('Leg Press', 'Quads', ['Glutes'], { usedIn: [lowerB] }),
	ex('Hack Squat', 'Quads', ['Glutes']),
	ex('Leg Extension', 'Quads', [], { usedIn: [lowerA, lowerB] }),
	ex('Bulgarian Split Squat', 'Quads', ['Glutes', 'Adductors']),
	ex('Romanian Deadlift', 'Hamstrings', ['Glutes', 'Lower back'], { usedIn: [lowerB] }),
	ex('Lying Leg Curl', 'Hamstrings', [], { usedIn: [lowerA] }),
	ex('Seated Leg Curl', 'Hamstrings', [], { usedIn: [lowerB] }),
	ex('Hip Thrust', 'Glutes', ['Hamstrings']),
	ex('Hip Adduction Machine', 'Adductors'),
	ex('Hip Abduction Machine', 'Abductors'),
	ex('Standing Calf Raise', 'Calves', [], { usedIn: [lowerA] }),
	ex('Seated Calf Raise', 'Calves', [], { usedIn: [lowerB] }),
	ex('Cable Crunch', 'Abs', [], { usedIn: [lowerA] }),
	ex('Hanging Leg Raise', 'Abs', ['Obliques']),
	ex('Ab Wheel Rollout', 'Abs'),
	ex('Plank', 'Abs', ['Obliques'], {
		timed: true,
		usedIn: [lowerB],
		logged: true
	}),
	ex('Side Plank', 'Obliques', ['Abs'], { timed: true }),
	ex('Dead Hang', 'Forearms', ['Lats'], { timed: true }),
	ex('Belt Squat', 'Quads', ['Glutes'], { custom: true }),
	ex('Pendulum Squat', 'Quads', ['Glutes'], {
		custom: true,
		usedIn: [lowerB],
		logged: true
	})
];

export const lib = $state({ exercises: seed, selected: '', draftName: '', highlight: '' });

export const byName = (a: Exercise, b: Exercise) => a.name.localeCompare(b.name);

export function find(id: string): Exercise | undefined {
	return lib.exercises.find((e) => e.id === id);
}

const norm = (s: string) =>
	s
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();

/** Every word of the query appears in the name (or, with muscles on, in a Muscle). */
export function matches(e: Exercise, query: string, withMuscles = false): boolean {
	const words = norm(query).split(' ').filter(Boolean);
	const hay = norm(e.name + (withMuscles ? ' ' + [e.primary ?? '', ...e.secondary].join(' ') : ''));
	return words.every((w) => hay.includes(w));
}

/** Names that share a word with the typed name, best first. For "close matches" while adding. */
export function closeMatches(name: string, excludeId = ''): Exercise[] {
	const words = norm(name)
		.split(' ')
		.filter((w) => w.length > 2);
	if (!words.length) return [];
	return lib.exercises
		.filter((e) => e.id !== excludeId)
		.map((e) => ({ e, score: words.filter((w) => norm(e.name).includes(w)).length }))
		.filter((x) => x.score > 0)
		.sort((a, b) => b.score - a.score || byName(a.e, b.e))
		.slice(0, 4)
		.map((x) => x.e);
}

/** Names are unique, ignoring case. */
export function sameName(name: string, excludeId = ''): Exercise | undefined {
	const k = name.trim().toLowerCase();
	return lib.exercises.find((e) => e.id !== excludeId && e.name.toLowerCase() === k);
}

export function save(
	e: Omit<Exercise, 'id' | 'usedIn' | 'archived' | 'custom'>,
	id?: string
): Exercise {
	const existing = id ? find(id) : undefined;
	if (existing) {
		Object.assign(existing, e);
		return existing;
	}
	const created: Exercise = { ...e, id: `new${++n}`, usedIn: [], archived: false, custom: true };
	lib.exercises.push(created);
	return created;
}

/** Unused Exercises are deleted; used ones (in a Program or a past Session) are archived. */
export function isUsed(e: Exercise): boolean {
	return e.usedIn.length > 0 || !!e.logged;
}

export function remove(e: Exercise): void {
	lib.exercises = lib.exercises.filter((x) => x.id !== e.id);
}

/** Which variant the list page is showing. Kept here so the Exercise page can follow it. */
export const proto = $state({ variant: 'D' });
