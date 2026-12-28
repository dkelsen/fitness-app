import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { devicePrograms } from '#lib/device-store.js';
import { boxOf, colorOf, colourOfToken, middleOf, nextFrame } from '#lib/testing/measure.js';
import { swipeFullyLeft } from '../testing/press.js';
import {
	givenDayHolding,
	givenDayHoldingAs,
	openProgramPage,
	rowOf,
	rowTexts,
	type ProgramScreen as World
} from '../testing/program-screen.js';

const containing = (names: string[]): unknown[] =>
	names.map((name): unknown => expect.stringContaining(name));

Given(
	'the Workout Day {string} holds {string} at {int} × {int}–{int} with the note {string}',
	async (
		world: World,
		day: string,
		name: string,
		sets: number,
		from: number,
		to: number,
		note: string
	) => {
		await givenDayHoldingAs(world, day, name, { sets, from, to, note });
	}
);

Given(
	'the Workout Day {string} holds {string}, {string} and {string}',
	async (world: World, day: string, ...names: string[]) => {
		await givenDayHolding(world, day, names);
		await openProgramPage(world);
	}
);

Given(
	'the Workout Day {string} holds {string} and {string}',
	async (world: World, day: string, ...names: string[]) => {
		await givenDayHolding(world, day, names);
		await openProgramPage(world);
	}
);

function shownOpacity(element: Element | null): number {
	let shown = 1;
	for (let at = element; at; at = at.parentElement) shown *= Number(getComputedStyle(at).opacity);
	return shown;
}

When('the Owner opens {string}', async (world: World, name: string) => {
	await openProgramPage(world);
	if (name === world.day) return;
	const root = document.documentElement.style;
	root.setProperty('--motion-full-screen-enter-duration', '1500ms');
	await commands.emulateMotion('no-preference');
	try {
		await rowOf(world, name).getByRole('button', { name, exact: false }).first().click();
		const dialog = world.screen.getByRole('dialog', { name, exact: true });
		await expect.element(dialog).toBeInTheDocument();
		const note = () => dialog.element().querySelector('textarea');
		expect(shownOpacity(note())).toBe(0);
		await Promise.all(
			dialog
				.element()
				.getAnimations({ subtree: true })
				.map((run) => run.finished)
		);
		expect(shownOpacity(note())).toBe(1);
	} finally {
		root.removeProperty('--motion-full-screen-enter-duration');
		await commands.emulateMotion('reduce');
	}
});

async function moveByKeysAndBack(world: World, name: string) {
	const start = rowTexts(world);
	(
		rowOf(world, name).getByRole('button', { name, exact: false }).first().element() as HTMLElement
	).focus();
	await userEvent.keyboard('{ArrowRight}');
	const handle = rowOf(world, name).getByRole('button', { name: `Reorder ${name}`, exact: true });
	await expect.element(handle).toHaveFocus();
	await userEvent.keyboard('{ArrowDown}');
	await expect.poll(() => rowTexts(world)[1]).toContain(name);
	await expect.element(handle).toHaveFocus();
	await userEvent.keyboard('{ArrowUp}');
	await expect.poll(() => rowTexts(world)).toEqual(start);
	await expect.element(handle).toHaveFocus();
	await userEvent.keyboard('{Enter}');
	await expect.element(world.screen.getByRole('menuitem', { name: 'Move down' })).toBeVisible();
	await userEvent.keyboard('{Escape}');
	await expect.element(world.screen.getByRole('menu')).not.toBeInTheDocument();
}

When(
	'the Owner drags {string} by its handle above {string}',
	async (world: World, name: string, above: string) => {
		const handle = rowOf(world, name).getByRole('button', { name: `Reorder ${name}`, exact: true });
		await expect.element(handle).toBeVisible();
		await moveByKeysAndBack(world, above);
		const from = handle.element().getBoundingClientRect();
		const to = rowOf(world, above).element().getBoundingClientRect();
		await commands.dragBy(handle.selector, 0, to.top + 8 - (from.top + from.height / 2));
	}
);

When('the Owner swipes {string} left', async (world: World, name: string) => {
	const row = rowOf(world, name);
	await expect.element(row).toBeVisible();
	await swipeFullyLeft(row.getByRole('button', { name, exact: false }).first());
});

Then('the row reads {string}, {string} and {string}', async (world: World, ...parts: string[]) => {
	const row = rowOf(world, parts[1]);
	for (const part of parts) {
		await expect.element(row.getByText(part, { exact: true })).toBeVisible();
	}
	const label = row.getByText(parts[0], { exact: true }).element().getBoundingClientRect();
	const opener = row.getByRole('button', { name: parts[1], exact: false }).first().element();
	for (const x of [1, label.left + label.width / 2]) {
		const hit = document.elementFromPoint(x, label.top + label.height / 2);
		expect(hit && opener.contains(hit)).toBe(true);
	}
});

async function savedNames(world: World): Promise<string[]> {
	const programs = await devicePrograms();
	const days = await programs.workoutDays(world.programId);
	const day = days.find((shown) => shown.name === world.day);
	if (!day) throw new Error(`no Workout Day ${world.day}`);
	return (await programs.prescriptions(day.id)).map((prescription) => prescription.exercise);
}

When(
	'the Owner drags {string} by its handle below {string}',
	async (world: World, name: string, below: string) => {
		const handle = rowOf(world, name).getByRole('button', { name: `Reorder ${name}`, exact: true });
		await expect.element(handle).toBeVisible();
		const from = handle.element().getBoundingClientRect();
		const to = rowOf(world, below).element().getBoundingClientRect();
		await commands.dragBy(handle.selector, 0, to.bottom - 8 - (from.top + from.height / 2));
	}
);

function coveredLinks(): string[] {
	const links = [...document.querySelectorAll<HTMLElement>('[aria-label^="Superset "]')];
	if (links.length < 2) return [`${links.length} links shown`];
	return links.flatMap((link) => {
		const box = link.getBoundingClientRect();
		const label = link.getAttribute('aria-label');
		if (shownOpacity(link) < 1) return [`${label} faded`];
		return [-16, 0, 16]
			.filter((dy) => {
				const hit = document.elementFromPoint(box.x + box.width / 2, middleOf(box) + dy);
				return !link.contains(hit);
			})
			.map((dy) => `${label} at ${dy} px`);
	});
}

Then(
	'for 1 second from the drop, both Superset links show, and no row covers either one',
	async () => {
		const covered = new Set<string>();
		const until = performance.now() + 1000;
		while (performance.now() < until) {
			for (const problem of coveredLinks()) covered.add(problem);
			await nextFrame();
		}
		expect([...covered].join('; ')).toBe('');
	}
);

Then('the rows read {string}, {string}, {string}', async (world: World, ...names: string[]) => {
	await expect.poll(() => rowTexts(world)).toEqual(containing(names));
	await expect.poll(() => savedNames(world)).toEqual(names);
});

Then('{string} shows only {string}', async (world: World, day: string, name: string) => {
	expect(day).toBe(world.day);
	await expect.poll(() => rowTexts(world)).toEqual(containing([name]));
});

Then('it offers Move down and Delete', async (world: World) => {
	await expect
		.poll(() =>
			world.screen
				.getByRole('menuitem')
				.elements()
				.map((item) => item.textContent?.trim())
		)
		.toEqual(['Move down', 'Delete']);
	const label = world.screen
		.getByRole('button', { expanded: true })
		.element()
		.getAttribute('aria-label');
	const name = label?.replace('More actions for ', '') ?? '';
	await world.screen.getByRole('menuitem', { name: 'Move down', exact: true }).click();
	await expect.poll(() => rowTexts(world)[1]).toContain(name);
	await expect.element(world.screen.getByRole('button', { name: label ?? '' })).toHaveFocus();
});

Then(
	'the row of {string} is taller than 72 pixels, with its label, handle and ⋮ centred on it',
	async (world: World, name: string) => {
		const item = rowOf(world, name);
		await expect.element(item).toBeVisible();
		const line = item.element().querySelector('[data-rx-row]');
		if (!line) throw new Error(`no row line for ${name}`);
		await expect.poll(() => boxOf(line).height).toBeGreaterThan(72);
		const handle = item.getByRole('button', { name: `Reorder ${name}`, exact: true });
		const more = item.getByRole('button', { name: `More actions for ${name}`, exact: true });
		const label = line.querySelector('.letter');
		if (!label) throw new Error(`no label for ${name}`);
		for (const part of [label, handle.element(), more.element()])
			expect(Math.abs(middleOf(boxOf(part)) - middleOf(boxOf(line)))).toBeLessThanOrEqual(1);
	}
);

const linkBetween = (world: World, above: string, below: string) =>
	world.screen.getByRole('button', { name: `Superset ${above} with ${below}`, exact: true });

When('the Owner links {string} with {string}', async (world: World, ...names: string[]) => {
	const [above, below] = names;
	await linkBetween(world, above, below).click();
	await expect.element(linkBetween(world, above, below)).toHaveAttribute('aria-pressed', 'true');
});

Then(
	'the letters {string} and {string} are muted, and their rows show no bar',
	async (world: World, ...letters: string[]) => {
		for (const text of letters) {
			const letter = world.screen.getByRole('main').getByText(text, { exact: true });
			await expect.element(letter).toBeVisible();
			expect(colorOf(letter.element()), text).toBe(colourOfToken('--muted'));
			const row = letter.element().closest('li')!;
			const bars = [row, ...row.querySelectorAll('*')].filter(
				(element) => getComputedStyle(element).boxShadow !== 'none'
			);
			expect(bars, text).toHaveLength(0);
		}
	}
);

Then('the link of {string} with {string} is accent', (world: World, ...names: string[]) => {
	const [above, below] = names;
	expect(colorOf(linkBetween(world, above, below).element())).toBe(colourOfToken('--accent'));
});
