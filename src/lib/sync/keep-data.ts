export interface AskedBefore {
	get(): boolean;
	set(): void;
}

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
