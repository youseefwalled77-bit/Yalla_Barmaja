import { createHash } from "node:crypto";
import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp, type DocumentData, type DocumentReference, type DocumentSnapshot, type Firestore, type Query, type Transaction } from "firebase-admin/firestore";
import { getTableColumns, getTableName } from "drizzle-orm";
import { tables, uniqueFields, DuplicateRecord, invalidIdFilter, isProofTable, type DataStore, type Row, type Table } from "./model";

const CHUNK_SIZE = 600_000;
const columns = Object.fromEntries(Object.entries(tables).map(([key, table]) => [key, getTableColumns(table)]));
const collectionName = (table: Table) => getTableName(tables[table]);

type RecordData = Record<string, unknown> & { id: number };
type Stored = { row: RecordData; ref: DocumentReference; chunkCount: number };
type State = {
  tx: Transaction;
  counters: Map<Table, number>;
  changedCounters: Set<Table>;
  keys: Map<string, number | null>;
  records: Map<string, Stored | null>;
  writes: Array<() => void>;
};

export function openFirestore(projectId?: string) {
  // App Hosting provides ADC. Only local emulators or migration scripts need a project override.
  const name = projectId ? `yalla-${projectId}` : "[DEFAULT]";
  const app = getApps().find((entry) => entry.name === name)
    ?? (projectId ? initializeApp({ projectId }, name) : initializeApp());
  const fs = getFirestore(app);
  return {
    store: firestoreStore(fs),
    app,
    async advanceId(table: Table, lastId: number) {
      if (lastId <= 0) return;
      const ref = fs.collection("_yalla_counters").doc(collectionName(table));
      await fs.runTransaction(async (tx) => {
        const current = await tx.get(ref);
        if (Number(current.get("lastId") ?? 0) < lastId) tx.set(ref, { lastId });
      });
    },
  };
}

function keyFor(table: Table, row: Record<string, unknown>) {
  const fields = uniqueFields[table];
  if (!fields.length || fields.some((field) => row[field] == null)) return null;
  return createHash("sha256").update(JSON.stringify([table, ...fields.map((field) => row[field])])).digest("hex");
}

function decode(snapshot: DocumentSnapshot): Stored | null {
  const data = snapshot.data();
  if (!data) return null;
  const { proofChunks, ...fields } = data;
  for (const key of Object.keys(fields)) {
    if (fields[key] instanceof Timestamp) fields[key] = fields[key].toDate();
  }
  return { row: fields as RecordData, ref: snapshot.ref, chunkCount: Number(proofChunks ?? 0) };
}

function newRow(table: Table, id: number, input: object): RecordData {
  const row: RecordData = { id };
  const fields = input as Record<string, unknown>;
  // Use the existing Drizzle schema's defaults in both backends.
  for (const [key, column] of Object.entries(columns[table])) {
    if (key === "id") continue;
    if (fields[key] !== undefined) row[key] = fields[key];
    else if (column.hasDefault) row[key] = column.dataType === "date" ? new Date() : column.default;
    else if (!column.notNull) row[key] = null;
    else throw new Error(`Missing ${table}.${key}`);
  }
  return row;
}

function fieldsFrom(table: Table, input: object) {
  return Object.fromEntries(Object.entries(input).filter(([k, v]) => k !== "id" && Object.hasOwn(columns[table], k) && v !== undefined));
}

function firestoreStore(fs: Firestore, state?: State): DataStore {
  const entries = (table: Table) => fs.collection(collectionName(table));
  const keyRef = (key: string) => fs.collection("_yalla_unique").doc(key);
  const counterRef = (table: Table) => fs.collection("_yalla_counters").doc(collectionName(table));
  const chunkRef = (ref: DocumentReference, index: number) => ref.collection("proof_chunks").doc(String(index));

  async function byId(table: Table, id: number) {
    const ref = entries(table).doc(String(id));
    if (state?.records.has(ref.path)) return state.records.get(ref.path) ?? null;
    return decode(await (state ? state.tx.get(ref) : ref.get()));
  }

  async function storedRows(table: Table, filter: object, before?: { field: string; value: Date }, limit?: number) {
    if (invalidIdFilter(filter)) return [];
    if ("id" in filter && typeof filter.id === "number") {
      const stored = await byId(table, filter.id);
      return stored && Object.entries(filter).every(([key, value]) => stored.row[key] === value) ? [stored] : [];
    }
    let query: Query<DocumentData> = entries(table);
    for (const [key, value] of Object.entries(filter)) query = query.where(key, "==", value);
    if (before) query = query.where(before.field, "<", before.value);
    if (limit !== undefined) query = query.limit(limit);
    const result = await (state ? state.tx.get(query) : query.get());
    return result.docs.flatMap((snapshot) => {
      const stored = decode(snapshot);
      return stored ? [stored] : [];
    });
  }

  async function hydrate(stored: Stored) {
    if (stored.row.data !== undefined || stored.chunkCount === 0) return stored.row;
    const refs = Array.from({ length: stored.chunkCount }, (_, i) => chunkRef(stored.ref, i));
    const chunks = await (state ? state.tx.getAll(...refs) : fs.getAll(...refs));
    return {
      ...stored.row,
      data: Buffer.concat(chunks.map((chunk) => {
        const bytes = chunk.get("payload");
        if (!(bytes instanceof Uint8Array)) throw new Error("Payment attachment is incomplete");
        return Buffer.from(bytes);
      })).toString("utf8"),
    };
  }

  async function counter(table: Table) {
    if (!state) throw new Error("Writes require a transaction");
    if (!state.counters.has(table)) {
      const snap = await state.tx.get(counterRef(table));
      state.counters.set(table, Number(snap.get("lastId") ?? 0));
    }
    return state.counters.get(table)!;
  }

  function stage(table: Table, stored: Stored, row: RecordData, create = false) {
    if (!state) throw new Error("Writes require a transaction");
    const snapshot = { ...row };
    let chunkCount = stored.chunkCount;
    if (isProofTable(table)) {
      if (typeof snapshot.data === "string") {
        const bytes = Buffer.from(snapshot.data, "utf8");
        chunkCount = Math.ceil(bytes.length / CHUNK_SIZE);
        for (let i = 0; i < chunkCount; i++) {
          const ref = chunkRef(stored.ref, i);
          const payload = bytes.subarray(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
          state.writes.push(() => { state.tx.set(ref, { payload }); });
        }
        for (let i = chunkCount; i < stored.chunkCount; i++) {
          const ref = chunkRef(stored.ref, i);
          state.writes.push(() => { state.tx.delete(ref); });
        }
      }
      delete snapshot.data;
    }
    const document = isProofTable(table) ? { ...snapshot, proofChunks: chunkCount } : snapshot;
    state.records.set(stored.ref.path, { row, ref: stored.ref, chunkCount });
    state.writes.push(() => { if (create) state.tx.create(stored.ref, document); else state.tx.set(stored.ref, document); });
  }

  async function removeStored(table: Table, stored: Stored) {
    if (!state) throw new Error("Writes require a transaction");
    const id = stored.row.id;
    if (table === "students") {
      await store.remove("studentSessions", { studentId: id });
      await store.remove("lessonProgress", { studentId: id });
      await store.update("enrollments", { studentId: id }, { studentId: null });
      await store.update("orders", { studentId: id }, { studentId: null });
      await store.update("paymentProofs", { studentId: id }, { studentId: null });
      await store.update("orderProofs", { studentId: id }, { studentId: null });
    } else if (table === "products") {
      await store.update("orderItems", { productId: id }, { productId: null });
    } else if (table === "orders") {
      await store.remove("orderItems", { orderId: id });
      await store.remove("orderProofs", { orderId: id });
    } else if (table === "enrollments") {
      await store.remove("paymentProofs", { enrollmentId: id });
    }
    const key = keyFor(table, stored.row);
    if (key) {
      state.keys.set(key, null);
      state.writes.push(() => { state.tx.delete(keyRef(key)); });
    }
    for (let i = 0; i < stored.chunkCount; i++) {
      const ref = chunkRef(stored.ref, i);
      state.writes.push(() => { state.tx.delete(ref); });
    }
    state.records.set(stored.ref.path, null);
    state.writes.push(() => { state.tx.delete(stored.ref); });
  }

  const store: DataStore = {
    async list(table, where, options) {
      const ordered = options?.order?.length;
      // Equality filters use Firestore indexes; sort the matching rows to avoid composite indexes for UI combinations.
      let rows = await storedRows(table, where ?? {}, options?.before, ordered ? undefined : options?.limit);
      if (ordered) {
        rows = rows.sort((a, b) => {
          for (const [field, direction] of options!.order!) {
            const v = a.row[field];
            const w = b.row[field];
            const x = v instanceof Date ? v.getTime() : String(v ?? "");
            const y = w instanceof Date ? w.getTime() : String(w ?? "");
            const delta = typeof v === "number" && typeof w === "number" ? v - w : x < y ? -1 : x > y ? 1 : 0;
            if (delta) return direction === "asc" ? delta : -delta;
          }
          return a.row.id - b.row.id;
        });
        if (options?.limit !== undefined) rows = rows.slice(0, options.limit);
      }
      return await Promise.all(rows.map((entry) => isProofTable(table) && options?.includeProofData !== false ? hydrate(entry) : entry.row)) as Row<typeof table>[];
    },
    async first(table, where, options) {
      return (await store.list(table, where, { ...options, limit: 1 }))[0];
    },
    async insert(table, values, conflict = "error") {
      if (!state) return store.transaction((tx) => tx.insert(table, values, conflict));
      const rows: RecordData[] = [];
      for (const input of Array.isArray(values) ? values : [values]) {
        const fields = input as Record<string, unknown>;
        const key = keyFor(table, fields);
        if (key && !state.keys.has(key)) {
          const existing = (await state.tx.get(keyRef(key))).get("id");
          state.keys.set(key, typeof existing === "number" ? existing : null);
        }
        const existing = key ? state.keys.get(key) : null;
        if (existing != null) {
          if (conflict === "ignore") continue;
          if (conflict !== "merge") throw new DuplicateRecord();
          const stored = await byId(table, existing);
          if (!stored) throw new Error(`Unique key for ${table} has no record`);
          const row = { ...stored.row, ...fieldsFrom(table, fields) };
          stage(table, stored, row);
          rows.push(row);
          continue;
        }
        const previous = await counter(table);
        const id = typeof fields.id === "number" ? fields.id : previous + 1;
        if (invalidIdFilter({ id })) throw new Error("Invalid record ID");
        state.counters.set(table, Math.max(previous, id));
        state.changedCounters.add(table);
        const ref = entries(table).doc(String(id));
        const row = newRow(table, id, fields);
        stage(table, { ref, row, chunkCount: 0 }, row, true);
        if (key) {
          state.keys.set(key, id);
          state.writes.push(() => { state.tx.set(keyRef(key), { id }); });
        }
        rows.push(row);
      }
      return rows as Row<typeof table>[];
    },
    async update(table, where, changes) {
      if (!Object.keys(where).length) throw new Error("An update needs a filter");
      if (!state) return store.transaction((tx) => tx.update(table, where, changes));
      const rows = await storedRows(table, where);
      return rows.map((stored) => {
        const row = { ...stored.row, ...fieldsFrom(table, changes) };
        if (keyFor(table, row) !== keyFor(table, stored.row)) throw new Error("The unique key of an existing record cannot change");
        stage(table, stored, row);
        return row;
      }) as Row<typeof table>[];
    },
    async remove(table, where, options) {
      if (!Object.keys(where).length && !options?.before) throw new Error("A delete needs a filter");
      if (!state) return store.transaction((tx) => tx.remove(table, where, options));
      for (const stored of await storedRows(table, where, options?.before, options?.limit)) await removeStored(table, stored);
    },
    async transaction(work) {
      if (state) return work(store);
      return fs.runTransaction(async (tx) => {
        const workState: State = { tx, counters: new Map(), changedCounters: new Set(), keys: new Map(), records: new Map(), writes: [] };
        const output = await work(firestoreStore(fs, workState));
        // Firestore requires all transactional reads to precede all writes.
        for (const write of workState.writes) write();
        for (const table of workState.changedCounters) tx.set(counterRef(table), { lastId: workState.counters.get(table) });
        return output;
      });
    },
    async seed(table, rows) {
      if ((await counterRef(table).get()).exists) return;
      await store.transaction(async (tx) => {
        if (!await tx.first(table)) await tx.insert(table, rows, "ignore");
      });
    },
    async check() { await fs.collection("_yalla_counters").doc("health").get(); },
  };
  return store;
}
