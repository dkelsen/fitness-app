import type { BrowserCommand, BrowserCommandContext } from 'vitest/node';

async function centreOf(context: BrowserCommandContext, selector: string, action: string) {
	const target = context.iframe.locator(selector);
	const box = await target.boundingBox();
	if (!box) throw new Error(`Nothing to ${action} at ${selector}`);
	const frameHeight = await target.evaluate((element) => element.getBoundingClientRect().height);
	const scale = frameHeight > 0 ? box.height / frameHeight : 1;
	return { x: box.x + box.width / 2, y: box.y + box.height / 2, scale };
}

export const dragDown: BrowserCommand<[selector: string, pixels: number, holdMs?: number]> = async (
	context,
	selector,
	pixels,
	holdMs = 0
) => {
	const { x, y, scale } = await centreOf(context, selector, 'drag');
	await context.page.mouse.move(x, y);
	await context.page.mouse.down();
	await context.page.mouse.move(x, y + pixels * scale, { steps: 12 });
	if (holdMs > 0) await new Promise((resolve) => setTimeout(resolve, holdMs));
	await context.page.mouse.up();
};

export const dragBy: BrowserCommand<[selector: string, dx: number, dy: number]> = async (
	context,
	selector,
	dx,
	dy
) => {
	const { x, y, scale } = await centreOf(context, selector, 'drag');
	await context.page.mouse.move(x, y);
	await context.page.mouse.down();
	await context.page.mouse.move(x + dx * scale, y + dy * scale, { steps: 12 });
	await context.page.mouse.up();
};

export const dragAndHold: BrowserCommand<[selector: string, pixels: number]> = async (
	context,
	selector,
	pixels
) => {
	const { x, y, scale } = await centreOf(context, selector, 'drag');
	await context.page.mouse.move(x, y);
	await context.page.mouse.down();
	await context.page.mouse.move(x, y + pixels * scale, { steps: 12 });
};

const heldPerSession = new Map<string, { x: number; y: number; scale: number }>();

export const pressDown: BrowserCommand<[selector: string]> = async (context, selector) => {
	const point = await centreOf(context, selector, 'press');
	heldPerSession.set(context.sessionId, point);
	await context.page.mouse.move(point.x, point.y);
	await context.page.mouse.down();
};

export const moveHeldBy: BrowserCommand<[pixels: number]> = async (context, pixels) => {
	const point = heldPerSession.get(context.sessionId);
	if (!point) throw new Error('moveHeldBy needs a pressDown first');
	point.y += pixels * point.scale;
	await context.page.mouse.move(point.x, point.y);
};

export const pressUp: BrowserCommand<[]> = async (context) => {
	heldPerSession.delete(context.sessionId);
	await context.page.mouse.up();
};

export const swipe: BrowserCommand<[selector: string, pixels: number]> = async (
	context,
	selector,
	pixels
) => {
	const browser = context.page.context().browser()?.browserType().name();
	if (browser !== 'chromium')
		throw new Error(`swipe needs Chromium for CDP touch events, not ${browser}`);
	const { x, y, scale } = await centreOf(context, selector, 'swipe');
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
		dragBy: (selector: string, dx: number, dy: number) => Promise<void>;
		dragAndHold: (selector: string, pixels: number) => Promise<void>;
		pressDown: (selector: string) => Promise<void>;
		pressUp: () => Promise<void>;
		moveHeldBy: (pixels: number) => Promise<void>;
	}
}
