import type { Attachment } from 'svelte/attachments';

const MAX_LENGTH = 30;

function digitsAndDot(text: string): string {
	const [whole, ...rest] = text.replace(/[^\d.,]/g, '').split(/[.,]/);
	return rest.length ? `${whole}.${rest.join('')}` : whole;
}

function cleanField(field: HTMLInputElement): boolean {
	const cursor = field.selectionStart ?? field.value.length;
	const after = digitsAndDot(field.value.slice(cursor)).slice(0, MAX_LENGTH);
	const typed = digitsAndDot(field.value.slice(0, cursor));
	const before = (after.includes('.') ? typed.replace('.', '') : typed).slice(
		0,
		MAX_LENGTH - after.length
	);
	if (field.value === before + after) return false;
	field.value = before + after;
	field.setSelectionRange(before.length, before.length);
	return true;
}

export const decimalOnly: Attachment<HTMLInputElement> = (field) => {
	function input(event: Event) {
		if (!(event as InputEvent).isComposing) cleanField(field);
	}

	function compositionend() {
		if (cleanField(field)) field.dispatchEvent(new Event('input', { bubbles: true }));
	}

	field.addEventListener('input', input, { capture: true });
	field.addEventListener('compositionend', compositionend);
	return () => {
		field.removeEventListener('input', input, { capture: true });
		field.removeEventListener('compositionend', compositionend);
	};
};
