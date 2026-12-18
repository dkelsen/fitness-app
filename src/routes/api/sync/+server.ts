import { getSyncHandler } from '#lib/server/sync/index.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ request }) => getSyncHandler()(request);
