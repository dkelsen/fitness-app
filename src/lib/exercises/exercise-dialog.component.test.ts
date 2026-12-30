import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { heightOf } from '../testing/measure.js';
import ExerciseDialog from './ExerciseDialog.svelte';

it('In the New Exercise dialog, Logged as and each "Already have it?" match are 48 pixels tall', async () => {
	const screen = await render(ExerciseDialog, {
		draftName: 'Hack',
		exercises: [
			{
				id: 'other',
				name: 'Hack Squat',
				primaryMuscle: 'quads',
				secondaryMuscles: [],
				timed: false,
				archived: false,
				note: ''
			}
		],
		onsave: vi.fn(() => Promise.resolve(undefined))
	});

	for (const label of ['Weight × reps', 'Seconds held']) {
		const button = screen.getByRole('button', { name: label });
		await expect.element(button).toBeVisible();
		expect(heightOf(button.element()), label).toBeGreaterThanOrEqual(48);
	}
	const match = screen
		.getByRole('region', { name: 'Already have it?' })
		.getByRole('button', { name: /^Hack Squat/ });
	await expect.element(match).toBeVisible();
	expect(match.element().textContent).toContain('Quads');
	expect(heightOf(match.element())).toBeGreaterThanOrEqual(48);
});
