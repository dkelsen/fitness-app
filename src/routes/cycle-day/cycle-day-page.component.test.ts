import { expect, it } from 'vitest';
import { LINK_ICON } from '#lib/components/icons.js';
import { boxOf } from '#lib/testing/measure.js';
import {
	expectOneCard,
	givenSupersetPlanned,
	openCycleDayPage,
	type TrainingScreen
} from '#lib/testing/training-screen.js';

it('A Superset is one card', async () => {
	const world = {} as TrainingScreen;
	const together = ['Incline Dumbbell Press', 'Cable Lateral Raise'];
	await givenSupersetPlanned('Push', together);

	await openCycleDayPage(world, 1, 1);

	const group = await expectOneCard(world, together, 'Superset');
	const [upper, lower] = together.map((exercise) =>
		boxOf(group.getByText(exercise, { exact: false }).element())
	);
	const links = [...group.element().querySelectorAll(`path[d="${LINK_ICON.d}"]`)].map(boxOf);
	expect(links).toHaveLength(1);
	expect(links[0].top).toBeGreaterThanOrEqual(upper.bottom);
	expect(links[0].bottom).toBeLessThanOrEqual(lower.top);
});
