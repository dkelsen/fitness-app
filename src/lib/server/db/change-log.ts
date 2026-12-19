import { bigint, jsonb, pgTable, text, uuid } from 'drizzle-orm/pg-core';

export const changeLog = pgTable('change_log', {
	seq: bigint('seq', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
	changeId: uuid('change_id').notNull().unique(),
	deviceId: uuid('device_id').notNull(),
	recordType: text('record_type').notNull(),
	recordId: uuid('record_id').notNull(),
	field: text('field').notNull(),
	value: jsonb('value'),
	clock: text('clock').notNull()
});
