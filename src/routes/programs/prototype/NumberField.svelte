<!--
	PROTOTYPE (issue #12): a number field (text-and-number-fields.md rule 6): a text field
	with the numeric keyboard, a label that is always visible and a unit suffix, the number
	right-aligned against it. − and + beside it are a shortcut only: hold one to repeat,
	faster the longer you hold. An error shows under the field.
-->
<script lang="ts">
	let {
		value,
		set,
		label,
		suffix,
		step = 1,
		min = 1,
		max = 999,
		error
	}: {
		value: number;
		set: (n: number) => void;
		label: string;
		suffix: string;
		step?: number;
		min?: number;
		max?: number;
		error?: string;
	} = $props();

	const id = $props.id();
	const clamp = (n: number) => Math.max(min, Math.min(max, Math.round(n)));
	let timer: ReturnType<typeof setTimeout> | undefined;

	function bump(dir: number, n: number) {
		const by = n > 25 ? step * 4 : n > 10 ? step * 2 : step;
		set(clamp(value + dir * by));
	}
	function press(event: PointerEvent, dir: number) {
		if (event.button !== 0) return;
		event.preventDefault();
		let n = 0;
		bump(dir, n);
		const repeat = () => {
			n++;
			bump(dir, n);
			timer = setTimeout(repeat, 110);
		};
		timer = setTimeout(repeat, 400);
	}
	function release() {
		clearTimeout(timer);
	}
	/** Takes what was typed, as typed: Save checks it. The field then shows the stored number. */
	function typed(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const n = Number(input.value);
		if (input.value.trim() && Number.isFinite(n)) set(Math.max(0, Math.round(n)));
		input.value = String(value);
	}
</script>

{#snippet stepper(dir: number)}
	<button
		type="button"
		class="step"
		aria-label="{dir > 0 ? 'More' : 'Fewer'} {label}"
		onpointerdown={(event) => press(event, dir)}
		onpointerup={release}
		onpointerleave={release}
		onpointercancel={release}
		onclick={(event) => event.detail === 0 && set(clamp(value + dir * step))}
	>
		<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
			<path d={dir > 0 ? 'M12 5v14M5 12h14' : 'M5 12h14'} />
		</svg>
	</button>
{/snippet}

<div class="field">
	<label class="label" for={id}>{label}</label>
	<div class="line">
		{@render stepper(-1)}
		<div class="box" class:invalid={!!error}>
			<input
				{id}
				inputmode="numeric"
				pattern="[0-9]*"
				enterkeyhint="done"
				{value}
				aria-invalid={!!error}
				aria-describedby={error ? `${id}-error` : undefined}
				onfocus={(event) => event.currentTarget.select()}
				onchange={typed}
				onkeydown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
			/>
			<span class="suffix" aria-hidden="true">{suffix}</span>
		</div>
		{@render stepper(1)}
	</div>
	{#if error}<p class="warn" id="{id}-error" role="alert">{error}</p>{/if}
</div>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.line {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.step {
		flex: none;
		display: grid;
		place-items: center;
		width: 48px;
		height: 48px;
		border-radius: 24px;
		color: var(--ink);
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
		touch-action: manipulation;
	}
	.step:active {
		background: var(--surface);
	}
	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}
	/* The same field look as the Exercise dialog's name: one style per form. */
	.box {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: 6px;
		height: 56px;
		padding: 0 12px;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		cursor: text;
	}
	.box:focus-within {
		border-color: var(--accent);
	}
	.box.invalid {
		border-color: var(--danger);
	}
	input {
		flex: 1;
		min-width: 0;
		align-self: stretch;
		text-align: right;
		background: none;
		border: 0;
		padding: 0;
		color: var(--ink);
		font: 600 22px var(--font-num);
	}
	input:focus {
		outline: none;
	}
	.suffix {
		font: 12px var(--font-num);
		color: var(--muted);
	}
	.warn {
		margin: 0;
		font-size: 14px;
		color: var(--danger);
	}
</style>
