type EventMap = {
	session_start: { event: { reason: string }; result: void };
	session_shutdown: { event: object; result: void };
	tool_call: {
		event: { toolName: string; input: unknown };
		result: { block?: boolean; reason?: string } | undefined;
	};
	agent_before_settle: {
		event: { outcome: 'completed' | 'aborted' | 'error'; entries: readonly { type: string }[] };
		result: { entries?: { type: string }[]; continue?: boolean } | undefined;
	};
	agent_settled: { event: object; result: void };
};

export type PiEvents = EventMap;

export type PiContext = {
	cwd: string;
	signal: AbortSignal | undefined;
	sessionManager: { getSessionId(): string };
	ui: { notify(message: string, type?: 'info' | 'warning' | 'error'): void };
};

export type PiExtensionApi = {
	on<Name extends keyof PiEvents>(
		name: Name,
		handler: (
			event: PiEvents[Name]['event'],
			ctx: PiContext
		) => PiEvents[Name]['result'] | Promise<PiEvents[Name]['result']>
	): void;
};
