import type { LoggedSet } from './records.js';

export interface TypedSet {
	weight: string;
	count: string;
}

export type SetValues = Pick<LoggedSet, 'weight' | 'count'>;

function numberIn(typed: string): number | undefined {
	const text = typed.trim().replace(',', '.');
	return /^(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) : undefined;
}

export function setValues({ weight, count }: TypedSet): SetValues | undefined {
	const [kilos, done] = [weight.trim() === '' ? 0 : numberIn(weight), numberIn(count)];
	if (kilos === undefined || !done) return undefined;
	return { weight: kilos || null, count: done };
}

export function setText({ weight, count }: SetValues, timed: boolean): string {
	return `${weight || 'BW'} × ${count}${timed ? ' s' : ''}`;
}
