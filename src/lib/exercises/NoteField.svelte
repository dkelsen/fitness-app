<script lang="ts">
	import type { Attachment } from 'svelte/attachments';

	let {
		label,
		value = $bindable(),
		hint,
		field
	}: {
		label: string;
		value: string | undefined;
		hint?: string;
		field?: Attachment<HTMLTextAreaElement>;
	} = $props();

	const id = $props.id();
</script>

<div class="text-field">
	<label class="label" for={id}>{label}</label>
	<textarea
		{id}
		rows="1"
		bind:value
		autocomplete="off"
		enterkeyhint="enter"
		aria-describedby={hint ? `${id}-hint` : undefined}
		{@attach field}></textarea>
	{#if hint}<p class="hint" id="{id}-hint">{hint}</p>{/if}
</div>

<style>
	textarea {
		field-sizing: content;
		padding-block: 15px;
		max-height: calc(4lh + 32px);
		resize: none;
		font-size: 17px;
		line-height: 24px;
	}
</style>
