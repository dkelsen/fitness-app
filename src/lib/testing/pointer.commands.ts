import type { BrowserCommand } from 'vitest/node';

export const dragDown: BrowserCommand<[selector: string, pixels: number, holdMs?: number]> = async (
	context,
	selector,
	pixels,
	holdMs = 0
) => {
	const target = context.iframe.locator(selector);
	const box = await target.boundingBox();
	if (!box) throw new Error(`Nothing to drag at ${selector}`);
	const frameHeight = await target.evaluate((element) => element.getBoundingClientRect().height);
	const scale = frameHeight > 0 ? box.height / frameHeight : 1;
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	await context.page.mouse.move(x, y);
	await context.page.mouse.down();
	await context.page.mouse.move(x, y + pixels * scale, { steps: 12 });
	if (holdMs > 0) await new Promise((resolve) => setTimeout(resolve, holdMs));
	await context.page.mouse.up();
};

declare module 'vitest/browser' {
	interface BrowserCommands {
		dragDown: (selector: string, pixels: number, holdMs?: number) => Promise<void>;
	}
}
