const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const ZERO = DIGITS[0];
const KEY_PATTERN = /^[0-9A-Za-z]*[1-9A-Za-z]$/;

export function keyBetween(before: string | undefined, after: string | undefined): string {
	for (const key of [before, after]) {
		if (key !== undefined && !KEY_PATTERN.test(key))
			throw new Error(`Not a sort key: ${JSON.stringify(key)}`);
	}
	if (before !== undefined && after !== undefined && before >= after)
		throw new Error(`Sort key ${before} is not before ${after}`);
	return midpoint(before ?? '', after);
}

function midpoint(a: string, b: string | undefined): string {
	if (b !== undefined) {
		let n = 0;
		while ((a[n] ?? ZERO) === b[n]) n++;
		if (n > 0) return b.slice(0, n) + midpoint(a.slice(n), b.slice(n));
	}
	const low = a === '' ? 0 : DIGITS.indexOf(a[0]);
	const high = b === undefined ? DIGITS.length : DIGITS.indexOf(b[0]);
	if (high - low > 1) return DIGITS[Math.round((low + high) / 2)];
	if (b !== undefined && b.length > 1) return b[0];
	return DIGITS[low] + midpoint(a.slice(1), undefined);
}
