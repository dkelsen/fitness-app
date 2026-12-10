// The container's entry point. It applies the database migrations, then starts the
// server. The server is not started if a migration fails: the process exits with an
// error, the new container never becomes healthy, and Dokploy keeps the old one.
//
// Plain JavaScript, because it runs in the runtime image as it is, next to build/.
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';

const url = process.env.DATABASE_URL;
if (!url) {
	console.error('migration failed: DATABASE_URL is not set');
	process.exit(1);
}

const sql = postgres(url, { max: 1, onnotice: () => {} });
let migrated = false;
try {
	await migrate(drizzle(sql), {
		migrationsFolder: fileURLToPath(new URL('../drizzle', import.meta.url))
	});
	migrated = true;
	console.log('migrations applied');
} catch (error) {
	console.error('migration failed:', error);
} finally {
	await sql.end({ timeout: 5 });
}

if (!migrated) process.exit(1);

// adapter-node's server starts listening when it is imported. (A URL, not a string
// literal, so type checks do not follow it into the build output.)
await import(new URL('../build/index.js', import.meta.url).href);
