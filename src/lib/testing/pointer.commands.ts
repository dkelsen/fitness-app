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

export const dragBy: BrowserCommand<
	[selector: string, dx: number, dy: number, steps?: number]
> = async (context, selector, dx, dy, steps = 12) => {
	const { x, y, scale } = await centreOf(context, selector, 'drag');
	await context.page.mouse.move(x, y);
	await context.page.mouse.down();
	await context.page.mouse.move(x + dx * scale, y + dy * scale, { steps });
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

const moveMouseOffThePage = (context: BrowserCommandContext) => context.page.mouse.move(-1, -1);

async function openTouchSession(context: BrowserCommandContext, action: string) {
	const browser = context.page.context().browser()?.browserType().name();
	if (browser !== 'chromium')
		throw new Error(`${action} needs Chromium for CDP touch events, not ${browser}`);
	await moveMouseOffThePage(context);
	return context.page.context().newCDPSession(context.page);
}

export const swipe: BrowserCommand<[selector: string, pixels: number]> = async (
	context,
	selector,
	pixels
) => {
	const cdp = await openTouchSession(context, 'swipe');
	const { x, y, scale } = await centreOf(context, selector, 'swipe');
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

async function frameOrigin(context: BrowserCommandContext) {
	const root = context.iframe.locator(':root');
	const box = await root.boundingBox();
	if (!box) throw new Error('The test frame has no box');
	const frameWidth = await root.evaluate((element) => element.getBoundingClientRect().width);
	return { x: box.x, y: box.y, scale: frameWidth > 0 ? box.width / frameWidth : 1 };
}

async function touchFor(context: BrowserCommandContext, x: number, y: number, holdMs: number) {
	const cdp = await openTouchSession(context, 'tap');
	await cdp.send('Input.dispatchTouchEvent', {
		type: 'touchStart',
		touchPoints: [{ x, y, id: 1 }]
	});
	if (holdMs > 0) await new Promise((resolve) => setTimeout(resolve, holdMs));
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	await cdp.detach();
}

export const tapAt: BrowserCommand<[x: number, y: number, holdMs?: number]> = async (
	context,
	x,
	y,
	holdMs = 0
) => {
	const origin = await frameOrigin(context);
	await touchFor(context, origin.x + x * origin.scale, origin.y + y * origin.scale, holdMs);
};

export const tap: BrowserCommand<[selector: string, holdMs?: number]> = async (
	context,
	selector,
	holdMs = 0
) => {
	const { x, y } = await centreOf(context, selector, 'tap');
	await touchFor(context, x, y, holdMs);
};

export const doubleTap: BrowserCommand<[selector: string, apartMs: number]> = async (
	context,
	selector,
	apartMs
) => {
	const cdp = await openTouchSession(context, 'doubleTap');
	const { x, y } = await centreOf(context, selector, 'tap');
	const touch = async () => {
		await cdp.send('Input.dispatchTouchEvent', {
			type: 'touchStart',
			touchPoints: [{ x, y, id: 1 }]
		});
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	};
	const apart = new Promise((resolve) => setTimeout(resolve, apartMs));
	await touch();
	await apart;
	await touch();
	await cdp.detach();
};

const touchesPerSession = new Map<
	string,
	{ cdp: Awaited<ReturnType<typeof openTouchSession>>; x: number; y: number; scale: number }
>();

export const touchDown: BrowserCommand<[selector: string]> = async (context, selector) => {
	const cdp = await openTouchSession(context, 'touchDown');
	const point = await centreOf(context, selector, 'touch');
	touchesPerSession.set(context.sessionId, { cdp, ...point });
	await cdp.send('Input.dispatchTouchEvent', {
		type: 'touchStart',
		touchPoints: [{ x: point.x, y: point.y, id: 1 }]
	});
};

export const touchMoveBy: BrowserCommand<[dx: number, dy: number]> = async (context, dx, dy) => {
	const touch = touchesPerSession.get(context.sessionId);
	if (!touch) throw new Error('touchMoveBy needs a touchDown first');
	const [fromX, fromY] = [touch.x, touch.y];
	for (let step = 1; step <= 8; step++) {
		touch.x = fromX + (dx * touch.scale * step) / 8;
		touch.y = fromY + (dy * touch.scale * step) / 8;
		await touch.cdp.send('Input.dispatchTouchEvent', {
			type: 'touchMove',
			touchPoints: [{ x: touch.x, y: touch.y, id: 1 }]
		});
		await new Promise((resolve) => setTimeout(resolve, 16));
	}
};

export const touchUp: BrowserCommand<[]> = async (context) => {
	const touch = touchesPerSession.get(context.sessionId);
	if (!touch) throw new Error('touchUp needs a touchDown first');
	touchesPerSession.delete(context.sessionId);
	await touch.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	await touch.cdp.detach();
};

export const mouseMoveTo: BrowserCommand<[x: number, y: number]> = async (context, x, y) => {
	const origin = await frameOrigin(context);
	await context.page.mouse.move(origin.x + x * origin.scale, origin.y + y * origin.scale);
};

export const touchCancel: BrowserCommand<[]> = async (context) => {
	const touch = touchesPerSession.get(context.sessionId);
	if (!touch) throw new Error('touchCancel needs a touchDown first');
	touchesPerSession.delete(context.sessionId);
	await touch.cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
	await touch.cdp.detach();
};
