// A whole sync: rounds with the server until the outbox is empty and nothing is left to pull.
import { syncOnce, type SyncDeps } from './sync.js';

/**
 * Runs `syncOnce` until every outbox change has gone up and the server has no more changes.
 * Each round saves its progress, so a sync that stops part way (the connection drops)
 * continues from the last `seq` it saved, not from the start.
 */
export async function syncRounds(
	deps: SyncDeps,
	/** Called after each round with the number of changes pulled so far. */
	onPulled: (count: number) => void
): Promise<void> {
	const sent = new Set<string>();
	let pulled = 0;
	for (;;) {
		const round = await syncOnce(deps, sent);
		// After a restore or a fresh start, the server may not have what earlier rounds sent:
		// send it again.
		if (round.pullFromStart) sent.clear();
		for (const id of round.sent) sent.add(id);
		pulled += round.pulled;
		onPulled(pulled);
		if (!round.more && !round.outboxLeft) return;
	}
}
