// Runs extra builds of FitAlly next to the main webServer (see global-setup.ts).
import { expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';

export async function freePort() {
	const server = createServer().listen(0);
	await once(server, 'listening');
	const { port } = server.address() as { port: number };
	server.close();
	await once(server, 'close');
	return port;
}

/** Runs one build of FitAlly on the given port, as the main webServer does, with `env` added. */
export async function serve(dir: string, port: number, env: Record<string, string> = {}) {
	const child = spawn('node', [dir], { env: { ...process.env, ...env, PORT: String(port) } });
	await expect
		.poll(() =>
			fetch(`http://localhost:${port}/api/health`).then(
				(r) => r.ok,
				() => false
			)
		)
		.toBe(true);
	return async function stop() {
		if (child.exitCode !== null || child.signalCode !== null) return;
		child.kill();
		await once(child, 'exit');
	};
}
