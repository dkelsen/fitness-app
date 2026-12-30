<script lang="ts">
	import { resolve } from '$app/paths';
	import { query } from './address.svelte.js';
	import { weekday, type Session } from './fixtures.js';

	let {
		session,
		lines,
		dated = false
	}: { session: Session; lines: string[]; dated?: boolean } = $props();
</script>

<a class="row state-layer" href={resolve(`/history/cycle/session?${query({ id: session.id })}`)}>
	{#if dated}
		<span class="date">
			<span>{weekday(session.date)}</span>
			<b>{Number(session.date.slice(8))}</b>
		</span>
	{/if}
	<span class="text">
		<span class="name">{session.name}</span>
		{#each lines as line (line)}
			<span class="support">{line}</span>
		{/each}
	</span>
</a>

<style>
	.row {
		display: flex;
		align-items: center;
		gap: 16px;
		min-height: 72px;
		padding: 12px var(--page-margin);
		text-decoration: none;
	}
	.date {
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: center;
		width: 36px;
		font: 12px var(--font-num);
		color: var(--muted);
	}
	b {
		font-size: 20px;
		color: var(--ink);
	}
	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.name {
		font-size: 17px;
		font-weight: 500;
		line-height: 1.35;
	}
	.support {
		font-size: 14px;
		color: var(--muted);
	}
</style>
