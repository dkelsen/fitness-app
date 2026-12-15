// The fixed list of Muscle Groups and Muscles (#51). Records store a Muscle's key.
import { describe, expect, it } from 'vitest';
import { MUSCLE_GROUPS, MUSCLES, isMuscle, muscleGroupOf, muscleName } from './muscles.js';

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
