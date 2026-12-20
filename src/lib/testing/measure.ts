export const boxOf = (element: Element): DOMRect => element.getBoundingClientRect();

export const middleOf = (box: DOMRect): number => box.y + box.height / 2;

export const heightOf = (element: Element): number => boxOf(element).height;

export const colorOf = (element: Element): string => getComputedStyle(element).color;
