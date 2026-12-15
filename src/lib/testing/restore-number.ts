// Tests only. The SQL that scripts/restore.sh runs after pg_restore to raise the restore
// number, read from the script, so the tests run the same SQL on PGlite.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const script = readFileSync(resolve(import.meta.dirname, '../../../scripts/restore.sh'), 'utf8');
const found = /^RESTORE_NUMBER_SQL="(.+)"$/m.exec(script)?.[1];
if (!found) throw new Error('scripts/restore.sh has no RESTORE_NUMBER_SQL line');

export const RESTORE_NUMBER_SQL: string = found;
