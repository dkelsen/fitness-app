import { describe, expect, it } from 'vitest';
import {
	MUSCLE_GROUPS,
	MUSCLE_KEYS,
	MUSCLES,
	isMuscle,
	muscleGroupOf,
	muscleGroupOfSlug,
	muscleGroupSlug,
	muscleName,
	musclesOf
} from './muscles.js';

describe('the Muscle list', () => {
	it('has the six Muscle Groups in order, each with its Muscles and their stable keys', () => {
		expect(
			MUSCLE_GROUPS.map((group) => ({
				group: group.name,
				muscles: group.muscles.map((key) => `${key}=${muscleName(key)}`)
			}))
		).toEqual([
			{ group: 'Chest', muscles: ['chest=Chest', 'upper-chest=Upper chest'] },
			{
				group: 'Back',
				muscles: ['lats=Lats', 'upper-back=Upper back', 'traps=Traps', 'lower-back=Lower back']
			},
			{
				group: 'Shoulders',
				muscles: ['front-delts=Front delts', 'side-delts=Side delts', 'rear-delts=Rear delts']
			},
			{ group: 'Arms', muscles: ['biceps=Biceps', 'triceps=Triceps', 'forearms=Forearms'] },
			{
				group: 'Legs',
				muscles: [
					'quads=Quads',
					'hamstrings=Hamstrings',
					'glutes=Glutes',
					'calves=Calves',
					'adductors=Adductors',
					'abductors=Abductors'
				]
			},
			{ group: 'Core', muscles: ['abs=Abs', 'obliques=Obliques'] }
		]);
	});

	it('has 20 Muscles, each in one Muscle Group', () => {
		expect(MUSCLES).toHaveLength(20);
		expect(muscleGroupOf('side-delts')).toBe('Shoulders');
		expect(muscleGroupOf('upper-chest')).toBe('Chest');
		expect(muscleGroupOf('obliques')).toBe('Core');
	});

	it('knows its own keys and nothing else', () => {
		expect(isMuscle('rear-delts')).toBe(true);
		expect(isMuscle('Rear delts')).toBe(false);
		expect(isMuscle('neck')).toBe(false);
		expect(isMuscle('constructor')).toBe(false);
		expect(isMuscle(undefined)).toBe(false);
	});
});

describe('stored Muscle keys', () => {
	const KEYS_EXERCISES_MAY_HAVE_STORED = [
		'chest',
		'upper-chest',
		'lats',
		'upper-back',
		'traps',
		'lower-back',
		'front-delts',
		'side-delts',
		'rear-delts',
		'biceps',
		'triceps',
		'forearms',
		'quads',
		'hamstrings',
		'glutes',
		'calves',
		'adductors',
		'abductors',
		'abs',
		'obliques'
	];

	it('keeps every Muscle key that Exercises may have stored: never rename or remove one', () => {
		expect(MUSCLE_KEYS).toEqual(expect.arrayContaining(KEYS_EXERCISES_MAY_HAVE_STORED));
		expect(KEYS_EXERCISES_MAY_HAVE_STORED.filter((key) => !isMuscle(key))).toEqual([]);
	});
});

describe('Muscle Group slugs', () => {
	it.each([
		['Chest', 'chest'],
		['Back', 'back'],
		['Shoulders', 'shoulders'],
		['Arms', 'arms'],
		['Legs', 'legs'],
		['Core', 'core']
	] as const)('%s has the slug %s, and the slug gives it back', (group, slug) => {
		expect(muscleGroupSlug(group)).toBe(slug);
		expect(muscleGroupOfSlug(slug)).toBe(group);
	});

	it.each(['Chest', 'all', 'added', 'neck', '', 'constructor'])(
		'%j is no Muscle Group slug',
		(slug) => {
			expect(muscleGroupOfSlug(slug)).toBeUndefined();
		}
	);
});

describe('musclesOf', () => {
	it('gives the Muscles of a Muscle Group, in order', () => {
		expect(musclesOf('Shoulders')).toEqual(['front-delts', 'side-delts', 'rear-delts']);
		expect(musclesOf('Core')).toEqual(['abs', 'obliques']);
	});
});
