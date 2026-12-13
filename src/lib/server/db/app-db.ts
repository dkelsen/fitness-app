// The app's database, configured from the environment. Opened on first use and shared by
// sign-in and sync, so the server keeps one connection pool.
import { DATABASE_URL } from '$app/env/private';
import { createPostgresDb, type Db } from './index.js';

let db: Db | undefined;

export function getDb(): Db {
	if (db) return db;
	if (!DATABASE_URL) throw new Error('DATABASE_URL is not set (see .env.example)');
	db = createPostgresDb(DATABASE_URL).db;
	return db;
}
