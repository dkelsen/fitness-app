<script lang="ts">
	import { resolve } from '$app/paths';
	import { fitLines } from '#lib/components/fit-text.js';
	import { openAboveHome } from '#lib/navigation/navigation.js';
	import { pathTo } from './cycle-day-address.js';
	import type { InProgress } from './training.js';

	let { session }: { session: InProgress } = $props();

	const text = $derived(`${session.name} in progress`);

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
	<span class="what">
		<span class="visually-hidden">{text}</span>
		<span class="shown" aria-hidden="true" {@attach fitLines(session.name, ' in progress')}></span>
	</span>
	<span class="go">Resume</span>
</button>

<style>
	button {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		width: 100%;
		min-height: var(--resume-bar-height);
		padding: 4px var(--page-margin);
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
		flex: 1;
		min-width: 0;
		text-align: start;
	}
	.shown {
		display: block;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.go {
		font-weight: 700;
		color: var(--accent);
	}
</style>
