/*
 * The dev-only tools: the component gallery (/dev/components) and the "used" flag, which
 * makes an Exercise show Archive in the real lists before anything can refer to it. They
 * are on in `vite dev` and in the end-to-end build (E2E_BUILD=1), never in production.
 */
import { dev } from '$app/env';

/** Whether the dev-only tools are on in this build. */
export const devToolsOn: boolean = dev || __E2E_BUILD__;

/** The localStorage key with the ids of the Exercises marked as used, as a JSON array. */
export const DEV_REFERRED_KEY = 'dev:referred';

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

/** The ids of the Exercises marked as used. */
export function devReferredIds(storage: Pick<Storage, 'getItem'>): Set<string> {
	try {
		const ids: unknown = JSON.parse(storage.getItem(DEV_REFERRED_KEY) ?? '[]');
		return new Set(Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []);
	} catch {
		return new Set();
	}
}

/** Marks the Exercise `id` as used, or clears the mark. */
export function setDevReferred(storage: Storage, id: string, used: boolean): void {
	const ids = devReferredIds(storage);
	if (used) ids.add(id);
	else ids.delete(id);
	storage.setItem(DEV_REFERRED_KEY, JSON.stringify([...ids]));
}

/** `referred`, plus the Exercises marked as used in `storage`. */
export function withDevReferred(
	referred: (id: string) => boolean,
	storage: Pick<Storage, 'getItem'>
): (id: string) => boolean {
	return (id) => referred(id) || devReferredIds(storage).has(id);
}
