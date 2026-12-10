import type { ClientInit } from '@sveltejs/kit/hooks';
import { startAtToday } from '#lib/navigation/navigation.js';

export const init: ClientInit = () => {
	startAtToday();
};
