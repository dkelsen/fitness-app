import type { ExerciseEdit } from './exercises.js';

interface KeptDraft {
	key: string;
	draft: ExerciseEdit;
	tried: boolean;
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
