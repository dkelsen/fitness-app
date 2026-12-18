<!-- Settings: the account and sync state, then what build of the app this is. -->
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
	import { keepDeviceData } from '#lib/device-store.js';
	import { devToolsOn } from '#lib/dev/dev-tools.js';
	import { builtOn, version } from '#lib/version.js';
	import SignedIn from './SignedIn.svelte';
	import SignedOut from './SignedOut.svelte';

	// A refused sign-in comes back as /settings?error=ACCOUNT_NOT_ALLOWED. Drop the marker
	// first, so back from the dialog and a reload land on plain Settings, then explain. The
	// dialog's confirm names what it does (M3: no "OK"): it opens Google's account picker.
	onMount(async () => {
		if (page.url.searchParams.get('error') !== 'ACCOUNT_NOT_ALLOWED') return;
		await goto(resolve('/settings'), { replace: true });
		await openSheet('denied');
	});

	// The browser refused to keep the data: say so, quietly.
	let refused = $state(false);
	onMount(() => {
		void keepDeviceData().then((kept) => (refused = kept === false));
	});

	async function confirmSignOut() {
		await signOut();
		await closeSheet();
	}
</script>

<Scaffold title="Settings">
	<Group title="Account & sync">
		{#if authSession.email}
			<SignedIn email={authSession.email} onsignout={() => void openSheet('signout')} />
		{:else}
			<SignedOut onsignin={() => void signIn()} />
		{/if}
	</Group>

	<Group title="About">
		<Row label="Version" note="BUILT {builtOn}">
			<span class="version">{version}</span>
		</Row>
		{#if refused}
			<Row label="Storage: this browser may clear data" muted />
		{/if}
	</Group>

	{#if devToolsOn}
		<a class="dev" href={resolve('/dev/components')}>Dev: component gallery</a>
		<a class="dev" href={resolve('/dev/sample-data')}>Dev: sample data</a>
	{/if}
</Scaffold>

{#if openSheetName() === 'signout'}
	<BasicDialog
		headline="Sign out?"
		text="Your data stays on this device. It stops syncing until you sign in again."
	>
		<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
		<!-- Not red: signing out keeps the data. Red is for an action that destroys it. -->
		<button class="btn" onclick={() => void confirmSignOut()}>Sign out</button>
	</BasicDialog>
{/if}

{#if openSheetName() === 'denied'}
	<BasicDialog
		headline="Can't sign in with this account"
		text="This Google account isn't allowed. Your data stays on this device."
	>
		<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
		<button class="btn" onclick={() => void signIn()}>Use another account</button>
	</BasicDialog>
{/if}

<style>
	.dev {
		display: inline-flex;
		align-items: center;
		min-height: 48px;
		margin-top: 12px;
		margin-right: 16px;
		font-size: 13px;
		color: var(--muted);
	}
	.version {
		font: 14px var(--font-num);
	}
</style>
