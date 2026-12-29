<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import { LAST_TIME_ICON, LINK_ICON, NOTE_ICON } from '#lib/components/icons.js';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import { inSupersets } from '#lib/programs/programs.js';
	import { cardLine } from './card-line.js';
	import { exerciseMenu, type CardAction } from './exercise-menu.js';
	import SetBoxes from './SetBoxes.svelte';
	import type { LoggingExercise, LoggingBox } from './training.js';

	let {
		exercises,
		onopen,
		onaction
	}: {
		exercises: LoggingExercise[];
		onopen: (exercise: LoggingExercise, box: LoggingBox) => void;
		onaction: (exercise: LoggingExercise, action: CardAction) => void;
	} = $props();

	const uid = $props.id();
	const cards: Record<string, HTMLElement | null> = {};

	export function focusTarget({ id }: LoggingExercise) {
		return cards[id]?.querySelector('button');
	}
</script>

{#snippet card(exercise: LoggingExercise)}
	{@const menu = exerciseMenu(exercise)}
	{@const line = cardLine(exercise)}
	<div bind:this={cards[exercise.id]}>
		<div class="head">
			<div class="title">
				<h2 id={`${uid}-${exercise.id}`}>
					<span class="letter">{exercise.label}</span>
					{exercise.exercise}
				</h2>
				{#if exercise.exerciseNote}
					<button
						class="range note"
						aria-label={`${line}, Exercise Note of ${exercise.exercise}`}
						aria-haspopup="dialog"
						onclick={() => onaction(exercise, 'read-exercise-note')}
					>
						{line}
					</button>
				{:else}
					<p class="range">{line}</p>
				{/if}
			</div>
			<div class="actions">
				{#if exercise.sessionNote}
					<IconButton
						label="Session Note"
						icon={NOTE_ICON}
						muted
						describedby={`${uid}-${exercise.id}`}
						haspopup="dialog"
						onclick={() => onaction(exercise, 'read-session-note')}
					/>
				{/if}
				<OverflowMenu
					name={`row-menu:${exercise.id}`}
					label={`More actions for ${exercise.exercise}`}
					items={menu.map(({ label, action }) => ({
						label,
						run: () => onaction(exercise, action)
					}))}
				/>
			</div>
		</div>
		<SetBoxes
			exercise={exercise.exercise}
			boxes={exercise.boxes}
			onopen={(box: LoggingBox) => onopen(exercise, box)}
		/>
		{#if exercise.lastNote}
			<button
				class="last state-layer"
				aria-label={`${exercise.lastNote}, last session's note of ${exercise.exercise}`}
				aria-haspopup="dialog"
				onclick={() => onaction(exercise, 'read-last-note')}
			>
				<Icon icon={LAST_TIME_ICON} size={16} />
				<span class="text">{exercise.lastNote}</span>
			</button>
		{/if}
	</div>
{/snippet}

<ul aria-label="Exercises">
	{#each inSupersets(exercises) as group (group[0].id)}
		<li class="card">
			{#if group.length > 1}
				<div role="group" aria-label="Superset">
					{#each group as exercise, at (exercise.id)}
						{#if at}<div class="linked"><Icon icon={LINK_ICON} size={18} /></div>{/if}
						{@render card(exercise)}
					{/each}
				</div>
			{:else}
				{@render card(group[0])}
			{/if}
		</li>
	{/each}
</ul>

<style>
	ul {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.card {
		padding: 16px;
		border-radius: var(--radius);
		background: var(--surface);
	}
	.head {
		display: flex;
		align-items: flex-start;
		gap: 4px;
		margin-bottom: 10px;
	}
	.title {
		position: relative;
		flex: 1;
		min-width: 0;
	}
	.actions {
		display: flex;
		flex: none;
		margin: -10px -21px -10px 0;
	}
	.actions :global(.more) {
		color: var(--muted);
	}
	h2 {
		margin: 0;
		font-size: 17px;
		font-weight: 600;
		line-height: 28px;
		overflow-wrap: anywhere;
	}
	.letter {
		margin-right: 4px;
		font: 14px var(--font-num);
		color: var(--muted);
	}
	.range {
		margin: 0;
		font-size: 14px;
		line-height: 20px;
		color: var(--muted);
	}
	.note {
		display: block;
		width: 100%;
		overflow: hidden;
		text-align: left;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.note::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: var(--radius);
	}
	.note:active::before {
		background: var(--state-pressed);
	}
	.note:focus-visible {
		outline: none;
	}
	.note:focus-visible::before {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.last {
		display: flex;
		align-items: center;
		gap: 8px;
		width: calc(100% + 16px);
		height: 48px;
		margin: 8px -8px -14px;
		padding: 0 8px;
		border-radius: var(--radius);
		font-size: 14px;
		line-height: 20px;
		text-align: left;
		color: var(--muted);
	}
	.text {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.linked {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 14px 0;
		color: var(--accent);
	}
	.linked::before,
	.linked::after {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--line);
	}
</style>
