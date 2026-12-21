const FORGET_AFTER_MS = 1000;

const returning = new Set<string>();

export function markReturning(id: string): void {
	returning.add(id);
	setTimeout(() => returning.delete(id), FORGET_AFTER_MS);
}

export function takeReturning(id: string): boolean {
	return returning.delete(id);
}
