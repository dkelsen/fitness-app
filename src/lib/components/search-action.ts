import type { Attachment } from 'svelte/attachments';

export interface SearchAction {
	hint: string;
	onclick: (bar: HTMLButtonElement) => void;
	attach?: Attachment<HTMLButtonElement>;
}
