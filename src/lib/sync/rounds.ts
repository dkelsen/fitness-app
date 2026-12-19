import { syncOnce, type SyncDeps } from './sync.js';

export async function syncRounds(deps: SyncDeps, onPulled: (count: number) => void): Promise<void> {
	const sent = new Set<string>();
	let pulled = 0;
	for (;;) {
		const round = await syncOnce(deps, sent);
		if (round.pullFromStart) sent.clear();
		for (const id of round.sent) sent.add(id);
		pulled += round.pulled;
		onPulled(pulled);
		if (!round.more && !round.outboxLeft) return;
	}
}
