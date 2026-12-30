import { expect, it } from 'vitest';
import { expectStateLayer, holdPress } from '../testing/press.js';
import {
	checkbox,
	colourOf,
	expectSearchBandUnderTopBar,
	openPickerAt,
	picker,
	pickerRow,
	pickerSearchBand,
	pickerTopBar,
	scrollPickerDownBy,
	scrollPickerBy,
	type PickerWorld
} from '../testing/picker-screen.js';

async function atChest() {
	const world = {} as PickerWorld;
	await openPickerAt(world, 'Push', 'Chest');
	return world;
}

it("The picker's search bar hides on a scroll down and comes back on a scroll up", async () => {
	const world = await atChest();

	await scrollPickerDownBy(world, 400);
	await expect
		.poll(() => pickerSearchBand(world).getBoundingClientRect().bottom)
		.toBeLessThanOrEqual(pickerTopBar(world).getBoundingClientRect().bottom);

	await scrollPickerBy(world, -100);
	await expectSearchBandUnderTopBar(world);
	await expect
		.poll(() => getComputedStyle(pickerSearchBand(world)).backgroundColor)
		.toBe(colourOf('--surface-container'));
});

it("The picker's top bar fills with the scrolled top bar colour when its content scrolls", async () => {
	const world = await atChest();
	expect(getComputedStyle(pickerTopBar(world)).backgroundColor).not.toBe(
		colourOf('--surface-container')
	);

	await scrollPickerDownBy(world, 400);

	await expect
		.poll(() => getComputedStyle(pickerTopBar(world)).backgroundColor)
		.toBe(colourOf('--surface-container'));
});

it('A press on a picker row shows a state layer over the whole row', async () => {
	const world = await atChest();

	await expect.element(checkbox(world, 'Cable Fly')).toBeInTheDocument();
	pickerRow(world, 'Cable Fly').scrollIntoView({ block: 'center' });
	const press = holdPress(picker(world).getByText('Cable Fly', { exact: true }));

	const row = pickerRow(world, 'Cable Fly');
	expect(row.getBoundingClientRect().width).toBe(
		picker(world).element().getBoundingClientRect().width
	);
	await expectStateLayer(row, press);
});
