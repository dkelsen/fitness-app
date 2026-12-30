export function isOnTop(element: Element): boolean {
	const box = element.getBoundingClientRect();
	return element.contains(
		document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
	);
}

export const boxOf = (element: Element): DOMRect => element.getBoundingClientRect();

export const middleOf = (box: DOMRect): number => box.y + box.height / 2;

export const heightOf = (element: Element): number => boxOf(element).height;

export const colorOf = (element: Element): string => getComputedStyle(element).color;

export const colorOfToken = (token: string): string => {
	const probe = document.createElement('div');
	probe.style.color = `var(${token})`;
	document.body.append(probe);
	const colour = colorOf(probe);
	probe.remove();
	return colour;
};

export const placeOf = (element: Element) => {
	const { x, y, width, height } = boxOf(element);
	return { x, y, width, height };
};

export const nextFrame = (): Promise<number> =>
	new Promise((resolve) => requestAnimationFrame(resolve));

export const twoFrames = async (): Promise<void> => {
	await nextFrame();
	await nextFrame();
};
