// UUIDv7: 48 bits of Unix time in ms, then random bits. Ids made later sort later,
// which keeps the change log and the record tables roughly in creation order.

/** The text of a UUID, lower case. Not anchored, so a longer pattern can contain it. */
export const UUID_TEXT = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

/** A whole string that is a UUID, lower case, as `newId` makes them. */
export const UUID_PATTERN = new RegExp(`^${UUID_TEXT}$`);

/** A new UUIDv7, for a record id or a change id. */
export function newId(now: number = Date.now()): string {
	const bytes = crypto.getRandomValues(new Uint8Array(16));
	let time = now;
	for (let i = 5; i >= 0; i -= 1) {
		bytes[i] = time % 256;
		time = Math.floor(time / 256);
	}
	bytes[6] = (bytes[6] & 0x0f) | 0x70; // version 7
	bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10
	const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
	return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
