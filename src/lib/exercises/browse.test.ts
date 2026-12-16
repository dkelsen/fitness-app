// Browsing: Muscle Group and Muscle counts, the Muscle Group pages and Added by you.
import { describe, expect, it } from 'vitest';
import {
	addedByYou,
	allExercises,
	archivedExercises,
	byPrimaryMuscle,
	countByMuscleGroup,
	exerciseCount,
	isStarterId
} from './browse.js';
import type { Exercise } from './exercises.js';
import type { MuscleKey } from './muscles.js';

let next = 0;
function exercise(
	name: string,
	primaryMuscle: MuscleKey | undefined,
	change: Partial<Exercise> = {}
): Exercise {
	next++;
	return {
		id: `0193b3a0-0000-7000-8000-${String(next).padStart(12, '0')}`,
		name,
		primaryMuscle,
		secondaryMuscles: [],
		timed: false,
		archived: false,
		...change
	};
}

const library = [
	exercise('Barbell Bench Press', 'chest', { secondaryMuscles: ['triceps', 'front-delts'] }),
	exercise('Cable Fly', 'chest'),
	exercise('Incline Dumbbell Press', 'upper-chest'),
	exercise('Lat Pulldown', 'lats', { secondaryMuscles: ['biceps'] }),
	exercise('Cable Lateral Raise', 'side-delts'),
	exercise('Dumbbell Lateral Raise', 'side-delts'),
	exercise('Face Pull', 'rear-delts'),
	exercise('Belt Squat', 'quads'),
	exercise('Hip Thrust', 'glutes'),
	exercise('Plank', 'abs', { timed: true }),
	exercise('Old Pec Deck', 'chest', { archived: true }),
	exercise('Half-synced', undefined)
];

describe('countByMuscleGroup', () => {
	it('counts the Exercises in each Muscle Group by primary Muscle, not Archived ones', () => {
		expect(countByMuscleGroup(library)).toEqual({
			Chest: 3,
			Back: 1,
			Shoulders: 3,
			Arms: 0,
			Legs: 2,
			Core: 1
		});
	});

	it('gives zero for each of the six Muscle Groups when there are no Exercises', () => {
		expect(countByMuscleGroup([])).toEqual({
			Chest: 0,
			Back: 0,
			Shoulders: 0,
			Arms: 0,
			Legs: 0,
			Core: 0
		});
	});
});

describe('byPrimaryMuscle', () => {
	const names = (groups: [MuscleKey, Exercise[]][]) =>
		groups.map(([muscle, list]) => [muscle, list.map((e) => e.name)]);

	it('lists a Muscle Group’s Exercises under their primary Muscle, in Muscle order', () => {
		expect(names(byPrimaryMuscle(library, 'Shoulders'))).toEqual([
			['side-delts', ['Cable Lateral Raise', 'Dumbbell Lateral Raise']],
			['rear-delts', ['Face Pull']]
		]);
		expect(names(byPrimaryMuscle(library, 'Chest'))).toEqual([
			['chest', ['Barbell Bench Press', 'Cable Fly']],
			['upper-chest', ['Incline Dumbbell Press']]
		]);
	});

	it('leaves out Muscles with no Exercises, and Muscle Groups with none give nothing', () => {
		expect(names(byPrimaryMuscle(library, 'Legs'))).toEqual([
			['quads', ['Belt Squat']],
			['glutes', ['Hip Thrust']]
		]);
		expect(byPrimaryMuscle(library, 'Arms')).toEqual([]);
	});

	it('keeps the order of the list it is given within a Muscle', () => {
		const list = [exercise('Zercher Squat', 'quads'), exercise('Air Squat', 'quads')];

		expect(names(byPrimaryMuscle(list, 'Legs'))).toEqual([
			['quads', ['Zercher Squat', 'Air Squat']]
		]);
	});
});

describe('Added by you', () => {
	it('counts every Exercise as added by you until the starter Exercises exist', () => {
		expect(isStarterId(library[0].id)).toBe(false);
	});

	it('holds every Exercise that is not Archived and not a starter Exercise, in list order', () => {
		expect(addedByYou(library).map((e) => e.name)).toEqual([
			'Barbell Bench Press',
			'Cable Fly',
			'Incline Dumbbell Press',
			'Lat Pulldown',
			'Cable Lateral Raise',
			'Dumbbell Lateral Raise',
			'Face Pull',
			'Belt Squat',
			'Hip Thrust',
			'Plank',
			'Half-synced'
		]);
	});

	it('holds nothing when there are no Exercises, or only Archived ones', () => {
		expect(addedByYou([])).toEqual([]);
		expect(addedByYou([exercise('Old Pec Deck', 'chest', { archived: true })])).toEqual([]);
	});
});

describe('allExercises', () => {
	it('keeps every Exercise that is not Archived, in the order given', () => {
		const list = [
			exercise('Cable Fly', 'chest'),
			exercise('Old Pec Deck', 'chest', { archived: true }),
			exercise('Belt Squat', 'quads')
		];

		expect(allExercises(list).map((e) => e.name)).toEqual(['Cable Fly', 'Belt Squat']);
	});
});

describe('archivedExercises', () => {
	it('keeps only the Archived Exercises, in the order given', () => {
		const list = [
			exercise('Old Pec Deck', 'chest', { archived: true }),
			exercise('Cable Fly', 'chest'),
			exercise('Hack Squat', 'quads', { archived: true })
		];

		expect(archivedExercises(list).map((e) => e.name)).toEqual(['Old Pec Deck', 'Hack Squat']);
	});

	it('holds nothing when no Exercise is Archived, so the index leaves it out', () => {
		expect(archivedExercises([])).toEqual([]);
		expect(archivedExercises([exercise('Cable Fly', 'chest')])).toEqual([]);
	});
});

describe('exerciseCount', () => {
	it.each([
		[0, '0 Exercises'],
		[1, '1 Exercise'],
		[2, '2 Exercises'],
		[125, '125 Exercises']
	])('writes %i as "%s"', (n, text) => {
		expect(exerciseCount(n)).toBe(text);
	});
});
