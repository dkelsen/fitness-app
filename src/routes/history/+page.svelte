<script lang="ts">
	import { page } from '$app/state';
	import { liftsOf } from './prototype/data.js';
	import LiftList from './prototype/LiftList.svelte';
	import { keepScroll } from './prototype/scroll.js';

	keepScroll();
</script>

<LiftList lifts={liftsOf(page.url.searchParams.get('data') === 'empty' ? 'empty' : 'many')} />
