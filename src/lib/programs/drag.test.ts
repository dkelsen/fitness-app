import { afterEach, describe, expect, it, vi } from 'vitest';
import { EDGE, MAX_SPEED, edgeSpeed, slideRow, visibleBand } from './drag.js';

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

interface Bar {
	top: number;
	bottom: number;
	position?: string;
}

function pageWith(box: { top: number; bottom: number }, bars: Bar[] = []): HTMLElement {
	vi.stubGlobal('innerHeight', 900);
	vi.stubGlobal('getComputedStyle', ({ position }: { position: string }) => ({ position }));
	const elements = bars.map(({ top, bottom, position = 'sticky' }) => ({
		position,
		getBoundingClientRect: () => ({ top, bottom })
	}));
	return {
		getBoundingClientRect: () => box,
		querySelectorAll: () => elements
	} as unknown as HTMLElement;
}

describe('the part of the page that shows between the bars', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('is the whole scroller when no bar covers it', () => {
		expect(visibleBand(pageWith({ top: 20, bottom: 820 }))).toEqual({ top: 20, bottom: 820 });
	});

	it('stays inside the window when the scroller is larger', () => {
		expect(visibleBand(pageWith({ top: -300, bottom: 2000 }))).toEqual({ top: 0, bottom: 900 });
	});

	it('starts below the bars that stick to the top, one under the other', () => {
		const bars = [
			{ top: 0, bottom: 64 },
			{ top: 64, bottom: 112 }
		];
		expect(visibleBand(pageWith({ top: 0, bottom: 820 }, bars)).top).toBe(112);
	});

	it('counts a bar that is up to one pixel below the bar above it', () => {
		const below = (gap: number) => [
			{ top: 0, bottom: 64 },
			{ top: 64 + gap, bottom: 112 + gap }
		];
		expect(visibleBand(pageWith({ top: 0, bottom: 820 }, below(1))).top).toBe(113);
		expect(visibleBand(pageWith({ top: 0, bottom: 820 }, below(2))).top).toBe(64);
	});

	it('leaves out a bar that has not reached the top yet', () => {
		const page = pageWith({ top: 0, bottom: 820 }, [{ top: 200, bottom: 248 }]);
		expect(visibleBand(page).top).toBe(0);
	});

	it('leaves out a bar that has scrolled away above the page', () => {
		const page = pageWith({ top: 50, bottom: 820 }, [{ top: -60, bottom: 4 }]);
		expect(visibleBand(page).top).toBe(50);
	});

	it('leaves out a header that scrolls with the page', () => {
		const page = pageWith({ top: 0, bottom: 820 }, [{ top: 0, bottom: 64, position: 'static' }]);
		expect(visibleBand(page).top).toBe(0);
	});
});

describe('a row that slides to its new place', () => {
	const slide = (from: number, to: number) => {
		const row = { style: {} } as HTMLElement;
		const place = (top: number) => ({ top }) as DOMRect;
		const easing = (t: number) => t * t;
		const motion = slideRow(row, { from: place(from), to: place(to) }, { duration: 350, easing });
		return { row, motion, easing };
	};

	it('starts where it was and ends in its new place', () => {
		const down = slide(100, 156).motion;
		expect(down.css(0, 1)).toBe('top: -56px');
		expect(down.css(0.75, 0.25)).toBe('top: -14px');
		expect(down.css(1, 0)).toBe('top: 0px');
		expect(slide(156, 100).motion.css(0, 1)).toBe('top: 56px');
	});

	it('can move by its top offset, for the time and curve it was given', () => {
		const { row, motion, easing } = slide(100, 156);
		expect(row.style.position).toBe('relative');
		expect(motion.duration).toBe(350);
		expect(motion.easing).toBe(easing);
	});
});
