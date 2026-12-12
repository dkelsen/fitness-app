import type { ClientInit } from '@sveltejs/kit/hooks';
import { startAtHome } from '#lib/navigation/navigation.js';

export const init: ClientInit = () => {
	startAtHome();
};
