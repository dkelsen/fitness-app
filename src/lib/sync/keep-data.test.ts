// Asking the browser to keep the data (persistent storage), on first launch only.
import { describe, expect, it } from 'vitest';
import { keepData, type AskedBefore } from './keep-data.js';

/** A browser's storage manager that keeps the data once `persist()` is granted. */
function browserStorage({ grants }: { grants: boolean }) {
	const storage = {
		asks: 0,
		kept: false,
		persisted() {
			return Promise.resolve(storage.kept);
		},
		persist() {
			storage.asks++;
			storage.kept ||= grants;
			return Promise.resolve(storage.kept);
		}
	};
	return storage;
}

function memory(): AskedBefore {
	let asked = false;
	return { get: () => asked, set: () => void (asked = true) };
}

describe('keeping the data', () => {
	it('asks the browser on first launch, and says whether it keeps the data', async () => {
		const granting = browserStorage({ grants: true });
		expect(await keepData(granting, memory())).toBe(true);
		expect(granting.asks).toBe(1);

		const refusing = browserStorage({ grants: false });
		expect(await keepData(refusing, memory())).toBe(false);
		expect(refusing.asks).toBe(1);
	});

	it('does not ask again on a later launch, and still says it was refused', async () => {
		const storage = browserStorage({ grants: false });
		const asked = memory();
		await keepData(storage, asked);

		expect(await keepData(storage, asked)).toBe(false);
		expect(await keepData(storage, asked)).toBe(false);
		expect(storage.asks).toBe(1);
	});

	it('does not ask when the browser already keeps the data', async () => {
		const storage = browserStorage({ grants: true });
		storage.kept = true;

		expect(await keepData(storage, memory())).toBe(true);
		expect(storage.asks).toBe(0);
	});

	it('says nothing when the browser has no way to ask', async () => {
		expect(await keepData(undefined, memory())).toBeUndefined();
		expect(await keepData({}, memory())).toBeUndefined();
	});
});
