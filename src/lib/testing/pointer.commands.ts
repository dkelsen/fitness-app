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

export const swipe: BrowserCommand<[selector: string, pixels: number]> = async (
	context,
	selector,
	pixels
) => {
	const target = context.iframe.locator(selector);
	const box = await target.boundingBox();
	if (!box) throw new Error(`Nothing to swipe at ${selector}`);
	const frameHeight = await target.evaluate((element) => element.getBoundingClientRect().height);
	const scale = frameHeight > 0 ? box.height / frameHeight : 1;
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	const cdp = await context.page.context().newCDPSession(context.page);
	const at = (dy: number) => [{ x, y: y + dy * scale, id: 1 }];
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
	for (let step = 1; step <= 12; step++) {
		await cdp.send('Input.dispatchTouchEvent', {
			type: 'touchMove',
			touchPoints: at((pixels * step) / 12)
		});
		await new Promise((resolve) => setTimeout(resolve, 16));
	}
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	await cdp.detach();
};

declare module 'vitest/browser' {
	interface BrowserCommands {
		swipe: (selector: string, pixels: number) => Promise<void>;
		dragDown: (selector: string, pixels: number, holdMs?: number) => Promise<void>;
	}
}
