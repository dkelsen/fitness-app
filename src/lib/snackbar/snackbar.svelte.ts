/*
 * The one snackbar: a short message at the bottom of the screen about something the app
 * just did, with at most one action (such as "Undo"). A new message replaces the one shown.
 * A message with an action stays until the Owner taps the action or closes it; one without
 * closes by itself after 4 s. Back does not close it.
 */

export interface SnackbarAction {
	label: string;
	run: () => unknown;
}

export interface SnackbarMessage {
	text: string;
	action?: SnackbarAction;
}

/** How long (ms) a message without an action stays. */
export const SHORT = 4000;

let shown = $state<(SnackbarMessage & { id: number }) | undefined>();
let next = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

/** The message shown now, if any. */
export function currentSnackbar(): (SnackbarMessage & { id: number }) | undefined {
	return shown;
}

/** Shows `message`, in place of any message shown now. */
export function showSnackbar(message: SnackbarMessage): void {
	clearTimeout(timer);
	const id = ++next;
	shown = { ...message, id };
	if (!message.action) timer = setTimeout(() => closeSnackbar(id), SHORT);
}

/** Closes the message shown now, or only message `id` when given. */
export function closeSnackbar(id?: number): void {
	if (id !== undefined && shown?.id !== id) return;
	clearTimeout(timer);
	shown = undefined;
}

/** Runs the shown message's action, then closes it. */
export async function runSnackbarAction(): Promise<void> {
	const message = shown;
	if (!message?.action) return;
	closeSnackbar(message.id);
	await message.action.run();
}
