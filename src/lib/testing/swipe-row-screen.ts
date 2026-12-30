import { createRawSnippet } from 'svelte';
import { vi, type Mock } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import SwipeRow from '../components/SwipeRow.svelte';
import { nextFrame } from './measure.js';

export interface World {
	row: RenderResult<typeof SwipeRow>;
	run: Mock<() => Promise<boolean>>;
	followed: Mock<() => void>;
	action: string;
	name: string;
	colours: string[];
	transforms: string[];
	offWhenRun?: number;
	second: RenderResult<typeof SwipeRow>;
	secondFollowed: Mock<(event: Event) => void>;
	secondName: string;
	secondRun: Mock<() => Promise<boolean>>;
}

export const link = (world: World) =>
	world.row.getByRole('link', { name: world.name, exact: true });
export const front = (world: World) =>
	link(world).element().closest<HTMLElement>('[role="presentation"]')!;
export const actionButton = (world: World) =>
	world.row.getByRole('button', {
		name: `${world.action} ${world.name}`,
		exact: true,
		includeHidden: true
	});
export const actionArea = (world: World) => actionButton(world).element().parentElement!;
export const rowWidth = (world: World) => front(world).getBoundingClientRect().width;

export async function renderRow(world: World, name: string, action: string) {
	world.action = action;
	world.name = name;
	world.run = vi.fn(() => Promise.resolve(true));
	world.followed = vi.fn();
	world.row = await render(SwipeRow, {
		label: action,
		name,
		icon: { d: 'M4 7h16' },
		danger: true,
		run: world.run,
		children: createRawSnippet(() => ({ render: () => `<a href="#row-opened">${name}</a>` }))
	});
	link(world).element().addEventListener('click', world.followed);
}

export function pointer(target: Element, type: string, x: number, y: number) {
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			composed: true,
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

export async function drag(
	world: World,
	path: [number, number][],
	during?: (leg: number) => Promise<void>
) {
	const box = front(world).getBoundingClientRect();
	const x = box.right - 100;
	const y = box.top + box.height / 2;
	pointer(link(world).element(), 'pointerdown', x, y);
	let at: [number, number] = [0, 0];
	for (const [leg, [dx, dy]] of path.entries()) {
		for (let step = 1; step <= 8; step++) {
			const px = at[0] + ((dx - at[0]) * step) / 8;
			const py = at[1] + ((dy - at[1]) * step) / 8;
			pointer(front(world), 'pointermove', x + px, y + py);
		}
		at = [dx, dy];
		await nextFrame();
		await during?.(leg);
	}
	pointer(front(world), 'pointerup', x + at[0], y + at[1]);
	front(world).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
	await nextFrame();
}

export async function dragOutAndBack(world: World, first: number, share: number, last: number) {
	world.colours = [];
	const far = -Math.ceil((rowWidth(world) * share) / 100);
	await drag(
		world,
		[
			[-first, 0],
			[far, 0],
			[-last, 0]
		],
		async (leg) => {
			if (leg > 1) return;
			await Promise.all(
				actionArea(world)
					.getAnimations()
					.map((change) => change.finished)
			);
			world.colours.push(getComputedStyle(actionArea(world)).backgroundColor);
		}
	);
}

export async function swipeByShare(world: World, share: number) {
	await drag(world, [[-Math.ceil((rowWidth(world) * share) / 100), 0]]);
}

export function recordWhereRowIsWhenRun(world: World) {
	world.run.mockImplementation(() => {
		const row = front(world).parentElement!.getBoundingClientRect();
		world.offWhenRun = row.left - front(world).getBoundingClientRect().right;
		return Promise.resolve(true);
	});
}
