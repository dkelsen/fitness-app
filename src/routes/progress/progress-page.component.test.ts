import { afterEach, expect, it, vi } from 'vitest';
import { givenDaysDone, tapInProgress } from '#lib/testing/progress-screen.js';
import type { TrainingScreen } from '#lib/testing/training-screen.js';

afterEach(() => {
	vi.useRealTimers();
});

const DAYS = ['8 December', '15 December', '22 December'];

async function openChartOf(days: readonly string[], typed?: Parameters<typeof givenDaysDone>[2]) {
	await givenDaysDone('Back Squat', days, typed);
	const world = {} as TrainingScreen;
	await tapInProgress(world, 'Back Squat');
	return world.screen.getByRole('main').getByRole('region');
}

const dotsOf = (chart: Element) =>
	[...chart.querySelectorAll('circle')].map((dot) => ({
		x: Number(dot.getAttribute('cx')),
		y: Number(dot.getAttribute('cy'))
	}));

const widthOf = (chart: Element) => chart.querySelector('svg')!.getBoundingClientRect().width;

function pointer(chart: Element, type: string, x: number, y: number, buttons = 1) {
	const svg = chart.querySelector('svg')!;
	const box = svg.getBoundingClientRect();
	const at = { clientX: box.left + x, clientY: box.top + y, buttons, bubbles: true };
	svg.dispatchEvent(new PointerEvent(type, at));
}

function press(chart: Element, key: string, modifiers: KeyboardEventInit = {}): boolean {
	const event = { key, bubbles: true, cancelable: true, ...modifiers };
	return !chart.dispatchEvent(new KeyboardEvent('keydown', event));
}

it('chooses the day nearest to a tap', async () => {
	const chart = (await openChartOf(DAYS)).getByRole('slider');
	await expect.element(chart).toHaveAttribute('aria-valuetext', '50 × 8, Tue 22 December');
	await chart.click({ position: { x: 60, y: 20 } });
	await expect.element(chart).toHaveAttribute('aria-valuetext', '50 × 8, Tue 8 December');
	const middle = (widthOf(chart.element()) + 49) / 2;
	await chart.click({ position: { x: middle + 10, y: 20 } });
	await expect.element(chart).toHaveAttribute('aria-valuetext', '50 × 8, Tue 15 December');
});

it('follows a drag only after it went sideways far enough', async () => {
	const chart = (await openChartOf(DAYS)).getByRole('slider');
	await expect.element(chart).toBeVisible();
	const slider = chart.element();
	const chosen = (index: string) => expect.element(chart).toHaveAttribute('aria-valuenow', index);
	pointer(slider, 'pointerdown', 60, 20);
	pointer(slider, 'pointermove', 68, 20);
	await chosen('2');
	pointer(slider, 'pointermove', 80, 20, 0);
	await chosen('2');
	pointer(slider, 'pointermove', 80, 20);
	await chosen('0');
	const middle = (widthOf(slider) + 49) / 2;
	pointer(slider, 'pointerdown', middle - 5, 20);
	pointer(slider, 'pointermove', 60, 30);
	await chosen('0');
	pointer(slider, 'pointermove', middle, 20);
	await chosen('1');
	pointer(slider, 'pointerdown', middle, 20);
	pointer(slider, 'pointermove', 60, 250);
	await chosen('1');
});

it('moves by keyboard and stops at the first and the last day', async () => {
	const chart = (await openChartOf(DAYS)).getByRole('slider');
	await expect.element(chart).toBeVisible();
	for (const [key, index] of [
		['Home', '0'],
		['ArrowLeft', '0'],
		['ArrowRight', '1'],
		['ArrowDown', '0'],
		['ArrowUp', '1'],
		['End', '2'],
		['ArrowRight', '2']
	]) {
		expect(press(chart.element(), key)).toBe(true);
		await expect.element(chart).toHaveAttribute('aria-valuenow', index);
	}
});

it('leaves a key with a modifier to the browser', async () => {
	const chart = (await openChartOf(DAYS)).getByRole('slider');
	await expect.element(chart).toBeVisible();
	for (const modifier of ['altKey', 'ctrlKey', 'metaKey'])
		expect(press(chart.element(), 'Home', { [modifier]: true })).toBe(false);
	await expect.element(chart).toHaveAttribute('aria-valuenow', '2');
});

it('draws a heavier day higher', async () => {
	const typed = [
		{ weight: '50', count: '8' },
		{ weight: '60', count: '8' }
	];
	const chart = (await openChartOf(['15 December', '22 December'], typed)).getByRole('slider');
	await expect.element(chart).toBeVisible();
	const [light, heavy] = dotsOf(chart.element());
	expect(heavy.y).toBeLessThan(light.y);
});

it('shows one day as one dot in the middle that can not be chosen', async () => {
	const chart = (await openChartOf(['22 December'])).getByRole('img', {
		name: /^Chart: Heaviest Set \(kg\)/
	});
	await expect
		.element(chart)
		.toHaveAttribute('aria-label', 'Chart: Heaviest Set (kg), Tue 22 December');
	await expect.element(chart).not.toHaveAttribute('tabindex');
	const middle = (44 + widthOf(chart.element())) / 2;
	expect(dotsOf(chart.element())).toEqual([{ x: middle, y: 78 }]);
});

it('charts the chosen period and chooses its last day again', async () => {
	await givenDaysDone('Back Squat', ['8 July', '15 December', '22 December']);
	const world = {} as TrainingScreen;
	await tapInProgress(world, 'Back Squat');
	const chart = world.screen.getByRole('slider');
	await expect.element(chart).toHaveAttribute('aria-valuemax', '1');
	press(chart.element(), 'Home');
	await expect.element(chart).toHaveAttribute('aria-valuenow', '0');
	await world.screen.getByRole('button', { name: 'Period: 3 months' }).click();
	await world.screen.getByRole('menuitemradio', { name: 'All' }).click();
	await expect.element(world.screen.getByRole('button', { name: 'Period: All' })).toBeVisible();
	await expect.element(chart).toHaveAttribute('aria-valuemax', '2');
	await expect.element(chart).toHaveAttribute('aria-valuenow', '2');
});
