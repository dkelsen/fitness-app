import { formatClock } from '../sync/clock.js';
import type { SyncRequest, SyncResponse } from '../sync/protocol.js';
import { newId } from '../sync/uuid.js';

export const CHANGE_LOG_ID = '0193b3a0-0000-7000-8000-0000000010a0';

export function fakeServer() {
	const requests: SyncRequest[] = [];
	let seq = 0;
	let running = 0;
	let held: Promise<void> | undefined;
	let release = () => {};
	const server = {
		requests,
		mostAtOnce: 0,
		status: 200,
		down: false,
		garbled: false,
		hold() {
			held = new Promise((resolve) => (release = resolve));
		},
		release() {
			held = undefined;
			release();
		},
		async fetch(_url: string, init?: RequestInit): Promise<Response> {
			if (server.down) throw new TypeError('fetch failed');
			const request = JSON.parse(init?.body as string) as SyncRequest;
			requests.push(request);
			running++;
			server.mostAtOnce = Math.max(server.mostAtOnce, running);
			try {
				await held;
				if (server.status !== 200) return new Response(null, { status: server.status });
				if (server.garbled) return new Response('<html>not the sync answer</html>');
				const changes = request.changes.map((change) => ({ ...change, seq: ++seq }));
				const answer: SyncResponse = {
					changes,
					nextSeq: seq,
					more: false,
					restoreNumber: 0,
					changeLogId: CHANGE_LOG_ID,
					freshStart: false
				};
				return Response.json(answer);
			} finally {
				running--;
			}
		}
	};
	return server;
}

export function fakePage() {
	const window = new EventTarget();
	const visibility: { visibilityState: DocumentVisibilityState } = { visibilityState: 'visible' };
	const document = Object.assign(new EventTarget(), visibility);
	return {
		window,
		document,
		show(state: DocumentVisibilityState) {
			document.visibilityState = state;
			document.dispatchEvent(new Event('visibilitychange'));
		},
		goOnline() {
			window.dispatchEvent(new Event('online'));
		}
	};
}

export type FakeServer = ReturnType<typeof fakeServer>;

export function pagingServer(pages: number, perPage: number) {
	const other = newId();
	let gate: { page: number; open: Promise<void>; arrived: () => void } | undefined;
	const server = {
		hold(page: number) {
			let release = () => {};
			let arrived = () => {};
			const open = new Promise<void>((resolve) => (release = resolve));
			const reached = new Promise<void>((resolve) => (arrived = resolve));
			gate = { page, open, arrived };
			return { reached, release };
		},
		async fetch(_url: string, init?: RequestInit): Promise<Response> {
			const { since } = JSON.parse(init?.body as string) as SyncRequest;
			const page = since / perPage;
			if (gate?.page === page) {
				gate.arrived();
				await gate.open;
			}
			const changes = Array.from({ length: page < pages ? perPage : 0 }, (_, i) => ({
				changeId: newId(),
				deviceId: other,
				recordType: 'exercise',
				recordId: newId(),
				field: 'name',
				value: `change ${since + i + 1}`,
				clock: formatClock(since + i + 1, 0, other),
				seq: since + i + 1
			}));
			const nextSeq = since + changes.length;
			const answer: SyncResponse = {
				changes,
				nextSeq,
				more: nextSeq < pages * perPage,
				restoreNumber: 0,
				changeLogId: CHANGE_LOG_ID,
				freshStart: false
			};
			return Response.json(answer);
		}
	};
	return server;
}
