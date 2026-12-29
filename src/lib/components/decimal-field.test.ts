import { describe, expect, it } from 'vitest';
import { decimalOnly } from './decimal-field.js';

class Field extends EventTarget {
	value = '';
	selectionStart = 0;

	setSelectionRange(start: number) {
		this.selectionStart = start;
	}

	insert(text: string, isComposing = false) {
		const at = this.selectionStart;
		this.value = this.value.slice(0, at) + text + this.value.slice(at);
		this.selectionStart = at + text.length;
		this.dispatchEvent(Object.assign(new Event('input'), { isComposing }));
	}
}

function fieldWith(value: string, at = value.length) {
	const field = new Field();
	const detach = decimalOnly(field as unknown as HTMLInputElement) as () => void;
	Object.assign(field, { value, selectionStart: at });
	return { field, detach };
}

describe('a field for a decimal number', () => {
	it.each([
		['', 0, '-', '', 0],
		['', 0, '±', '', 0],
		['5', 0, '-', '5', 0],
		['80', 1, 'x', '80', 1],
		['80', 1, '2', '820', 2],
		['225', 2, ',', '22.5', 3],
		['22.5', 4, ',', '22.5', 4],
		['22.5', 1, '.', '22.5', 1],
		['', 0, '.', '.', 1],
		['', 0, ' 1 022,5 kg', '1022.5', 6],
		['', 0, '1.000,5', '1.0005', 6],
		['80', 1, '-a2b', '820', 2]
	])('holding "%s" with the cursor at %i, takes "%s" as "%s"', (value, at, text, held, cursor) => {
		const { field } = fieldWith(value, at);
		field.insert(text);
		expect([field.value, field.selectionStart]).toEqual([held, cursor]);
	});

	it('leaves text alone while a keyboard composes it, and cleans it at the end', () => {
		const { field } = fieldWith('8');
		const seen: string[] = [];
		field.addEventListener('input', () => seen.push(field.value));
		field.insert('0x', true);
		expect(field.value).toBe('80x');
		field.dispatchEvent(new Event('compositionend'));
		expect(field.value).toBe('80');
		expect(seen).toEqual(['80x', '80']);
	});

	it('keeps a huge paste short', () => {
		const { field } = fieldWith('');
		field.insert('9'.repeat(100_000));
		expect(field.value).toBe('9'.repeat(30));
	});

	it('stops when it leaves the page', () => {
		const { field, detach } = fieldWith('');
		detach();
		field.insert('x', true);
		field.dispatchEvent(new Event('compositionend'));
		field.insert('y');
		expect(field.value).toBe('xy');
	});
});
