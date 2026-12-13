import { describe, expect, it } from 'vitest';
import { CLOCK_PATTERN, formatClock, laterClock, nextClock } from './clock.js';

const PHONE = '0193b3a0-0000-7000-8000-000000000001';
const LAPTOP = '0193b3a0-0000-7000-8000-000000000002';

describe('the clock', () => {
	it('is written with a fixed width, so string order is clock order', () => {
		const ordered = [
			formatClock(999, 0, LAPTOP),
			formatClock(1000, 0, PHONE),
			formatClock(1000, 9, PHONE),
			formatClock(1000, 10, PHONE),
			formatClock(1000, 255, PHONE),
			formatClock(1000, 256, PHONE),
			formatClock(1000, 256, LAPTOP),
			formatClock(1_799_999_999_999, 0, PHONE)
		];

		expect([...ordered].reverse().sort()).toEqual(ordered);
		expect(formatClock(1_800_000_000_000, 10, PHONE)).toBe(
			'001800000000000:000a:0193b3a0-0000-7000-8000-000000000001'
		);
	});

	it('matches the clock pattern and nothing else', () => {
		expect(formatClock(1_800_000_000_000, 0xffff, PHONE)).toMatch(CLOCK_PATTERN);
		expect('1800000000000:0000:' + PHONE).not.toMatch(CLOCK_PATTERN);
		expect('001800000000000:000A:' + PHONE).not.toMatch(CLOCK_PATTERN);
		expect('001800000000000:0000:not-a-uuid').not.toMatch(CLOCK_PATTERN);
		expect('x001800000000000:0000:' + PHONE).not.toMatch(CLOCK_PATTERN);
		expect('001800000000000:0000:' + PHONE + 'x').not.toMatch(CLOCK_PATTERN);
	});

	it('uses the wall time for the first change of a Device', () => {
		expect(nextClock(undefined, 1_800_000_000_000, PHONE)).toBe(
			formatClock(1_800_000_000_000, 0, PHONE)
		);
	});

	it('uses the wall time when it is past every clock seen', () => {
		const seen = formatClock(1_800_000_000_000, 7, LAPTOP);

		expect(nextClock(seen, 1_800_000_000_001, PHONE)).toBe(
			formatClock(1_800_000_000_001, 0, PHONE)
		);
	});

	it('moves past a clock seen from a Device whose wall time is ahead', () => {
		const seen = formatClock(1_900_000_000_000, 7, LAPTOP);

		const next = nextClock(seen, 1_800_000_000_000, PHONE);

		expect(next).toBe(formatClock(1_900_000_000_000, 8, PHONE));
		expect(next > seen).toBe(true);
	});

	it('counts up within the same ms', () => {
		const first = nextClock(undefined, 1_800_000_000_000, PHONE);
		const second = nextClock(first, 1_800_000_000_000, PHONE);

		expect(second).toBe(formatClock(1_800_000_000_000, 1, PHONE));
	});

	it('uses the last counter value before the counter is full', () => {
		const almost = formatClock(1_800_000_000_000, 0xfffe, PHONE);

		expect(nextClock(almost, 1_800_000_000_000, PHONE)).toBe(
			formatClock(1_800_000_000_000, 0xffff, PHONE)
		);
	});

	it('moves one ms ahead when the counter is full', () => {
		const full = formatClock(1_800_000_000_000, 0xffff, PHONE);

		const next = nextClock(full, 1_800_000_000_000, PHONE);

		expect(next).toBe(formatClock(1_800_000_000_001, 0, PHONE));
		expect(next > full).toBe(true);
	});

	it('picks the later of two clocks', () => {
		const early = formatClock(1000, 0, PHONE);
		const late = formatClock(1000, 1, PHONE);

		expect(laterClock(early, late)).toBe(late);
		expect(laterClock(late, early)).toBe(late);
		expect(laterClock(undefined, early)).toBe(early);
		expect(laterClock(late, late)).toBe(late);
	});
});
