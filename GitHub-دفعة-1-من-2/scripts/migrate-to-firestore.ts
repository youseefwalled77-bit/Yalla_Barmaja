import { isDeepStrictEqual, parseArgs } from "node:util";
import { deleteApp } from "firebase-admin/app";
import { openFirestore } from "../src/db/firestore";
import { isProofTable, tables, type DataStore, type Row, type Table } from "../src/db/model";
import { openPostgres } from "../src/db/postgres";

const { values } = parseArgs({ options: { project: { type: "string" }, apply: { type: "boolean", default: false } } });
const project = values.project;
const sourceUrl = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;

async function main() {
  if (!project || !/^[a-z][a-z0-9-]{4,29}$/.test(project)) throw new Error("Specify a Firebase project ID with --project");
  if (!sourceUrl) throw new Error("Set MIGRATION_DATABASE_URL to the legacy PostgreSQL connection");
  const source = openPostgres(sourceUrl);
  const target = values.apply ? openFirestore(project) : undefined;
  try {
    const names = Object.keys(tables) as Table[];
    const snapshots = new Map<Table, { rows: Row<Table>[]; lastId: number; pending: Row<Table>[] }>();
    console.log(`${target ? "Migration checks" : "Dry run (no writes)"} — target: ${project}`);
    // Keep the source read-only during cutover. No passwords, phone numbers, or proofs are logged.
    for (const table of names) {
      const rows = await source.store.list(table, undefined, { order: [["id", "asc"]], includeProofData: Boolean(target) });
      const lastId = await source.lastId(table);
      const pending = target ? await missingRows(target.store, table, rows) : rows;
      snapshots.set(table, { rows, lastId, pending });
      console.log(`${table}: ${rows.length} source / ${pending.length} to copy`);
    }
    if (!target) return;
    for (const table of names) {
      const { rows, pending, lastId } = snapshots.get(table)!;
      const batchSize = isProofTable(table) ? 1 : 100;
      for (let start = 0; start < pending.length; start += batchSize) {
        // Firestore creates with an existence precondition; a conflicting document is never overwritten.
        await target.store.insert(table, pending.slice(start, start + batchSize));
      }
      await target.advanceId(table, lastId);
      if ((await missingRows(target.store, table, rows)).length) throw new Error(`Verification failed: ${table}`);
      console.log(`${table}: verified ${rows.length}`);
    }
    console.log("Migration completed and verified.");
  } finally {
    await source.close();
    if (target) await deleteApp(target.app);
  }
}

async function missingRows<K extends Table>(target: DataStore, table: K, sourceRows: Row<K>[]) {
  const existing = await target.list(table, undefined, { includeProofData: false });
  const source = new Map(sourceRows.map((row) => [row.id, row]));
  const copied = new Set<number>();
  for (const record of existing) {
    const original = source.get(record.id);
    const stored = isProofTable(table)
      ? await target.first(table, { id: record.id } as Partial<Row<K>>)
      : record;
    if (!original || !isDeepStrictEqual(original, stored)) throw new Error(`Target ${table} differs from source. Use an empty database before rollout.`);
    copied.add(record.id);
  }
  return sourceRows.filter((row) => !copied.has(row.id));
}

main().catch((error: unknown) => {
  // Driver errors can contain query parameters; do not dump them into a terminal or CI log.
  const message = error instanceof Error ? error.message : "Unknown migration error";
  const safe = /^(Specify a Firebase project|Set MIGRATION_DATABASE_URL|Target \w+ differs|Verification failed:)/.test(message);
  console.error(safe ? message : "Migration stopped. Check the source connection, target project/IAM, and whether a competing rollout wrote to Firestore. Do not enable public traffic until verification passes.");
  process.exitCode = 1;
});
