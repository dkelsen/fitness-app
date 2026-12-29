import { Given, Then, When } from 'quickpickle';
import { flushSync, type Component } from 'svelte';
import { expect, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { deviceExercises } from '#lib/device-store.js';
import { itemAction } from './item-action.js';
import { colorOf, colorOfToken, placeOf, twoFrames } from '#lib/testing/measure.js';
import { longPressByTouch } from '#lib/testing/press.js';
import { addToDevice, aliasOf, idOnDevice, type AliasWorld } from '../testing/exercise-screens.js';
import { back, navigations, page as router, resetRouter } from '../testing/fake-router.svelte.js';
import type { MuscleKey } from './muscles.js';
import AppShell from '../components/AppShell.svelte';
import AddedPage from '../../routes/exercises/added/+page.svelte';
import AllPage from '../../routes/exercises/all/+page.svelte';
import GroupPage from '../../routes/exercises/[group=muscleGroup]/+page.svelte';
import ArchivedPage from '../../routes/exercises/archived/+page.svelte';
import ExercisesPage from '../../routes/exercises/+page.svelte';
import ExercisePage from '../../routes/exercises/[id]/+page.svelte';
import RoutedPages from '../testing/RoutedPages.svelte';

interface World extends AliasWorld {
	search: RenderResult<Component, typeof AppShell>;
	screen: RenderResult<Component, typeof AppShell>;
	bar: DOMRect;
	firstGroup: DOMRect;
	fabBox: { x: number; y: number; width: number; height: number };
	tipBeforeTime: number;
	deleting: string;
	startUrl: string;
	worstOverlap: Promise<number>;
	focusOnceGone: Promise<string>;
	rowLeft: number;
	rowLeftMid: number;
}

const HINT = 'Search Exercises';
const searchBar = (world: World) => world.search.getByRole('button', { name: HINT, exact: true });
const searchView = (world: World) => world.search.getByRole('dialog', { name: HINT, exact: true });
const searchField = (world: World) => searchView(world).getByRole('searchbox', { name: HINT });

async function openPage(world: World, screen: Component) {
	world.startUrl = router.url.href;
	world.search = await render(screen, {}, { wrapper: AppShell });
	world.screen = world.search;
	await expect.element(searchBar(world)).toBeVisible();
}

async function searchFor(world: World, text: string) {
	await searchBar(world).click();
	await userEvent.keyboard(text);
}

const moreButton = (world: World, name: string) =>
	world.screen.getByRole('button', { name: `More actions for ${aliasOf(world, name)}` });

Given('the Owner is on the Exercises list page', async (world: World) => {
	await openPage(world, ExercisesPage);
	const chest = world.search.getByRole('link', { name: /^Chest/ });
	await expect.element(chest).toBeVisible();
	world.firstGroup = chest.element().getBoundingClientRect();
	world.bar = searchBar(world).element().getBoundingClientRect();
});

Given(
	'the Owner is on the Exercises list page, searching for {string}',
	async (world: World, text: string) => {
		await openPage(world, ExercisesPage);
		await searchFor(world, text);
		await expect.element(searchView(world).getByRole('status')).toBeVisible();
	}
);

Given('the Owner is on the Archived list page', async (world: World) => {
	await openPage(world, ArchivedPage);
});

async function openAddedWith(world: World, name: string) {
	world.suffix = crypto.randomUUID().slice(0, 8);
	world.aliased = [name];
	await addToDevice(aliasOf(world, name), 'biceps');
	await openPage(world, AddedPage);
}

Given(
	'the Owner added {string} and is on the Added by you page',
	async (world: World, name: string) => {
		await openAddedWith(world, name);
	}
);

Given(
	'the Owner added {string} and is on the Added by you page, with its ⋮ menu open',
	async (world: World, name: string) => {
		await openAddedWith(world, name);
		await moreButton(world, name).click();
		await expect.element(world.screen.getByRole('menu')).toBeVisible();
	}
);

Given(
	'the Owner added {string} and is on the Added by you page, {int} px wide',
	async (world: World, name: string, width: number) => {
		await page.viewport(width, 915);
		await openAddedWith(world, name);
	}
);

When('the Owner holds the ⋮ of {string} down by touch', async (world: World, name: string) => {
	await expect.element(moreButton(world, name)).toBeVisible();
	await longPressByTouch(moreButton(world, name).element() as HTMLElement);
});

Then(
	'the tooltip {string} shows in full, on the screen and over the row',
	async (_world: World, text: string) => {
		const tip = () =>
			[...document.querySelectorAll<HTMLElement>('[data-tooltip]')].find(
				(element) => element.textContent?.trim() === text
			);
		await expect.poll(() => tip()?.checkVisibility()).toBe(true);
		await twoFrames();
		const box = tip()!.getBoundingClientRect();
		expect(box.left, 'left edge').toBeGreaterThanOrEqual(0);
		expect(box.right, 'right edge').toBeLessThanOrEqual(innerWidth);
		expect(box.top, 'top edge').toBeGreaterThanOrEqual(0);
		expect(box.bottom, 'bottom edge').toBeLessThanOrEqual(innerHeight);
		const corners = [
			[box.left + 4, box.top + 4],
			[box.right - 4, box.top + 4],
			[box.left + 4, box.bottom - 4],
			[box.right - 4, box.bottom - 4]
		];
		tip()!.style.pointerEvents = 'auto';
		const shown = corners.map(([x, y]) => tip()!.contains(document.elementFromPoint(x, y)));
		tip()!.style.pointerEvents = '';
		expect(shown, 'each corner shows, not hidden by the row').toEqual([true, true, true, true]);
	}
);

Given(
	'the Owner added {string} and {string} and is on the Added by you page',
	async (world: World, first: string, second: string) => {
		world.suffix = crypto.randomUUID().slice(0, 8);
		world.aliased = [first, second];
		await addToDevice(aliasOf(world, first), 'biceps');
		await addToDevice(aliasOf(world, second), 'biceps');
		await openPage(world, AddedPage);
		await expect.element(rowLink(world, second)).toBeVisible();
	}
);

async function openFromAdded(world: World, names: string[], opened: string) {
	world.suffix = crypto.randomUUID().slice(0, 8);
	world.aliased = names;
	const ids = new Map<string, string>();
	for (const name of names) ids.set(name, await addToDevice(aliasOf(world, name), 'biceps'));
	await resetRouter('/exercises/added');
	world.startUrl = router.url.href;
	router.params = { id: ids.get(opened)! };
	const pages = { '/exercises/added': AddedPage, [`/exercises/${ids.get(opened)}`]: ExercisePage };
	world.screen = await render(RoutedPages, { pages }, { wrapper: AppShell });
	for (const name of names) await expect.element(rowLink(world, name)).toBeVisible();
	await rowLink(world, opened).click();
	await expect
		.element(
			world.screen.getByRole('heading', { level: 1, name: aliasOf(world, opened), exact: true })
		)
		.toBeVisible();
}

Given(
	'the Owner added {string} and opened its page from the Added by you page',
	async (world: World, name: string) => {
		await openFromAdded(world, [name], name);
	}
);

Given(
	'the Owner added {string} and {string}, and opened {string} from the Added by you page',
	async (world: World, first: string, second: string, opened: string) => {
		await openFromAdded(world, [first, second], opened);
	}
);

function pointer(target: Element, type: string, x: number, y: number) {
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			pointerId: 1,
			pointerType: 'mouse',
			isPrimary: true,
			button: 0,
			buttons: type === 'pointerup' ? 0 : 1,
			clientX: x,
			clientY: y
		})
	);
}

When(
	'the Owner drags {int} px to the left from {string} in the menu',
	async (world: World, px: number, item: string) => {
		const name = world.aliased![0];
		world.rowLeft = rowLink(world, name).element().getBoundingClientRect().left;
		const target = world.screen.getByRole('menu').getByRole('menuitem', { name: item }).element();
		const box = target.getBoundingClientRect();
		const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
		pointer(target, 'pointerdown', x, y);
		for (let step = 1; step <= 10; step++) pointer(target, 'pointermove', x - (px * step) / 10, y);
		await twoFrames();
		world.rowLeftMid = rowLink(world, name).element().getBoundingClientRect().left;
		pointer(target, 'pointerup', x - px, y);
		await twoFrames();
	}
);

Then('the row of {string} did not move', (world: World, name: string) => {
	expect(world.rowLeftMid, 'during the drag').toBe(world.rowLeft);
	expect(rowLink(world, name).element().getBoundingClientRect().left, 'after it').toBe(
		world.rowLeft
	);
});

const rowLink = (world: World, name: string) =>
	main(world).getByRole('link', { name: new RegExp(`^${aliasOf(world, name)}`) });

const focusOnceGone = (name: string) =>
	new Promise<string>((resolve) => {
		const check = () => {
			const there = [...document.querySelectorAll('a')].some((a) =>
				a.textContent?.trim().startsWith(name)
			);
			if (there) requestAnimationFrame(check);
			else
				requestAnimationFrame(() => {
					const at = document.activeElement;
					resolve(at?.tagName === 'A' ? (at.textContent ?? '') : `<${at?.tagName}>`);
				});
		};
		check();
	});

When(
	'the Owner deletes {string} by keyboard from its ⋮ menu',
	async (world: World, name: string) => {
		moreButton(world, name).element().focus();
		await userEvent.keyboard('{Enter}');
		await expect
			.element(world.screen.getByRole('menu').getByRole('menuitem', { name: 'Delete' }))
			.toHaveFocus();
		world.focusOnceGone = focusOnceGone(aliasOf(world, name));
		await userEvent.keyboard('{Enter}');
	}
);

Then(
	'{string} had the focus as soon as {string} left the list',
	async (world: World, next: string) => {
		expect(await world.focusOnceGone).toContain(aliasOf(world, next));
	}
);

Then('{string} in the list has the focus', async (world: World, name: string) => {
	await expect.element(rowLink(world, name)).toHaveFocus();
});

When('the Owner clears the search with ✕', async (world: World) => {
	await searchView(world).getByRole('button', { name: 'Clear search' }).click();
});

Then(
	'the search bar sat above {string}, at least {int} px tall',
	(world: World, _link: string, height: number) => {
		expect(world.bar.y).toBeLessThan(world.firstGroup.y);
		expect(world.bar.height).toBeGreaterThanOrEqual(height);
	}
);

Then('search fills the screen', async (world: World) => {
	await expect.element(searchView(world)).toBeVisible();
	const view = searchView(world).element().getBoundingClientRect();
	expect({ x: view.x, y: view.y, width: view.width, height: view.height }).toEqual({
		x: 0,
		y: 0,
		width: innerWidth,
		height: innerHeight
	});
});

Then('the search field has the focus and the hint {string}', async (world: World, hint: string) => {
	await expect.element(searchField(world)).toHaveFocus();
	await expect.element(searchField(world)).toHaveAttribute('placeholder', hint);
});

Then('the search shows {string}', async (world: World, name: string) => {
	await expect
		.element(searchView(world).getByRole('link', { name: new RegExp(`^${name}`) }))
		.toBeVisible();
});

Then('the search field is empty and has the focus', async (world: World) => {
	await expect.element(searchField(world)).toHaveValue('');
	await expect.element(searchField(world)).toHaveFocus();
});

Then('the search offers no ✕', async (world: World) => {
	await expect.element(searchField(world)).toBeVisible();
	expect(searchView(world).getByRole('button', { name: 'Clear search' }).elements()).toEqual([]);
});

Then('the search does not say {string}', async (world: World, text: string) => {
	await expect.element(searchView(world).getByRole('status')).toBeVisible();
	expect(searchView(world).getByText(text).elements()).toEqual([]);
});

Then(
	'the {string} sheet opens with the name {string}',
	async (world: World, sheet: string, name: string) => {
		await expect
			.element(
				world.search.getByRole('dialog', { name: sheet }).getByRole('textbox', { name: 'Name' })
			)
			.toHaveValue(name);
	}
);

Then(
	'the search part {string} shows {string}',
	async (world: World, part: string, name: string) => {
		await expect
			.element(
				world.search
					.getByRole('region', { name: part, exact: true })
					.getByRole('link', { name: new RegExp(`^${aliasOf(world, name)}`) })
			)
			.toBeVisible();
	}
);

Then('the search says how many it found', async (world: World) => {
	await vi.waitFor(() =>
		expect(
			(searchView(world).getByRole('status').element() as HTMLElement).innerText.trim()
		).toMatch(/^\d+ Exercises?$/)
	);
});

When('the Owner goes Back', () => back());

When('the Owner taps Back in the search', async (world: World) => {
	await searchView(world).getByRole('button', { name: 'Back', exact: true }).click();
});

Then('the search bar has the focus', async (world: World) => {
	await expect.element(searchBar(world)).toHaveFocus();
});

Then('the search bar shows no focus ring', (world: World) => {
	expect(searchBar(world).element().matches(':focus-visible')).toBe(false);
});

Then('the search opens again with an empty field', async (world: World) => {
	await searchBar(world).click();
	await expect.element(searchField(world)).toHaveValue('');
});

const main = (world: World) => world.screen.getByRole('main');
const groupLink = (world: World, group: string) =>
	world.screen.getByRole('link', { name: new RegExp(`^${group} \\d+$`) });
const addSheet = (world: World) => world.screen.getByRole('dialog', { name: 'Add Exercise' });
const alreadyHave = (world: World) =>
	addSheet(world).getByRole('region', { name: 'Already have it?' });
const matchButton = (world: World, name: string) =>
	alreadyHave(world).getByRole('button', { name: new RegExp(`^${name}`) });
const countLine = (world: World) => world.screen.getByText(/^\d+ Exercises?$/);

async function pickPrimaryAndSave(world: World, muscle: string) {
	await addSheet(world)
		.getByRole('button', { name: /^Primary Muscle/ })
		.click();
	const muscles = world.screen.getByRole('dialog', { name: 'Primary Muscle' });
	await muscles.getByRole('radio', { name: muscle, exact: true }).click();
	await muscles.getByRole('button', { name: 'Done', exact: true }).click();
	await expect.element(muscles).not.toBeInTheDocument();
	await addSheet(world).getByRole('button', { name: 'Save' }).click();
}

Given('the Owner is on the All Exercises list page', async (world: World) => {
	await openPage(world, AllPage);
});

const groupCount = (world: World, group: string) =>
	Number.parseInt(groupLink(world, group).element().textContent?.replace(group, '') ?? '', 10);

Given(
	'the Owner is on the Exercises list page at {string}',
	async (world: World & { counted: number; groups: Record<string, number> }, url: string) => {
		await resetRouter(url);
		await openPage(world, ExercisesPage);
		await expect.element(countLine(world)).toBeVisible();
		world.counted = Number.parseInt(countLine(world).element().textContent ?? '', 10);
		world.groups = { Shoulders: groupCount(world, 'Shoulders') };
	}
);

Given(
	'the Owner filled the {string} sheet with {string}, primary Muscle {string}',
	async (world: World, button: string, name: string, muscle: string) => {
		await world.screen.getByRole('button', { name: button, exact: true }).click();
		await addSheet(world).getByRole('textbox', { name: 'Name' }).fill(name);
		await addSheet(world)
			.getByRole('button', { name: /^Primary Muscle/ })
			.click();
		const muscles = world.screen.getByRole('dialog', { name: 'Primary Muscle' });
		await muscles.getByRole('radio', { name: muscle, exact: true }).click();
		await muscles.getByRole('button', { name: 'Done', exact: true }).click();
		await expect.element(muscles).not.toBeInTheDocument();
	}
);

When('the Owner saves and taps Exercises in the navigation bar', async (world: World) => {
	await addSheet(world).getByRole('button', { name: 'Save' }).click();
	await expect.element(addSheet(world)).not.toBeInTheDocument();
	await expect.poll(() => router.url.pathname).toMatch(/^\/exercises\/[0-9a-f-]{36}$/);
	await world.screen
		.getByRole('navigation', { name: 'Main' })
		.getByRole('button', { name: 'Exercises' })
		.click();
	await expect.poll(() => router.url.pathname).toBe('/exercises');
});

Given(
	'the Owner added {string} with primary Muscle {string}',
	async (_world: World, name: string, muscle: string) => {
		await addToDevice(name, muscle as MuscleKey);
	}
);

Given('the Owner opens the {string} Muscle Group page', async (world: World, group: string) => {
	await resetRouter(`/exercises/${group}`);
	router.params = { group };
	await openPage(world, GroupPage);
});

Given(
	'the Owner added {string} and is adding {string} from search',
	async (world: World, name: string, typed: string) => {
		await addToDevice(name, 'chest');
		await openPage(world, ExercisesPage);
		await searchFor(world, typed);
		await world.screen.getByRole('button', { name: `Add “${typed}”`, exact: true }).click();
		await expect.element(addSheet(world)).toBeVisible();
	}
);

When('the Owner taps the {string} link', async (world: World, group: string) => {
	await groupLink(world, group).click();
});

When('the Owner taps the row {string}', async (world: World, name: string) => {
	await main(world)
		.getByRole('link', { name: new RegExp(`^${name}`) })
		.click();
});

When('the Owner taps {string} under "Already have it?"', async (world: World, name: string) => {
	await matchButton(world, name).click();
});

When(
	'the Owner types {string} and then {string} in the Name field',
	async (world: World & { offered: string[] }, first: string, second: string) => {
		const field = addSheet(world).getByRole('textbox', { name: 'Name' });
		await field.fill(first);
		await expect.element(field).toHaveValue(first);
		world.offered = addSheet(world)
			.getByRole('region', { name: 'Already have it?' })
			.getByRole('button')
			.elements()
			.map((button) => button.textContent?.trim() ?? '');
		await field.fill(second);
	}
);

When(
	'the Owner picks the primary Muscle {string} and saves',
	async (world: World, muscle: string) => {
		await pickPrimaryAndSave(world, muscle);
	}
);

When(
	'the Owner adds {string} from search with primary Muscle {string}',
	async (world: World, name: string, muscle: string) => {
		await searchFor(world, name);
		await world.screen.getByRole('button', { name: `Add “${name}”`, exact: true }).click();
		await expect.element(addSheet(world).getByRole('textbox', { name: 'Name' })).toHaveValue(name);
		await pickPrimaryAndSave(world, muscle);
	}
);

Then(
	'the page links {string}, {string}, {string}, {string}, {string} and {string}, each with a count',
	async (world: World, ...groups: string[]) => {
		for (const group of groups) {
			await expect.element(groupLink(world, group)).toBeVisible();
		}
	}
);

const countColour = async (world: World, name: string) => {
	const link = groupLink(world, name);
	await expect.element(link).toBeVisible();
	const count = [...link.element().querySelectorAll('span')].at(-1)!;
	return getComputedStyle(count).color;
};

Then(
	'the counts of {string} and {string} are in the muted colour',
	async (world: World, ...names: string[]) => {
		for (const name of names) {
			expect(await countColour(world, name), name).toBe(colorOfToken('--muted'));
		}
	}
);

Then('the count of {string} is in the muted colour', async (world: World, name: string) => {
	expect(await countColour(world, name), name).toBe(colorOfToken('--muted'));
});

Then('the page has no {string} link', async (world: World, name: string) => {
	await expect.element(groupLink(world, 'Chest')).toBeVisible();
	expect(world.screen.getByRole('link', { name: new RegExp(`^${name}`) }).elements()).toEqual([]);
});

Then('the app went to {string}', async (_world: World, path: string) => {
	await expect.poll(() => navigations.at(-1)).toBe(path);
});

Then('the app went to the page of {string}', async (_world: World, name: string) => {
	const id = await vi.waitFor(async () => {
		const found = await idOnDevice(name);
		expect(found).toBeDefined();
		return found;
	});
	await expect.poll(() => navigations.at(-1)).toBe(`/exercises/${id}`);
});

Then(
	'the page is titled {string}, {string}',
	async (world: World, title: string, subtitle: string) => {
		await expect.element(main(world).getByRole('heading', { level: 1, name: title })).toBeVisible();
		await expect.element(main(world).getByText(subtitle, { exact: true })).toBeVisible();
	}
);

Then(
	'the {string} part counts its Exercises and lists {string} without {string}',
	async (world: World, part: string, name: string, muscle: string) => {
		const region = world.screen.getByRole('region', { name: part, exact: true });
		await expect.element(region.getByText(new RegExp(`^${muscle} · \\d+$`))).toBeVisible();
		const row = region.getByRole('link', { name: new RegExp(`^${name}`) });
		await expect.element(row).toBeVisible();
		expect(row.element().textContent).not.toContain(muscle);
	}
);

Then(
	'the header of {string} has an accent name and a muted count',
	async (world: World, muscle: string) => {
		const region = world.screen.getByRole('region', { name: muscle, exact: true });
		const header = region.getByText(new RegExp(`^${muscle} · \\d+$`));
		await expect.element(header).toBeVisible();
		expect(colorOf(header.element())).toBe(colorOfToken('--accent'));
		const count = region.getByText(/^· \d+$/);
		await expect.element(count).toBeVisible();
		expect(colorOf(count.element())).toBe(colorOfToken('--muted'));
	}
);

Then(
	'"Already have it?" offers {string}',
	async (world: World, name: string) => {
		await expect.element(matchButton(world, name)).toBeVisible();
	},
	1
);

Then('"Already have it?" offered nothing for {string}', (world: World & { offered: string[] }) => {
	expect(world.offered).toEqual([]);
});

Then(
	'the Exercises page counts one Exercise more, and one more under {string}',
	async (world: World & { counted: number; groups: Record<string, number> }, group: string) => {
		await expect.element(countLine(world)).toHaveTextContent(`${world.counted + 1} Exercises`);
		await expect
			.element(groupLink(world, group))
			.toHaveTextContent(`${group}${world.groups[group] + 1}`);
	}
);

Then('the navigation bar shows Exercises as the current page', async (world: World) => {
	await expect
		.element(
			world.screen
				.getByRole('navigation', { name: 'Main' })
				.getByRole('button', { name: 'Exercises' })
		)
		.toHaveAttribute('aria-current', 'page');
});

const fab = (world: World) =>
	world.screen.getByRole('button', { name: 'Add Exercise', exact: true });
const tooltip = (world: World, text: string) => world.screen.getByText(text, { exact: true });

Given(
	'the Owner is on the All Exercises list page, pointing at the {string} button',
	async (world: World, label: string) => {
		await openPage(world, AllPage);
		await userEvent.hover(world.screen.getByRole('button', { name: label, exact: true }));
		await expect.element(tooltip(world, label)).toBeVisible();
	}
);

When('the Owner points at the {string} button', async (world: World, label: string) => {
	await userEvent.hover(world.screen.getByRole('button', { name: label, exact: true }));
});

When('the pointer leaves and 1.5 s pass', (world: World) => {
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
	try {
		fab(world)
			.element()
			.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
		vi.advanceTimersByTime(1499);
		flushSync();
		world.tipBeforeTime = tooltip(world, 'Add Exercise').elements().length;
		vi.advanceTimersByTime(1);
		flushSync();
	} finally {
		vi.useRealTimers();
	}
});

const listIsComplete = (world: World) =>
	expect
		.element(world.screen.getByRole('button', { name: /^More actions for / }).last())
		.toBeVisible();

When('the Owner tabs to the {string} button', async (world: World, label: string) => {
	await listIsComplete(world);
	const button = world.screen.getByRole('button', { name: label, exact: true });
	await userEvent.hover(world.screen.getByRole('navigation', { name: 'Main' }));
	await expect.element(tooltip(world, label)).not.toBeInTheDocument();
	button.element().focus();
	await userEvent.tab({ shift: true });
	await userEvent.tab();
	await expect.element(button).toHaveFocus();
});

When('the Owner scrolls the page down {int} px', async (world: World, px: number) => {
	await expect.element(fab(world)).toBeVisible();
	world.fabBox = placeOf(fab(world).element());
	const scroller = document.getElementById('page-scroll')!;
	await vi.waitFor(() =>
		expect(scroller.scrollHeight - scroller.clientHeight).toBeGreaterThanOrEqual(px)
	);
	scroller.scrollBy(0, px);
	expect(scroller.scrollTop).toBe(px);
	await twoFrames();
});

When('the Owner taps the {string} button', async (world: World, label: string) => {
	await world.screen.getByRole('button', { name: label, exact: true }).click();
});

Then(
	'the {string} button sits at the lower right, above the navigation bar, {int} px square',
	async (world: World, label: string, size: number) => {
		const button = world.screen.getByRole('button', { name: label, exact: true });
		await expect.element(button).toBeVisible();
		const fabBox = button.element().getBoundingClientRect();
		const nav = world.screen
			.getByRole('navigation', { name: 'Main' })
			.element()
			.getBoundingClientRect();
		expect(fabBox.right).toBeGreaterThan(innerWidth - 24);
		expect(fabBox.bottom).toBeLessThanOrEqual(nav.top);
		expect(fabBox.width).toBe(size);
		expect(fabBox.height).toBe(size);
	}
);

Then('the tooltip says {string}', async (world: World, text: string) => {
	await expect.element(tooltip(world, text)).toBeVisible();
});

Then('the tooltip is gone', async (world: World) => {
	expect(world.tipBeforeTime).toBe(1);
	await expect.element(tooltip(world, 'Add Exercise')).not.toBeInTheDocument();
});

Then('the {string} button has not moved', (world: World, label: string) => {
	expect(placeOf(world.screen.getByRole('button', { name: label, exact: true }).element())).toEqual(
		world.fabBox
	);
});

Then('the top app bar turns {string}', async (world: World, colour: string) => {
	await vi.waitFor(() =>
		expect(getComputedStyle(main(world).element().querySelector('header')!).backgroundColor).toBe(
			colour
		)
	);
});

Then('the {string} button shows', async (world: World, label: string) => {
	await expect
		.element(world.screen.getByRole('button', { name: label, exact: true }))
		.toBeVisible();
});

const snackbar = (world: World) => world.screen.getByRole('status').filter({ hasText: 'deleted' });

async function deleteWithItemAction(world: World) {
	const library = await deviceExercises();
	const exercise = (await library.find(world.deleting))!;
	expect(await itemAction(library, exercise).run()).toBe(true);
}

async function openAllWith(world: World, name: string) {
	world.suffix = crypto.randomUUID().slice(0, 8);
	world.deleting = await addToDevice(aliasOf(world, name), 'quads');
	await openPage(world, AllPage);
	await expect.element(fab(world)).toBeVisible();
	world.fabBox = placeOf(fab(world).element());
}

Given(
	'the Owner is on the All Exercises list page with {string}',
	async (world: World, name: string) => {
		await openAllWith(world, name);
	}
);

Given(
	'the Owner is on the All Exercises list page and deleted {string} with its item action',
	async (world: World, name: string) => {
		await openAllWith(world, name);
		await deleteWithItemAction(world);
	}
);

When(
	'the Owner deletes {string} with its item action and {float} s pass',
	async (world: World, _name: string, seconds: number) => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		try {
			await deleteWithItemAction(world);
			vi.advanceTimersByTime(seconds * 1000);
			flushSync();
		} finally {
			vi.useRealTimers();
		}
	}
);

const worstOverlap = (message: () => Element | null, button: () => Element) =>
	new Promise<number>((resolve) => {
		let worst = -Infinity;
		const asked = performance.now();
		let shownAt: number | undefined;
		const sample = () => {
			const shown = message();
			if (shown) {
				shownAt ??= performance.now();
				worst = Math.max(
					worst,
					shown.getBoundingClientRect().bottom - button().getBoundingClientRect().top
				);
			}
			const done =
				shownAt === undefined
					? performance.now() - asked >= 5000
					: performance.now() - shownAt >= 300;
			if (done) resolve(worst);
			else requestAnimationFrame(sample);
		};
		requestAnimationFrame(sample);
	});

When('the Owner deletes {string} with its item action', async (world: World) => {
	world.worstOverlap = worstOverlap(
		() => snackbar(world).query(),
		() => fab(world).element()
	);
	await deleteWithItemAction(world);
});

Then('the snackbar never covers the {string} button in the first 300 ms', async (world: World) => {
	const worst = await world.worstOverlap;
	expect(worst, 'the snackbar showed within 5 s').toBeGreaterThan(-Infinity);
	expect(worst).toBeLessThanOrEqual(0);
});

Then('the open menu is named after {string}', async (world: World, name: string) => {
	const named = `More actions for ${aliasOf(world, name)}`;
	await expect.element(world.screen.getByRole('menu', { name: named })).toBeVisible();
});

When(
	'the Owner picks {string} in the ⋮ menu of {string}',
	async (world: World, item: string, name: string) => {
		await moreButton(world, name).click();
		await world.screen.getByRole('menu').getByRole('menuitem', { name: item }).click();
	}
);

When('the Owner presses Escape in the menu', async () => {
	await userEvent.keyboard('{Escape}');
});

When('the Owner taps Undo in the snackbar', async (world: World) => {
	await snackbar(world).getByRole('button', { name: 'Undo' }).click();
});

Given('the Owner tapped Undo in the snackbar', async (world: World) => {
	await snackbar(world).getByRole('button', { name: 'Undo' }).click();
});

Given('{string} came back on the Device another way', async (world: World) => {
	expect(await (await deviceExercises()).restore(world.deleting)).toEqual({ ok: true });
});

When('the Owner presses OK on the {string} dialog', async (world: World, name: string) => {
	await world.screen
		.getByRole('alertdialog', { name })
		.getByRole('button', { name: 'OK', exact: true })
		.click();
});

Then('the snackbar says {string} deleted', async (world: World, name: string) => {
	await expect.element(snackbar(world)).toBeVisible();
	const message = snackbar(world).element();
	const text = `${aliasOf(world, name)} deleted`;
	expect(message.querySelector('.visually-hidden')?.textContent, 'read out').toBe(text);
	expect(message.querySelector('.shown')?.textContent, 'shown').toBe(text);
});

Then('the snackbar still offers Undo', async (world: World) => {
	await expect.element(snackbar(world).getByRole('button', { name: 'Undo' })).toBeVisible();
});

Then(
	'the snackbar sits above the {string} button and the navigation bar',
	async (world: World, label: string) => {
		await expect.element(snackbar(world)).toBeVisible();
		const message = snackbar(world).element().getBoundingClientRect();
		const button = world.screen
			.getByRole('button', { name: label, exact: true })
			.element()
			.getBoundingClientRect();
		const nav = world.screen
			.getByRole('navigation', { name: 'Main' })
			.element()
			.getBoundingClientRect();
		expect(message.bottom).toBeLessThanOrEqual(button.top);
		expect(message.bottom).toBeLessThanOrEqual(nav.top);
	}
);

Then('the {string} button is not animating', (world: World, label: string) => {
	expect(
		world.screen.getByRole('button', { name: label, exact: true }).element().getAnimations()
	).toEqual([]);
});

Then('the snackbar is gone', async (world: World) => {
	await expect
		.element(world.screen.getByRole('status').getByRole('button', { name: 'Close message' }))
		.not.toBeInTheDocument();
});

Then('{string} is on the Device again', async (world: World, name: string) => {
	await vi.waitFor(async () => expect(await idOnDevice(aliasOf(world, name))).toBeDefined());
});

Then('{string} is gone from the Device', async (world: World, name: string) => {
	await vi.waitFor(async () => expect(await idOnDevice(aliasOf(world, name))).toBeUndefined());
});

Then('the Added by you list no longer shows {string}', async (world: World, name: string) => {
	await expect
		.element(main(world).getByRole('link', { name: new RegExp(`^${aliasOf(world, name)}`) }))
		.not.toBeInTheDocument();
});

Then('the Added by you list shows {string}', async (world: World, name: string) => {
	await expect
		.element(main(world).getByRole('link', { name: new RegExp(`^${aliasOf(world, name)}`) }))
		.toBeVisible();
});

Then('the app stayed on the page', async (world: World) => {
	await twoFrames();
	expect(navigations).toEqual([]);
	expect(router.url.href).toBe(world.startUrl);
});

Then('the ⋮ button of {string} has the focus', async (world: World, name: string) => {
	await expect.element(moreButton(world, name)).toHaveFocus();
});

Then('the app went back to {string}', async (_world: World, path: string) => {
	await expect.poll(() => router.url.pathname).toBe(path);
});

Then(
	'searching the Exercises page for {string} offers Add {string}',
	async (world: World, typed: string, name: string) => {
		await world.screen.unmount();
		await openPage(world, ExercisesPage);
		await searchFor(world, aliasOf(world, typed));
		await expect
			.element(
				searchView(world).getByRole('button', {
					name: `Add “${aliasOf(world, name)}”`,
					exact: true
				})
			)
			.toBeVisible();
	}
);

const scroller = () => document.getElementById('page-scroll')!;
const topBarBottom = (world: World) =>
	world.screen.getByRole('main').element().querySelector('header')!.getBoundingClientRect().bottom;

async function scrollBy(px: number) {
	const steps = 8;
	for (let step = 0; step < steps; step++) {
		scroller().scrollTop += px / steps;
		scroller().dispatchEvent(new Event('scroll'));
		await twoFrames();
	}
}

Given('the Owner is on the All Exercises list page, with its rows shown', async (world: World) => {
	await openPage(world, AllPage);
	await expect.element(world.screen.getByRole('link').first()).toBeVisible();
	await expect.poll(() => scroller().scrollHeight - scroller().clientHeight).toBeGreaterThan(1000);
});

When('the Owner scrolls the page down by {int} px', async (_world: World, px: number) => {
	await scrollBy(px);
});

When('the Owner scrolls the page up by {int} px', async (_world: World, px: number) => {
	await scrollBy(-px);
});

Then('the search bar is out of sight under the top app bar', async (world: World) => {
	await expect
		.poll(() => searchBar(world).element().getBoundingClientRect().bottom)
		.toBeLessThanOrEqual(topBarBottom(world));
});

Then('the search bar shows right under the top app bar', async (world: World) => {
	await expect
		.poll(() => searchBar(world).element().getBoundingClientRect().top - topBarBottom(world))
		.toBeGreaterThanOrEqual(0);
	const gap = searchBar(world).element().getBoundingClientRect().top - topBarBottom(world);
	expect(gap).toBeLessThanOrEqual(16);
});

Then(
	'the band of the search bar ends {int} px below the field',
	async (world: World, px: number) => {
		const field = searchBar(world).element();
		const band = field.closest<HTMLElement>('.bar')!;
		await expect.poll(() => band.classList.contains('pinned')).toBe(true);
		expect(band.getBoundingClientRect().bottom - field.getBoundingClientRect().bottom).toBe(px);
	}
);

Given('the Owner deleted {string} with its ⋮ menu', async (world: World, name: string) => {
	await moreButton(world, name).click();
	await world.screen.getByRole('menu').getByRole('menuitem', { name: 'Delete' }).click();
	await expect.element(rowLink(world, name)).not.toBeInTheDocument();
	await expect.element(snackbar(world).getByRole('button', { name: 'Undo' })).toBeVisible();
});

async function topsOver(element: () => Element | null, ms: number): Promise<number[]> {
	const tops: number[] = [];
	const end = performance.now() + ms;
	while (performance.now() < end) {
		const top = element()?.getBoundingClientRect().top;
		if (top !== undefined && tops.at(-1) !== top) tops.push(top);
		await new Promise(requestAnimationFrame);
	}
	return tops;
}

Then(
	/^"([^"]*)" moves (up|down) over several frames$/,
	async (world: World, name: string, way: string) => {
		const tops = await topsOver(() => rowLink(world, name).query(), 800);
		expect(tops.length, `tops ${tops.join(', ')}`).toBeGreaterThanOrEqual(3);
		const moved = tops.at(-1)! - tops[0];
		expect(way === 'up' ? moved < 0 : moved > 0, `tops ${tops.join(', ')}`).toBe(true);
	}
);

When('the Owner touches the results to scroll them', async (world: World) => {
	await expect.element(searchField(world)).toHaveFocus();
	const results = searchView(world).getByRole('status').element();
	const box = results.getBoundingClientRect();
	results.dispatchEvent(
		new PointerEvent('pointerdown', {
			bubbles: true,
			pointerId: 9,
			pointerType: 'touch',
			isPrimary: true,
			button: 0,
			buttons: 1,
			clientX: box.left + 10,
			clientY: box.top + 10
		})
	);
});

Then('the search field no longer has the focus', async (world: World) => {
	await expect.element(searchField(world)).not.toHaveFocus();
});

Then('the search bar moves away with a {int} ms exit', async (world: World, ms: number) => {
	const bar = searchBar(world).element().closest<HTMLElement>('.bar')!;
	await expect.poll(() => bar.classList.contains('away')).toBe(true);
	const style = getComputedStyle(bar);
	expect(style.transitionDuration.split(', ')[0]).toBe(`${ms / 1000}s`);
	expect(style.transitionTimingFunction).toMatch(/^cubic-bezier\(0\.3, 0, 0\.8, 0\.15\)/);
});

Given('the Owner gives the search bar the focus', async (world: World) => {
	searchBar(world).element().focus();
	await expect.element(searchBar(world)).toHaveFocus();
});
