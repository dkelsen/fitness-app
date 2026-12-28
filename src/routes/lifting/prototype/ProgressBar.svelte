<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { goToPage } from '#lib/navigation/navigation.js';
	import { inProgress } from './state.svelte.js';

	const session = $derived(inProgress());

	let going = false;

	async function resume() {
		if (going) return;
		going = true;
		try {
			await goToPage('home');
			await goto(resolve('/lifting'));
		} finally {
			going = false;
		}
	}
</script>

{#if session}
	<button class="state-layer" onclick={() => void resume()}>
		<span>{session.name} in progress</span><span class="go">Resume</span>
	</button>
{/if}

<style>
	button {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 48px;
		padding: 0 var(--page-margin);
		background: var(--surface);
		border-top: 1px solid var(--line);
		font-size: 14px;
	}
	.go {
		color: var(--accent);
		font-weight: 700;
	}
</style>
