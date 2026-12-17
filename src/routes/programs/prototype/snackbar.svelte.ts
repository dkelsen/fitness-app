/**
 * PROTOTYPE (issue #12): the one snackbar (M3: only one at a time; a new one replaces it).
 * With an action ("Undo") it stays until the Owner acts or closes it. Without one it
 * closes by itself after 10 s.
 */
export const snack = $state<{ key: number; text: string; action: (() => void) | null }>({
	key: 0,
	text: '',
	action: null
});

let timer: ReturnType<typeof setTimeout> | undefined;

/** Shows `text`, with "Undo" when `undo` is given. */
export function showSnack(text: string, undo?: () => void) {
	clearTimeout(timer);
	snack.key++;
	snack.text = text;
	snack.action = undo ?? null;
	if (!undo) timer = setTimeout(hideSnack, 10_000);
}

export function hideSnack() {
	clearTimeout(timer);
	snack.text = '';
	snack.action = null;
}
