<!--
	The component gallery (dev builds only): a live, tappable example of each behaviour
	component, to try on a phone. Its lists are fake and in memory; nothing here writes to
	the Device store. Only the Dev section at the end sets the dev-only "used" flag (in
	localStorage), so the real Exercises list shows Archive.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import Fab from '#lib/components/Fab.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import SearchBar from '#lib/components/SearchBar.svelte';
	import SearchView from '#lib/components/SearchView.svelte';
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import Sheet from '#lib/components/Sheet.svelte';
	import SwipeRow from '#lib/components/SwipeRow.svelte';
	import { deviceExercises } from '#lib/device-store.js';
	import { devReferredIds, setDevReferred } from '#lib/dev/dev-tools.js';
	import { closeSheet, isSheetOpen, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import { showSnackbar } from '#lib/snackbar/snackbar.svelte.js';

	/** The fake list that the search example searches. */
	const searchable = ['Belt Squat', 'Box Squat', 'Front Squat', 'Hack Squat', 'Pendulum Squat'];
	let searchText = $state('');
	const searchHits = $derived(
		searchText.trim()
			? searchable.filter((name) => name.toLowerCase().includes(searchText.trim().toLowerCase()))
			: []
	);
	/** The FAB's box while the form it opened is open, so the form grows out of it. */
	let growFrom = $state<DOMRect>();

	/** The real confirms of the app, shown both ways. */
	const confirms = [
		{
			key: 'signout',
			headline: 'Sign out?',
			text: 'Your data stays on this device. It stops syncing until you sign in again.',
			dismiss: 'Cancel',
			confirm: 'Sign out',
			danger: false
		},
		{
			key: 'denied',
			headline: "Can't sign in with this account",
			text: "This Google account isn't allowed. Your data stays on this device.",
			dismiss: 'Cancel',
			confirm: 'Use another account',
			danger: false
		},
		{
			key: 'discard',
			headline: 'Discard changes?',
			text: 'What you changed here will not be saved.',
			dismiss: 'Keep editing',
			confirm: 'Discard',
			danger: true
		}
	];
	const confirmShown = $derived(confirms.find((c) => openSheetName()?.endsWith(`-${c.key}`)));

	function confirmed(label: string) {
		void closeSheet().then(() => showSnackbar({ text: `You tapped ${label}` }));
	}

	// SwipeRow: fake rows, one per action.
	const icons = {
		Delete: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
		Archive: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4',
		Restore: 'M3 4h18v4H3zM5 8v12h14V8M12 18v-6M9 14l3-3 3 3'
	} as const;
	type Action = keyof typeof icons;
	const DONE: Record<Action, string> = {
		Delete: 'deleted',
		Archive: 'archived',
		Restore: 'restored'
	};
	let rows = $state<{ name: string; action: Action }[]>([
		{ name: 'Belt Squat (nothing uses it)', action: 'Delete' },
		{ name: 'Leg Press (a Program uses it)', action: 'Archive' },
		{ name: 'Hack Squat (Archived)', action: 'Restore' }
	]);

	function act(row: { name: string; action: Action }) {
		return () => {
			const at = rows.indexOf(row);
			rows = rows.filter((r) => r !== row);
			showSnackbar({
				text: `${row.name.replace(/ \(.*/, '')} ${DONE[row.action]}`,
				action: { label: 'Undo', run: () => (rows = rows.toSpliced(at, 0, row)) }
			});
			return Promise.resolve(true);
		};
	}

	// FullScreenDialog: one fake field.
	let draft = $state('');
	let kept = '';

	// Text fields: the errors show after Save, all at once.
	let weight = $state('');
	let reps = $state('');
	let checked = $state(false);
	const weightError = $derived(
		checked && !(Number(weight) > 0) ? 'Enter a weight above 0.' : undefined
	);
	const repsError = $derived(
		checked && !Number.isInteger(Number(reps || 'x')) ? 'Enter whole reps, such as 8.' : undefined
	);

	// Dev: the "used" flag on Barbell Bench Press.
	const BENCH = 'Barbell Bench Press';
	let benchId = $state<string>();
	let used = $state(false);
	onMount(async () => {
		const library = await deviceExercises();
		benchId = (await library.list()).find((e) => e.name === BENCH)?.id;
		used = !!benchId && devReferredIds(localStorage).has(benchId);
	});
	function markUsed(on: boolean) {
		if (!benchId) return;
		setDevReferred(localStorage, benchId, on);
		used = on;
	}
</script>

<Scaffold title="Components" subtitle="Dev only" back fab={galleryFab}>
	<p class="lead">
		Dev only. Live examples of the app's behaviour components. The lists here are fake; nothing is
		saved.
	</p>

	<section>
		<h2>Top app bar and page shell</h2>
		<p class="rule">
			Every page is a Scaffold in the AppShell. Its top app bar is the one at the top of this page:
			← on a sub-page (it does what Back does), the title as a large headline, and one or two
			actions then ⋮ at the right. Scroll down: the headline goes under the bar, which fills and
			shows the title small (app-bar-and-actions.md; DESIGN.md, "Shell").
		</p>
		<div class="buttons">
			<a class="ctl" href={resolve('/exercises/all')}>A sub-page: All Exercises</a>
			<button class="ctl" onclick={() => document.getElementById('page-scroll')?.scrollTo(0, 400)}>
				Scroll so the bar collapses
			</button>
		</div>
	</section>

	<section>
		<h2>Confirm: basic dialog</h2>
		<p class="rule">
			Every confirm and acknowledgement is a basic dialog (dialog-and-full-screen-form.md, rule 6).
			Try each.
		</p>
		{#each confirms as c (c.key)}
			<div class="pair">
				<span class="name">{c.headline}</span>
				<button class="ctl" onclick={() => void openSheet(`gallery:dialog-${c.key}`)}>
					Dialog
				</button>
			</div>
		{/each}
	</section>

	<section>
		<h2>Sheet</h2>
		<p class="rule">
			Bottom sheet: Back, scrim, swipe down or the handle close it. A tall one opens at half height;
			swipe up to expand (bottom-sheet.md; DESIGN.md rule 4).
		</p>
		<div class="buttons">
			<button class="ctl" onclick={() => void openSheet('gallery:short')}>Short sheet</button>
			<button class="ctl" onclick={() => void openSheet('gallery:tall')}>Tall sheet</button>
		</div>
	</section>

	<section>
		<h2>Full-screen dialog</h2>
		<p class="rule">
			Create or edit form: ✕, title, Save. Type something, then ✕ or Back asks "Discard changes?"
			(DESIGN.md rule 1).
		</p>
		<div class="buttons">
			<button
				class="ctl"
				onclick={() => {
					draft = kept;
					growFrom = undefined;
					void openSheet('gallery:form');
				}}
			>
				Open form
			</button>
		</div>
	</section>

	<section>
		<h2>Search</h2>
		<p class="rule">
			A search bar at the top of the content; a tap opens search full screen. ← , Esc or Back closes
			it; ✕ clears the text. With no match it offers "Add “…”" (DESIGN.md rule 13).
		</p>
		<SearchBar
			hint="Search squats"
			onclick={() => {
				searchText = '';
				void openSheet('gallery:search');
			}}
		/>
	</section>

	<section>
		<h2>FAB</h2>
		<p class="rule">
			The + at the lower right, above the navigation bar, is the page's one create action. It stays
			put on scroll; the form grows out of it (DESIGN.md rule 6).
		</p>
	</section>

	<section>
		<h2>Overflow menu (⋮)</h2>
		<p class="rule">
			Item actions go in a ⋮ menu. Tap outside, Esc or Back closes it (DESIGN.md rule 5;
			list-swipe-and-item-menu.md).
		</p>
		<div class="row">
			<span class="name">Romanian Deadlift</span>
			<OverflowMenu
				name="gallery:menu"
				label="More actions for Romanian Deadlift"
				items={[
					{ label: 'Duplicate', run: () => showSnackbar({ text: 'You tapped Duplicate' }) },
					{ label: 'Delete', danger: true, run: () => showSnackbar({ text: 'You tapped Delete' }) }
				]}
			/>
		</div>
	</section>

	<section>
		<h2>Snackbar</h2>
		<p class="rule">
			One message above the bar. Without an action it goes after 4 s; with Undo it stays until you
			act (snackbar.md; DESIGN.md rule 3).
		</p>
		<div class="buttons">
			<button class="ctl" onclick={() => showSnackbar({ text: 'Saved' })}>Without action</button>
			<button
				class="ctl"
				onclick={() =>
					showSnackbar({
						text: 'Belt Squat deleted',
						action: { label: 'Undo', run: () => showSnackbar({ text: 'Belt Squat restored' }) }
					})}
			>
				With Undo
			</button>
		</div>
	</section>

	<section>
		<h2>Swipe row</h2>
		<p class="rule">
			Swipe a row right to left. One action per item: Delete, Archive or Restore, never two
			(DESIGN.md rule 10; list-swipe-and-item-menu.md).
		</p>
		<ul class="list">
			{#each rows as row (row.name)}
				<li>
					<SwipeRow
						label={row.action}
						icon={icons[row.action]}
						danger={row.action === 'Delete'}
						run={act(row)}
					>
						<div class="row">
							<span class="name">{row.name}</span>
							<OverflowMenu
								name={`gallery:row-${row.name}`}
								label={`More actions for ${row.name}`}
								items={[
									{ label: row.action, danger: row.action === 'Delete', run: () => act(row)() }
								]}
							/>
						</div>
					</SwipeRow>
				</li>
			{/each}
		</ul>
	</section>

	<section>
		<h2>Navigation bar</h2>
		<p class="rule">
			The real bar is at the bottom of this page: five destinations, the current one lime in a pill
			(tabs-and-navigation-bar.md).
		</p>
	</section>

	<section>
		<h2>Text fields with errors</h2>
		<p class="rule">
			Save shows every error at once, next to its field. A number field has a unit and the number
			keyboard (text-and-number-fields.md; DESIGN.md rule 8).
		</p>
		<div class="field">
			<label for="g-weight">Weight</label>
			<div class="unit">
				<input
					id="g-weight"
					inputmode="decimal"
					bind:value={weight}
					aria-invalid={!!weightError}
					aria-describedby={weightError ? 'g-weight-error' : undefined}
				/>
				<span>kg</span>
			</div>
			{#if weightError}<p class="warn" id="g-weight-error">{weightError}</p>{/if}
		</div>
		<div class="field">
			<label for="g-reps">Reps</label>
			<input
				id="g-reps"
				inputmode="numeric"
				bind:value={reps}
				aria-invalid={!!repsError}
				aria-describedby={repsError ? 'g-reps-error' : undefined}
			/>
			{#if repsError}<p class="warn" id="g-reps-error">{repsError}</p>{/if}
		</div>
		<div class="buttons">
			<button class="ctl" onclick={() => (checked = true)}>Save</button>
		</div>
	</section>

	<section>
		<h2>Focus outline</h2>
		<p class="rule">
			With a keyboard, Tab shows a 2px lime outline on the focused control. The second button shows
			it always (touch-targets-and-accessibility.md; DESIGN.md rule 9).
		</p>
		<div class="buttons">
			<button class="ctl">Tab to me</button>
			<button class="ctl shown">Focused look</button>
		</div>
	</section>

	<section>
		<h2>Dev: Archive on a real Exercise</h2>
		<p class="rule">
			Nothing can use an Exercise yet, so the real lists only show Delete. Mark {BENCH} as used, then
			open Exercises: it shows Archive, and Restore once archived. This writes only a dev flag in this
			browser.
		</p>
		<p class="state" aria-live="polite">
			{#if !benchId}{BENCH} is not in your list.{:else}{BENCH}: {used
					? 'marked as used'
					: 'not used'}{/if}
		</p>
		<div class="buttons">
			<button class="ctl" disabled={!benchId || used} onclick={() => markUsed(true)}>
				Mark {BENCH} as used
			</button>
			<button class="ctl" disabled={!benchId || !used} onclick={() => markUsed(false)}>
				Clear
			</button>
			<a class="ctl" href={resolve('/exercises/all')}>Open Exercises</a>
		</div>
	</section>
</Scaffold>

{#if confirmShown && openSheetName() === `gallery:dialog-${confirmShown.key}`}
	<BasicDialog headline={confirmShown.headline} text={confirmShown.text}>
		{#if confirmShown.dismiss}
			<button class="btn" onclick={() => void closeSheet()}>{confirmShown.dismiss}</button>
		{/if}
		<button
			class="btn"
			class:danger={confirmShown.danger}
			onclick={() => confirmed(confirmShown.confirm)}
		>
			{confirmShown.confirm}
		</button>
	</BasicDialog>
{/if}

{#if openSheetName() === 'gallery:short'}
	<Sheet label="Short sheet">
		<h2 class="sheet-title">Short sheet</h2>
		<p class="rule">No Done and no close button: swipe down, tap outside, or Back.</p>
	</Sheet>
{/if}

{#if openSheetName() === 'gallery:tall'}
	<Sheet label="Tall sheet">
		<h2 class="sheet-title">Tall sheet</h2>
		<ul class="list">
			{#each Array.from({ length: 30 }, (_, i) => i + 1) as n (n)}
				<li class="row"><span class="name">Item {n}</span></li>
			{/each}
		</ul>
	</Sheet>
{/if}

{#snippet galleryFab()}
	<Fab
		label="Add example"
		onclick={(button: HTMLButtonElement) => {
			draft = '';
			growFrom = button.getBoundingClientRect();
			void openSheet('gallery:form');
		}}
	/>
{/snippet}

{#if isSheetOpen('gallery:search')}
	<SearchView hint="Search squats" bind:query={searchText} onclose={() => void closeSheet()}>
		{#if searchText.trim()}
			<div class="label" role="status">
				{searchHits.length ? `${searchHits.length} found` : 'Nothing found'}
			</div>
			<ul class="list">
				{#each searchHits as name (name)}<li class="row">
						<span class="name">{name}</span>
					</li>{/each}
			</ul>
			{#if !searchHits.length}
				<button
					class="ctl"
					onclick={() => {
						draft = searchText.trim();
						growFrom = undefined;
						void openSheet('gallery:form');
					}}
				>
					Add “{searchText.trim()}”
				</button>
			{/if}
		{/if}
	</SearchView>
{/if}

{#if isSheetOpen('gallery:form')}
	<FullScreenDialog
		from={growFrom}
		name="gallery:form"
		title="New Exercise"
		dirty={() => draft !== ''}
		keep={() => (kept = draft)}
		onsave={() => {
			kept = '';
			void closeSheet().then(() => showSnackbar({ text: 'Saved (not really)' }));
		}}
	>
		<div class="field">
			<label for="g-name">Name</label>
			<input id="g-name" bind:value={draft} placeholder="e.g. Belt Squat" autocomplete="off" />
		</div>
	</FullScreenDialog>
{/if}

<style>
	section {
		padding: 20px 0;
		border-top: 1px solid var(--line);
	}
	h2 {
		margin: 0;
		font-size: 20px;
		font-weight: 700;
	}
	.sheet-title {
		font-size: 22px;
		margin-bottom: 8px;
	}
	.rule {
		margin: 6px 0 12px;
		font-size: 14px;
		color: var(--muted);
	}
	.buttons,
	.pair {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.pair {
		margin-top: 8px;
	}
	.pair .name {
		flex: 1;
		min-width: 0;
	}
	.ctl {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 48px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 10px 14px;
		font-size: 14px;
		font-weight: 500;
		color: var(--ink);
	}
	.ctl:disabled {
		color: var(--dim);
	}
	.ctl.shown {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.row {
		display: flex;
		align-items: center;
		min-height: 56px;
		padding-left: 12px;
		background: var(--surface);
		border-bottom: 1px solid var(--line);
	}
	.row .name {
		flex: 1;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin-bottom: 16px;
	}
	label {
		font: 12px var(--font-num);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
	}
	input {
		font: 16px var(--font-ui);
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 12px;
		min-height: 48px;
		width: 100%;
	}
	input:focus {
		outline: none;
		border-color: var(--accent);
	}
	input[aria-invalid='true'] {
		border-color: var(--danger);
	}
	.unit {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.unit span {
		color: var(--muted);
	}
	.warn {
		margin: 0;
		font-size: 14px;
		color: var(--danger);
	}
	.state {
		margin: 0 0 12px;
	}
</style>
