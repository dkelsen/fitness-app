// The hybrid logical clock (HLC) of a change: wall time in ms, a counter, and the device id.
//
// It is written as a fixed-width string, `<wall ms, 15 digits>:<counter, 4 hex digits>:<device id>`,
// so comparing two clocks as strings gives their order. Two changes made in the same ms on
// one Device differ by the counter; on two Devices, the device id breaks the tie.
import { UUID_TEXT } from './uuid.js';

const WALL_DIGITS = 15;
const COUNTER_DIGITS = 4;
const MAX_COUNTER = 0xffff;

/** A well-formed clock. The server checks changes against it, so both sides agree. */
export const CLOCK_PATTERN = new RegExp(
	`^\\d{${WALL_DIGITS}}:[0-9a-f]{${COUNTER_DIGITS}}:${UUID_TEXT}$`
);

export function formatClock(wall: number, counter: number, deviceId: string): string {
	const w = String(wall).padStart(WALL_DIGITS, '0');
	const c = counter.toString(16).padStart(COUNTER_DIGITS, '0');
	return `${w}:${c}:${deviceId}`;
}

/**
 * The clock of a new change on this Device. `seen` is the largest clock the Device has
 * seen or made (undefined on a new Device). The new clock is later than `seen`, so a
 * Device whose own clock is behind still makes changes that win over the ones it saw.
 */
export function nextClock(seen: string | undefined, now: number, deviceId: string): string {
	if (seen === undefined) return formatClock(now, 0, deviceId);
	const [wallText, counterText] = seen.split(':');
	const wall = Number(wallText);
	if (now > wall) return formatClock(now, 0, deviceId);
	const counter = parseInt(counterText, 16) + 1;
	// The counter is full: move one ms ahead instead, which keeps the order.
	if (counter > MAX_COUNTER) return formatClock(wall + 1, 0, deviceId);
	return formatClock(wall, counter, deviceId);
}

/** Whether `clock` names `deviceId` as its Device: a change's clock must name its own. */
export function isClockOf(clock: string, deviceId: string): boolean {
	return clock.endsWith(`:${deviceId}`);
}

/** The later of two clocks. */
export function laterClock(a: string | undefined, b: string): string {
	return a !== undefined && a > b ? a : b;
}
