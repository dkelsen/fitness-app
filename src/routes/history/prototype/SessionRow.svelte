<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { listKeys } from '#lib/components/list-keys.js';
	import { query } from './address.svelte.js';
	import { weekday, type Session } from './fixtures.js';

	let {
		session,
		lines,
		program,
		archived = false,
		dated = false
	}: {
		session: Session;
		lines: string[];
		program?: string;
		archived?: boolean;
		dated?: boolean;
	} = $props();

	const path = $derived(
		page.params.cycle
			? `/history/${page.params.cycle}/${session.id}?${query()}`
			: `/history/session?${query({ id: session.id })}`
	);
</script>

<div class="session-row" {@attach listKeys('.session-row')}>
	<a class="row state-layer" href={resolve(path as '/history')}>
		{#if dated}
			<span class="date">
				<span>{weekday(session.date)}</span>
				<b>{Number(session.date.slice(8))}</b>
			</span>
		{/if}
		<span class="text">
			<span class="name">{session.name}</span>
			{#if program}
				<span class="support program">
					<span class="cut">{program}</span>
					{#if archived}<span class="kept">&nbsp;· Archived</span>{/if}
				</span>
			{/if}
			{#each lines as line (line)}
				<span class="support">{line}</span>
			{/each}
		</span>
	</a>
</div>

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
	.program {
		display: flex;
		min-width: 0;
	}
	.cut {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.kept {
		flex: none;
	}
</style>
