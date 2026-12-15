// Persistent storage (spec #34): ask the browser to keep the data, so it doesn't clear it
// when space runs low. Asked on first launch only: some browsers ask the Owner each time.

/** Remembers whether this Device asked the browser before. */
export interface AskedBefore {
	get(): boolean;
	set(): void;
}

/**
 * Asks the browser to keep the data, if it was never asked. Returns whether the browser
 * keeps it: false means it refused, and Settings says so. Undefined when the browser has
 * no way to ask.
 */
export async function keepData(
	storage: Partial<Pick<StorageManager, 'persist' | 'persisted'>> | undefined,
	asked: AskedBefore
): Promise<boolean | undefined> {
	if (!storage?.persist || !storage.persisted) return undefined;
	if (await storage.persisted()) return true;
	if (asked.get()) return false;
	asked.set();
	return storage.persist();
}
