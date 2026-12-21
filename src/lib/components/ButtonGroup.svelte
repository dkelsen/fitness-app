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
			{#if option.value === value}<svg
					class="check"
					viewBox="0 0 24 24"
					width="18"
					height="18"
					aria-hidden="true"
				>
					<path d="M5 12.5l4.5 4.5L19 7.5" />
				</svg>{/if}{option.label}
		</button>
	{/each}
</div>

<style>
	.group {
		display: flex;
		width: 100%;
	}
	button {
		position: relative;
		isolation: isolate;
		flex: 1;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-height: 48px;
		padding: 10px;
		border: 1px solid var(--muted);
		border-radius: 0;
		background: var(--surface);
		color: var(--muted);
		font-weight: 500;
		-webkit-tap-highlight-color: transparent;
		transition:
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
	button + button {
		border-left: none;
	}
	button:first-child {
		border-radius: var(--radius) 0 0 var(--radius);
	}
	button:last-child {
		border-radius: 0 var(--radius) var(--radius) 0;
	}
	button.on {
		border-color: var(--accent);
		background: var(--accent);
		color: var(--accent-ink);
	}
	.check {
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-linejoin: round;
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
