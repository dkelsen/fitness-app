<script lang="ts" generics="T">
	interface Option {
		value: T;
		label: string;
	}

	let {
		label,
		options,
		value = $bindable()
	}: {
		label: string;
		options: readonly Option[];
		value: T;
	} = $props();
</script>

<div class="group" role="group" aria-label={label}>
	{#each options as option (option.label)}
		<button
			type="button"
			class:on={option.value === value}
			aria-pressed={option.value === value}
			onclick={() => (value = option.value)}
		>
			{option.label}
		</button>
	{/each}
</div>

<style>
	.group {
		--height: 48px;
		--full: calc(var(--height) / 2);
		display: flex;
		gap: 2px;
		width: 100%;
	}
	button {
		flex: 1;
		min-height: var(--height);
		padding: 10px;
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--muted);
		transition:
			border-radius var(--motion-spatial-fast) var(--motion-spatial),
			background-color var(--motion-effects-duration) var(--motion-effects),
			color var(--motion-effects-duration) var(--motion-effects);
	}
	button:first-child {
		border-radius: var(--full) var(--radius) var(--radius) var(--full);
	}
	button:last-child {
		border-radius: var(--radius) var(--full) var(--full) var(--radius);
	}
	button.on {
		border-radius: var(--full);
		background: var(--accent);
		color: var(--accent-ink);
	}
	@media (prefers-reduced-motion: reduce) {
		button {
			transition:
				background-color var(--motion-reduced-duration) linear,
				color var(--motion-reduced-duration) linear;
		}
	}
</style>
