import { expect, it } from 'vitest';
import {
	bar,
	expectBackOnScreen,
	expectShownInFull,
	linesOf,
	opacityOf,
	openSubPage,
	scrollDown,
	scroller,
	smallTitle,
	type TopAppBarWorld
} from '../testing/top-app-bar-screen.js';

async function onSubPage(title: string) {
	const world = {} as TopAppBarWorld;
	await openSubPage(world, title);
	return world;
}

async function expectSize(world: TopAppBarWorld, title: string, size: number) {
	const element = await expectShownInFull(world, title);
	expect(getComputedStyle(element).fontSize).toBe(`${size}px`);
}

it('On a long sub-page, the bar stays at the top on scroll and shows "All Exercises" small', async () => {
	const world = await onSubPage('All Exercises');
	expect(opacityOf(smallTitle(world, 'All Exercises'))).toBe('0');

	await scrollDown(600);

	await expect.poll(() => opacityOf(smallTitle(world, 'All Exercises'))).toBe('1');
	const headline = world.screen.getByRole('heading', { name: 'All Exercises', level: 1 }).element();
	scroller().scrollTo(0, 0);
	await expect.poll(() => opacityOf(smallTitle(world, 'All Exercises'))).toBe('0');
	const under = bar(world).getBoundingClientRect().bottom;
	const { top, height } = headline.getBoundingClientRect();
	scroller().scrollTo(0, Math.ceil(top + height * 0.75 - under));
	await expect.poll(() => headline.getBoundingClientRect().bottom - under).toBeLessThan(height / 2);
	await expect.poll(() => opacityOf(smallTitle(world, 'All Exercises'))).toBe('1');
	expect(bar(world).getBoundingClientRect().y).toBe(0);
	await expectBackOnScreen(world);
});

it('A long headline shows in full, on two lines at most', async () => {
	const title = 'Single-Arm Dumbbell Bulgarian Split Squat with Pause';
	const world = await onSubPage(title);

	const element = await expectShownInFull(world, title);
	expect(linesOf(element)).toBeLessThanOrEqual(2);
});

it('A short headline keeps the headline size', async () => {
	const world = await onSubPage('Leg Press');

	await expectSize(world, 'Leg Press', 28);
});

it('A very long headline stops shrinking at 24 px and wraps to more lines', async () => {
	const title = 'Single-Arm Dumbbell Bulgarian Split Squat with Pause and Band Resistance Hold';
	const world = await onSubPage(title);

	await expectSize(world, title, 24);
});

it('A headline too long for 3 lines at 24 px shows 3 lines and ends with "…"', async () => {
	const world = await onSubPage(
		'Single-Arm Dumbbell Bulgarian Split Squat with Pause and Band Resistance Hold on a Deficit Platform with Tempo and Isometric Bottom Pause for Extra Time Under Tension'
	);

	const heading = world.screen.getByRole('heading', { level: 1 }).last();
	await expect.element(heading).toBeVisible();
	const element = heading.element() as HTMLElement;
	const style = getComputedStyle(element);
	expect(style.fontSize).toBe('24px');
	expect(linesOf(element), 'laid out').toBeGreaterThan(3);
	const height = element.getBoundingClientRect().height;
	expect(Math.abs(height - 3 * parseFloat(style.lineHeight))).toBeLessThanOrEqual(1);
	expect(style.webkitLineClamp, 'ends with …').toBe('3');
});
