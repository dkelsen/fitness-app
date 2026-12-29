<script lang="ts">
	import { resolve } from '$app/paths';
	import { openAboveHome } from '#lib/navigation/navigation.js';
	import { pathTo } from './cycle-day-address.js';
	import type { InProgress } from './training.js';

	let { session }: { session: InProgress } = $props();

	let opening = false;

	async function resume() {
		if (opening) return;
		opening = true;
		try {
			await openAboveHome(resolve(pathTo('/logging', session)));
		} finally {
			opening = false;
		}
	}
</script>

<button onclick={() => void resume()}>
	<span class="what"><span class="name">{session.name}</span> in progress</span>
	<span class="go">Resume</span>
</button>

<style>
	button {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		width: 100%;
		height: var(--resume-bar-height);
		padding: 0 var(--page-margin);
		border-top: 1px solid var(--line);
		background-color: var(--surface);
		font-size: 14px;
	}
	button:active {
		background-image: linear-gradient(var(--state-pressed), var(--state-pressed));
	}
	button:focus-visible {
		outline-offset: -2px;
	}
	.what {
		display: flex;
		min-width: 0;
		white-space: pre;
	}
	.name {
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.go {
		font-weight: 700;
		color: var(--accent);
	}
</style>
