export type ServerSetup =
	| 'shared server'
	| 'shared Exercise server'
	| 'shared sign-in server'
	| 'server per scenario'
	| 'server made in the steps';

export interface FeatureSetup {
	server: ServerSetup;
	slow?: true;
}

export const FEATURE_SETUPS: Record<string, FeatureSetup> = {
	'src/lib/exercises/deleted-but-used.feature': { server: 'shared Exercise server' },
	'src/lib/exercises/same-name.feature': { server: 'shared Exercise server' },
	'src/lib/exercises/secondary-muscles-whole.feature': { server: 'shared Exercise server' },
	'src/lib/programs/deleted-but-used-program.feature': { server: 'shared Exercise server' },
	'src/lib/programs/deleted-parent-hides-children.feature': { server: 'shared Exercise server' },
	'src/lib/programs/duplicate-during-edit.feature': { server: 'shared Exercise server' },
	'src/lib/programs/same-exercise-after-sync.feature': { server: 'shared Exercise server' },
	'src/lib/programs/same-program-name.feature': { server: 'shared Exercise server' },
	'src/lib/programs/superset-after-sync.feature': { server: 'shared Exercise server' },
	'src/lib/programs/undo-after-exercise-deleted.feature': { server: 'shared Exercise server' },
	'src/lib/server/auth/auth-session-lasts-a-year.feature': { server: 'shared sign-in server' },
	'src/lib/server/auth/only-the-owner-signs-in.feature': { server: 'shared sign-in server' },
	'src/lib/server/sync/change-log-id.feature': { server: 'shared server' },
	'src/lib/server/sync/change-stored-once.feature': { server: 'shared server' },
	'src/lib/server/sync/only-the-owner-syncs.feature': { server: 'shared server' },
	'src/lib/server/sync/restore-number.feature': { server: 'shared server' },
	'src/lib/server/sync/server-log-order.feature': { server: 'shared server' },
	'src/lib/server/sync/sync-batch-shape.feature': { server: 'shared server' },
	'src/lib/sync/backup-restore.feature': { server: 'server per scenario', slow: true },
	'src/lib/sync/catch-up-in-pages.feature': { server: 'server made in the steps', slow: true },
	'src/lib/sync/delete-syncs.feature': { server: 'shared server' },
	'src/lib/sync/later-change-wins.feature': { server: 'shared server' },
	'src/lib/sync/list-order-merge.feature': { server: 'shared server' },
	'src/lib/sync/new-change-log.feature': { server: 'server made in the steps' },
	'src/lib/sync/old-app-versions.feature': { server: 'shared server' },
	'src/lib/sync/starting-records.feature': { server: 'server made in the steps' },
	'src/lib/sync/sync-in-rounds.feature': { server: 'shared server', slow: true },
	'src/lib/sync/sync-needs-sign-in.feature': { server: 'shared server' },
	'src/lib/sync/sync-shares-changes.feature': { server: 'shared server' },
	'src/lib/sync/sync-status.feature': { server: 'shared server' },
	'src/lib/sync/sync-waits-offline.feature': { server: 'shared server' },
	'src/lib/training/lifting-session-after-sync.feature': { server: 'shared Exercise server' },
	'src/lib/training/progress-after-sync.feature': { server: 'shared Exercise server' },
	'src/lib/training/two-lifting-sessions.feature': { server: 'shared Exercise server' },
	'src/lib/training/two-running-cycles.feature': { server: 'shared Exercise server' }
};
