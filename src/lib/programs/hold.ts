import { derived, type Readable } from 'svelte/store';

export function holdWhile<T>(source: Readable<T>, held: () => boolean): Readable<T> {
	return derived(source, (value: T, set: (value: T) => void) => {
		if (!held()) set(value);
	});
}
