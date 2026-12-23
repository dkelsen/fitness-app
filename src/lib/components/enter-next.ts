import type { Attachment } from 'svelte/attachments';

const FIELDS = 'input:not([type="checkbox"], [type="radio"], [type="hidden"]), textarea';

function fieldsOf(form: HTMLFormElement): HTMLElement[] {
	return [...form.querySelectorAll<HTMLElement>(FIELDS)].filter(
		(field) => !field.matches(':disabled') && field.getClientRects().length > 0
	);
}

export const enterMovesOn: Attachment<HTMLFormElement> = (form) => {
	function focusin(event: FocusEvent) {
		const fields = fieldsOf(form);
		const at = fields.indexOf(event.target as HTMLElement);
		if (at >= 0 && !(fields[at] instanceof HTMLTextAreaElement))
			fields[at].enterKeyHint = at === fields.length - 1 ? 'done' : 'next';
	}

	function keydown(event: KeyboardEvent) {
		if (event.key !== 'Enter' || event.isComposing || event.target instanceof HTMLTextAreaElement)
			return;
		const fields = fieldsOf(form);
		const at = fields.indexOf(event.target as HTMLElement);
		if (at < 0) return;
		event.preventDefault();
		event.stopPropagation();
		const next = fields[at + 1];
		if (next) {
			next.focus();
			return;
		}
		fields[at].blur();
		form.requestSubmit();
	}

	form.addEventListener('focusin', focusin);
	form.addEventListener('keydown', keydown, true);
	return () => {
		form.removeEventListener('focusin', focusin);
		form.removeEventListener('keydown', keydown, true);
	};
};
