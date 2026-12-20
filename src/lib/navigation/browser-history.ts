export function entryUrl(): URL {
	return new URL(location.href);
}

export function isNewEntry(): boolean {
	return history.state === null;
}

export function replaceEntry(url: string): void {
	history.replaceState(null, '', url);
}

export function go(delta: number): Promise<void> {
	return new Promise((resolve) => {
		addEventListener('popstate', () => resolve(), { once: true });
		history.go(delta);
	});
}

export function leaveFor(url: string): void {
	location.replace(url);
}

export function back(): Promise<void> {
	return go(-1);
}

export function reload(): void {
	location.reload();
}
