// The app's route param matchers. SvelteKit loads this file with Node at build time, so it
// imports a `.ts` file that has no imports of its own.
import { defineParams } from '@sveltejs/kit/params';
import { muscleGroupOfSlug } from './lib/exercises/muscles.ts';

export const params = defineParams({
	/** A Muscle Group's page path segment, such as `shoulders`, so it never reads as an Exercise id. */
	muscleGroup: (param) => (muscleGroupOfSlug(param) ? param : undefined)
});
