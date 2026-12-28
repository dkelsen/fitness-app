import { describe, expect, it } from 'vitest';
import type { Exercise } from '#lib/exercises/exercises.js';
import type { MuscleKey } from '#lib/exercises/muscles.js';
import { isSearching, noMatchLine, pickable, pickerRows } from './picker.js';

const exercise = (
	id: string,
	name: string,
	primaryMuscle?: MuscleKey,
	archived = false
): Exercise => ({
	id,
	name,
	primaryMuscle,
	secondaryMuscles: [],
	timed: false,
	archived,
	note: ''
});

const EXERCISES = [
	exercise('fly', 'Dumbbell Fly', 'chest'),
	exercise('bench', 'Barbell Bench Press', 'chest'),
	exercise('incline', 'Barbell Incline Bench Press', 'upper-chest'),
	exercise('pec', 'Pec Deck', 'chest', true),
	exercise('row', 'Barbell Bent-Over Row', 'upper-back'),
	exercise('odd', 'Odd Lift')
];

const names = (rows: { name: string }[]) => rows.map((row) => row.name);

describe('the Exercise picker', () => {
	it('lists the Exercises of a Muscle Group by name, without Archived ones', () => {
		const rows = pickerRows(EXERCISES, { group: 'Chest', holds: new Set(), day: 'Push' });
		expect(names(rows)).toEqual([
			'Barbell Bench Press',
			'Barbell Incline Bench Press',
			'Dumbbell Fly'
		]);
	});

	it('counts the Exercises a Muscle Group offers', () => {
		expect(pickable(EXERCISES, 'Chest')).toHaveLength(3);
		expect(pickable(EXERCISES, 'Back')).toHaveLength(1);
		expect(pickable(EXERCISES)).toHaveLength(5);
	});

	it('finds every word of the search in any order and letter case', () => {
		const rows = pickerRows(EXERCISES, {
			query: ' bench  BARBELL ',
			holds: new Set(),
			day: 'Push'
		});
		expect(names(rows)).toEqual(['Barbell Bench Press', 'Barbell Incline Bench Press']);
		expect(isSearching('  ')).toBe(false);
		expect(isSearching(' a ')).toBe(true);
	});

	it('marks an Exercise already in the Workout Day, with its Muscle', () => {
		const rows = pickerRows(EXERCISES, { group: 'Chest', holds: new Set(['bench']), day: 'Push' });
		expect(rows.map(({ support, there }) => ({ support, there }))).toEqual([
			{ support: 'Chest · In Push', there: true },
			{ support: 'Upper chest', there: false },
			{ support: 'Chest', there: false }
		]);
	});

	it('shows an Exercise with no Muscle only in a search', () => {
		const rows = pickerRows(EXERCISES, { query: 'odd', holds: new Set(), day: 'Push' });
		expect(rows).toEqual([{ id: 'odd', name: 'Odd Lift', support: '', there: false }]);
	});
});

describe('the line when the picker finds nothing', () => {
	it('says no Exercise matches when nothing matches the search', () => {
		expect(noMatchLine(' hammer ', { chip: undefined, hidden: 0 })).toBe(
			'No Exercise matches “hammer”'
		);
	});

	it('names the Equipment when its chip hides the matches', () => {
		expect(noMatchLine('hammer', { chip: 'Machine', hidden: 2 })).toBe(
			'No Machine Exercise matches “hammer”'
		);
	});

	it('says no Exercise matches when a chip is on and nothing else matches either', () => {
		expect(noMatchLine('zzz', { chip: 'Machine', hidden: 0 })).toBe('No Exercise matches “zzz”');
	});
});
