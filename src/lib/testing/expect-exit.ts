import { expect } from 'vitest';
import { labelOf, motionsStarted, type StartedMotion } from './motion-recorder.js';

export async function expectExit(leaving: (motion: StartedMotion) => boolean, ms: number) {
	await expect
		.poll(() => motionsStarted(leaving).map((motion) => motion.ms), { interval: 10 })
		.toContain(ms);
	const element = motionsStarted(leaving).find((motion) => motion.ms === ms)!.target;
	await expect.poll(() => element.isConnected).toBe(false);
}

export async function expectSheetExit(name: string, ms: number) {
	await expectExit(
		({ target }) => target.matches('[role="dialog"]') && labelOf(target) === name,
		ms
	);
}

export async function expectDialogExit(name: string, ms: number) {
	const isDialog = (element: Element | null) =>
		!!element?.matches('[role="alertdialog"]') && labelOf(element) === name;
	await Promise.all([
		expectExit(({ target }) => isDialog(target), ms),
		expectExit(({ nextWhenStarted }) => isDialog(nextWhenStarted), ms)
	]);
}
