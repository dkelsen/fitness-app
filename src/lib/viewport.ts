/**
 * PROTOTYPE (issue #12): keeps fixed UI inside the part of the screen you can see.
 *
 * Two CSS custom properties on <html>, updated from window.visualViewport:
 * - --vv-bottom: how much of the layout viewport the on-screen keyboard (or a bottom
 *   browser toolbar) covers at the bottom. The app, sheets and the snackbar sit above it.
 * - --vv-height: the height you can see. A sheet is never taller than this.
 *
 * With `interactive-widget=resizes-content` (viewport meta) a browser that supports it
 * shrinks the page itself, and --vv-bottom stays 0. A browser that ignores it only
 * shrinks the visual viewport; these values cover that case.
 */
export function trackVisualViewport(): () => void {
	const vv = window.visualViewport;
	if (!vv) return () => {};
	const root = document.documentElement.style;
	let frame = 0;

	const sync = () => {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(() => {
			// While zoomed in, the visual viewport is small for another reason: leave the layout.
			const zoomed = vv.scale > 1.01;
			const bottom = zoomed ? 0 : Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
			root.setProperty('--vv-bottom', `${Math.round(bottom)}px`);
			root.setProperty('--vv-height', zoomed ? '100dvh' : `${Math.round(vv.height)}px`);
			// Keep the focused field in sight after the keyboard opens.
			const el = document.activeElement;
			if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
				el.scrollIntoView({ block: 'nearest' });
			}
		});
	};

	sync();
	vv.addEventListener('resize', sync);
	vv.addEventListener('scroll', sync);
	return () => {
		cancelAnimationFrame(frame);
		vv.removeEventListener('resize', sync);
		vv.removeEventListener('scroll', sync);
	};
}
