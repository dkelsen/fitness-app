<script lang="ts">
	import EmptyHero from '#lib/components/EmptyHero.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
</script>

<Scaffold title="Home">
	<EmptyHero title="NO PROGRAM YET" />
	<div class="cycle" aria-hidden="true">
		<div class="label">Cycle</div>
		<div class="grid">
			{#each { length: 8 }, i (i)}<span></span>{/each}
		</div>
	</div>
</Scaffold>

<style>
	.cycle {
		margin-top: 36px;
		opacity: 0.45;
	}
	.cycle .label {
		margin-bottom: 8px;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 6px;
	}
	.grid span {
		aspect-ratio: 1.6;
		border-radius: 4px;
		background: var(--surface);
	}
</style>
