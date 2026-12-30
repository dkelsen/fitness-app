import { afterEach, describe, expect, it, vi } from 'vitest';
import { decimalOnly } from './decimal-field.js';

class Field extends EventTarget {
	value = '';
	selectionStart = 0;
	selectionEnd: number | undefined;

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

describe('a key or a paste in a field for a decimal number', () => {
	afterEach(() => vi.unstubAllGlobals());

	function beforeInput(value: string, at: [number, number], data: string, how = 'insertText') {
		const { field } = fieldWith(value, at[0]);
		field.selectionEnd = at[1];
		const commands: unknown[][] = [];
		vi.stubGlobal('document', { execCommand: (...command: unknown[]) => commands.push(command) });
		const event = Object.assign(new Event('beforeinput', { cancelable: true }), {
			data,
			inputType: how
		});
		field.dispatchEvent(event);
		expect(field.value).toBe(value);
		return event.defaultPrevented ? commands : 'as typed';
	}

	it.each([
		['80', [2, 2], '5', 'as typed'],
		['22', [2, 2], '.', 'as typed'],
		['22', [2, 2], ',', [['insertText', false, '.']]],
		['22.5', [4, 4], ',', []],
		['22.5', [0, 0], '.', []],
		['22.5', [0, 4], ',', [['insertText', false, '.']]],
		['80', [2, 2], 'x', []],
		['80', [0, 2], 'x', [['delete']]],
		['9'.repeat(29), [29, 29], '12', [['insertText', false, '1']]]
	] as const)('holding "%s" with %j selected, takes "%s" as %j', (value, at, data, done) => {
		expect(beforeInput(value, [at[0], at[1]], data)).toEqual(done);
	});

	it('cleans a paste, and leaves other ways to insert to the clean-up after them', () => {
		const pasted = beforeInput('', [0, 0], ' 22,5 kg', 'insertFromPaste');
		expect(pasted).toEqual([['insertText', false, '22.5']]);
		expect(beforeInput('', [0, 0], 'x', 'insertCompositionText')).toBe('as typed');
	});
});
