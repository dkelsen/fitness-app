import { getSyncHandler } from '#lib/server/sync/index.js';
import type { RequestHandler } from './$types';

// The Device sends its new changes and gets the changes it hasn't seen (ADR 0001).
export const POST: RequestHandler = ({ request }) => getSyncHandler()(request);
