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

const builtServerNotTypeChecked = new URL('../build/index.js', import.meta.url);
await import(builtServerNotTypeChecked.href);
