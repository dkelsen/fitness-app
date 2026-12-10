<!-- Settings: the account and sync state, then what build of the app this is. -->
<script lang="ts">
	import Group from '#lib/components/settings/Group.svelte';
	import Row from '#lib/components/settings/Row.svelte';
	import MessageSheet from '#lib/components/MessageSheet.svelte';
	import { session, signIn, signOut } from '#lib/auth/session.svelte.js';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import { builtOn, version } from '#lib/version.js';
	import SignedIn from './SignedIn.svelte';
	import SignedOut from './SignedOut.svelte';

	async function confirmSignOut() {
		await signOut();
		await closeSheet();
	}
</script>

<main>
	<div class="label">FitAlly</div>
	<h1 class="title">Settings</h1>

	<Group title="Account & sync">
		{#if session.email}
			<SignedIn email={session.email} onsignout={() => void openSheet('signout')} />
		{:else}
			<SignedOut onsignin={() => void signIn()} />
		{/if}
	</Group>

	<Group title="About">
		<Row label="Version" note="BUILT {builtOn}">
			<span class="version">{version}</span>
		</Row>
	</Group>
</main>

{#if openSheetName() === 'signout'}
	<MessageSheet
		title="Sign out?"
		text="Your data stays on this phone. It stops syncing until you sign in again."
	>
		<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
		<button class="btn danger" onclick={() => void confirmSignOut()}>Sign out</button>
	</MessageSheet>
{/if}

<style>
	main {
		padding: 24px 20px 20px;
	}
	.version {
		font: 14px var(--font-num);
	}
</style>
