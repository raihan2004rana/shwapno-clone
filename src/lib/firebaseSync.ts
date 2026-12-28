import { FirebaseConfig, StoreDatabase, SyncStatus } from "./types";

export const DEFAULT_FIREBASE_CONFIG: FirebaseConfig = {
  enabled: true,
  mode: "firestore",
  apiKey: "DEMO_API_KEY",
  authDomain: "demo-shwapno.firebaseapp.com",
  databaseURL: "https://demo-shwapno-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "demo-shwapno",
  storageBucket: "demo-shwapno.appspot.com",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:demo000000000000",
  collectionPrefix: "shwapno_v1",
};

const DB_STORAGE_KEY = "shwapno_store_db_v11";
const SYNC_COLLECTIONS: (keyof StoreDatabase)[] = [
  "products",
  "categories",
  "banners",
  "coupons",
  "orders",
  "branches",
  "reviews",
  "announcements",
  "jobs",
  "applicants",
  "customers",
  "loyaltyTiers",
  "auditLogs",
];

export function getActiveFirebaseConfig(): FirebaseConfig {
  if (typeof window !== "undefined") {
    const winCfg = (window as unknown as { __FIREBASE_CONFIG__?: Partial<FirebaseConfig> })
      .__FIREBASE_CONFIG__;
    if (winCfg && typeof winCfg === "object") {
      return {
        ...DEFAULT_FIREBASE_CONFIG,
        ...winCfg,
      };
    }
  }
  return DEFAULT_FIREBASE_CONFIG;
}

export function isDemoFirebaseConfig(cfg: FirebaseConfig): boolean {
  if (!cfg.enabled) return true;
  if (!cfg.apiKey || cfg.apiKey.startsWith("DEMO_") || cfg.apiKey.includes("REPLACE_")) return true;
  if (!cfg.projectId || cfg.projectId.startsWith("demo-") || cfg.projectId.includes("your-project")) return true;
  if (cfg.mode === "rtdb" && (!cfg.databaseURL || cfg.databaseURL.includes("demo-"))) return true;
  return false;
}

// =========================================================================
// Firestore REST Value Serialization / Deserialization
// =========================================================================
type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { stringValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

function toFirestoreValue(val: unknown): FirestoreValue {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    if (Number.isInteger(val)) return { integerValue: String(val) };
    return { doubleValue: val };
  }
  if (typeof val === "string") return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((item) => toFirestoreValue(item)) } };
  }
  if (typeof val === "object") {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val) return null;
  if ("nullValue" in val) return null;
  if ("booleanValue" in val) return val.booleanValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("stringValue" in val) return val.stringValue;
  if ("arrayValue" in val) {
    return (val.arrayValue.values ?? []).map((v) => fromFirestoreValue(v));
  }
  if ("mapValue" in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields ?? {})) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return null;
}

function safeDocId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120);
}

// =========================================================================
// LocalStorage Persistence (always active as offline cache + demo DB)
// =========================================================================
export function readLocalDB(): StoreDatabase | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoreDatabase;
    if (!parsed || !Array.isArray(parsed.products)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeLocalDB(db: StoreDatabase): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Handle quota exceeded gracefully without crashing UI
  }
}

export function getStorageKey(): string {
  return DB_STORAGE_KEY;
}

// =========================================================================
// Cloud REST Sync (Firestore or RTDB) — Strictly bypassed in demo mode
// =========================================================================
export function getInitialSyncStatus(): SyncStatus {
  const cfg = getActiveFirebaseConfig();
  const isDemo = isDemoFirebaseConfig(cfg);
  if (isDemo) {
    return {
      mode: "offline-demo",
      isDemo: true,
      state: "local",
      lastSyncedAt: null,
      message: "Offline demo mode (localStorage). Replace window.__FIREBASE_CONFIG__ for live sync.",
    };
  }
  return {
    mode: cfg.mode,
    isDemo: false,
    state: "syncing",
    lastSyncedAt: null,
    message: `Connecting to Firebase ${cfg.mode.toUpperCase()}...`,
  };
}

async function fetchCollectionFirestore(cfg: FirebaseConfig, colName: string): Promise<unknown[] | null> {
  const prefix = cfg.collectionPrefix || "shwapno_v1";
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/${encodeURIComponent(prefix + "_" + colName)}?pageSize=300&key=${encodeURIComponent(cfg.apiKey)}`;
  const res = await fetch(url);
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`Firestore GET ${colName} failed (${res.status})`);
  const data = (await res.json()) as {
    documents?: Array<{ fields?: Record<string, FirestoreValue> }>;
  };
  if (!data.documents || data.documents.length === 0) return [];
  return data.documents.map((doc) => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(doc.fields ?? {})) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  });
}

async function writeDocFirestore(
  cfg: FirebaseConfig,
  colName: string,
  docId: string,
  payload: Record<string, unknown>
): Promise<void> {
  const prefix = cfg.collectionPrefix || "shwapno_v1";
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/${encodeURIComponent(prefix + "_" + colName)}/${encodeURIComponent(safeDocId(docId))}?key=${encodeURIComponent(cfg.apiKey)}`;
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(payload)) {
    if (v !== undefined) fields[k] = toFirestoreValue(v);
  }
  const res = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) throw new Error(`Firestore PATCH ${colName}/${docId} failed (${res.status})`);
}

async function deleteDocFirestore(cfg: FirebaseConfig, colName: string, docId: string): Promise<void> {
  const prefix = cfg.collectionPrefix || "shwapno_v1";
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/${encodeURIComponent(prefix + "_" + colName)}/${encodeURIComponent(safeDocId(docId))}?key=${encodeURIComponent(cfg.apiKey)}`;
  await fetch(url, { method: "DELETE" });
}

async function fetchRTDB(cfg: FirebaseConfig): Promise<Partial<StoreDatabase> | null> {
  const base = (cfg.databaseURL || "").replace(/\/$/, "");
  const prefix = cfg.collectionPrefix || "shwapno_v1";
  const res = await fetch(`${base}/${prefix}.json`);
  if (!res.ok) throw new Error(`RTDB GET failed (${res.status})`);
  const data = (await res.json()) as Partial<StoreDatabase> | null;
  return data;
}

async function putRTDB(cfg: FirebaseConfig, db: StoreDatabase): Promise<void> {
  const base = (cfg.databaseURL || "").replace(/\/$/, "");
  const prefix = cfg.collectionPrefix || "shwapno_v1";
  const res = await fetch(`${base}/${prefix}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(db),
  });
  if (!res.ok) throw new Error(`RTDB PUT failed (${res.status})`);
}

export async function pullOrSeedRemoteDB(
  seed: StoreDatabase
): Promise<{ db: StoreDatabase; status: SyncStatus }> {
  const cfg = getActiveFirebaseConfig();
  if (isDemoFirebaseConfig(cfg)) {
    const local = readLocalDB() ?? seed;
    writeLocalDB(local);
    return {
      db: local,
      status: getInitialSyncStatus(),
    };
  }

  try {
    if (cfg.mode === "rtdb") {
      const remote = await fetchRTDB(cfg);
      if (!remote || !Array.isArray(remote.products) || remote.products.length === 0) {
        await putRTDB(cfg, seed);
        writeLocalDB(seed);
        return {
          db: seed,
          status: {
            mode: "rtdb",
            isDemo: false,
            state: "synced",
            lastSyncedAt: new Date().toISOString(),
            message: "Firebase RTDB auto-seeded & synced live.",
          },
        };
      }
      const merged: StoreDatabase = { ...seed, ...remote };
      writeLocalDB(merged);
      return {
        db: merged,
        status: {
          mode: "rtdb",
          isDemo: false,
          state: "synced",
          lastSyncedAt: new Date().toISOString(),
          message: "Live synced with Firebase Realtime Database.",
        },
      };
    }

    // Firestore mode
    const merged: StoreDatabase = { ...seed };
    let seededAny = false;
    for (const col of SYNC_COLLECTIONS) {
      const rows = await fetchCollectionFirestore(cfg, col);
      const localList = seed[col] as unknown as Array<{ id: string }>;
      if (!rows || rows.length === 0) {
        if (Array.isArray(localList) && localList.length > 0) {
          seededAny = true;
          await Promise.all(
            localList.slice(0, 60).map((item) =>
              writeDocFirestore(cfg, col, item.id, item as unknown as Record<string, unknown>)
            )
          );
        }
      } else {
        (merged as unknown as Record<string, unknown>)[col] = rows;
      }
    }
    merged.updatedAt = new Date().toISOString();
    writeLocalDB(merged);
    return {
      db: merged,
      status: {
        mode: "firestore",
        isDemo: false,
        state: "synced",
        lastSyncedAt: new Date().toISOString(),
        message: seededAny
          ? "Firebase Firestore auto-seeded & synced live."
          : "Live synced with Firebase Firestore.",
      },
    };
  } catch (err) {
    const local = readLocalDB() ?? seed;
    return {
      db: local,
      status: {
        mode: cfg.mode,
        isDemo: false,
        state: "error",
        lastSyncedAt: null,
        message: `Sync error (falling back to localStorage): ${err instanceof Error ? err.message : "Network error"}`,
      },
    };
  }
}

export async function pushCollectionDoc(
  col: keyof StoreDatabase,
  doc: { id: string } & Record<string, unknown>,
  fullDB: StoreDatabase
): Promise<boolean> {
  const cfg = getActiveFirebaseConfig();
  if (isDemoFirebaseConfig(cfg)) return false;
  try {
    if (cfg.mode === "rtdb") {
      await putRTDB(cfg, fullDB);
      return true;
    }
    await writeDocFirestore(cfg, col, doc.id, doc);
    return true;
  } catch {
    return false;
  }
}

export async function removeCollectionDoc(
  col: keyof StoreDatabase,
  docId: string,
  fullDB: StoreDatabase
): Promise<boolean> {
  const cfg = getActiveFirebaseConfig();
  if (isDemoFirebaseConfig(cfg)) return false;
  try {
    if (cfg.mode === "rtdb") {
      await putRTDB(cfg, fullDB);
      return true;
    }
    await deleteDocFirestore(cfg, col, docId);
    return true;
  } catch {
    return false;
  }
}
