export interface SnackbarAction {
	label: string;
	run: () => unknown;
	spent?: () => Promise<boolean>;
}

export interface SnackbarMessage {
	text: string;
	subject?: string;
	action?: SnackbarAction;
}

export const SHORT = 4000;

let shown = $state<(SnackbarMessage & { id: number }) | undefined>();
let next = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

export function currentSnackbar(): (SnackbarMessage & { id: number }) | undefined {
	return shown;
}

export function showSnackbar(message: SnackbarMessage): void {
	clearTimeout(timer);
	const id = ++next;
	shown = { ...message, id };
	if (!message.action) timer = setTimeout(() => closeSnackbar(id), SHORT);
}

export function closeSnackbar(id?: number): void {
	if (id !== undefined && shown?.id !== id) return;
	clearTimeout(timer);
	shown = undefined;
}

export async function closeSpentSnackbar(): Promise<void> {
	const message = shown;
	if (await message?.action?.spent?.()) closeSnackbar(message?.id);
}

export async function runSnackbarAction(): Promise<void> {
	const message = shown;
	if (!message?.action) return;
	closeSnackbar(message.id);
	await message.action.run();
}
