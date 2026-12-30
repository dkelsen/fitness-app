<script lang="ts">
	import { page } from '$app/state';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { dataNow, keepScroll } from '../prototype/address.svelte.js';
	import SessionRow from '../prototype/SessionRow.svelte';
	import {
		cycleById,
		longDate,
		sessionsOf,
		shortDate,
		summaryOf,
		type Cycle,
		type Session
	} from '../prototype/fixtures.js';

	keepScroll();

	const cycle = $derived(cycleById(page.params.cycle));
	const own = $derived(sessionsOf(dataNow()).filter((session) => session.cycleId === cycle?.id));

	function weeksOf(cycle: Cycle) {
		const reached = Math.max(0, ...own.map((session) => session.week!));
		return Array.from({ length: reached }, (_, at) => ({
			week: at + 1,
			days: cycle.rotation.map((name, index) => {
				const day = index + 1;
				const sessions = own.filter((one) => one.week === at + 1 && one.day === day);
				return { day, name, sessions, skipped: cycle.skipped.includes(`${at + 1}-${day}`) };
			})
		}));
	}

	const linesOf = (session: Session) => [
		`Cycle Day ${session.day} · ${longDate(session.date)}`,
		(session.redone ? 'Redone later · ' : '') + summaryOf(session)
	];
</script>

<Scaffold
	title={cycle?.program ?? 'Nothing here'}
	subtitleLead={cycle?.status === 'Running' ? cycle.status : undefined}
	subtitle={cycle &&
		[
			cycle.status === 'Running' ? undefined : cycle.status,
			`${shortDate(cycle.start)} – ${cycle.end ? shortDate(cycle.end) : 'now'}`,
			cycle.archived ? 'Archived' : undefined
		]
			.filter(Boolean)
			.join(' · ')}
	back
>
	{#if cycle}
		{#each weeksOf(cycle) as { week, days } (week)}
			<section>
				<h2 class="label">Cycle Week {week}</h2>
				<ul>
					{#each days as { day, name, sessions, skipped } (day)}
						{#each sessions as session (session.id)}
							<li><SessionRow {session} lines={linesOf(session)} /></li>
						{:else}
							<li class="without">
								<span class="name">{name}</span>
								<span>Cycle Day {day} · {skipped ? 'Skipped' : 'Not done'}</span>
							</li>
						{/each}
					{/each}
				</ul>
			</section>
		{/each}
		{#if cycle.status !== 'Running'}
			<p class="end">
				{cycle.status === 'Finished'
					? 'Cycle finished'
					: `Ended early in Cycle Week ${weeksOf(cycle).length} of ${cycle.weeks}`}
			</p>
		{/if}
	{/if}
</Scaffold>

<style>
	section {
		margin: 0 calc(-1 * var(--page-margin)) 16px;
	}
	h2 {
		margin: 0;
		padding: 8px var(--page-margin);
		font-weight: 400;
		color: var(--accent);
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	.without {
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: 72px;
		padding: 12px var(--page-margin);
		font-size: 14px;
		color: var(--muted);
		overflow-wrap: anywhere;
	}
	.name {
		font-size: 17px;
	}
	.end {
		margin: 0;
		text-align: center;
		font-size: 14px;
		color: var(--muted);
	}
</style>
