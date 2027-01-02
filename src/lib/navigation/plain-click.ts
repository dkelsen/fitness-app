export function isPlainClick(event: MouseEvent): boolean {
	if (event.defaultPrevented || event.button !== 0) return false;
	return !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
}
