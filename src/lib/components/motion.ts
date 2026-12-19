export function motionMs(token: `--motion-${string}`): number {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const value = getComputedStyle(document.documentElement)
		.getPropertyValue(reduced ? '--motion-reduced-duration' : token)
		.trim();
	const ms = parseFloat(value);
	if (Number.isNaN(ms)) return 0;
	return value.endsWith('ms') ? ms : ms * 1000;
}
