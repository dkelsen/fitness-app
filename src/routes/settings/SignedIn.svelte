<!-- The "Account & sync" rows while an account is signed in on this device. -->
<script lang="ts">
	import Pill from '#lib/components/settings/Pill.svelte';
	import Row from '#lib/components/settings/Row.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { syncStatus } from '#lib/device-store.js';
	import { alertLine, showsDot, syncedLine, syncedNote, waitingLine } from '#lib/sync/status.js';

	let { email, onsignout }: { email: string; onsignout: () => void } = $props();

	// "Last synced 5 min ago" moves on by itself.
	let now = $state(Date.now());
	$effect(() => {
		const tick = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(tick);
	});

	const alert = $derived(alertLine($syncStatus, true));
</script>

<Row label={email} note="SIGNED IN WITH GOOGLE">
	<Pill text="ON" on />
</Row>
<Row label={syncedLine($syncStatus, now)} note={syncedNote($syncStatus)} />
<Row label={waitingLine($syncStatus.waiting)} />
{#if alert}
	<Row label={alert} note="YOUR CHANGES WAIT ON THIS DEVICE" dot={showsDot($syncStatus, true)} />
{/if}
<WideButton variant="outlined" onclick={onsignout}>Sign out</WideButton>
