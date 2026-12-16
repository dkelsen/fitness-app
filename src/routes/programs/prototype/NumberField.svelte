<!--
	PROTOTYPE (issue #12): one number with + above and − below. Tap the number to type it
	(numeric keypad). Hold + or − to repeat, faster the longer you hold, so 70 seconds is
	one hold or two taps of typing, not 14 taps.
-->
<script lang="ts">
	let {
		value,
		set,
		label,
		step = 1,
		min = 1,
		max = 999
	}: {
		value: number;
		set: (n: number) => void;
		label: string;
		step?: number;
		min?: number;
		max?: number;
	} = $props();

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
		const n = Number((e.currentTarget as HTMLInputElement).value);
		if (Number.isFinite(n) && n > 0) set(clamp(n));
		else (e.currentTarget as HTMLInputElement).value = String(value);
	}
</script>

<div class="field">
	<button
		aria-label="More {label}"
		onpointerdown={(e) => press(e, 1)}
		onpointerup={release}
		onpointerleave={release}
		onpointercancel={release}
		onkeydown={(e) => e.key === 'Enter' && set(clamp(value + step))}
	>
		+
	</button>
	<input
		aria-label={label}
		inputmode="numeric"
		pattern="[0-9]*"
		{value}
		onfocus={(e) => e.currentTarget.select()}
		onchange={typed}
		onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
	/>
	<button
		aria-label="Less {label}"
		onpointerdown={(e) => press(e, -1)}
		onpointerup={release}
		onpointerleave={release}
		onpointercancel={release}
		onkeydown={(e) => e.key === 'Enter' && set(clamp(value - step))}
	>
		−
	</button>
</div>

<style>
	.field {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
	}
	button {
		width: 64px;
		height: 40px;
		border-radius: var(--radius);
		background: var(--surface);
		font-size: 22px;
		color: var(--muted);
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
	}
	button:active {
		background: var(--line);
		color: var(--ink);
	}
	input {
		width: 64px;
		text-align: center;
		background: none;
		border: 0;
		border-bottom: 1px dashed var(--line);
		color: var(--ink);
		font: 600 30px var(--font-num);
		padding: 4px 0;
	}
	input:focus {
		outline: none;
		border-bottom-color: var(--accent);
	}
</style>
