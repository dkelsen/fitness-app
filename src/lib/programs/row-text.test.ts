import { describe, expect, it } from 'vitest';
import type { Prescription } from './programs.js';
import { supportLineOf } from './row-text.js';

const prescription = (fields: Partial<Prescription>): Prescription => ({
	id: 'p1',
	workoutDayId: 'd1',
	exerciseId: 'e1',
	exercise: 'Cable Fly',
	timed: false,
	sets: 3,
	from: 8,
	to: 12,
	supersetId: '',
	label: 'A',
	...fields
});

describe('the support line of a Prescription row', () => {
	it('is the plan for an Exercise in use', () => {
		expect(supportLineOf(prescription({ exerciseArchived: false }))).toBe('3 × 8–12');
	});

	it('starts with Archived for an Archived Exercise', () => {
		expect(supportLineOf(prescription({ exerciseArchived: true }))).toBe('Archived · 3 × 8–12');
	});

	it('ends with the Exercise Note', () => {
		expect(supportLineOf(prescription({ exerciseNote: 'Seat 5' }))).toBe('3 × 8–12 · Seat 5');
	});

	it('puts the Exercise Note of an Archived Exercise after its plan', () => {
		expect(supportLineOf(prescription({ exerciseArchived: true, exerciseNote: 'Seat 5' }))).toBe(
			'Archived · 3 × 8–12 · Seat 5'
		);
	});

	it('is the plan alone for an empty Exercise Note', () => {
		expect(supportLineOf(prescription({ exerciseNote: '' }))).toBe('3 × 8–12');
	});
});
