import type { BrowserCommand } from 'vitest/node';

export const dragDown: BrowserCommand<[selector: string, pixels: number]> = async (
	context,
	selector,
	pixels
) => {
	const box = await context.iframe.locator(selector).boundingBox();
	if (!box) throw new Error(`Nothing to drag at ${selector}`);
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	await context.page.mouse.move(x, y);
	await context.page.mouse.down();
	await context.page.mouse.move(x, y + pixels, { steps: 12 });
	await context.page.mouse.up();
};

declare module 'vitest/browser' {
	interface BrowserCommands {
		dragDown: (selector: string, pixels: number) => Promise<void>;
	}
}
