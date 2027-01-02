import { expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { back } from '#lib/navigation/browser-history.js';
import FilterChip from './FilterChip.svelte';

async function openedChip(by: 'tap' | 'keyboard' = 'tap') {
	const run = vi.fn();
	await render(FilterChip, {
		label: '3 months',
		menu: {
			name: 'row-menu:period',
			label: 'Period',
			items: [
				{ label: '3 months', checked: true, run: () => {} },
				{ label: 'All', checked: false, run }
			]
		}
	});
	const chip = page.getByRole('button', { name: 'Period: 3 months' });
	await expect.element(chip).toHaveAttribute('aria-expanded', 'false');
	if (by === 'tap') await chip.click();
	else {
		(chip.element() as HTMLElement).focus();
		await userEvent.keyboard('{Enter}');
	}
	await expect.element(page.getByRole('menu', { name: 'Period: 3 months' })).toBeVisible();
	const item = (name: string) => page.getByRole('menuitemradio', { name, exact: true });
	return { chip, run, item };
}

const closed = () => expect.element(page.getByRole('menu')).not.toBeInTheDocument();

it('opens a menu that marks the current choice', async () => {
	const { chip, item } = await openedChip();
	await expect.element(chip).toHaveAttribute('aria-expanded', 'true');
	await expect.element(chip).not.toHaveAttribute('aria-pressed');
	await expect.element(item('3 months')).toHaveAttribute('aria-checked', 'true');
	await expect.element(item('All')).toHaveAttribute('aria-checked', 'false');
	await expect.element(item('3 months')).toHaveFocus();
});

it('closes its menu on a choice and runs it', async () => {
	const { run, item } = await openedChip();
	await item('All').click();
	await closed();
	await expect.poll(() => run.mock.calls.length).toBe(1);
});

it('closes its menu on Back without a choice', async () => {
	const { chip, run } = await openedChip();
	void back();
	await closed();
	await expect.element(chip).toHaveFocus();
	expect(run).not.toHaveBeenCalled();
});

it('works by keyboard', async () => {
	const { chip, run, item } = await openedChip('keyboard');
	await userEvent.keyboard('{ArrowDown}');
	await expect.element(item('All')).toHaveFocus();
	await userEvent.keyboard('{Escape}');
	await closed();
	await expect.element(chip).toHaveFocus();
	await userEvent.keyboard('{Enter}');
	await expect.element(item('3 months')).toHaveFocus();
	await userEvent.keyboard('{ArrowUp}');
	await userEvent.keyboard('{Enter}');
	await closed();
	await expect.poll(() => run.mock.calls.length).toBe(1);
});
