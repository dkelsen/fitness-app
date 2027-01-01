import { expect, it } from 'vitest';
import { dragByHandleBelow } from '../testing/held-row-screen.js';
import { useFullMotion } from '../testing/full-motion.js';
import { boxOf, middleOf, nextFrame } from '../testing/measure.js';
import { shownOpacity } from '../testing/prescription-dialog-screen.js';
import {
	givenDayHolding,
	givenDayHoldingAs,
	openProgramPage,
	rowOf,
	type ProgramScreen
} from '../testing/program-screen.js';

async function onPush(names: string[]) {
	const world = {} as ProgramScreen;
	await givenDayHolding(world, 'Push', names);
	await openProgramPage(world);
	return world;
}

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

it('The row reads its label, name and plan', async () => {
	const world = {} as ProgramScreen;
	await givenDayHoldingAs(world, 'Push', 'Barbell Bench Press', { sets: 4, from: 6, to: 8 });
	await openProgramPage(world);

	const parts = ['A', 'Barbell Bench Press', '4 × 6–8'];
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

it('After a drop, the Superset links show at once, in front of the rows', async () => {
	await useFullMotion();
	const world = await onPush(['Barbell Bench Press', 'Cable Fly', 'Plank']);

	await dragByHandleBelow(world, 'Barbell Bench Press', 'Cable Fly');

	const covered = new Set<string>();
	const until = performance.now() + 1000;
	while (performance.now() < until) {
		for (const problem of coveredLinks()) covered.add(problem);
		await nextFrame();
	}
	expect([...covered].join('; ')).toBe('');
});

it('A row whose name wraps keeps its label, handle and ⋮ centred', async () => {
	const name = 'Barbell Close-Grip Bench Press With A Long Pause Wrap';
	const world = await onPush([name, 'Cable Fly']);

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
});

it('The row reads text, then ⋮, then the drag handle last, as seen and as heard', async () => {
	const name = 'Cable Fly';
	const world = await onPush([name, 'Plank']);

	const item = rowOf(world, name);
	await expect.element(item).toBeVisible();
	const text = item.getByRole('button', { name, exact: false }).first().element();
	const more = item.getByRole('button', { name: `More actions for ${name}`, exact: true });
	const handle = item.getByRole('button', { name: `Reorder ${name}`, exact: true });
	const parts = [text, more.element(), handle.element()];

	const lefts = parts.map((part) => boxOf(part).left);
	expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
	const inRead = [...parts].sort((a, b) =>
		a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
	);
	expect(inRead.map((part) => parts.indexOf(part))).toEqual([0, 1, 2]);
});
