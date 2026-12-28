import { Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { currentSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import { addToDevice, aliasOf, type AliasWorld } from '../testing/exercise-screens.js';
import { colorOf } from '../testing/measure.js';
import { goto, page as router, resetRouter } from '../testing/fake-router.svelte.js';
import AppShell from '../components/AppShell.svelte';
import ExercisePage from '../../routes/exercises/[id]/+page.svelte';
import type { MuscleKey } from './muscles.js';

interface World extends AliasWorld {
	screen: RenderResult<Component, typeof AppShell>;
	titles?: Promise<string[]>;
}

const main = (world: World) => world.screen.getByRole('main');
const title = (world: World, name: string) =>
	main(world).getByRole('heading', { level: 1, name: aliasOf(world, name), exact: true });
const editSheet = (world: World) => world.screen.getByRole('dialog', { name: 'Edit Exercise' });
const nameField = (world: World) => editSheet(world).getByRole('textbox', { name: 'Name' });
const muscleList = (world: World) => world.screen.getByRole('dialog', { name: /Muscles?$/ });
const discard = (world: World) =>
	world.screen.getByRole('alertdialog', { name: 'Discard changes?' });

async function openExercisePage(
	world: World,
	name: string,
	primaryMuscle: string,
	from?: string,
	secondaryMuscles: string[] = []
) {
	if (from) await resetRouter(from);
	world.suffix = crypto.randomUUID().slice(0, 8);
	const id = await addToDevice(
		aliasOf(world, name),
		primaryMuscle as MuscleKey,
		secondaryMuscles as MuscleKey[]
	);
	if (from) await goto(`/exercises/${id}`);
	router.params = { id };
	world.screen = await render(ExercisePage, {}, { wrapper: AppShell });
	await expect.element(title(world, name)).toBeVisible();
}

async function openEdit(world: World) {
	await main(world).getByRole('button', { name: 'Edit', exact: true }).click();
	await expect.element(editSheet(world)).toBeVisible();
}

async function tapClose(world: World) {
	await editSheet(world).getByRole('button', { name: 'Close', exact: true }).click();
}

Given(
	'the Owner is on the page of {string}, primary Muscle {string}',
	async (world: World, name: string, primaryMuscle: string) => {
		await openExercisePage(world, name, primaryMuscle);
	}
);

Given(
	'the Owner is on the page of {string}, primary Muscle {string}, with the edit sheet open',
	async (world: World, name: string, primaryMuscle: string) => {
		await openExercisePage(world, name, primaryMuscle);
		await openEdit(world);
	}
);

Given('the Owner changed the name to {string}', async (world: World, name: string) => {
	await nameField(world).fill(aliasOf(world, name));
});

Given('the Owner changed the name to {string} and tapped ✕', async (world: World, name: string) => {
	await nameField(world).fill(aliasOf(world, name));
	await tapClose(world);
	await expect.element(discard(world)).toBeVisible();
});

Given(
	'the Owner is on the page of {string}, primary Muscle {string}, with the edit sheet open and settled',
	async (world: World, name: string, primaryMuscle: string) => {
		await openExercisePage(world, name, primaryMuscle);
		await openEdit(world);
		const sheet = editSheet(world).element();
		await Promise.all(sheet.getAnimations().map((motion) => motion.finished));
	}
);

When('the Owner opens the edit sheet', async (world: World) => {
	await openEdit(world);
});

When('the Owner taps ✕ on the edit sheet', async (world: World) => {
	await tapClose(world);
});

When(
	'the Owner opens the edit sheet and changes the name to {string}',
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
	'the Owner picks the secondary Muscles {string} and {string}, then taps Done',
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

When('the Owner turns on Seconds held and saves', async (world: World) => {
	await editSheet(world).getByRole('button', { name: 'Seconds held' }).click();
	await editSheet(world).getByRole('button', { name: 'Save' }).click();
});

Then(
	'the Exercise page shows {string}, {string}, {string}, {string} and {string}',
	async (world: World, name: string, ...lines: string[]) => {
		await expect.element(title(world, name)).toBeVisible();
		for (const line of lines) {
			await expect.element(main(world).getByText(line, { exact: true })).toBeVisible();
		}
	}
);

Then('the Exercise page is titled {string}', async (world: World, name: string) => {
	await expect.element(title(world, name)).toBeVisible();
});

Then('nothing asks {string}', async (world: World, headline: string) => {
	await expect
		.element(world.screen.getByRole('alertdialog', { name: headline }))
		.not.toBeInTheDocument();
});

Then('{string} asks', async (world: World, headline: string) => {
	await expect.element(world.screen.getByRole('alertdialog', { name: headline })).toBeVisible();
});

Then('the {string} sheet is open', async (world: World, sheet: string) => {
	await expect.element(world.screen.getByRole('dialog', { name: sheet })).toBeVisible();
});

When('the Owner taps {string} in the search', async (world: World, label: string) => {
	await world.screen
		.getByRole('dialog', { name: 'Search Exercises', exact: true })
		.getByRole('button', { name: label, exact: true })
		.click();
});

When(
	'the Owner taps {string} in the {string} dialog',
	async (world: World, label: string, dialog: string) => {
		await world.screen
			.getByRole('alertdialog', { name: dialog })
			.getByRole('button', { name: label, exact: true })
			.click();
	}
);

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

Given(
	'the Owner is on the page of {string}, primary Muscle {string}, secondary Muscle {string}',
	async (world: World, name: string, primaryMuscle: string, secondaryMuscle: string) => {
		await openExercisePage(world, name, primaryMuscle, undefined, [secondaryMuscle]);
	}
);

Then(
	'the Exercise page shows {string}, {string} and {string}, in that order',
	(world: World, ...labels: string[]) => {
		const shown = [...main(world).element().querySelectorAll('dt')].map((term) =>
			term.textContent?.trim()
		);
		expect(shown.slice(0, labels.length)).toEqual(labels);
	}
);

Then('each field on the Exercise page is 12 px below the one above', (world: World) => {
	const values = [...main(world).element().querySelectorAll('dd')];
	const terms = [...main(world).element().querySelectorAll('dt')].slice(1);
	expect(terms.length).toBeGreaterThan(0);
	terms.forEach((term, at) => {
		const gap = term.getBoundingClientRect().top - values[at].getBoundingClientRect().bottom;
		expect(gap, term.textContent ?? '').toBe(12);
	});
});

function lookOf(className: string, color: string) {
	const probe = document.createElement('p');
	probe.className = className;
	probe.style.color = color;
	document.body.append(probe);
	const style = getComputedStyle(probe);
	const look = [style.color, style.font, style.letterSpacing, style.textTransform].join(' | ');
	probe.remove();
	return look;
}

const look = (element: Element) => {
	const style = getComputedStyle(element);
	return [style.color, style.font, style.letterSpacing, style.textTransform].join(' | ');
};

Then(
	'the Muscle Group {string} under the name has the accent colour and the font of a list section header',
	(world: World, group: string) => {
		const subtitle = [...main(world).element().querySelectorAll('.expanded .subtitle')];
		expect(subtitle.map((element) => element.textContent?.trim().toLowerCase())).toEqual([
			group.toLowerCase()
		]);
		expect(look(subtitle[0])).toBe(lookOf('label sec', 'var(--accent)'));
	}
);

Then(
	'each field label on the Exercise page has the muted colour of a plain label',
	(world: World) => {
		const expected = lookOf('label', 'var(--muted)');
		const terms = [...main(world).element().querySelectorAll('dt')];
		expect(terms.length).toBe(4);
		for (const term of terms) expect(look(term), term.textContent ?? '').toBe(expected);
	}
);

Then(
	'the Exercise page shows {string} as {string}',
	async (world: World, label: string, value: string) => {
		const term = main(world).getByText(label, { exact: true });
		await expect.element(term).toBeVisible();
		expect(term.element().nextElementSibling?.textContent?.trim()).toBe(value);
	}
);

Then(
	'the edit sheet shows the secondary Muscles as {string}',
	async (world: World, value: string) => {
		const picker = editSheet(world).getByRole('button', { name: /^Secondary Muscle/i });
		await expect.element(picker.getByText(value, { exact: true })).toBeVisible();
	}
);

const token = (name: string) =>
	getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const motionOf = (element: Element) => {
	const style = getComputedStyle(element);
	return { duration: style.animationDuration, curve: style.animationTimingFunction };
};

Then(
	'the {string} dialog grows open in {int}ms on the spatial curve',
	async (world: World, name: string, ms: number) => {
		const dialog = world.screen.getByRole('alertdialog', { name });
		await expect.element(dialog).toBeVisible();
		expect(motionOf(dialog.element())).toEqual({
			duration: `${ms / 1000}s`,
			curve: token('--motion-spatial')
		});
	}
);

Then('its scrim fades in {int}ms on the effects curve', (world: World, ms: number) => {
	const scrim = discard(world).element().previousElementSibling!;
	expect(motionOf(scrim)).toEqual({ duration: `${ms / 1000}s`, curve: token('--motion-effects') });
});

Then(
	'the {string} sheet is open and did not slide in again',
	async (world: World, sheet: string) => {
		const dialog = world.screen.getByRole('dialog', { name: sheet });
		await expect.element(dialog).toBeVisible();
		expect(
			dialog
				.element()
				.getAnimations()
				.map((motion) => motion.playState)
		).toEqual([]);
	}
);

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

When('the Owner taps Save on the edit sheet', async (world: World) => {
	await editSheet(world).getByRole('button', { name: 'Save', exact: true }).click();
});

const tokenColour = (token: string) => {
	const probe = document.createElement('span');
	probe.style.color = `var(${token})`;
	document.body.append(probe);
	const colour = colorOf(probe);
	probe.remove();
	return colour;
};

Then(
	'{string} in the {string} dialog is accent and {string} is danger',
	async (world: World, dismiss: string, dialog: string, confirm: string) => {
		const button = (label: string) =>
			world.screen
				.getByRole('alertdialog', { name: dialog })
				.getByRole('button', { name: label, exact: true });
		await expect.element(button(dismiss)).toBeVisible();
		expect(colorOf(button(dismiss).element())).toBe(tokenColour('--accent'));
		expect(colorOf(button(confirm).element())).toBe(tokenColour('--danger'));
	}
);
