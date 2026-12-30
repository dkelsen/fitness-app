<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { FORWARD_ICON } from '#lib/components/icons.js';
	import { resolve } from '$app/paths';
	import { query } from './address.svelte.js';
	import SessionRow from './SessionRow.svelte';
	import { longDate, plural, shortDate, summaryOf, type Cycle, type Session } from './fixtures.js';

	let { sessions, cycles }: { sessions: Session[]; cycles: Cycle[] } = $props();

	const free = $derived(sessions.filter((session) => !session.cycleId));

	function factsOf(cycle: Cycle) {
		const own = sessions.filter((session) => session.cycleId === cycle.id);
		const done = new Set(own.map(({ week, day }) => `${week}-${day}`)).size;
		const last = cycle.end ?? undefined;
		return {
			dates: `${shortDate(cycle.start)} – ${last ? shortDate(last) : 'now'}`,
			done,
			total: cycle.weeks * cycle.rotation.length,
			count: own.length
		};
	}
</script>

<ul class="cycles" aria-label="Cycles">
	{#each cycles as cycle (cycle.id)}
		{@const facts = factsOf(cycle)}
		<li>
			<a class="card state-layer" href={resolve(`/history/cycle?${query({ cycle: cycle.id })}`)}>
				<span class="text">
					<span class="label" class:running={cycle.status === 'Running'}>{cycle.status}</span>
					<span class="name">{cycle.program}</span>
					{#if cycle.archived}<span class="support">Archived</span>{/if}
					<span class="support">{facts.dates}</span>
					<span class="bar" aria-hidden="true">
						<span style:width="{(facts.done / facts.total) * 100}%"></span>
					</span>
					<span class="support">
						{facts.done} of {facts.total} Cycle Days done · {plural(facts.count, 'Lifting Session')}
					</span>
				</span>
				<Icon icon={FORWARD_ICON} />
			</a>
		</li>
	{/each}
</ul>

{#if free.length}
	<h2 class="label sec">Free Lifting Sessions</h2>
	<ul class="free">
		{#each free as session (session.id)}
			<li><SessionRow {session} lines={[longDate(session.date), summaryOf(session)]} /></li>
		{/each}
	</ul>
{/if}

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.cycles {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.card {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 16px;
		border-radius: var(--radius);
		background-color: var(--surface);
		text-decoration: none;
	}
	.card:active {
		background-image: linear-gradient(var(--state-pressed), var(--state-pressed));
	}
	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.running {
		color: var(--accent);
	}
	.name {
		font-size: 20px;
		font-weight: 700;
		line-height: 1.15;
	}
	.support {
		font-size: 14px;
		color: var(--muted);
	}
	.bar {
		height: 4px;
		margin-top: 8px;
		background: var(--line);
	}
	.bar span {
		display: block;
		height: 100%;
		background: var(--muted);
	}
	.free {
		margin: 8px calc(-1 * var(--page-margin)) 0;
	}
	.free li + li {
		border-top: 1px solid var(--line);
	}
</style>
