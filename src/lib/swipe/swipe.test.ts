import { describe, expect, it } from 'vitest';
import { direction, fullSwipeAt, settle } from './swipe.js';

describe('fullSwipeAt', () => {
	it('is 60% of the row on a wide row', () => {
		expect(fullSwipeAt(350, 88)).toBe(210);
	});

	it('is 48px past the open position when that is further', () => {
		expect(fullSwipeAt(200, 88)).toBe(136);
	});
});

describe('settle', () => {
	it('does the action past the full-swipe point', () => {
		expect(settle(210, 350, 88)).toBe('full');
		expect(settle(300, 350, 88)).toBe('full');
	});

	it('stays open past half the open width, short of the full-swipe point', () => {
		expect(settle(45, 350, 88)).toBe('open');
		expect(settle(209, 350, 88)).toBe('open');
	});

	it('closes short of half the open width', () => {
		expect(settle(43, 350, 88)).toBe('closed');
		expect(settle(0, 350, 88)).toBe('closed');
	});
});

describe('settle with a fling', () => {
	it('does the action on a fast fling past the open width', () => {
		expect(settle(100, 350, 88, 1.2)).toBe('full');
	});

	it('stays open on a slow move past the open width', () => {
		expect(settle(100, 350, 88, 0.3)).toBe('open');
	});

	it('stays open on a fast fling short of the open width', () => {
		expect(settle(80, 350, 88, 1.2)).toBe('open');
	});

	it('closes on a fast fling back', () => {
		expect(settle(100, 350, 88, -1.2)).toBe('closed');
	});

	it('does the action on a normal flick of 0.5 px/ms past the open width', () => {
		expect(settle(100, 350, 88, 0.5)).toBe('full');
	});

	it('closes on a normal flick back of 0.5 px/ms', () => {
		expect(settle(100, 350, 88, -0.5)).toBe('closed');
	});

	it('stays open on a slow drag of 0.2 px/ms past the open width', () => {
		expect(settle(150, 350, 88, 0.2)).toBe('open');
	});
});

describe('direction', () => {
	it('waits until the finger moves 10px', () => {
		expect(direction(-9, 0)).toBeUndefined();
		expect(direction(0, 9)).toBeUndefined();
	});

	it('is sideways when the move is mostly sideways', () => {
		expect(direction(-12, 4)).toBe('sideways');
		expect(direction(12, -4)).toBe('sideways');
	});

	it('is a scroll when the move is as much up or down as sideways', () => {
		expect(direction(-10, 10)).toBe('scroll');
		expect(direction(3, -14)).toBe('scroll');
	});
});
