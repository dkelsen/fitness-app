<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import Group from '#lib/components/settings/Group.svelte';
	import Row from '#lib/components/settings/Row.svelte';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { authSession, signIn, signOut } from '#lib/auth/auth-session.svelte.js';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import { keepDeviceData, syncStatus } from '#lib/device-store.js';
	import { builtOn, version } from '#lib/version.js';
	import SignedIn from './SignedIn.svelte';
	import SignedOut from './SignedOut.svelte';
	import StorageRow from './StorageRow.svelte';

	onMount(async () => {
		if (page.url.searchParams.get('error') !== 'ACCOUNT_NOT_ALLOWED') return;
		await goto(resolve('/settings'), { replace: true });
		await openSheet('denied');
	});

	let kept = $state<boolean>();
	onMount(() => {
		void keepDeviceData().then((answer) => (kept = answer));
	});

	async function confirmSignOut() {
		await signOut();
		await closeSheet();
	}
</script>

{#snippet storage()}
	<StorageRow {kept} />
{/snippet}

<Scaffold title="Settings" variant="bare">
	<Group title="Account & sync">
		{#if authSession.email}
			<SignedIn email={authSession.email} onsignout={() => void openSheet('signout')}>
				{@render storage()}
			</SignedIn>
		{:else}
			<SignedOut status={$syncStatus} onsignin={() => void signIn()}>
				{@render storage()}
			</SignedOut>
		{/if}
	</Group>

	<Group title="About">
		<Row label="Version" note="Built {builtOn}">
			<span class="version">{version}</span>
		</Row>
	</Group>
</Scaffold>

{#if openSheetName() === 'signout'}
	<BasicDialog
		headline="Sign out?"
		text="Your data stays on this Device. It stops syncing until you sign in again."
	>
		<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
		<button class="btn" onclick={() => void confirmSignOut()}>Sign out</button>
	</BasicDialog>
{/if}

{#if openSheetName() === 'denied'}
	<BasicDialog
		headline="Use another Google account?"
		text="This Google account isn't allowed. Your data stays on this Device."
	>
		<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
		<button class="btn" onclick={() => void signIn()}>Use another account</button>
	</BasicDialog>
{/if}

<style>
	.version {
		font: 14px var(--font-num);
	}
</style>
