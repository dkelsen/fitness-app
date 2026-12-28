import type { ExerciseDraft } from './exercises.js';

interface KeptDraft {
	key: string;
	draft: ExerciseDraft;
	tried: boolean;
	note?: string;
}

let kept: KeptDraft | undefined;

export function keepDraft(draft: KeptDraft): void {
	kept = draft;
}

export function takeKeptDraft(key: string): KeptDraft | undefined {
	const found = kept?.key === key ? kept : undefined;
	kept = undefined;
	return found;
}

export function resetKeptDrafts(): void {
	kept = undefined;
}
