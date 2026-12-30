<script lang="ts">
	import SessionRow from './SessionRow.svelte';
	import { cycleById, monthName, placeOf, plural, summaryOf, type Session } from './fixtures.js';

	let { sessions }: { sessions: Session[] } = $props();

	const WEEK = 7 * 24 * 60 * 60 * 1000;

	const months = $derived.by(() => {
		const found: { key: string; sessions: Session[] }[] = [];
		for (const session of sessions) {
			const key = session.date.slice(0, 7);
			if (found.at(-1)?.key !== key) found.push({ key, sessions: [] });
			found.at(-1)!.sessions.push(session);
		}
		return found;
	});

	function gapAfter(session: Session): number {
		const older = sessions[sessions.indexOf(session) + 1];
		if (!older) return 0;
		const weeks = Math.floor((Date.parse(session.date) - Date.parse(older.date)) / WEEK);
		return weeks >= 2 ? weeks : 0;
	}

	const linesOf = (session: Session) => {
		const cycle = cycleById(session.cycleId);
		return [
			cycle ? `${cycle.program}${cycle.archived ? ' (Archived)' : ''}` : undefined,
			placeOf(session) + (session.redone ? ' · Redone later' : ''),
			summaryOf(session)
		].filter((line) => line !== undefined);
	};
</script>

<p class="lead">{plural(sessions.length, 'Lifting Session')}</p>
{#each months as month (month.key)}
	<section>
		<h2>
			<span>{monthName(`${month.key}-01`)}</span>
			<span class="count">{month.sessions.length}</span>
		</h2>
		<ul>
			{#each month.sessions as session (session.id)}
				<li>
					<SessionRow {session} lines={linesOf(session)} dated />
					{#if gapAfter(session)}
						<p class="gap">No Lifting Sessions for {gapAfter(session)} weeks</p>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/each}

<style>
	.lead {
		margin: 0 0 8px;
	}
	section {
		margin: 0 calc(-1 * var(--page-margin));
	}
	h2 {
		position: sticky;
		top: var(--safe-top);
		z-index: 1;
		display: flex;
		justify-content: space-between;
		margin: 0;
		padding: 16px var(--page-margin) 8px;
		background: var(--bg);
		font: 12px var(--font-num);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--accent);
	}
	.count {
		color: var(--muted);
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	.gap {
		margin: 0;
		padding: 20px var(--page-margin);
		border-top: 1px dashed var(--line);
		text-align: center;
		font-size: 14px;
		color: var(--muted);
	}
</style>
