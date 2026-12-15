import { describe, expect, it } from 'vitest';
import { newId } from './uuid.js';

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('newId', () => {
	it('makes a UUIDv7 that starts with the time in ms', () => {
		const id = newId(0x0193_b3a0_1234);

		expect(id).toMatch(UUID_V7);
		expect(id.startsWith('0193b3a0-1234-7')).toBe(true);
	});

	it('makes different ids in the same ms, and later ids sort later', () => {
		const ids = Array.from({ length: 200 }, () => newId(1_800_000_000_000));
		const later = newId(1_800_000_000_001);

		expect(new Set(ids).size).toBe(200);
		expect(ids.every((id) => id.match(UUID_V7) && id < later)).toBe(true);
	});

	it('uses the current time by default', () => {
		const before = newId(Date.now() - 1);
		const id = newId();
		const after = newId(Date.now() + 1);

		expect(before < id && id < after).toBe(true);
	});
});
