// Sort keys (fractional indexes) for lists stored as child records (ADR 0001).
//
// A list is never one field: each item is its own record with its parent's id and a sort
// key. To add or move an item, write a key between the keys of its new neighbours. Only
// that item changes, so two Devices can add and move items offline and both changes stay.
//
// A key is a string of base-62 digits, read as a fraction after the point. String order
// is key order. A key never ends with the digit 0, so there is always room before it.
// Two Devices can make the same key for different items; sort by key, then by record id.

const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const ZERO = DIGITS[0];
const KEY_PATTERN = /^[0-9A-Za-z]*[1-9A-Za-z]$/;

/**
 * A key strictly between `before` and `after`. Leave out `before` for the start of the
 * list and `after` for its end; leave out both for the first item.
 */
export function keyBetween(before: string | undefined, after: string | undefined): string {
	for (const key of [before, after]) {
		if (key !== undefined && !KEY_PATTERN.test(key))
			throw new Error(`Not a sort key: ${JSON.stringify(key)}`);
	}
	if (before !== undefined && after !== undefined && before >= after)
		throw new Error(`Sort key ${before} is not before ${after}`);
	return midpoint(before ?? '', after);
}

/** The digits of a fraction between `a` and `b` (`b` undefined: 1). `a` < `b`. */
function midpoint(a: string, b: string | undefined): string {
	if (b !== undefined) {
		// Keep the digits both share; a missing digit of `a` is 0.
		let n = 0;
		while ((a[n] ?? ZERO) === b[n]) n++;
		if (n > 0) return b.slice(0, n) + midpoint(a.slice(n), b.slice(n));
	}
	const low = a === '' ? 0 : DIGITS.indexOf(a[0]);
	const high = b === undefined ? DIGITS.length : DIGITS.indexOf(b[0]);
	if (high - low > 1) return DIGITS[Math.round((low + high) / 2)];
	// The first digits are next to each other.
	if (b !== undefined && b.length > 1) return b[0];
	return DIGITS[low] + midpoint(a.slice(1), undefined);
}
