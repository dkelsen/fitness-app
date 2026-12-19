<script lang="ts">
	import type { Snippet } from 'svelte';
	import GoogleG from '#lib/components/GoogleG.svelte';
	import Pill from '#lib/components/settings/Pill.svelte';
	import Row from '#lib/components/settings/Row.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { syncStatus } from '#lib/device-store.js';
	import { SIGN_IN_LINE, showsDot, waitingLine } from '#lib/sync/status.js';

	let { onsignin, children }: { onsignin?: () => void; children?: Snippet } = $props();
</script>

<Row label="Not signed in" note="Your data stays on this device">
	<Pill text="LOCAL" />
</Row>
{#if $syncStatus.waiting > 0}
	<Row
		label={waitingLine($syncStatus.waiting)}
		note={SIGN_IN_LINE}
		dot={showsDot($syncStatus, false)}
	/>
{/if}
{@render children?.()}
<WideButton variant="primary" onclick={onsignin}>
	<GoogleG />Sign in with Google to sync
</WideButton>
