<script lang="ts">
	import type { Snippet } from 'svelte';
	import GoogleG from '#lib/components/GoogleG.svelte';
	import Pill from '#lib/components/settings/Pill.svelte';
	import Row from '#lib/components/settings/Row.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import type { SyncStatus } from '#lib/sync/auto-sync.js';
	import { SIGN_IN_LINE, showsDot, waitingLine } from '#lib/sync/status.js';

	let {
		status,
		onsignin,
		children
	}: { status: SyncStatus; onsignin?: () => void; children?: Snippet } = $props();
</script>

<Row label="Not signed in" note="Your data stays on this device">
	<Pill text="LOCAL" />
</Row>
{#if status.waiting > 0}
	<Row label={waitingLine(status.waiting)} note={SIGN_IN_LINE} dot={showsDot(status, false)} />
{/if}
{@render children?.()}
<WideButton variant="primary" onclick={onsignin}>
	<GoogleG />Sign in with Google to sync
</WideButton>
