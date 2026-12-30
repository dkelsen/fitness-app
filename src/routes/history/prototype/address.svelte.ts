import { resolve } from '$app/paths';
import { afterNavigate, beforeNavigate } from '$app/navigation';
import { page } from '$app/state';
import type { Data } from './fixtures.js';

export type Variant = 'A' | 'B' | 'C' | 'D' | 'E';

export const variantNow = (): Variant => {
	const asked = page.url.searchParams.get('variant');
	return asked === 'B' || asked === 'C' || asked === 'D' || asked === 'E' ? asked : 'A';
};

export const dataNow = (): Data => {
	const asked = page.url.searchParams.get('data');
	return asked === 'empty' || asked === 'one' ? asked : 'many';
};

export const query = (extra: Record<string, string> = {}) =>
	Object.entries({ variant: variantNow(), data: dataNow(), ...extra })
		.map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
		.join('&');

export const historyUrl = (variant: Variant, data: Data) =>
	resolve(`/history?variant=${variant}&data=${data}`);

const scrolls: Record<string, number> = {};
const keyOf = (url: URL) => url.pathname + url.search;

export function keepScroll() {
	const scroller = () => document.getElementById('page-scroll');
	beforeNavigate(({ from }) => {
		if (from) scrolls[keyOf(from.url)] = scroller()?.scrollTop ?? 0;
	});
	afterNavigate(({ type, from, to }) => {
		const element = scroller();
		if (!element || !to || (from && keyOf(from.url) === keyOf(to.url))) return;
		element.scrollTop = type === 'popstate' ? (scrolls[keyOf(to.url)] ?? 0) : 0;
	});
}
