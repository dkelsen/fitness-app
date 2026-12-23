import { describe, expect, it } from 'vitest';
import { takeDialogLayer } from './dialog-layers.js';

describe('the layer of a basic dialog', () => {
	it('puts a dialog opened over another one above it', () => {
		const first = takeDialogLayer();
		const second = takeDialogLayer();
		expect(second.layer).toBeGreaterThan(first.layer + 1);
		second.release();
		first.release();
	});

	it('never gives two open dialogs the same layer, whatever closes first', () => {
		const first = takeDialogLayer();
		const second = takeDialogLayer();
		first.release();
		const third = takeDialogLayer();
		expect(third.layer).toBeGreaterThan(second.layer + 1);
		second.release();
		third.release();
	});

	it('starts again from the bottom layer when no dialog is open', () => {
		const first = takeDialogLayer();
		first.release();
		const again = takeDialogLayer();
		expect(again.layer).toBe(first.layer);
		again.release();
	});
});
