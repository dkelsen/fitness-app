<!--
	PROTOTYPE (issue #12): a number field. A text field with the numeric keypad, a visible
	label and a unit suffix; tap it to type. − and + beside it are a shortcut only: hold one
	to repeat, faster the longer you hold. "stack" puts + above and − below the field (for
	numbers side by side); "row" puts − left and + right; "inline" is one compact line, the
	label on the left and − field + on the right (for a setting on a page).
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
		layout = 'stack'
	}: {
		value: number;
		set: (n: number) => void;
		label: string;
		suffix: string;
		step?: number;
		min?: number;
		max?: number;
		layout?: 'stack' | 'row' | 'inline';
	} = $props();

	const id = $props.id();
	const clamp = (n: number) => Math.max(min, Math.min(max, Math.round(n)));
	let timer: ReturnType<typeof setTimeout> | undefined;

	function bump(dir: number, n: number) {
		const by = n > 25 ? step * 4 : n > 10 ? step * 2 : step;
		set(clamp(value + dir * by));
	}
	function press(e: PointerEvent, dir: number) {
		e.preventDefault();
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
	function typed(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const n = Number(input.value);
		if (input.value.trim() && Number.isFinite(n)) set(clamp(n));
		input.value = String(value);
	}
</script>

{#snippet stepper(dir: number)}
	<button
		class="step"
		aria-label="{dir > 0 ? 'More' : 'Less'} {label}"
		onpointerdown={(e) => press(e, dir)}
		onpointerup={release}
		onpointerleave={release}
		onpointercancel={release}
		onkeydown={(e) => e.key === 'Enter' && set(clamp(value + dir * step))}
	>
		{dir > 0 ? '+' : '−'}
	</button>
{/snippet}

<div class="field {layout}">
	<label class="label" for={id}>{label}</label>
	{@render stepper(layout === 'stack' ? 1 : -1)}
	<div class="box">
		<input
			{id}
			inputmode="numeric"
			pattern="[0-9]*"
			{value}
			onfocus={(e) => e.currentTarget.select()}
			onchange={typed}
			onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
		/>
		<span class="suffix" aria-hidden="true">{suffix}</span>
	</div>
	{@render stepper(layout === 'stack' ? -1 : 1)}
</div>

<style>
	.field {
		display: grid;
		gap: 4px;
		justify-items: center;
		align-items: center;
	}
	.stack {
		grid-template-columns: 88px;
	}
	.row {
		grid-template-columns: 48px 88px 48px;
	}
	.row .label {
		grid-column: 1 / -1;
		justify-self: start;
	}
	/* One line: label, then − [4 days] +. 48px tall, so every part is easy to tap. */
	.inline {
		grid-template-columns: 1fr 40px 76px 40px;
		gap: 0;
	}
	.inline .label {
		justify-self: start;
		font: 15px var(--font-ui);
		letter-spacing: 0;
		text-transform: none;
		color: var(--ink);
	}
	.inline .step {
		height: 48px;
		background: none;
		font-size: 20px;
	}
	.inline .box {
		height: 40px;
		padding: 0 8px;
	}
	.inline input {
		font-size: 17px;
	}
	.step {
		width: 100%;
		height: 48px;
		border-radius: var(--radius);
		background: var(--surface);
		font-size: 22px;
		color: var(--muted);
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
	}
	.step:active {
		background: var(--line);
		color: var(--ink);
	}
	/* An outlined text field: number right-aligned against its unit. */
	.box {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 4px;
		height: 56px;
		padding: 0 10px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--bg);
		cursor: text;
	}
	.box:focus-within {
		border-color: var(--accent);
		outline: 1px solid var(--accent);
	}
	input {
		flex: 1;
		min-width: 0;
		align-self: stretch;
		text-align: right;
		background: none;
		border: 0;
		color: var(--ink);
		font: 600 24px var(--font-num);
		padding: 0;
	}
	input:focus {
		outline: none;
	}
	.suffix {
		font: 12px var(--font-num);
		color: var(--muted);
	}
	.step:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
</style>
