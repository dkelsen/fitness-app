export interface ExerciseMenuItem {
	label: string;
	run: () => unknown;
}

export function exerciseMenu(run: { swap: () => unknown }): ExerciseMenuItem[] {
	return [{ label: 'Swap Exercise', run: run.swap }];
}
