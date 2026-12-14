// Values about the change log as a whole, sent with every sync response. One row only,
// made by its migration: the `id` column can only be true.
//
// To add a value, add a column with a default, so the one row gets it (additive only).
import { sql } from 'drizzle-orm';
import { boolean, check, integer, pgTable, uuid } from 'drizzle-orm/pg-core';

export const syncMeta = pgTable(
	'sync_meta',
	{
		id: boolean('id').primaryKey().default(true),
		/**
		 * Raised by one with each backup restore (scripts/restore.sh). A Device that sees it
		 * change sends its whole log again and pulls from the start.
		 */
		restoreNumber: integer('restore_number').notNull().default(0),
		/**
		 * The identity of the change log, made once with the row (a random UUID). Deploys,
		 * restarts and a backup restore keep it. A staging reset starts an empty database, so
		 * the log gets a new one. A Device that sees it change starts fresh, or stops syncing
		 * (see `freshStart` in src/lib/server/sync/sync.ts).
		 */
		changeLogId: uuid('change_log_id').notNull().defaultRandom()
	},
	(table) => [check('sync_meta_one_row', sql`${table.id}`)]
);
