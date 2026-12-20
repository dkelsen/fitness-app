const channels = (color: string): number[] => {
	const match = color.match(/rgba?\(([^)]+)\)/);
	if (!match) throw new Error(`Not an rgb() colour: ${color}`);
	return match[1].split(/[\s,/]+/).map(Number);
};

const luminance = (color: string): number => {
	const [r, g, b] = channels(color)
		.slice(0, 3)
		.map((value) => value / 255)
		.map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const backgroundOf = (element: Element): string => {
	for (let at: Element | null = element; at; at = at.parentElement) {
		const background = getComputedStyle(at).backgroundColor;
		const alpha = channels(background)[3];
		if (alpha === undefined || alpha === 1) return background;
	}
	return getComputedStyle(document.body).backgroundColor;
};

// WCAG 2 contrast ratio of the element's text colour on the first opaque background behind it.
export function textContrastOf(element: Element): number {
	const [light, dark] = [
		luminance(getComputedStyle(element).color),
		luminance(backgroundOf(element))
	].sort((a, b) => b - a);
	return (light + 0.05) / (dark + 0.05);
}
