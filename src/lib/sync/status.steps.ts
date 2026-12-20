import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { SyncState, SyncStatus } from './auto-sync.js';
import { alertLine, showsDot, syncedLine, syncedNote, waitingLine } from './status.js';
import type { DeviceWorld as World } from '../testing/device-world.js';

const NOW = 1_800_000_000_000;

const msOf = (text: string) => Number(text.replace(/ ms$/, '').replaceAll(',', ''));

const status = (world: World) => world.status as SyncStatus;

Given(
	'the sync state is {string} with {int} changes waiting',
	(world: World, state: SyncState, waiting: number) => {
		world.status = { state, waiting, lastSyncedAt: NOW };
	}
);

Given(
	/^the sync state is "([^"]*)", and the last sync ended ([\d,]+ ms) (ago|from now)$/,
	(world: World, state: SyncState, ms: string, when: string) => {
		const lastSyncedAt = when === 'ago' ? NOW - msOf(ms) : NOW + msOf(ms);
		world.status = { state, waiting: 0, lastSyncedAt };
	}
);

Given(
	'the sync state is {string}, and this Device has never synced',
	(world: World, state: SyncState) => {
		world.status = { state, waiting: 0, lastSyncedAt: undefined };
	}
);

Given(
	/^the sync state is "syncing", with (no|\d+) changes pulled$/,
	(world: World, pulled: string) => {
		world.status = {
			state: 'syncing',
			waiting: 0,
			lastSyncedAt: NOW,
			...(pulled === 'no' ? {} : { pulled: Number(pulled) })
		};
	}
);

When(/^the Owner is signed in: (yes|no)$/, (world: World, signedIn: string) => {
	world.signedIn = signedIn === 'yes';
});

Then(/^the navigation bar shows the dot: (yes|no)$/, (world: World, dot: string) => {
	expect(showsDot(status(world), world.signedIn as boolean)).toBe(dot === 'yes');
});

Then('the line that asks for attention says {string}', (world: World, line: string) => {
	expect(alertLine(status(world), world.signedIn as boolean)).toBe(line);
});

Then('there is no line that asks for attention', (world: World) => {
	expect(alertLine(status(world), world.signedIn as boolean)).toBeUndefined();
});

When('the Owner reads the last-synced line', (world: World) => {
	world.line = syncedLine(status(world), NOW);
});

When('the Owner reads the note under the last sync', (world: World) => {
	world.line = syncedNote(status(world));
});

Then('it says {string}', (world: World, line: string) => {
	expect(world.line).toBe(line);
});

Then('there is no note', (world: World) => {
	expect(world.line).toBeUndefined();
});

When('{int} changes wait', (world: World, waiting: number) => {
	world.line = waitingLine(waiting);
});

Then('the waiting line says {string}', (world: World, line: string) => {
	expect(world.line).toBe(line);
});
