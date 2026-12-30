import type { MuscleKey } from '#lib/exercises/muscles.js';
import type { StartingRecord } from '#lib/sync/store.js';

const CATALOGUE: [name: string, primaryMuscle: MuscleKey, timed?: 'timed'][] = [
	['Barbell Bench Press', 'chest'],
	['Dumbbell Shoulder Press', 'front-delts'],
	['Plank', 'abs', 'timed'],
	['Cable Fly', 'chest'],
	['Dumbbell Fly', 'chest'],
	['Push-Up', 'chest'],
	['Pec Deck', 'chest'],
	['Barbell Bent-Over Row', 'upper-back'],
	['Lat Pulldown', 'lats'],
	['Squat', 'quads'],
	['Leg Curl', 'hamstrings'],
	['Barbell Curl', 'biceps'],
	['Face Pull', 'rear-delts'],
	['Pull-Up', 'lats'],
	['Calf Raise', 'calves'],
	['Dips', 'triceps'],
	['Machine Chest Press', 'chest'],
	['Dumbbell Bench Press', 'chest'],
	['Side Plank', 'abs', 'timed']
];

const idOf = (at: number) => `00000000-0000-4000-8000-${String(at + 1).padStart(12, '0')}`;

export const TEST_EXERCISES: StartingRecord[] = CATALOGUE.map(
	([name, primaryMuscle, timed], at) => ({
		id: idOf(at),
		fields: { name, primaryMuscle, secondaryMuscles: [], timed: timed === 'timed', archived: false }
	})
);

export function catalogueId(name: string): string {
	const found = TEST_EXERCISES.find((exercise) => exercise.fields.name === name);
	if (!found) throw new Error(`the test catalogue has no Exercise ${name}`);
	return found.id;
}

export const catalogueNames = (count: number): string[] =>
	TEST_EXERCISES.slice(0, count).map((exercise) => String(exercise.fields.name));
