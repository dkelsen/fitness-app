// A whole sync: rounds with the server until the outbox is empty and nothing is left to pull.
import { syncOnce, type SyncDeps } from './sync.js';

/**
 * Runs `syncOnce` until every outbox change has gone up and the server has no more changes.
 * Each round saves its progress, so a sync that stops part way (the connection drops)
 * continues from the last `seq` it saved, not from the start.
 */
export async function syncRounds(deps: SyncDeps): Promise<void> {
	const sent = new Set<string>();
	for (;;) {
		const round = await syncOnce(deps, sent);
		for (const id of round.sent) sent.add(id);
		if (!round.more && !round.outboxLeft) return;
	}
}
