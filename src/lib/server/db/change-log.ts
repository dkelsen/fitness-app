// The change log: the only data the server keeps besides sign-in (ADR 0001).
//
// Each row sets one field of one record. Rows are appended once and never changed or
// removed. The server knows nothing about record types or fields: it stores what a Device
// sends and gives it back in `seq` order.
import { bigint, jsonb, pgTable, text, uuid } from 'drizzle-orm/pg-core';

export const changeLog = pgTable('change_log', {
	/** The order of arrival. Devices pull the changes after the last `seq` they saw. */
	seq: bigint('seq', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
	/** Made by the Device. A change the server already has is skipped, so a resend is safe. */
	changeId: uuid('change_id').notNull().unique(),
	deviceId: uuid('device_id').notNull(),
	recordType: text('record_type').notNull(),
	recordId: uuid('record_id').notNull(),
	field: text('field').notNull(),
	/** Any JSON. A JSON null comes back as null. */
	value: jsonb('value'),
	/** The hybrid logical clock, as a fixed-width string. */
	clock: text('clock').notNull()
});
