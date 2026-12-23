<script lang="ts">
	import Icon from './Icon.svelte';
	import { ADD_ICON, REMOVE_ICON } from './icons.js';

	let {
		value,
		set,
		label,
		suffix,
		step = 1,
		min = 1,
		max = 999,
		required = false,
		error
	}: {
		value: number | undefined;
		set: (n: number | undefined) => void;
		label: string;
		suffix?: string;
		step?: number;
		min?: number;
		max?: number;
		required?: boolean;
		error?: string;
	} = $props();

	const id = $props.id();
	const clamp = (n: number) => Math.max(min, Math.min(max, Math.round(n)));
	let timer: ReturnType<typeof setTimeout> | undefined;
	let typing = $state<string>();
	const shown = $derived(typing ?? (value === undefined ? '' : String(value)));

	const atEnd = (dir: number) => value !== undefined && (dir > 0 ? value >= max : value <= min);

	function stepBy(dir: number, by: number) {
		typing = undefined;
		set(clamp((value ?? 0) + dir * by));
	}
	function bump(dir: number, n: number) {
		const by = n > 25 ? step * 4 : n > 10 ? step * 2 : step;
		stepBy(dir, by);
		if (atEnd(dir)) clearTimeout(timer);
	}
	function press(event: PointerEvent, dir: number) {
		if (event.button !== 0 || atEnd(dir)) return;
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
	function take(text: string) {
		const n = Number(text);
		if (!text.trim()) set(undefined);
		else if (Number.isFinite(n)) set(Math.max(0, Math.round(n)));
	}
	function retype(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		typing = input.value;
		take(input.value);
	}
	function typed(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		take(input.value);
		input.value = value === undefined ? '' : String(value);
		typing = undefined;
	}
</script>

{#snippet stepper(dir: number)}
	<button
		type="button"
		class="step"
		aria-label="{dir > 0 ? 'More' : 'Fewer'} {label}"
		aria-disabled={atEnd(dir) || undefined}
		onpointerdown={(event) => press(event, dir)}
		onpointerup={release}
		onpointerleave={release}
		onpointercancel={release}
		onclick={(event) => event.detail === 0 && stepBy(dir, step)}
	>
		<Icon icon={dir > 0 ? ADD_ICON : REMOVE_ICON} />
	</button>
{/snippet}

<div class="field">
	<label class="label" for={id}>
		{label}
		{#if required}<span aria-hidden="true">*</span>{/if}
	</label>
	<div class="line">
		{@render stepper(-1)}
		<div class="box" class:invalid={!!error}>
			<input
				{id}
				inputmode="numeric"
				pattern="[0-9]*"
				maxlength={String(max).length}
				enterkeyhint="done"
				value={value ?? ''}
				aria-invalid={!!error}
				aria-describedby={error ? `${id}-error` : undefined}
				onfocus={(event) => event.currentTarget.select()}
				oninput={retype}
				onchange={typed}
				onkeydown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
			/>
			{#if suffix}
				<span class="beside" aria-hidden="true">
					<span class="ghost">{shown}</span>
					<span class="suffix">{suffix}</span>
				</span>
			{/if}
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
	.step[aria-disabled='true'] {
		color: var(--dim);
	}
	.step[aria-disabled='true']:active {
		background: none;
	}
	.box {
		--number-font: 600 22px var(--font-num);
		position: relative;
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		height: 56px;
		padding: 0 12px;
		background: var(--surface);
		border: 1px solid var(--muted);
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
		text-align: center;
		background: none;
		border: 0;
		padding: 0;
		color: var(--ink);
		font: var(--number-font);
	}
	input:focus {
		outline: none;
	}
	.beside {
		position: absolute;
		inset: 0 12px;
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		pointer-events: none;
	}
	.ghost {
		grid-column: 2;
		visibility: hidden;
		white-space: pre;
		font: var(--number-font);
	}
	.suffix {
		grid-column: 3;
		justify-self: start;
		padding-left: 6px;
		font: 12px var(--font-num);
		color: var(--muted);
	}
	.warn {
		margin: 0;
		font-size: 14px;
		color: var(--danger);
	}
</style>
