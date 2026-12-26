<script lang="ts">
	import { resolve } from '$app/paths';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { app } from '../lifting/prototype/state.svelte.js';
</script>

<Scaffold title="Programs">
	<ul>
		{#each app.programs as program (program.id)}
			<li>
				<a class="state-layer" href={resolve('/programs/prototype-[id]', { id: program.id })}>
					{program.name}
					<span>{program.days.length} Workout Days · {program.perWeek} per week</span>
				</a>
			</li>
		{/each}
	</ul>
</Scaffold>

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	a {
		display: block;
		padding: 14px 0;
		font-size: 17px;
		font-weight: 500;
		text-decoration: none;
	}
	span {
		display: block;
		font-size: 14px;
		color: var(--muted);
	}
</style>
