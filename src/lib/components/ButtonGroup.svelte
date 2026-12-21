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
		position: relative;
		isolation: isolate;
		flex: 1;
		min-height: var(--height);
		padding: 10px;
		border: 1px solid var(--muted);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--muted);
		font-weight: 500;
		-webkit-tap-highlight-color: transparent;
		transition:
			border-radius var(--motion-spatial-fast) var(--motion-spatial),
			border-color var(--motion-effects-duration) var(--motion-effects),
			background-color var(--motion-effects-duration) var(--motion-effects),
			color var(--motion-effects-duration) var(--motion-effects);
	}
	button::after {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -1px;
		border-radius: inherit;
		background: currentColor;
		opacity: 0;
		pointer-events: none;
		transition: opacity var(--motion-effects-fast-duration) var(--motion-effects-fast);
	}
	button:active::after {
		opacity: 0.1;
	}
	button:first-child {
		border-radius: var(--full) var(--radius) var(--radius) var(--full);
	}
	button:last-child {
		border-radius: var(--radius) var(--full) var(--full) var(--radius);
	}
	button.on {
		border-radius: var(--full);
		border-color: var(--accent);
		background: var(--accent);
		color: var(--accent-ink);
	}
	@media (prefers-reduced-motion: reduce) {
		button {
			transition:
				border-color var(--motion-reduced-duration) linear,
				background-color var(--motion-reduced-duration) linear,
				color var(--motion-reduced-duration) linear;
		}
		button::after {
			transition: none;
		}
	}
</style>
