import type { Attachment } from 'svelte/attachments';

function fit(element: HTMLElement, subject: string, outcome: string, lines: number) {
	const most = parseFloat(getComputedStyle(element).lineHeight) * lines + 1;
	const show = (kept: number) => {
		element.textContent =
			kept >= subject.length ? subject + outcome : `${subject.slice(0, kept).trimEnd()}…${outcome}`;
	};
	show(subject.length);
	if (element.offsetHeight <= most) return;
	let low = 0;
	let high = subject.length - 1;
	while (low < high) {
		const middle = Math.ceil((low + high) / 2);
		show(middle);
		if (element.offsetHeight <= most) low = middle;
		else high = middle - 1;
	}
	show(low);
}

export function fitLines(subject: string, outcome: string, lines = 2): Attachment<HTMLElement> {
	return (element) => {
		const observer = new ResizeObserver(() => fit(element, subject, outcome, lines));
		fit(element, subject, outcome, lines);
		observer.observe(element.parentElement ?? element);
		return () => observer.disconnect();
	};
}

function shrink(element: HTMLElement, lines: number, smallest: number) {
	element.style.fontSize = '';
	const style = getComputedStyle(element);
	const ratio = parseFloat(style.lineHeight) / parseFloat(style.fontSize);
	for (let size = parseFloat(style.fontSize); size > smallest; size--) {
		if (element.offsetHeight <= size * ratio * lines + 1) return;
		element.style.fontSize = `${size - 1}px`;
	}
}

export function fitSize(text: string, lines = 2, smallest = 16): Attachment<HTMLElement> {
	return (element) => {
		const observer = new ResizeObserver(() => shrink(element, lines, smallest));
		shrink(element, lines, smallest);
		observer.observe(element.parentElement ?? element);
		return () => observer.disconnect();
	};
}
