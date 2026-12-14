<!-- The "Account & sync" rows while no one is signed in on this device. -->
<script lang="ts">
	import GoogleG from '#lib/components/GoogleG.svelte';
	import Pill from '#lib/components/settings/Pill.svelte';
	import Row from '#lib/components/settings/Row.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { syncStatus } from '#lib/device-store.js';
	import { waitingLine } from '#lib/sync/status.js';

	let { onsignin }: { onsignin?: () => void } = $props();
</script>

<Row label="Not signed in" note="YOUR DATA STAYS ON THIS DEVICE">
	<Pill text="LOCAL" />
</Row>
<Row label="Sign in to sync" note={waitingLine($syncStatus.waiting).toUpperCase()} />
<WideButton variant="primary" onclick={onsignin}>
	<GoogleG />Sign in with Google to sync
</WideButton>
