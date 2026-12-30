import type { RenderResult } from 'vitest-browser-svelte';
import type ExerciseDialog from '../exercises/ExerciseDialog.svelte';

export interface ExerciseSheetWorld {
	screen: RenderResult<typeof ExerciseDialog>;
}

export const loggedAs = (world: ExerciseSheetWorld, option: string) =>
	world.screen
		.getByRole('group', { name: 'Logged as' })
		.getByRole('button', { name: option, exact: true });
