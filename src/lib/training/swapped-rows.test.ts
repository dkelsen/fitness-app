import { expect, it } from 'vitest';
import { shownCopies } from './swapped-rows.js';

const row = (id: string, fields: object = {}) => ({
	id,
	parentId: 'session',
	prescriptionId: 'slot',
	exerciseId: 'fly',
	swappedInAt: 1000,
	...fields
});

const idsOf = (...rows: ReturnType<typeof row>[]) => shownCopies(rows).map(({ id }) => id);

it('chooses the same one of two rows of one Exercise from the same moment on each Device', () => {
	const [one, other] = [row('one'), row('other')];
	const shown = idsOf(one, other);
	expect(shown).toHaveLength(1);
	expect(idsOf(other, one)).toEqual(shown);
});

it('shows every row that does not know its Prescription', () => {
	const old = { prescriptionId: undefined, swappedInAt: undefined };
	expect(idsOf(row('fly', old), row('bench', { ...old, exerciseId: 'bench' }))).toEqual([
		'fly',
		'bench'
	]);
});
