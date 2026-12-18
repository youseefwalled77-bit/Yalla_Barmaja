import type { DataStore } from "./model";
import { openFirestore } from "./firestore";
import { openPostgres } from "./postgres";

let store: DataStore | undefined;

function activeStore() {
  if (store) return store;
  const backend = process.env.DATA_BACKEND;
  if (backend === "firestore" || (!backend && (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_CONFIG))) {
    const project = process.env.FIREBASE_PROJECT_ID || (process.env.FIRESTORE_EMULATOR_HOST ? "demo-yalla" : undefined);
    store = openFirestore(project).store;
  } else if (backend === "postgres" || !backend) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("Set DATA_BACKEND=firestore on Firebase App Hosting, or configure DATABASE_URL for the local preview");
    store = openPostgres(url).store;
  } else {
    throw new Error(`Unsupported DATA_BACKEND: ${backend}`);
  }
  return store;
}

// Initialize on the first request, never during `next build`.
export const db: DataStore = {
  list: (name, where, options) => activeStore().list(name, where, options),
  first: (name, where, options) => activeStore().first(name, where, options),
  insert: (name, values, conflict) => activeStore().insert(name, values, conflict),
  update: (name, where, changes) => activeStore().update(name, where, changes),
  remove: (name, where, options) => activeStore().remove(name, where, options),
  transaction: (work) => activeStore().transaction(work),
  seed: (name, rows) => activeStore().seed(name, rows),
  check: () => activeStore().check(),
};
