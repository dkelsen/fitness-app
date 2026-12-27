<script lang="ts">
	import { app, exerciseOf, type Slot } from './state.svelte.js';

	let { slot }: { slot: Slot } = $props();

	const exercise = $derived(exerciseOf(slot.rx.exerciseId));
</script>

{#if slot.swapped}<p>Swapped today</p>{/if}
{#if slot.rx.note}<p class="rx">{slot.rx.note}</p>{/if}
{#if app.exerciseNotes[exercise.id]}<p>{app.exerciseNotes[exercise.id]}</p>{/if}
{#if slot.note}<p class="rx"><span>Today</span> {slot.note}</p>{/if}
{#each Object.entries(slot.kept) as [id, text] (id)}
	<p><span>Today · {exerciseOf(id).name}</span> {text}</p>
{/each}

<style>
	p {
		margin: 4px 0 0;
		font-size: 14px;
		color: var(--muted);
		overflow-wrap: anywhere;
	}
	.rx {
		color: var(--ink);
	}
	span {
		color: var(--muted);
	}
</style>
