import fc from 'fast-check';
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

// Wall times from 1970 to about year 5138, so a clock stays 15 digits wide.
const anyWall = fc.integer({ min: 0, max: 99_999_999_999_999 });
const anyCounter = fc.integer({ min: 0, max: 0xffff });
const anyDevice = fc.constantFrom(PHONE, LAPTOP, '0193b3a0-0000-7000-8000-00000000000a');
const anyClock = fc
	.tuple(anyWall, anyCounter, anyDevice)
	.map(([wall, counter, deviceId]) => formatClock(wall, counter, deviceId));

/** -1, 0 or 1: the order of the clocks' parts, compared as numbers, then by device id. */
function partOrder(a: [number, number, string], b: [number, number, string]): number {
	for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
	return 0;
}

function stringOrder(a: string, b: string): number {
	return a === b ? 0 : a < b ? -1 : 1;
}

describe('clock properties', () => {
	it('orders clocks as strings the same way as by wall time, then counter, then device id', () => {
		const parts = fc.tuple(anyWall, anyCounter, anyDevice);
		fc.assert(
			fc.property(parts, parts, (a, b) => {
				expect(stringOrder(formatClock(...a), formatClock(...b))).toBe(partOrder(a, b));
			})
		);
	});

	it('orders a counter by its value, not its digits: 0xf before 0x10, 0xff before 0x100', () => {
		for (const [low, high] of [
			[0xf, 0x10],
			[0xff, 0x100],
			[0xfff, 0x1000]
		]) {
			expect(formatClock(1000, low, LAPTOP) < formatClock(1000, high, PHONE)).toBe(true);
		}
	});

	it('orders a wall time by its value, not its digits: 9 ms before 10 ms, and 1970 before 2027', () => {
		expect(formatClock(9, 0xffff, LAPTOP) < formatClock(10, 0, PHONE)).toBe(true);
		expect(formatClock(0, 0, LAPTOP) < formatClock(1_800_000_000_000, 0, PHONE)).toBe(true);
	});

	it('makes a well-formed clock later than the one seen, whatever the wall time says', () => {
		fc.assert(
			fc.property(fc.option(anyClock, { nil: undefined }), anyWall, anyDevice, (seen, now, id) => {
				const next = nextClock(seen, now, id);

				expect(next).toMatch(CLOCK_PATTERN);
				if (seen !== undefined) expect(next > seen).toBe(true);
			})
		);
	});

	it('makes strictly later clocks on a Device whose wall time jumps ahead, falls behind or stands still', () => {
		// Each step moves the wall time: a jump ahead, back, or no move at all.
		const steps = fc.array(
			fc.oneof(fc.constant(0), fc.integer({ min: -86_400_000, max: 86_400_000 })),
			{ minLength: 1, maxLength: 200 }
		);
		fc.assert(
			fc.property(steps, (moves) => {
				let now = 1_800_000_000_000;
				let clock: string | undefined;
				for (const move of moves) {
					now += move;
					const next = nextClock(clock, now, PHONE);
					if (clock !== undefined) expect(next > clock).toBe(true);
					clock = next;
				}
			})
		);
	});

	it('resets the counter to 0 when the wall time moves past the clock seen', () => {
		fc.assert(
			fc.property(anyWall, anyCounter, fc.integer({ min: 1, max: 1_000_000 }), (wall, c, ahead) => {
				const seen = formatClock(wall, c, LAPTOP);

				expect(nextClock(seen, wall + ahead, PHONE)).toBe(formatClock(wall + ahead, 0, PHONE));
			})
		);
	});

	it('counts up from the clock seen when the wall time is the same or behind', () => {
		fc.assert(
			fc.property(
				anyWall,
				fc.integer({ min: 0, max: 0xfffe }),
				fc.integer({ min: 0, max: 1_000_000 }),
				(wall, counter, behind) => {
					const seen = formatClock(wall, counter, LAPTOP);

					expect(nextClock(seen, wall - behind, PHONE)).toBe(formatClock(wall, counter + 1, PHONE));
				}
			)
		);
	});

	it('after receiving a clock ahead of its own, makes its next clock later than that one', () => {
		fc.assert(
			fc.property(anyClock, anyClock, anyWall, (own, remote, now) => {
				const seen = laterClock(own, remote);
				const next = nextClock(seen, now, PHONE);

				expect(next > remote).toBe(true);
				expect(next > own).toBe(true);
			})
		);
	});

	it('keeps its own clock when it receives a clock behind it', () => {
		fc.assert(
			fc.property(anyClock, anyClock, (a, b) => {
				const [behind, ahead] = a < b ? [a, b] : [b, a];

				expect(laterClock(ahead, behind)).toBe(ahead);
			})
		);
	});
});
