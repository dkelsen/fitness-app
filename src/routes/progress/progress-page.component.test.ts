import { afterEach, expect, it, vi } from 'vitest';
import { givenDaysDone, tapInProgress } from '#lib/testing/progress-screen.js';
import type { TrainingScreen } from '#lib/testing/training-screen.js';

afterEach(() => {
	vi.useRealTimers();
});

const DAYS = ['8 December', '15 December', '22 December'];

async function openChartOf(days: readonly string[]) {
	await givenDaysDone('Back Squat', days);
	const world = {} as TrainingScreen;
	await tapInProgress(world, 'Back Squat');
	return world.screen.getByRole('main').getByRole('region');
}

function pointer(chart: Element, type: string, x: number, y: number) {
	const svg = chart.querySelector('svg')!;
	const box = svg.getBoundingClientRect();
	const at = { clientX: box.left + x, clientY: box.top + y, buttons: 1, bubbles: true };
	svg.dispatchEvent(new PointerEvent(type, at));
}

it('chooses the day nearest to a tap', async () => {
	const chart = (await openChartOf(DAYS)).getByRole('slider');
	await expect.element(chart).toHaveAttribute('aria-valuetext', '50 × 8, Tue 22 December');
	await chart.click({ position: { x: 60, y: 20 } });
	await expect.element(chart).toHaveAttribute('aria-valuetext', '50 × 8, Tue 8 December');
});

it('follows a sideways drag, but not a scroll', async () => {
	const chart = (await openChartOf(DAYS)).getByRole('slider');
	await expect.element(chart).toBeVisible();
	pointer(chart.element(), 'pointerdown', 200, 20);
	pointer(chart.element(), 'pointermove', 180, 120);
	await expect.element(chart).toHaveAttribute('aria-valuenow', '2');
	pointer(chart.element(), 'pointerdown', 200, 20);
	pointer(chart.element(), 'pointermove', 60, 30);
	await expect.element(chart).toHaveAttribute('aria-valuenow', '0');
});

it('goes to the first and the last day with Home and End', async () => {
	const chart = (await openChartOf(DAYS)).getByRole('slider');
	await expect.element(chart).toBeVisible();
	const press = (key: string) =>
		chart.element().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
	press('Home');
	await expect.element(chart).toHaveAttribute('aria-valuenow', '0');
	press('End');
	await expect.element(chart).toHaveAttribute('aria-valuenow', '2');
});

it('shows one day as a picture that can not be chosen', async () => {
	const chart = (await openChartOf(['22 December'])).getByRole('img', {
		name: /^Chart: Heaviest Set \(kg\)/
	});
	await expect.element(chart).toBeVisible();
	await expect.element(chart).not.toHaveAttribute('tabindex');
});
