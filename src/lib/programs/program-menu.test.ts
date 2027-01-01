import { describe, expect, it } from 'vitest';
import { programMenu } from './program-menu.js';

const run = () => undefined;
const remove = { label: 'Delete', danger: true, run };
const labels = (menu: { label: string }[]) => menu.map((item) => item.label);

describe('the menu of a Program', () => {
	it('starts with "Start a Cycle" when the Program can start one', () => {
		const menu = programMenu({ cycle: { label: 'Start a Cycle', run }, duplicate: run, remove });
		expect(labels(menu)).toEqual(['Start a Cycle', 'Duplicate', 'Delete']);
	});

	it('starts with "End Cycle" when its Cycle runs', () => {
		const menu = programMenu({ cycle: { label: 'End Cycle', run }, duplicate: run, remove });
		expect(labels(menu)).toEqual(['End Cycle', 'Duplicate', 'Delete']);
	});

	it('starts with "Duplicate" when the Program can not start a Cycle', () => {
		expect(labels(programMenu({ duplicate: run, remove }))).toEqual(['Duplicate', 'Delete']);
	});

	it('offers "Rename" before "Duplicate" when the Program can be renamed', () => {
		const rename = { label: 'Rename', run };
		const menu = programMenu({
			cycle: { label: 'End Cycle', run },
			rename,
			duplicate: run,
			remove
		});
		expect(labels(menu)).toEqual(['End Cycle', 'Rename', 'Duplicate', 'Delete']);
	});
});
