export interface StartedMotion {
	target: Element;
	nextWhenStarted: Element | null;
	props: string[];
	frames: ComputedKeyframe[];
	easing: string;
	ms: number;
}

const started: StartedMotion[] = [];
type Animate = (this: Element, ...args: Parameters<Element['animate']>) => Animation;
const animate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')!.value as Animate;

Element.prototype.animate = function (this: Element, ...args: Parameters<Element['animate']>) {
	const motion = animate.apply(this, args);
	const effect = motion.effect as KeyframeEffect;
	const frames = effect.getKeyframes();
	const props = Object.keys(frames[0] ?? {}).filter(
		(key) => !['offset', 'easing', 'composite', 'computedOffset'].includes(key)
	);
	const timing = effect.getTiming();
	started.push({
		target: this,
		nextWhenStarted: this.nextElementSibling,
		props,
		frames,
		easing: String(timing.easing),
		ms: Number(timing.duration)
	});
	return motion;
};

export function forgetMotions(): void {
	started.length = 0;
}

export function motionsStarted(which: (motion: StartedMotion) => boolean): StartedMotion[] {
	return started.filter(which);
}

export function labelOf(element: Element): string | undefined {
	const label = element.getAttribute('aria-label');
	if (label !== null) return label;
	const id = element.getAttribute('aria-labelledby');
	if (!id) return undefined;
	const by = element.querySelector(`#${CSS.escape(id)}`) ?? document.getElementById(id);
	return by?.textContent ?? undefined;
}
