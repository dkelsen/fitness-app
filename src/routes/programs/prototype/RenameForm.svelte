<!--
	PROTOTYPE (issue #12): rename one value, as a step inside a sheet (a basic dialog in M3):
	‹ back, a headline, one text field filled with the current name and focused, then
	Cancel and Rename. An empty name shows an error under the field; Rename stays enabled.
-->
<script lang="ts">
	let {
		title,
		label,
		value,
		onrename,
		oncancel,
		onback
	}: {
		title: string;
		label: string;
		value: string;
		onrename: (name: string) => void;
		oncancel: () => void;
		onback: () => void;
	} = $props();

	// The field starts from the current name, then belongs to the Owner.
	// svelte-ignore state_referenced_locally
	let name = $state(value);
	let error = $state('');

	function submit(e: SubmitEvent) {
		e.preventDefault();
		const trimmed = name.trim();
		if (!trimmed) {
			error = 'Enter a name.';
			return;
		}
		onrename(trimmed);
	}
	function focus(el: HTMLInputElement) {
		el.focus();
		el.select();
	}
</script>

<form onsubmit={submit} novalidate>
	<div class="top">
		<button type="button" class="back" aria-label="Back" onclick={onback}>‹</button>
		<h2>{title}</h2>
	</div>
	<label class="field">
		<span class="label">{label}</span>
		<input
			bind:value={name}
			use:focus
			aria-invalid={!!error}
			aria-describedby="rename-error"
			oninput={() => (error = '')}
		/>
	</label>
	<p id="rename-error" class="error" role="alert">{error}</p>
	<div class="actions">
		<button type="button" class="btn" onclick={oncancel}>Cancel</button>
		<button type="submit" class="btn main">Rename</button>
	</div>
</form>

<style>
	.top {
		display: flex;
		align-items: center;
		gap: 4px;
		margin: -8px 0 12px -12px;
	}
	.back {
		width: 48px;
		height: 48px;
		font-size: 26px;
		color: var(--muted);
	}
	h2 {
		margin: 0;
		font-size: 22px;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	input {
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		color: var(--ink);
		padding: 12px;
		font: 16px var(--font-ui);
	}
	input:focus {
		outline: 2px solid var(--accent);
		outline-offset: -1px;
	}
	input[aria-invalid='true'] {
		border-color: var(--danger);
	}
	.error {
		min-height: 20px;
		margin: 4px 0 12px;
		font-size: 13px;
		color: var(--danger);
	}
	.actions {
		display: flex;
		gap: 8px;
		justify-content: flex-end;
	}
	.btn {
		min-height: 48px;
		padding: 0 20px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
	}
	.btn.main {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-ink);
		font-weight: 600;
	}
	button:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
</style>
