import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { currentSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import { aliasOf } from '../testing/exercise-screens.js';
import {
	changeName,
	changeNameAndTapClose,
	editSheet,
	main,
	nameField,
	openEdit,
	openExercisePage,
	openSettledEdit,
	tapClose,
	title,
	type ExercisePageWorld
} from '../testing/exercise-page-screen.js';
import { page as router } from '../testing/fake-router.svelte.js';

interface World extends ExercisePageWorld {
	titles?: Promise<string[]>;
}

const muscleList = (world: World) => world.screen.getByRole('dialog', { name: /Muscles?$/ });

Given(
	'the Owner is on the page of {string}, primary Muscle {string}',
	async (world: World, name: string, primaryMuscle: string) => {
		await openExercisePage(world, name, primaryMuscle);
	}
);

Given(
	'the Owner is editing the Exercise {string}, primary Muscle {string}',
	async (world: World, name: string, primaryMuscle: string) => {
		await openExercisePage(world, name, primaryMuscle);
		await openEdit(world);
	}
);

Given('the Owner changed the name to {string}', async (world: World, name: string) => {
	await changeName(world, name);
});

Given(
	'the Owner changed the name to {string} and tried to leave without saving',
	async (world: World, name: string) => {
		await changeNameAndTapClose(world, name);
	}
);

Given(
	'the Owner is on the page of {string}, primary Muscle {string}, with the edit sheet open and settled',
	async (world: World, name: string, primaryMuscle: string) => {
		await openExercisePage(world, name, primaryMuscle);
		await openSettledEdit(world);
	}
);

When('the Owner starts editing the Exercise', async (world: World) => {
	await openEdit(world);
});

Then('the name being edited is {string}', async (world: World, name: string) => {
	await expect.element(nameField(world)).toHaveValue(aliasOf(world, name));
});

When('the Owner tries to stop editing the Exercise without saving', async (world: World) => {
	await tapClose(world);
});

Then('the Owner is no longer editing the Exercise', async (world: World) => {
	await expect.element(editSheet(world)).not.toBeInTheDocument();
});

Then('the Owner is still editing the Exercise', async (world: World) => {
	await expect.element(editSheet(world)).toBeVisible();
});

Then('the name being edited is still {string}', async (world: World, name: string) => {
	await expect.element(nameField(world)).toHaveValue(aliasOf(world, name));
});

Then('the Exercise is still called {string}', async (world: World, name: string) => {
	await expect.element(title(world, name)).toBeVisible();
});

When(
	'the Owner starts editing and renames the Exercise to {string}',
	async (world: World, name: string) => {
		await openEdit(world);
		await nameField(world).fill(aliasOf(world, name));
	}
);

When('the Owner sets the primary Muscle to {string}', async (world: World, primary: string) => {
	await editSheet(world)
		.getByRole('button', { name: /^Primary Muscle/ })
		.click();
	await muscleList(world).getByRole('radio', { name: primary, exact: true }).click();
	await muscleList(world).getByRole('button', { name: 'Done', exact: true }).click();
	await expect.element(muscleList(world)).not.toBeInTheDocument();
});

When(
	'the Owner makes {string} and {string} the secondary Muscles',
	async (world: World, ...secondary: string[]) => {
		await editSheet(world)
			.getByRole('button', { name: /^Secondary Muscle/ })
			.click();
		for (const muscle of secondary) {
			await muscleList(world).getByRole('checkbox', { name: muscle, exact: true }).click();
		}
		await world.screen.getByRole('button', { name: 'Done', exact: true }).click();
		await expect.element(muscleList(world)).not.toBeInTheDocument();
	}
);

When('the Owner logs the Exercise as {string} and saves', async (world: World, option: string) => {
	await editSheet(world).getByRole('button', { name: option }).click();
	await editSheet(world).getByRole('button', { name: 'Save' }).click();
});

Then(
	'the Exercise now reads {string}, {string}, {string}, {string} and {string}',
	async (world: World, name: string, ...lines: string[]) => {
		await expect.element(title(world, name)).toBeVisible();
		for (const line of lines) {
			await expect.element(main(world).getByText(line, { exact: true })).toBeVisible();
		}
	}
);

Then('{string} asks', async (world: World, headline: string) => {
	await expect.element(world.screen.getByRole('alertdialog', { name: headline })).toBeVisible();
});

Then('the app says {string}', async (world: World, headline: string) => {
	await expect.element(world.screen.getByRole('alertdialog', { name: headline })).toBeVisible();
});

When('the Owner taps {string} in the search', async (world: World, label: string) => {
	await world.screen
		.getByRole('dialog', { name: 'Search Exercises', exact: true })
		.getByRole('button', { name: label, exact: true })
		.click();
});

Given(
	'the Owner came to the page of {string} from the Exercises page',
	async (world: World, name: string) => {
		await openExercisePage(world, name, 'quads', '/exercises');
	}
);

When('the Owner taps Delete in the bar', async (world: World) => {
	world.titles = new Promise((resolve) => {
		const seen: string[] = [];
		const asked = performance.now();
		let deletedAt: number | undefined;
		const sample = () => {
			const heading = document.querySelector('main h1');
			seen.push(heading?.textContent?.trim() ?? '');
			if (currentSnackbar()?.text.endsWith(' deleted')) deletedAt ??= performance.now();
			if (deletedAt === undefined && performance.now() - asked >= 5000) {
				resolve([...seen, 'no delete within 5 s']);
			} else if (deletedAt === undefined || performance.now() - deletedAt < 400) {
				requestAnimationFrame(sample);
			} else resolve(seen);
		};
		requestAnimationFrame(sample);
	});
	await main(world).getByRole('button', { name: 'Delete', exact: true }).click();
});

Then(
	'the bar shows Edit before Delete, both at least {int} px wide, above the title',
	async (world: World, width: number) => {
		const edit = main(world).getByRole('button', { name: 'Edit', exact: true });
		const del = main(world).getByRole('button', { name: 'Delete', exact: true });
		await expect.element(edit).toBeVisible();
		const editBox = edit.element().getBoundingClientRect();
		const delBox = del.element().getBoundingClientRect();
		expect(editBox.width).toBeGreaterThanOrEqual(width);
		expect(delBox.width).toBeGreaterThanOrEqual(width);
		expect(Math.abs(editBox.y - delBox.y)).toBeLessThan(2);
		expect(editBox.x).toBeLessThan(delBox.x);
		const heading = main(world)
			.getByRole('heading', { level: 1 })
			.element()
			.getBoundingClientRect();
		expect(editBox.y).toBeLessThan(heading.y);
	}
);

Then(
	'{string} and {string} in the bar show outline icons',
	async (world: World, ...labels: string[]) => {
		for (const label of labels) {
			const button = main(world).getByRole('button', { name: label, exact: true });
			await expect.element(button).toBeVisible();
			const icon = getComputedStyle(button.element().querySelector('svg') as SVGElement);
			expect(icon.fill, label).toBe('none');
			expect(icon.stroke, label).not.toBe('none');
		}
	}
);

Then('the bar has no {string} and no {string}', async (world: World, ...labels: string[]) => {
	await expect
		.element(main(world).getByRole('button', { name: 'Delete', exact: true }))
		.toBeVisible();
	for (const label of labels) {
		expect(world.screen.getByRole('button', { name: new RegExp(`^${label}`) }).elements()).toEqual(
			[]
		);
	}
});

Then(
	'the Exercise reads {string} as {string}',
	async (world: World, label: string, value: string) => {
		const term = main(world).getByText(label, { exact: true });
		await expect.element(term).toBeVisible();
		expect(term.element().nextElementSibling?.textContent?.trim()).toBe(value);
	}
);

Then('the secondary Muscles being edited read {string}', async (world: World, value: string) => {
	const picker = editSheet(world).getByRole('button', { name: /^Secondary Muscle/i });
	await expect.element(picker.getByText(value, { exact: true })).toBeVisible();
});

Then('the page of {string} is still open', async (world: World, name: string) => {
	await new Promise((resolve) => setTimeout(resolve, 100));
	await expect.element(title(world, name)).toBeVisible();
	expect(currentSnackbar()?.text ?? '').not.toContain(aliasOf(world, name));
});

Then(
	'the page showed {string} all along, and never {string}',
	async (world: World, name: string, never: string) => {
		const seen = await world.titles!;
		expect(seen).not.toContain(never);
		expect(new Set(seen)).toEqual(new Set([aliasOf(world, name)]));
	}
);

When('{string} is deleted on another Device', async (world: World, name: string) => {
	const { deviceExercises } = await import('#lib/device-store.js');
	const library = await deviceExercises();
	const id = router.params.id;
	expect((await library.remove(id)).ok).toBe(true);
	await expect.element(title(world, name)).not.toBeInTheDocument();
});

When('the Owner tries to save the changes', async (world: World) => {
	await editSheet(world).getByRole('button', { name: 'Save', exact: true }).click();
});
