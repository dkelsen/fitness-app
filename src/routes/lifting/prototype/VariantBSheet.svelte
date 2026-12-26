<script lang="ts">
	import Sheet from '#lib/components/Sheet.svelte';
	import { exerciseOf, keyOf, type Group } from './state.svelte.js';

	let {
		groups,
		current,
		onpick
	}: { groups: Group[]; current: string; onpick: (id: string) => void } = $props();

	const done = (group: Group) =>
		group.sets.filter((ref) => ref.slot.logged[ref.index] !== undefined).length;
</script>

<Sheet label="Exercises">
	<ul>
		{#each groups as group (group.id)}
			<li>
				<button
					class="state-layer"
					aria-current={group.id === current ? 'step' : undefined}
					onclick={() => onpick(group.id)}
				>
					<span class="names">
						{#each group.slots as slot, at (keyOf(slot, 0))}
							<span>
								{group.slots.length > 1 ? `${'AB'[at]} ` : ''}{exerciseOf(slot.rx.exerciseId).name}
							</span>
						{/each}
					</span>
					<span class="count">{done(group)}/{group.sets.length}</span>
				</button>
			</li>
		{/each}
	</ul>
</Sheet>

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	button {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		min-height: 56px;
		padding: 8px 4px;
		text-align: left;
	}
	.names {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		overflow-wrap: anywhere;
	}
	[aria-current] .names {
		font-weight: 700;
	}
	.count {
		font: 600 14px var(--font-num);
		color: var(--muted);
	}
	[aria-current] .count {
		color: var(--accent);
	}
</style>
