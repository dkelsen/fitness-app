import { describe, expect, it } from 'vitest';
import { byEquipment } from './equipment.js';

describe('the Equipment guess', () => {
	it.each([
		['Smith Machine Calf Raise', 'Smith machine'],
		['Machine Chest-Supported T-Bar Row', 'Machine'],
		['EZ-Bar Curl', 'Barbell'],
		['T-Bar Row', 'Barbell'],
		['Trap Bar Deadlift', 'Barbell'],
		['Zercher Carry', 'Barbell'],
		['Landmine Rotation', 'Barbell'],
		['Goblet Squat', 'Dumbbell'],
		['Lat Pulldown', 'Cable'],
		['Face Pull', 'Cable'],
		['Band-Assisted Pull-Up', 'Band'],
		['Kettlebell Swing', 'Other'],
		['Plate Pinch', 'Other'],
		['Stability Ball Leg Curl', 'Other'],
		['Ring Dip', 'Bodyweight'],
		['Sled Push', 'Other'],
		['Medicine Ball Slam', 'Other'],
		['Wrist Roller', 'Other'],
		['Ab Wheel Rollout', 'Other'],
		['Hack Squat', 'Machine'],
		['Pec Deck Fly', 'Machine'],
		['Leg Extension', 'Machine'],
		['Seated Leg Curl', 'Machine'],
		['Seated Calf Raise', 'Machine'],
		['Hip Abduction', 'Machine'],
		['Hip Adduction', 'Machine'],
		['Weighted Pull-Up', 'Bodyweight'],
		['Bandit Squat', 'Bodyweight'],
		['Bring Sally Up', 'Bodyweight'],
		['Standing Calf Raise', 'Bodyweight']
	])('reads %s as %s', (name, equipment) => {
		expect(byEquipment([{ name }])).toEqual([{ equipment, items: [{ name }] }]);
	});

	it('groups in chip order, names kept in their order, and leaves out empty groups', () => {
		const groups = byEquipment([
			{ name: 'Push-Up' },
			{ name: 'Cable Fly' },
			{ name: 'Barbell Row' },
			{ name: 'Cable Crunch' }
		]);
		expect(groups).toEqual([
			{ equipment: 'Barbell', items: [{ name: 'Barbell Row' }] },
			{ equipment: 'Cable', items: [{ name: 'Cable Fly' }, { name: 'Cable Crunch' }] },
			{ equipment: 'Bodyweight', items: [{ name: 'Push-Up' }] }
		]);
	});
});
