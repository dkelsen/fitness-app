import { vi } from 'vitest';

const STILL_RUNS_BUT_HARDLY_MOVES = 0.0001;

export function holdOpeningAt(ms: number, layer: () => Element | null | undefined): Promise<void> {
	return vi.waitFor(
		() => {
			const motions = layer()?.getAnimations() ?? [];
			if (!motions.length) throw new Error('No layer is opening');
			for (const motion of motions) {
				motion.currentTime = ms;
				motion.playbackRate = STILL_RUNS_BUT_HARDLY_MOVES;
			}
		},
		{ interval: 5 }
	);
}
