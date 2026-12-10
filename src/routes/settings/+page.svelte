<!-- Settings: the account and sync state, then what build of the app this is. -->
<script lang="ts">
	import Group from '#lib/components/settings/Group.svelte';
	import Row from '#lib/components/settings/Row.svelte';
	import { builtOn, version } from '#lib/version.js';
	import SignedOut from './SignedOut.svelte';
</script>

<main>
	<div class="label">FitAlly</div>
	<h1 class="title">Settings</h1>

	<Group title="Account & sync">
		<SignedOut />
	</Group>

	<Group title="About">
		<Row label="Version" note="BUILT {builtOn}">
			<span class="version">{version}</span>
		</Row>
	</Group>
</main>

<style>
	main {
		padding: 24px 20px 20px;
	}
	.version {
		font: 14px var(--font-num);
	}
</style>
