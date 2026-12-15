// The real list of starter Exercises (#61, #62). starters.test.ts uses a small sample instead.
import { describe, expect, it } from 'vitest';
import { UUID_PATTERN } from '#lib/sync/uuid.js';
import { isMuscle, muscleGroupOf, type MuscleGroupName, type MuscleKey } from './muscles.js';
import { STARTER_EXERCISES } from './starters.js';

const starters: ({ id: string } & Record<string, unknown>)[] = STARTER_EXERCISES.map(
	({ id, fields }) => ({ ...fields, id })
);
const names = starters.map((starter) => String(starter.name));

function inGroups(groups: MuscleGroupName[]) {
	return starters.filter((starter) =>
		groups.includes(muscleGroupOf(starter.primaryMuscle as MuscleKey))
	);
}

describe('the starter Exercises', () => {
	it('each have a valid lower-case UUID', () => {
		for (const { id } of starters) expect(id).toMatch(UUID_PATTERN);
	});

	it('each have their own id', () => {
		const ids = starters.map((starter) => starter.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('each have their own name, ignoring case', () => {
		const lowerCase = names.map((name) => name.toLowerCase());
		expect(new Set(lowerCase).size).toBe(lowerCase.length);
	});

	it('have names in Title Case, with no extra spaces', () => {
		for (const name of names) {
			expect(name).toBe(name.trim().replace(/\s+/g, ' '));
			for (const word of name.split(/[ -]/)) expect(word, name).toMatch(/^[A-Z0-9]/);
		}
	});

	it('call one-leg versions "Single-Leg …"', () => {
		for (const name of names) {
			expect(name).not.toMatch(/one[- ]leg|single leg/i);
			if (/single-leg/i.test(name)) expect(name).toMatch(/^Single-Leg /);
		}
	});

	it('call one-arm versions "Single-Arm …" and fold in "Alternating" ones', () => {
		for (const name of names) {
			expect(name).not.toMatch(/one[- ]arm|single arm|alternat/i);
			if (/single-arm/i.test(name)) expect(name).toMatch(/^Single-Arm /);
		}
	});

	it('have a valid primary Muscle and valid secondary Muscles, never the primary too', () => {
		for (const starter of starters) {
			expect(isMuscle(starter.primaryMuscle), starter.name as string).toBe(true);
			const secondary = starter.secondaryMuscles as unknown[];
			expect(secondary.every(isMuscle), starter.name as string).toBe(true);
			expect(new Set(secondary).size).toBe(secondary.length);
			expect(secondary).not.toContain(starter.primaryMuscle);
		}
	});

	it('have every field of an Exercise', () => {
		for (const starter of starters) {
			expect(typeof starter.timed).toBe('boolean');
			expect(starter.archived).toBe(false);
		}
	});

	it('hold an upper-body set: roughly half of the 150–250 starters', () => {
		const upperBody = inGroups(['Chest', 'Back', 'Shoulders', 'Arms']);
		expect(upperBody.length).toBeGreaterThanOrEqual(75);
		expect(upperBody.length).toBeLessThanOrEqual(130);
	});

	it('cover every upper-body Muscle', () => {
		const primary = new Set(starters.map((starter) => starter.primaryMuscle));
		const upperBody: MuscleKey[] = [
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
			'forearms'
		];
		for (const muscle of upperBody) expect(primary, muscle).toContain(muscle);
	});

	it('include the hand-added Single-Arm Cable Lateral Raise', () => {
		expect(names).toContain('Single-Arm Cable Lateral Raise');
	});

	it('hold a Legs and Core set: the rest of the 150–250 starters', () => {
		const legsAndCore = inGroups(['Legs', 'Core']);
		expect(legsAndCore.length).toBeGreaterThanOrEqual(50);
		expect(legsAndCore.length).toBeLessThanOrEqual(122);
	});

	it('number about 150–250 in all', () => {
		expect(starters.length).toBeGreaterThanOrEqual(150);
		expect(starters.length).toBeLessThanOrEqual(250);
	});

	it('cover every Legs and Core Muscle', () => {
		const primary = new Set(starters.map((starter) => starter.primaryMuscle));
		const legsAndCore: MuscleKey[] = [
			'quads',
			'hamstrings',
			'glutes',
			'calves',
			'adductors',
			'abductors',
			'abs',
			'obliques'
		];
		for (const muscle of legsAndCore) expect(primary, muscle).toContain(muscle);
	});

	it('keep the plank variations, as Timed Exercises', () => {
		const planks = starters.filter((starter) => /plank/i.test(String(starter.name)));
		expect(planks.map((plank) => plank.name)).toEqual(
			expect.arrayContaining(['Plank', 'Side Plank'])
		);
		for (const plank of planks) expect(plank.timed, String(plank.name)).toBe(true);
	});

	it('include the hand-added single-leg Exercises', () => {
		expect(names).toEqual(
			expect.arrayContaining([
				'Bulgarian Split Squat',
				'Single-Leg Leg Press',
				'Single-Leg Leg Curl',
				'Single-Leg Romanian Deadlift'
			])
		);
	});
});
