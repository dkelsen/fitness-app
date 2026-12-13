<!--
	PROTOTYPE. Add or edit an Exercise. A name and a primary Muscle are needed; secondary Muscles are optional. Close
	matches show while typing; a same name (any case) blocks. Each Muscle row opens a grouped
	list inside the sheet (in the real app, a step that back closes).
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
	let picking = $state<'primary' | 'secondary' | undefined>(undefined);
	$effect.pre(() => {
		name = exercise?.name ?? draftName;
		timed = exercise?.timed ?? false;
		primary = exercise?.primary;
		secondary = [...(exercise?.secondary ?? [])];
	});

	const clash = $derived(name.trim() ? sameName(name, exercise?.id) : undefined);
	// Round 5: "Already have it?" only helps when adding; a rename keeps the clash check only.
	const close = $derived(clash || exercise ? [] : closeMatches(name));
	// Round 5: once Sets are logged, how they are logged is fixed; old Sets would not fit.
	const locked = $derived(!!exercise?.last);
	// Round 3: a primary Muscle is required, so every Exercise sits in a Muscle Group.
	const ok = $derived(name.trim().length > 0 && !clash && !!primary);

	function tapMuscle(m: string, as: 'primary' | 'secondary') {
		if (as === 'primary') {
			primary = primary === m ? undefined : m;
			secondary = secondary.filter((s) => s !== m);
			picking = undefined;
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
	{#if picking}
		<div class="body">
			<div class="label">
				{picking === 'primary' ? 'Primary muscle · pick one' : 'Secondary muscle(s) · pick any'}
			</div>
			<div class="list">
				{#each groups as g (g)}
					<div class="label grp">{g}</div>
					{#each muscles[g] as m (m)}
						{@const on = picking === 'primary' ? primary === m : secondary.includes(m)}
						{@const off = picking === 'secondary' && primary === m}
						<button
							type="button"
							class="m"
							class:on
							disabled={off}
							onclick={() => tapMuscle(m, picking!)}
						>
							{m}<span>{off ? 'PRIMARY' : on ? '✓' : ''}</span>
						</button>
					{/each}
				{/each}
			</div>
			<button type="button" class="save" onclick={() => (picking = undefined)}>Done</button>
		</div>
	{:else}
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

			<div class="label">Logged as</div>
			{#if locked}
				<p class="fixed">
					{timed ? 'Seconds held' : 'Weight × reps'}
					<span>Fixed: Sets are already logged this way. To log it another way, add a new Exercise.</span>
				</p>
			{:else}
				<div class="seg" role="group" aria-label="Logged as">
					<button type="button" class:on={!timed} onclick={() => (timed = false)}>
						Weight × reps
					</button>
					<button type="button" class:on={timed} onclick={() => (timed = true)}>Seconds held</button>
				</div>
			{/if}

			<div class="rows">
				<button type="button" class="pick" onclick={() => (picking = 'primary')}>
					<span class="label">Primary muscle</span>
					<span class:need={!primary}>{primary ?? 'Pick one'} ›</span>
				</button>
				<button type="button" class="pick" onclick={() => (picking = 'secondary')}>
					<span class="label">Secondary muscle(s)</span>
					<span class:none={!secondary.length}>{secondary.join(', ') || 'None'} ›</span>
				</button>
			</div>

			<button class="save" disabled={!ok}>{exercise ? 'Save' : 'Add Exercise'}</button>
		</form>
	{/if}
</Sheet>

<style>
	.fixed {
		margin: 6px 0 0;
		font-size: 17px;
	}
	.fixed span {
		display: block;
		margin-top: 4px;
		font-size: 13px;
		color: var(--muted);
	}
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
	.rows {
		border-top: 1px solid var(--line);
	}
	.pick {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
		width: 100%;
		padding: 14px 0;
		border-bottom: 1px solid var(--line);
		text-align: right;
	}
	.pick .label {
		flex: none;
	}
	.none {
		color: var(--dim);
	}
	.need {
		color: var(--accent);
	}
	.list {
		overflow-y: auto;
	}
	.grp {
		margin: 14px 0 2px;
		color: var(--dim);
	}
	.m {
		display: flex;
		justify-content: space-between;
		width: 100%;
		padding: 11px 0;
		border-bottom: 1px solid var(--line);
		font-size: 17px;
		text-align: left;
	}
	.m.on {
		color: var(--accent);
	}
	.m:disabled {
		color: var(--dim);
	}
	.m span {
		font: 12px var(--font-num);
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
