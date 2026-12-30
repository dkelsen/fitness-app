<script lang="ts">
	import IconButton from '#lib/components/IconButton.svelte';
	import { FORWARD_ICON } from '#lib/components/icons.js';
	import SessionRow from './SessionRow.svelte';
	import { calendar } from './memory.svelte.js';
	import {
		cycleById,
		longDate,
		monthName,
		placeOf,
		plural,
		plusDays,
		summaryOf,
		TODAY,
		type Session
	} from './fixtures.js';

	let { sessions, data }: { sessions: Session[]; data: string } = $props();

	const PREVIOUS_ICON = { d: 'M15 6l-6 6 6 6' };

	const latest = $derived(sessions[0]?.date ?? TODAY);
	const oldest = $derived(sessions.at(-1)?.date ?? TODAY);
	const shown = $derived(calendar[data] ?? { month: latest.slice(0, 7), day: latest });

	const byDay = $derived.by(() => {
		const found: Record<string, Session[]> = {};
		for (const session of sessions) (found[session.date] ??= []).push(session);
		return found;
	});

	const first = $derived(`${shown.month}-01`);
	const blanks = $derived((new Date(`${first}T12:00:00Z`).getUTCDay() + 6) % 7);
	const days = $derived(
		Array.from({ length: 31 }, (_, at) => plusDays(first, at)).filter((day) =>
			day.startsWith(shown.month)
		)
	);
	const inMonth = $derived(
		sessions.filter((session) => session.date.startsWith(shown.month)).length
	);
	const chosen = $derived(byDay[shown.day] ?? []);

	function turn(by: number) {
		const month = plusDays(first, by > 0 ? 32 : -1).slice(0, 7);
		const trained = sessions.find((session) => session.date.startsWith(month));
		calendar[data] = { month, day: trained?.date ?? '' };
	}

	const linesOf = (session: Session) =>
		[cycleById(session.cycleId)?.program, placeOf(session), summaryOf(session)].filter(
			(line) => line !== undefined
		);
</script>

<div class="month">
	<div class="turn" class:off={shown.month <= oldest.slice(0, 7)}>
		<IconButton label="Previous month" icon={PREVIOUS_ICON} onclick={() => turn(-1)} />
	</div>
	<div class="title">
		<h2 aria-live="polite">{monthName(first)}</h2>
		<p>{plural(inMonth, 'Lifting Session')}</p>
	</div>
	<div class="turn" class:off={shown.month >= TODAY.slice(0, 7)}>
		<IconButton label="Next month" icon={FORWARD_ICON} onclick={() => turn(1)} />
	</div>
</div>

<div class="grid">
	{#each ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as name (name)}
		<span class="head">{name}</span>
	{/each}
	{#each { length: blanks }, at (at)}<span></span>{/each}
	{#each days as day (day)}
		{@const count = byDay[day]?.length ?? 0}
		<button
			class:trained={count}
			class:today={day === TODAY}
			disabled={!count}
			aria-pressed={count ? day === shown.day : undefined}
			aria-label="{longDate(day)}{count ? `, ${plural(count, 'Lifting Session')}` : ''}"
			onclick={() => (calendar[data] = { month: shown.month, day })}
		>
			<span class="disc">{Number(day.slice(8))}</span>
			<span class="dots" aria-hidden="true">
				{#each { length: count }, at (at)}<i></i>{/each}
			</span>
		</button>
	{/each}
</div>

<section>
	{#if chosen.length}
		<h3 class="label">{longDate(shown.day)}</h3>
		<ul>
			{#each chosen as session (session.id)}
				<li><SessionRow {session} lines={linesOf(session)} /></li>
			{/each}
		</ul>
	{:else}
		<p class="none">No Lifting Sessions in this month</p>
	{/if}
</section>

<style>
	.month {
		display: flex;
		align-items: center;
		margin: 0 -12px 8px;
	}
	.title {
		flex: 1;
		text-align: center;
	}
	h2 {
		margin: 0;
		font-size: 20px;
	}
	p {
		margin: 0;
		font-size: 14px;
		color: var(--muted);
	}
	.turn.off {
		visibility: hidden;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		margin: 0 -8px;
		text-align: center;
	}
	.head {
		padding: 8px 0;
		font: 12px var(--font-num);
		color: var(--muted);
	}
	button {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		height: 52px;
		font: 14px var(--font-num);
		color: var(--muted);
		cursor: default;
	}
	.disc {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border: 1px solid transparent;
		border-radius: 50%;
	}
	.trained {
		color: var(--ink);
		font-weight: 700;
		cursor: pointer;
	}
	.trained .disc {
		background: var(--line);
	}
	.today .disc {
		border-color: var(--ink);
	}
	[aria-pressed='true'] .disc {
		background: var(--accent);
		color: var(--accent-ink);
	}
	.dots {
		display: flex;
		gap: 3px;
		height: 5px;
	}
	i {
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: var(--muted);
	}
	section {
		margin: 12px calc(-1 * var(--page-margin)) 0;
		border-top: 1px solid var(--line);
	}
	h3 {
		margin: 0;
		padding: 16px var(--page-margin) 4px;
		font-weight: 400;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	.none {
		padding: 20px var(--page-margin);
	}
</style>
