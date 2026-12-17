<!-- Home. With no Program yet it says so and shows an empty, faded Cycle grid. -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import Scaffold from '#lib/components/Scaffold.svelte';
</script>

<Scaffold title="Home" subtitle="FitAlly">
	<p class="hero">NO PROGRAM YET</p>
	<p class="lead">
		Build one in <a href={resolve('/programs')}>Programs</a>, then start a Cycle. Your next Workout
		Day shows here.
	</p>
	<div class="cycle" aria-hidden="true">
		<div class="label">Cycle</div>
		<div class="grid">
			{#each { length: 8 }, i (i)}<span></span>{/each}
		</div>
	</div>
</Scaffold>

<style>
	.hero {
		font-size: 56px;
		font-weight: 700;
		line-height: 0.95;
		letter-spacing: -0.03em;
		margin: 8px 0 12px;
	}
	.lead {
		color: var(--muted);
		margin: 0;
	}
	a {
		color: var(--accent);
		text-decoration: none;
	}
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
