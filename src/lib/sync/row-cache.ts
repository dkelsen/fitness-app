import type { StoredRecord } from './database.js';

interface KeptRows {
	revision: string;
	rows: StoredRecord[];
}

export interface RowsWritten {
	recordType: string;
	before: string | undefined;
	after: string;
	rows: StoredRecord[];
}

function withRows(all: readonly StoredRecord[], written: readonly StoredRecord[]): StoredRecord[] {
	const byId = new Map(written.map((row) => [row.id, row]));
	const rows = all.map((row) => {
		const changed = byId.get(row.id);
		byId.delete(row.id);
		return changed ?? row;
	});
	if (!byId.size) return rows;
	return [...rows, ...byId.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
}

export class RowCache {
	private readonly kept = new Map<string, KeptRows>();

	find(recordType: string, revision: string | undefined): StoredRecord[] | undefined {
		const kept = this.kept.get(recordType);
		return revision !== undefined && kept?.revision === revision ? kept.rows : undefined;
	}

	keep(recordType: string, revision: string | undefined, rows: StoredRecord[]): void {
		if (revision !== undefined) this.kept.set(recordType, { revision, rows });
	}

	follow({ recordType, before, after, rows }: RowsWritten): void {
		const all = this.find(recordType, before);
		if (all) this.kept.set(recordType, { revision: after, rows: withRows(all, rows) });
	}
}
