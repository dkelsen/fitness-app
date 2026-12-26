import { blockReason, commandsIn } from '../lib/command-guard.ts';
import type { PiExtensionApi } from '../lib/pi-api.ts';

export default function guard(pi: PiExtensionApi) {
	pi.on('tool_call', (event) => {
		for (const command of commandsIn(event.input)) {
			const reason = blockReason(command);
			if (reason) return { block: true, reason };
		}
	});
}
