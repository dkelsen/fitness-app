import type { Attachment } from 'svelte/attachments';
import { longPress } from './long-press.js';

export const HIDE_TOOLTIP_AFTER_MS = 1500;

const PLACE_OR_SIZE =
	/^(transform|translate|rotate|scale|offset[A-Z]|inset|top$|right$|bottom$|left$|margin|padding|width$|height$|min[WH]|max[WH]|flex|grid|gap$|rowGap$|columnGap$|zoom$)/;

const movesPlaceOrSize = (effect: KeyframeEffect): boolean =>
	effect.getKeyframes().some((frame) => Object.keys(frame).some((key) => PLACE_OR_SIZE.test(key)));

export function motionsMoving(element: Element): Animation[] {
	return document.getAnimations().filter((motion) => {
		const effect = motion.effect;
		return (
			motion.playState === 'running' &&
			effect instanceof KeyframeEffect &&
			!effect.pseudoElement &&
			Number.isFinite(effect.getComputedTiming().endTime) &&
			!!effect.target?.contains(element) &&
			movesPlaceOrSize(effect)
		);
	});
}

let closeShown: (() => void) | undefined;

export class TooltipState {
	open = $state(false);
	#active = false;
	#hide: ReturnType<typeof setTimeout> | undefined;
	#scroller: HTMLElement | null = null;

	show = () => {
		clearTimeout(this.#hide);
		if (closeShown !== this.close) closeShown?.();
		closeShown = this.close;
		this.#active = true;
		this.open = true;
		this.#scroller = document.getElementById('page-scroll');
		this.#scroller?.addEventListener('scroll', this.close, { passive: true });
	};

	get active(): boolean {
		return this.#active;
	}

	later = () => {
		this.#active = false;
		clearTimeout(this.#hide);
		this.#hide = setTimeout(this.close, HIDE_TOOLTIP_AFTER_MS);
	};

	close = () => {
		this.#active = false;
		clearTimeout(this.#hide);
		this.#scroller?.removeEventListener('scroll', this.close);
		this.#scroller = null;
		this.open = false;
		if (closeShown === this.close) closeShown = undefined;
	};

	anchor: Attachment<HTMLElement> = (element) => {
		const stopPress = longPress(this.show, this.later)(element);
		let pointed = false;
		const enter = (event: PointerEvent) => {
			pointed = event.pointerType === 'mouse';
		};
		const move = () => {
			if (!pointed) return;
			pointed = false;
			this.show();
		};
		const leave = () => {
			pointed = false;
			this.later();
		};
		const focus = () => {
			if (element.matches(':focus-visible')) this.show();
		};
		const blur = (event: FocusEvent) => {
			const to = event.relatedTarget instanceof Element ? event.relatedTarget : null;
			const over = to?.closest('[aria-modal="true"]');
			if (over && !over.contains(element)) this.close();
			else this.later();
		};
		const escape = (event: KeyboardEvent) => {
			if (event.key === 'Escape' && this.open) this.close();
		};
		element.addEventListener('pointerenter', enter);
		element.addEventListener('pointermove', move);
		element.addEventListener('pointerleave', leave);
		element.addEventListener('focus', focus);
		element.addEventListener('blur', blur);
		element.addEventListener('keydown', escape);
		element.addEventListener('click', this.close);
		return () => {
			stopPress?.();
			this.close();
			element.removeEventListener('pointerenter', enter);
			element.removeEventListener('pointermove', move);
			element.removeEventListener('pointerleave', leave);
			element.removeEventListener('focus', focus);
			element.removeEventListener('blur', blur);
			element.removeEventListener('keydown', escape);
			element.removeEventListener('click', this.close);
		};
	};
}
