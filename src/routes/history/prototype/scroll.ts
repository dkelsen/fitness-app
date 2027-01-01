import { afterNavigate, beforeNavigate } from '$app/navigation';

const scrolls: Record<string, number> = {};

export function keepScroll() {
	const scroller = () => document.getElementById('page-scroll');
	beforeNavigate(({ from }) => {
		if (from) scrolls[from.url.pathname] = scroller()?.scrollTop ?? 0;
	});
	afterNavigate(({ type, from, to }) => {
		const element = scroller();
		if (!element || !to || from?.url.pathname === to.url.pathname) return;
		element.scrollTop = type === 'popstate' ? (scrolls[to.url.pathname] ?? 0) : 0;
	});
}
