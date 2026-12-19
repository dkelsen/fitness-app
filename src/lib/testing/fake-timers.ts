import type { Timers } from '../sync/auto-sync.js';

export interface FakeTimers extends Timers {
	advance(ms: number): Promise<void>;
	readonly pending: number;
}

export const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export function fakeTimers(): FakeTimers {
	let now = 0;
	let nextId = 1;
	const waiting = new Map<number, { at: number; every?: number; run: () => void }>();

	return {
		setTimeout(run, ms) {
			const id = nextId++;
			waiting.set(id, { at: now + ms, run });
			return id;
		},
		clearTimeout(id) {
			waiting.delete(id as number);
		},
		setInterval(run, ms) {
			const id = nextId++;
			waiting.set(id, { at: now + ms, every: ms, run });
			return id;
		},
		clearInterval(id) {
			waiting.delete(id as number);
		},
		get pending() {
			return waiting.size;
		},
		async advance(ms) {
			const end = now + ms;
			for (;;) {
				const due = [...waiting.entries()]
					.filter(([, timer]) => timer.at <= end)
					.sort(([, a], [, b]) => a.at - b.at)[0];
				if (!due) break;
				const [id, timer] = due;
				now = timer.at;
				if (timer.every === undefined) waiting.delete(id);
				else timer.at += timer.every;
				timer.run();
				await settle();
			}
			now = end;
			await settle();
		}
	};
}
