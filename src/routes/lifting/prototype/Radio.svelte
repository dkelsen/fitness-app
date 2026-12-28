<script lang="ts">
	let {
		name,
		value,
		checked,
		onchange
	}: { name: string; value: string; checked: boolean; onchange: () => void } = $props();
</script>

<input type="radio" {name} {value} {checked} {onchange} />

<style>
	input {
		appearance: none;
		flex: none;
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		margin: 0 2px;
		border: 2px solid var(--muted);
		border-radius: 50%;
	}
	input:checked {
		border-color: var(--accent);
	}
	input:checked::after {
		content: '';
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--accent);
	}
</style>
