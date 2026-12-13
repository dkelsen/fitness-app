<!--
	PROTOTYPE. Add or edit an Exercise. Only the name is needed; Muscles are optional and
	folded away for a quick add. Close matches show while typing; a same name (any case) blocks.
-->
<script lang="ts">
	import Sheet from '#lib/components/Sheet.svelte';
	import { closeMatches, groups, muscles, sameName, save, type Exercise } from './data.svelte.js';

	let {
		exercise,
		draftName = '',
		onsaved,
		onopen
	}: {
		exercise?: Exercise;
		draftName?: string;
		onsaved: (e: Exercise) => void;
		onopen: (e: Exercise) => void;
	} = $props();

	// The form copies its start values once; it is remounted for each opening.
	/* eslint-disable svelte/prefer-writable-derived */
	let name = $state('');
	let timed = $state(false);
	let primary = $state<string | undefined>(undefined);
	let secondary = $state<string[]>([]);
	let showMuscles = $state(false);
	$effect.pre(() => {
		name = exercise?.name ?? draftName;
		timed = exercise?.timed ?? false;
		primary = exercise?.primary;
		secondary = [...(exercise?.secondary ?? [])];
		showMuscles = !!exercise;
	});

	const clash = $derived(name.trim() ? sameName(name, exercise?.id) : undefined);
	const close = $derived(clash ? [] : closeMatches(name, exercise?.id));
	const ok = $derived(name.trim().length > 0 && !clash);

	function tapMuscle(m: string, as: 'primary' | 'secondary') {
		if (as === 'primary') {
			primary = primary === m ? undefined : m;
			secondary = secondary.filter((s) => s !== m);
		} else if (m !== primary) {
			secondary = secondary.includes(m) ? secondary.filter((s) => s !== m) : [...secondary, m];
		}
	}

	function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!ok) return;
		onsaved(save({ name: name.trim(), timed, primary, secondary }, exercise?.id));
	}
</script>

<Sheet label={exercise ? 'Edit Exercise' : 'New Exercise'}>
	<form class="body" onsubmit={submit}>
		<div class="label">{exercise ? 'Edit Exercise' : 'New Exercise'}</div>
		<input
			class="name"
			bind:value={name}
			placeholder="Name, e.g. Belt Squat"
			autocomplete="off"
			{@attach (el) => {
				if (!exercise) setTimeout(() => el.focus(), 50);
			}}
		/>

		{#if clash}
			<p class="warn">
				You already have <button type="button" onclick={() => onopen(clash)}>
					{clash.name}
				</button>{clash.archived ? ' (archived)' : ''}. Names must be unique.
			</p>
		{:else if close.length}
			<div class="close">
				<div class="label">Already have it?</div>
				{#each close as c (c.id)}
					<button type="button" onclick={() => onopen(c)}>
						{c.name}<span>{c.archived ? 'ARCHIVED' : (c.primary ?? '')}</span>
					</button>
				{/each}
			</div>
		{/if}

		<div class="seg" role="group" aria-label="Measured in">
			<button type="button" class:on={!timed} onclick={() => (timed = false)}>Reps</button>
			<button type="button" class:on={timed} onclick={() => (timed = true)}>Seconds held</button>
		</div>

		{#if !showMuscles}
			<button type="button" class="more" onclick={() => (showMuscles = true)}>
				+ Muscles <span>optional</span>
			</button>
		{:else}
			{#each ['primary', 'secondary'] as const as as (as)}
				<div class="label mlabel">
					{as === 'primary' ? 'Primary muscle · one' : 'Also works · any'}
				</div>
				{#each groups as g (g)}
					<div class="chips">
						<span class="g">{g}</span>
						{#each muscles[g] as m (m)}
							<button
								type="button"
								class="chip"
								class:on={as === 'primary' ? primary === m : secondary.includes(m)}
								disabled={as === 'secondary' && primary === m}
								onclick={() => tapMuscle(m, as)}
							>
								{m}
							</button>
						{/each}
					</div>
				{/each}
			{/each}
		{/if}

		<button class="save" disabled={!ok}>{exercise ? 'Save' : 'Add Exercise'}</button>
	</form>
</Sheet>

<style>
	.body {
		max-height: 78dvh;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	input.name {
		font: 500 22px var(--font-ui);
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 12px;
	}
	input.name:focus {
		outline: none;
		border-color: var(--accent);
	}
	.warn {
		margin: 0;
		color: var(--danger);
	}
	.warn button {
		color: var(--ink);
		text-decoration: underline;
	}
	.close button {
		display: flex;
		justify-content: space-between;
		width: 100%;
		padding: 8px 0;
		border-bottom: 1px solid var(--line);
		text-align: left;
	}
	.close span,
	.more span {
		font: 12px var(--font-num);
		color: var(--muted);
		text-transform: uppercase;
	}
	.seg {
		display: flex;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		overflow: hidden;
	}
	.seg button {
		flex: 1;
		padding: 10px;
		color: var(--muted);
	}
	.seg .on {
		background: var(--surface);
		color: var(--accent);
	}
	.more {
		text-align: left;
		padding: 6px 0;
		color: var(--accent);
	}
	.mlabel {
		margin-top: 6px;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		align-items: center;
	}
	.g {
		width: 72px;
		font: 11px var(--font-num);
		color: var(--dim);
		text-transform: uppercase;
	}
	.chip {
		padding: 5px 9px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		font-size: 14px;
		color: var(--muted);
	}
	.chip.on {
		border-color: var(--accent);
		color: var(--accent);
	}
	.chip:disabled {
		opacity: 0.3;
	}
	.save {
		margin-top: 6px;
		padding: 14px;
		border-radius: var(--radius);
		background: var(--accent);
		color: var(--accent-ink);
		font-weight: 700;
	}
	.save:disabled {
		background: var(--surface);
		color: var(--dim);
	}
</style>
