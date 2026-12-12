<!-- The "Account & sync" rows while an account is signed in on this device. -->
<script lang="ts">
	import Pill from '#lib/components/settings/Pill.svelte';
	import Row from '#lib/components/settings/Row.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';

	let { email, onsignout }: { email: string; onsignout: () => void } = $props();
</script>

<Row label={email} note="SIGNED IN WITH GOOGLE">
	<Pill text="ON" on />
</Row>
<!-- A placeholder until sync exists (Slice 1b). -->
<Row label="Sync status" muted>
	<span class="none">—</span>
</Row>
<WideButton variant="danger" onclick={onsignout}>Sign out</WideButton>

<style>
	.none {
		color: var(--dim);
	}
</style>
