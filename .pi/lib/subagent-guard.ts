import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export type Registration = { dispose(): void };
type RequiredExtensionsApi = {
	registerRequiredChildExtensions: (input: {
		sessionId: string;
		extensions: { id: string; path: string }[];
		requireForAllRunners: boolean;
	}) => Registration;
};

const GUARD = join(import.meta.dirname, '../extensions/guard.ts');

export async function registerGuardForSubagents(
	piDir: string,
	sessionId: string
): Promise<Registration> {
	const manifest = join(piDir, 'npm/node_modules/pi-subagents/package.json');
	const api = createRequire(manifest).resolve('pi-subagents/required-child-extensions');
	const { registerRequiredChildExtensions } = (await import(
		pathToFileURL(api).href
	)) as RequiredExtensionsApi;
	return registerRequiredChildExtensions({
		sessionId,
		extensions: [{ id: 'guard', path: GUARD }],
		requireForAllRunners: true
	});
}
