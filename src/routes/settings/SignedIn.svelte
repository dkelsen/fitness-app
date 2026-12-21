<script lang="ts">
	import type { Snippet } from 'svelte';
	import Pill from '#lib/components/settings/Pill.svelte';
	import Row from '#lib/components/settings/Row.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { syncStatus } from '#lib/device-store.js';
	import { alertLine, showsDot, syncedLine, syncedNote, waitingLine } from '#lib/sync/status.js';

	let { email, onsignout, children }: { email: string; onsignout: () => void; children?: Snippet } =
		$props();

	let now = $state(Date.now());
	$effect(() => {
		const tick = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(tick);
	});

	const alert = $derived(alertLine($syncStatus, true));
</script>

<Row label={email} note="Signed in with Google">
	<Pill text="ON" on />
</Row>
<Row label={syncedLine($syncStatus, now)} note={syncedNote($syncStatus)} />
<Row label={waitingLine($syncStatus.waiting)} />
{#if alert}
	<Row label={alert} note="Your changes wait on this Device" dot={showsDot($syncStatus, true)} />
{/if}
{@render children?.()}
<WideButton variant="outlined" onclick={onsignout}>Sign out</WideButton>
