export const WCAG_MIN_TEXT_CONTRAST = 4.5;

export const WCAG_MIN_BOUNDARY_CONTRAST = 3;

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

export function wcagTextContrastOnBackground(element: Element): number {
	return wcagContrast(getComputedStyle(element).color, backgroundOf(element));
}

export function wcagContrast(first: string, second: string): number {
	const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
	return (light + 0.05) / (dark + 0.05);
}

const edgeOf = (element: Element): string => {
	const style = getComputedStyle(element);
	const bordered = style.borderTopStyle !== 'none' && parseFloat(style.borderTopWidth) > 0;
	return bordered ? style.borderTopColor : backgroundOf(element);
};

export function wcagBoundaryContrastOnBackground(element: Element): number {
	return wcagContrast(edgeOf(element), backgroundOf(element.parentElement ?? document.body));
}
