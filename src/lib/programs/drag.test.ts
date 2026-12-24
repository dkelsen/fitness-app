import { describe, expect, it } from 'vitest';
import { EDGE, MAX_SPEED, edgeSpeed } from './drag.js';

const band = { top: 120, bottom: 840 };

describe('the scroll while a row is dragged', () => {
	it('does not scroll while the finger is away from the edges', () => {
		expect(edgeSpeed(band.top + EDGE, band)).toBe(0);
		expect(edgeSpeed(480, band)).toBe(0);
		expect(edgeSpeed(band.bottom - EDGE, band)).toBe(0);
	});

	it('scrolls up near the top bars and down near the NavBar, not at the window edges', () => {
		expect(edgeSpeed(band.top + 8, band)).toBeLessThan(0);
		expect(edgeSpeed(band.bottom - 8, band)).toBeGreaterThan(0);
	});

	it('scrolls faster nearer the edge, up to its top speed', () => {
		expect(edgeSpeed(band.bottom - 8, band)).toBeGreaterThan(edgeSpeed(band.bottom - 40, band));
		expect(edgeSpeed(band.bottom, band)).toBe(MAX_SPEED);
		expect(edgeSpeed(band.bottom + 200, band)).toBe(MAX_SPEED);
		expect(edgeSpeed(band.top - 200, band)).toBe(-MAX_SPEED);
	});
});
