<script lang="ts">
	import { page } from '$app/state';
	import SessionView from '../prototype/SessionView.svelte';
</script>

<SessionView id={page.url.searchParams.get('id')} />
