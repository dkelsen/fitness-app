import { describe, expect, it } from 'vitest';
import { boxName, loggingBoxesOf } from './set-boxes.js';

describe('what a screen reader hears for a Set box', () => {
	it('is the Set alone when it is logged, also when last time is known', () => {
		const logged = { weight: '80', count: '7' };
		expect(boxName({ number: 1, logged, text: '80 × 7', last: '80 × 8' })).toBe('Set 1, 80 × 7');
	});

	it("says that last time's numbers are not logged", () => {
		expect(boxName({ number: 2, logged: undefined, text: '80 × 8', last: '80 × 8' })).toBe(
			'Set 2, not logged, last time 80 × 8'
		);
	});

	it('is "not logged" without numbers from last time', () => {
		expect(boxName({ number: 3, logged: undefined, text: '–' })).toBe('Set 3, not logged');
	});
});

it('a Set box has the parts of its own Set, else of last time, else none', () => {
	const set = (weight: number, count: number) => ({
		id: `${weight}`,
		plannedExerciseId: 'planned',
		number: 1,
		weight,
		count,
		savedAt: 0
	});
	const row = {
		id: 'planned',
		prescriptionId: 'prescription',
		exerciseId: 'bench',
		exercise: 'Bench',
		timed: false,
		sets: 3,
		from: 8,
		to: 12,
		supersetId: '',
		label: 'A',
		logged: [set(80, 7), undefined, undefined]
	};
	const boxes = loggingBoxesOf(row, [set(75, 8), set(70, 9)], undefined);
	expect(boxes.map(({ parts }) => parts)).toEqual([
		{ weight: '80', count: '7' },
		{ weight: '70', count: '9' },
		undefined
	]);
});
