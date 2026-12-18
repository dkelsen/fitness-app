<!--
	The search bar: a pill at the top of the content with a search icon and the hint text,
	which names what is searched ("Search Exercises"). A tap opens search (SearchView), so
	the bar itself takes no typing. Place it right under the page's heading
	(chips-and-search.md).
-->
<script lang="ts">
	let {
		hint,
		onclick
	}: {
		/** The hint text, also the bar's name for screen readers. */
		hint: string;
		/** Gets the bar, so focused search can grow out of it. */
		onclick: (bar: HTMLButtonElement) => void;
	} = $props();
</script>

<button class="searchbar" aria-haspopup="dialog" onclick={(event) => onclick(event.currentTarget)}>
	<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
		<path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 20 20" />
	</svg>
	<span>{hint}</span>
</button>

<style>
	.searchbar {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		height: 56px;
		padding: 0 16px;
		border-radius: 28px;
		background: var(--raised);
		color: var(--muted);
		text-align: left;
		font-size: 16px;
	}
	svg {
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}
	span {
		flex: 1;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
</style>
