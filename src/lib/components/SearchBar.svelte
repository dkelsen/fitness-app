<script lang="ts">
	import Icon from './Icon.svelte';
	import IconButton from './IconButton.svelte';
	import { CLOSE_ICON, SEARCH_ICON } from './icons.js';
	import type { SearchAction } from './search-action.js';

	let {
		hint,
		onclick,
		attach,
		query = $bindable(''),
		field = $bindable()
	}: Partial<Pick<SearchAction, 'onclick' | 'attach'>> & {
		hint: string;
		query?: string;
		field?: HTMLInputElement;
	} = $props();

	function clear() {
		query = '';
		field?.focus();
	}
</script>

{#if onclick}
	<button
		class="searchbar"
		aria-haspopup="dialog"
		{@attach attach}
		onclick={(event) => onclick(event.currentTarget)}
	>
		<Icon icon={SEARCH_ICON} />
		<span>{hint}</span>
	</button>
{:else}
	<div class="searchbar inline">
		<Icon icon={SEARCH_ICON} />
		<input
			type="search"
			aria-label={hint}
			placeholder={hint}
			enterkeyhint="search"
			autocomplete="off"
			bind:value={query}
			bind:this={field}
			onkeydown={(event) => event.key === 'Enter' && field?.blur()}
		/>
		{#if query}
			<IconButton label="Clear search" icon={CLOSE_ICON} onclick={clear} />
		{/if}
	</div>
{/if}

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
	.searchbar.inline {
		padding-right: 4px;
	}
	span {
		flex: 1;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	input {
		flex: 1;
		min-width: 0;
		height: 48px;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: none;
		font: 16px var(--font-ui);
		color: var(--ink);
	}
	input::placeholder {
		color: var(--muted);
	}
	input:focus {
		outline: none;
	}
	input::-webkit-search-cancel-button {
		appearance: none;
	}
</style>
