import { expect, it } from 'vitest';
import { exerciseMenu } from './exercise-menu.js';

it('the menu of an Exercise on the logging page always offers "Swap Exercise", last', () => {
	const items = exerciseMenu({ swap: () => 'swapped' });
	expect(items.at(-1)?.label).toBe('Swap Exercise');
	expect(items.at(-1)?.run()).toBe('swapped');
});
