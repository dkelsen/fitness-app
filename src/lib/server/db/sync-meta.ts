import { sql } from 'drizzle-orm';
import { boolean, check, integer, pgTable, uuid } from 'drizzle-orm/pg-core';

export const syncMeta = pgTable(
	'sync_meta',
	{
		id: boolean('id').primaryKey().default(true),
		restoreNumber: integer('restore_number').notNull().default(0),
		changeLogId: uuid('change_log_id').notNull().defaultRandom()
	},
	(table) => [check('sync_meta_one_row', sql`${table.id}`)]
);
