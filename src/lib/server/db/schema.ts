// The server's database schema. Drizzle Kit reads this file to generate migrations.
//
// It holds Better Auth's tables, the change log and its one row of sync meta. Per ADR 0001 the server never gets a
// domain schema. Change the schema additively only: see drizzle/README.md.
export * from './auth-schema.js';
export * from './change-log.js';
export * from './sync-meta.js';
