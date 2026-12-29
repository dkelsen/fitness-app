import type { Attachment } from 'svelte/attachments';

const MAX_LENGTH = 30;

function digitsAndDot(text: string): string {
	const [whole, ...rest] = text.replace(/[^\d.,]/g, '').split(/[.,]/);
	return rest.length ? `${whole}.${rest.join('')}` : whole;
}

function clean(typed: string, after: string): string {
	const kept = digitsAndDot(typed);
	return (after.includes('.') ? kept.replace('.', '') : kept).slice(0, MAX_LENGTH - after.length);
}

function cleanField(field: HTMLInputElement): boolean {
	const cursor = field.selectionStart ?? field.value.length;
	const after = digitsAndDot(field.value.slice(cursor)).slice(0, MAX_LENGTH);
	const before = clean(field.value.slice(0, cursor), after);
	if (field.value === before + after) return false;
	field.value = before + after;
	field.setSelectionRange(before.length, before.length);
	return true;
}

function insertClean(field: HTMLInputElement, event: InputEvent) {
	const { data, inputType } = event;
	if (!data || !['insertText', 'insertFromPaste'].includes(inputType)) return;
	const start = field.selectionStart ?? field.value.length;
	const end = field.selectionEnd ?? start;
	const before = field.value.slice(0, start);
	const text = clean(before + data, field.value.slice(end)).slice(before.length);
	if (text === data) return;
	event.preventDefault();
	if (text) document.execCommand('insertText', false, text);
	else if (end > start) document.execCommand('delete');
}

export const decimalOnly: Attachment<HTMLInputElement> = (field) => {
	function input(event: Event) {
		if (!(event as InputEvent).isComposing) cleanField(field);
	}

	function compositionend() {
		if (cleanField(field)) field.dispatchEvent(new Event('input', { bubbles: true }));
	}

	const beforeinput = (event: InputEvent) => insertClean(field, event);

	field.addEventListener('beforeinput', beforeinput);
	field.addEventListener('input', input, { capture: true });
	field.addEventListener('compositionend', compositionend);
	return () => {
		field.removeEventListener('beforeinput', beforeinput);
		field.removeEventListener('input', input, { capture: true });
		field.removeEventListener('compositionend', compositionend);
	};
};
