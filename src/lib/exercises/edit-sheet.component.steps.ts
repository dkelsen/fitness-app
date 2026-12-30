import { Given, Then, When } from 'quickpickle';
import { expect, vi, type Mock } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { aliasOf, type AliasWorld } from '../testing/exercise-screens.js';
import { page as router } from '../testing/fake-router.svelte.js';
import ExerciseDialog from './ExerciseDialog.svelte';
import type { Exercise, ExerciseDraft } from './exercises.js';
import type { MuscleKey } from './muscles.js';

interface World {
	screen: RenderResult<typeof ExerciseDialog>;
	onsave: Mock<(draft: ExerciseDraft) => Promise<string | undefined>>;
}

const chestExercise = (id: string, name: string): Exercise => ({
	id,
	name,
	primaryMuscle: 'chest',
	secondaryMuscles: [],
	timed: false,
	archived: false,
	note: ''
});

Given(
	'the Owner edits {string} next to {string}',
	async (world: World, name: string, other: string) => {
		router.state = { sheets: ['exercise-edit'] };
		const editing = chestExercise('edited', name);
		world.onsave = vi.fn(() => Promise.resolve(undefined));
		world.screen = await render(ExerciseDialog, {
			editing,
			exercises: [chestExercise('other', other), editing],
			onsave: world.onsave
		});
	}
);

const nameField = (world: World) => world.screen.getByRole('textbox', { name: 'Name' });

When('the Owner types {string} in the Name field', async (world: World, name: string) => {
	await nameField(world).fill(name);
});

When('the Owner saves the name {string}', async (world: World, name: string) => {
	await nameField(world).fill(name);
	await world.screen.getByRole('button', { name: 'Save' }).click();
});

Then('the {string} sheet shows no error', async (world: World, sheet: string) => {
	await expect.element(world.screen.getByRole('dialog', { name: sheet })).toBeVisible();
	expect(world.screen.getByRole('dialog', { name: sheet }).getByRole('alert').elements()).toEqual(
		[]
	);
});

Then('the edit is saved with the name {string}', async (world: World, name: string) => {
	await vi.waitFor(() => expect(world.onsave).toHaveBeenCalledOnce());
	expect(world.onsave.mock.calls[0][0]).toMatchObject({ name });
});

const muscleList = (world: World) => world.screen.getByRole('dialog', { name: /Muscles?$/ });
const muscleLabelColour = (control: Element) => getComputedStyle(control.parentElement!).color;

async function openMuscles(world: World, which: 'Primary' | 'Secondary') {
	await world.screen.getByRole('button', { name: new RegExp(`^${which} Muscle`) }).click();
	await expect.element(muscleList(world)).toBeVisible();
}

async function pickPrimary(world: World, muscle: string) {
	await openMuscles(world, 'Primary');
	await muscleList(world).getByRole('radio', { name: muscle, exact: true }).click();
	await muscleList(world).getByRole('button', { name: 'Done', exact: true }).click();
	await expect.element(muscleList(world)).not.toBeInTheDocument();
}

When('the Owner picks the primary Muscle {string}', async (world: World, muscle: string) => {
	await pickPrimary(world, muscle);
});

Given(
	'the Owner edits {string}, primary Muscle {string}, secondary Muscle {string}',
	async (world: World, name: string, primary: string, secondary: string) => {
		world.onsave = vi.fn(() => Promise.resolve(undefined));
		world.screen = await render(ExerciseDialog, {
			editing: {
				id: 'edited',
				name,
				primaryMuscle: primary as MuscleKey,
				secondaryMuscles: [secondary as MuscleKey],
				timed: false,
				archived: false,
				note: ''
			},
			exercises: [],
			onsave: world.onsave
		});
	}
);

When(
	/^the Owner opens the (primary|secondary) Muscle list$/,
	async (world: World, which: string) => {
		await openMuscles(world, which === 'primary' ? 'Primary' : 'Secondary');
	}
);

Then(
	'{string} is chosen, in the same text colour as {string}',
	async (world: World, chosen: string, other: string) => {
		const radio = (muscle: string) =>
			muscleList(world).getByRole('radio', { name: muscle, exact: true });
		await expect.element(radio(chosen)).toBeChecked();
		expect(muscleLabelColour(radio(chosen).element())).toBe(
			muscleLabelColour(radio(other).element())
		);
	}
);

Then(
	'{string} is ticked, in the same text colour as {string}',
	async (world: World, ticked: string, other: string) => {
		const box = (muscle: string) =>
			muscleList(world).getByRole('checkbox', { name: muscle, exact: true });
		await expect.element(box(ticked)).toBeChecked();
		expect(muscleLabelColour(box(ticked).element())).toBe(muscleLabelColour(box(other).element()));
	}
);

Then('the primary Muscle shows {string}', async (world: World, text: string) => {
	const button = world.screen.getByRole('button', { name: /^Primary Muscle/ });
	await expect.element(button).toBeVisible();
	expect(button.element().textContent).toContain(text);
});

Then("the secondary Muscle {string} can't be ticked", async (world: World, muscle: string) => {
	await openMuscles(world, 'Secondary');
	await expect
		.element(muscleList(world).getByRole('checkbox', { name: muscle, exact: true }))
		.toBeDisabled();
});

Then('the Name field holds {string}', async (world: World & AliasWorld, name: string) => {
	await expect.element(nameField(world)).toHaveValue(aliasOf(world, name));
});
