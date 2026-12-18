<!--
	Dev-only sample data (dev builds only): adds Exercises so the Exercises screens that need
	data show, Added by you and Archived, and removes them again. See #lib/dev/sample-data.ts.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { deviceExercises } from '#lib/device-store.js';
	import {
		DEV_SAMPLE_ADDED,
		DEV_SAMPLE_ARCHIVED,
		addDevSampleData,
		removeDevSampleData
	} from '#lib/dev/sample-data.js';

	let busy = $state(false);
	let status = $state('');

	async function run(add: boolean) {
		busy = true;
		const library = await deviceExercises();
		if (add) await addDevSampleData(library, localStorage);
		else await removeDevSampleData(library, localStorage);
		status = add ? 'Sample data added.' : 'Sample data removed.';
		busy = false;
	}
</script>

<Scaffold title="Sample data" subtitle="Dev only" back>
	<p class="rule">
		Dev only. When the app runs with vite dev, it adds this sample data by itself once per browser.
		After "Remove sample data" it stays off. "Add sample data" adds {DEV_SAMPLE_ADDED.map(
			(d) => d.name
		).join(', ')}. Then it marks
		{DEV_SAMPLE_ARCHIVED.join(', ')} as used and archives them. Exercises then shows Added by you (3)
		and Archived (3). Running it again adds nothing. "Remove sample data" restores and deletes what it
		added, and clears its used marks.
	</p>
	<div class="buttons">
		<button class="ctl" disabled={busy} onclick={() => void run(true)}>Add sample data</button>
		<button class="ctl" disabled={busy} onclick={() => void run(false)}>Remove sample data</button>
	</div>
	<p class="rule" aria-live="polite">{status}</p>
	<div class="buttons">
		<a class="ctl" href={resolve('/exercises')}>Exercises</a>
		<a class="ctl" href={resolve('/exercises/added')}>Added by you</a>
		<a class="ctl" href={resolve('/exercises/archived')}>Archived</a>
	</div>
</Scaffold>

<style>
	.rule {
		margin: 6px 0 12px;
		font-size: 14px;
		color: var(--muted);
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.ctl {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 48px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 10px 14px;
		font-size: 14px;
		font-weight: 500;
		color: var(--ink);
		text-decoration: none;
	}
	.ctl:disabled {
		color: var(--dim);
	}
</style>
