import { Given, Then, When, defineParameterType } from 'quickpickle';
import { expect } from 'vitest';
import { byEquipment, type EquipmentGroup } from './equipment.js';
import { STARTERS_WITH_RETIRED_DELETED } from './starters.js';

interface World {
	names: string[];
	groups: EquipmentGroup<{ name: string }>[];
}

defineParameterType({ name: 'equipment', regexp: /[A-Z][a-z]+(?: machine)?/ });

defineParameterType({
	name: 'equipment list',
	regexp: /[A-Z][a-z]+(?: machine)?(?:, [A-Z][a-z]+(?: machine)?)*/,
	transformer: (list: string) => list.split(', ')
});

const groupsHolding = (world: World, name: string) =>
	world.groups
		.filter((group) => group.items.some((item) => item.name === name))
		.map((group) => group.equipment);

const groupsOf = (world: World) => {
	world.groups = byEquipment(world.names.map((name) => ({ name })));
};

Given('the Exercise {string}', (world: World, name: string) => {
	world.names = [name];
});

Given('the starter Exercises', (world: World) => {
	world.names = STARTERS_WITH_RETIRED_DELETED.filter((record) => !record.deleted).map((record) =>
		String(record.fields.name)
	);
});

When('the picker groups it', groupsOf);

When('the picker groups them', groupsOf);

Then('it is in the group {equipment}', (world: World, equipment: string) => {
	expect(groupsHolding(world, world.names[0])).toEqual([equipment]);
});

Then('each is in exactly one of {equipment list}', (world: World, allowed: string[]) => {
	expect(world.names.length).toBeGreaterThan(200);
	const misplaced = world.names
		.map((name) => ({ name, groups: groupsHolding(world, name) }))
		.filter(({ groups }) => groups.length !== 1 || !allowed.includes(groups[0]));
	expect(misplaced).toEqual([]);
	expect(world.groups.map((group) => group.equipment)).toEqual(
		allowed.filter((equipment) => world.groups.some((group) => group.equipment === equipment))
	);
});
