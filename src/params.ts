import { defineParams } from '@sveltejs/kit/params';
import { muscleGroupOfSlug } from './lib/exercises/muscles.ts';

export const params = defineParams({
	muscleGroup: (param) => (muscleGroupOfSlug(param) ? param : undefined)
});
