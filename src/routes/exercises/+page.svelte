<!--
	PROTOTYPE (issue #10), throwaway: three variants of the Exercise library, switched with
	?variant=A|B|C|D (D, round 2, is the default). Data is in-memory sample data (prototype/data.svelte.ts); a reload resets it.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import Sheet from '#lib/components/Sheet.svelte';
	import PrototypeSwitcher from '#lib/components/PrototypeSwitcher.svelte';
	import VariantA from './prototype/VariantA.svelte';
	import VariantB from './prototype/VariantB.svelte';
	import VariantC from './prototype/VariantC.svelte';
	import VariantD from './prototype/VariantD.svelte';
	import ExerciseForm from './prototype/ExerciseForm.svelte';
	import ExerciseDetail from './prototype/ExerciseDetail.svelte';
	import { find, lib, proto, type Exercise } from './prototype/data.svelte.js';

	const variants = [
		{ key: 'A', name: 'Search + chips' },
		{ key: 'B', name: 'Muscle Groups first' },
		{ key: 'C', name: 'One field at the thumb' },
		{ key: 'D', name: 'C + Muscle Groups' },
		{ key: 'E', name: 'D without Muscle names' }
	];
	const variant = $derived(page.url.searchParams.get('variant') ?? proto.variant);
	$effect(() => {
		proto.variant = variant;
	});

	const selected = $derived(find(lib.selected));

	async function open(e: Exercise) {
		await closeSheet();
		if (variant === 'B') {
			lib.selected = e.id;
			await openSheet('proto-view');
		} else {
			await goto(resolve('/exercises/[id]', { id: e.id }));
		}
	}
	async function added(e: Exercise) {
		await closeSheet();
		// The new Exercise's page confirms it exists, and is where its Muscles get added.
		if (variant !== 'B') await goto(resolve('/exercises/[id]', { id: e.id }));
	}
	async function edit() {
		await closeSheet();
		await openSheet('proto-edit');
	}
</script>

{#if variant === 'A'}<VariantA />{:else if variant === 'B'}<VariantB
	/>{:else if variant === 'C'}<VariantC />{:else}<VariantD names={variant !== 'E'} />{/if}

{#if openSheetName() === 'proto-add'}
	<ExerciseForm draftName={lib.draftName} onsaved={added} onopen={open} />
{/if}
{#if openSheetName() === 'proto-view' && selected}
	<Sheet label={selected.name}>
		<div class="viewsheet">
			<ExerciseDetail exercise={selected} onedit={edit} ondeleted={() => closeSheet()} />
		</div>
	</Sheet>
{/if}
{#if openSheetName() === 'proto-edit' && selected}
	<ExerciseForm exercise={selected} onsaved={() => closeSheet()} onopen={open} />
{/if}

<PrototypeSwitcher {variants} current={variant} />

<style>
	.viewsheet {
		max-height: 80dvh;
		overflow-y: auto;
	}
</style>
