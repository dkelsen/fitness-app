import { expect, it } from 'vitest';
import { colorOfToken } from '../testing/measure.js';
import { renderTabs, tab, type TabsWorld } from '../testing/tabs-screen.js';

const indicatorOf = (element: Element) => getComputedStyle(element, '::after');

it('The chosen tab shows in accent with an indicator under its label', async () => {
	const world = {} as TabsWorld;
	await renderTabs(world, 'Workout Days', ['Push', 'Pull', 'Legs'], 'Push');

	const chosen = tab(world, 'Push').element();
	const indicator = indicatorOf(chosen);
	expect(getComputedStyle(chosen).color).toBe(colorOfToken('--accent'));
	expect(indicator.content).not.toBe('none');
	expect(indicator.backgroundColor).toBe(colorOfToken('--accent'));
	expect(indicator.bottom).toBe('0px');
	const other = tab(world, 'Pull').element();
	expect(getComputedStyle(other).color).toBe(colorOfToken('--muted'));
	expect(indicatorOf(other).content).toBe('none');
});
