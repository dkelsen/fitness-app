import { UUID_TEXT } from './uuid.js';

const WALL_DIGITS = 15;
const COUNTER_DIGITS = 4;
const MAX_COUNTER = 0xffff;

export const CLOCK_PATTERN = new RegExp(
	`^\\d{${WALL_DIGITS}}:[0-9a-f]{${COUNTER_DIGITS}}:${UUID_TEXT}$`
);

export function formatClock(wall: number, counter: number, deviceId: string): string {
	const w = String(wall).padStart(WALL_DIGITS, '0');
	const c = counter.toString(16).padStart(COUNTER_DIGITS, '0');
	return `${w}:${c}:${deviceId}`;
}

export function nextClock(seen: string | undefined, now: number, deviceId: string): string {
	if (seen === undefined) return formatClock(now, 0, deviceId);
	const [wallText, counterText] = seen.split(':');
	const wall = Number(wallText);
	if (now > wall) return formatClock(now, 0, deviceId);
	const counter = parseInt(counterText, 16) + 1;
	if (counter > MAX_COUNTER) return formatClock(wall + 1, 0, deviceId);
	return formatClock(wall, counter, deviceId);
}

export function isClockOf(clock: string, deviceId: string): boolean {
	return clock.endsWith(`:${deviceId}`);
}

export function laterClock(a: string | undefined, b: string): string {
	return a !== undefined && a > b ? a : b;
}
