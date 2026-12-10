import { defineConfig } from 'drizzle-kit';

// Generate a migration after a schema change: pnpm db:generate
export default defineConfig({
	dialect: 'postgresql',
	schema: './src/lib/server/db/schema.ts',
	out: './drizzle'
});
