import { expect, it } from 'vitest';
import { exit, isLeaving } from './motion.js';

const dialog = () => ({ inert: false }) as HTMLElement;
const leaves = (element: HTMLElement) => exit(element, { skip: () => true });

it('an element is leaving from the start of its exit', () => {
	const box = dialog();
	expect(isLeaving(box)).toBe(false);
	leaves(box);
	expect(isLeaving(box)).toBe(true);
});

it('an element that comes back during its exit is not leaving, and is leaving again when it goes', () => {
	const box = dialog();
	leaves(box);
	box.inert = false;
	expect(isLeaving(box)).toBe(false);
	box.inert = true;
	expect(isLeaving(box)).toBe(true);
});

it('an element behind an open sheet is not leaving', () => {
	const box = dialog();
	box.inert = true;
	expect(isLeaving(box)).toBe(false);
});
