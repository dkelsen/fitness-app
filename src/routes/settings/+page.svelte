<!-- Settings: the account and sync state, then what build of the app this is. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Group from '#lib/components/settings/Group.svelte';
	import Row from '#lib/components/settings/Row.svelte';
	import MessageSheet from '#lib/components/MessageSheet.svelte';
	import { session, signIn, signOut } from '#lib/auth/session.svelte.js';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import { builtOn, version } from '#lib/version.js';
	import SignedIn from './SignedIn.svelte';
	import SignedOut from './SignedOut.svelte';

	// A refused sign-in comes back as /settings?error=ACCOUNT_NOT_ALLOWED. Drop the marker
	// first, so back from the sheet and a reload land on plain Settings, then explain.
	onMount(async () => {
		if (page.url.searchParams.get('error') !== 'ACCOUNT_NOT_ALLOWED') return;
		await goto(resolve('/settings'), { replace: true });
		await openSheet('denied');
	});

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

{#if openSheetName() === 'denied'}
	<MessageSheet
		title="This account can't sync here"
		text="This deployment belongs to one Google account. Your data on this phone is unaffected."
	>
		<button class="btn" onclick={() => void closeSheet()}>OK</button>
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
