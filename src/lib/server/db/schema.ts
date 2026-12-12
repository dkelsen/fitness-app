// The server's database schema. Drizzle Kit reads this file to generate migrations.
//
// It holds only Better Auth's tables. Per ADR 0001 the server never gets a domain
// schema. Change the schema additively only: see drizzle/README.md.
export * from './auth-schema.js';
