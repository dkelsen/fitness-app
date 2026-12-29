<script lang="ts">
	import '#lib/styles/global.css';
	import Fab from '#lib/components/Fab.svelte';
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import SearchView from '#lib/components/SearchView.svelte';

	let {
		searching = false,
		dialog = false,
		onsearchclose = () => {},
		onrowopen = () => {},
		onlastitem = () => {}
	}: {
		searching?: boolean;
		dialog?: boolean;
		onsearchclose?: () => void;
		onrowopen?: () => void;
		onlastitem?: () => void;
	} = $props();
</script>

<Scaffold title="Stage" inert={searching} fab={searching ? undefined : fab}>
	{@render row()}
</Scaffold>

{#snippet fab()}
	<Fab label="Add Exercise" onclick={() => {}} />
{/snippet}

{#snippet row()}
	<div style="display: flex; align-items: center">
		<a
			href="#row-one"
			style="flex: 1; min-height: 56px"
			onclick={(event) => {
				event.preventDefault();
				onrowopen();
			}}
		>
			Row One
		</a>
		<OverflowMenu
			name="row-menu:one"
			label="More actions for Row One"
			items={[
				{ label: 'Edit', run: () => {} },
				{ label: 'Archive', run: () => {} },
				{ label: 'Delete', run: onlastitem }
			]}
		/>
	</div>
{/snippet}

{#if dialog}
	<FullScreenDialog
		name="exercise-add"
		title="Add Exercise"
		dirty={() => false}
		keep={() => {}}
		onsave={() => {}}
		from={new DOMRect(340, 767, 56, 56)}
	>
		<p>Form</p>
	</FullScreenDialog>
{/if}

{#if searching}
	<SearchView hint="Search Exercises" onclose={onsearchclose}>{@render row()}</SearchView>
{/if}
