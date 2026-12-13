// Values about the change log as a whole, sent with every sync response. One row only,
// made by its migration: the `id` column can only be true.
//
// To add a value, add a column with a default, so the one row gets it (additive only).
import { sql } from 'drizzle-orm';
import { boolean, check, integer, pgTable } from 'drizzle-orm/pg-core';

export const syncMeta = pgTable(
	'sync_meta',
	{
		id: boolean('id').primaryKey().default(true),
		/**
		 * Raised by one with each backup restore (scripts/restore.sh). A Device that sees it
		 * change sends its whole log again and pulls from the start.
		 */
		restoreNumber: integer('restore_number').notNull().default(0)
	},
	(table) => [check('sync_meta_one_row', sql`${table.id}`)]
);
