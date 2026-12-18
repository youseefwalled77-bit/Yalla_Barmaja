import { and, asc, desc, eq, getTableColumns, getTableName, isNull, lt, sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { AnyPgColumn, AnyPgTable } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import { tables, uniqueFields, isProofTable, invalidIdFilter, type ListOptions, type DataStore, type Table, type Row } from "./model";

export function openPostgres(url: string) {
  const pool = new Pool({ connectionString: url });
  const driver = drizzle(pool);
  return {
    store: postgresStore(driver),
    close: () => pool.end(),
    async lastId(table: Table) {
      const sequence = `${getTableName(tables[table])}_id_seq`;
      const result = await driver.execute<{ last_value: string | null }>(sql`select last_value from pg_sequences where schemaname = current_schema() and sequencename = ${sequence}`);
      return Number(result.rows[0]?.last_value ?? 0);
    },
  };
}

function columnsFor(table: Table) {
  return getTableColumns(tables[table]) as Record<string, AnyPgColumn>;
}

function conditions<K extends Table>(table: K, where: object, options?: ListOptions<K>) {
  const columns = columnsFor(table);
  const clauses = Object.entries(where).map(([key, value]) => value === null ? isNull(columns[key]) : eq(columns[key], value));
  if (options?.before) clauses.push(lt(columns[options.before.field], options.before.value));
  return and(...clauses);
}

function postgresStore(driver: NodePgDatabase, transactional = false): DataStore {
  const store: DataStore = {
    async list(table, where, options) {
      const filter = where ?? {};
      if (invalidIdFilter(filter)) return [];
      const columns = columnsFor(table);
      const selected = { ...columns };
      if (isProofTable(table) && options?.includeProofData === false) delete selected.data;
      let query = driver.select(selected).from(tables[table] as AnyPgTable).where(conditions(table, filter, options)).$dynamic();
      if (options?.order?.length) query = query.orderBy(...options.order.map(([key, direction]) => direction === "asc" ? asc(columns[key]) : desc(columns[key])));
      if (options?.limit !== undefined) query = query.limit(options.limit);
      return await query as Row<typeof table>[];
    },
    async first(table, where, options) {
      return (await store.list(table, where, { ...options, limit: 1 }))[0];
    },
    async insert(table, values, conflict = "error") {
      const inputs = Array.isArray(values) ? values : [values];
      if (!inputs.length) return [];
      const query = driver.insert(tables[table] as AnyPgTable).values(inputs);
      const target = uniqueFields[table].map((field) => columnsFor(table)[field]);
      const result = conflict === "ignore" ? query.onConflictDoNothing()
        : conflict === "merge" ? query.onConflictDoUpdate({ target, set: inputs[0] })
        : query;
      return await result.returning() as Row<typeof table>[];
    },
    async update(table, where, changes) {
      if (invalidIdFilter(where)) return [];
      if (!Object.keys(where).length) throw new Error("An update needs a filter");
      return await driver.update(tables[table] as AnyPgTable).set(changes).where(conditions(table, where)).returning() as Row<typeof table>[];
    },
    async remove(table, where, options) {
      if (invalidIdFilter(where)) return;
      if (!Object.keys(where).length && !options?.before) throw new Error("A delete needs a filter");
      await driver.delete(tables[table] as AnyPgTable).where(conditions(table, where, options));
    },
    async transaction(work) {
      if (transactional) return work(store);
      for (let attempt = 0; ; attempt++) {
        try {
          return await driver.transaction((tx) => work(postgresStore(tx, true)), { isolationLevel: "serializable" });
        } catch (error) {
          const err = error as { code?: string; cause?: { code?: string } };
          if (attempt === 3 || !["40001", "40P01"].includes(err.cause?.code || err.code || "")) throw error;
        }
      }
    },
    async seed(table, rows) {
      // The original seed is only needed when the local preview has no catalogue.
      if (!(await store.first(table))) await store.insert(table, rows, "ignore");
    },
    async check() { await driver.execute(sql`select 1`); },
  };
  return store;
}
