/**
 * A small, Prisma-compatible data layer that runs entirely in the browser.
 *
 * The original app persisted to Postgres through Prisma. For the static
 * (frontend-only) build, every table lives in a single IndexedDB record and
 * the subset of the Prisma Client API the services use (where / include /
 * select / orderBy / increment / upsert / $transaction ...) is emulated here,
 * so the service layer in src/lib/api/* runs unchanged in the browser.
 *
 * Cross-tab safety: each request runs under a Web Lock and reloads the
 * database when another tab has written since (version bump in localStorage).
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

type Row = Record<string, any>;

export type ModelName =
  | "user"
  | "stay22ApiCall"
  | "hotelSnapshot"
  | "packOpen"
  | "cityPackClaim"
  | "coinPurchase"
  | "savedCard"
  | "tournament"
  | "presentationRecap"
  | "presentationAudio"
  | "presentationUsage"
  | "duel"
  | "karaokeDuel"
  | "karaokeSongAudio"
  | "karaokeUsage";
type Args = Record<string, any>;

interface RelationSpec {
  model: ModelName;
  from: string;
  to: string;
  many: boolean;
}

interface ModelSpec {
  id: string;
  generatedId: boolean;
  updatedAt: boolean;
  defaults: () => Row;
  relations: Record<string, RelationSpec>;
  /** Large audit-only fields we don't keep in the browser. */
  dropOnWrite?: string[];
}

const now = () => new Date();
const one = (model: ModelName, from: string, to = "id"): RelationSpec => ({ model, from, to, many: false });
const many = (model: ModelName, to: string, from = "id"): RelationSpec => ({ model, from, to, many: true });

const MODELS = {
  user: {
    id: "id",
    generatedId: true,
    updatedAt: true,
    defaults: () => ({
      email: null,
      avatarUrl: null,
      bio: "Looking for a hotel for my next",
      wins: 0,
      losses: 0,
      currentWinStreak: 0,
      bestWinStreak: 0,
      currency: 500,
      xp: 0,
      level: 1,
      packsOpened: 0,
      matchesPlayed: 0,
      mvpCount: 0,
      numberOfKids: 0,
      homeCity: null,
      defaultAdults: 2,
      lastLoginAt: now(),
      createdAt: now(),
    }),
    relations: {
      cards: many("savedCard", "userId"),
      packOpens: many("packOpen", "userId"),
      cityClaims: many("cityPackClaim", "userId"),
      tournaments: many("tournament", "userId"),
      apiCalls: many("stay22ApiCall", "userId"),
      coinPurchases: many("coinPurchase", "userId"),
    },
  },
  stay22ApiCall: {
    id: "id",
    generatedId: true,
    updatedAt: false,
    defaults: () => ({ userId: null, createdAt: now() }),
    relations: {
      user: one("user", "userId"),
      snapshots: many("hotelSnapshot", "sourceApiCallId"),
      tournaments: many("tournament", "searchApiCallId"),
      packOpens: many("packOpen", "searchApiCallId"),
    },
    dropOnWrite: ["responseBody"],
  },
  hotelSnapshot: {
    id: "id",
    generatedId: true,
    updatedAt: false,
    defaults: () => ({ createdAt: now() }),
    relations: {
      sourceApiCall: one("stay22ApiCall", "sourceApiCallId"),
      cards: many("savedCard", "snapshotId"),
    },
  },
  packOpen: {
    id: "id",
    generatedId: true,
    updatedAt: false,
    defaults: () => ({ createdAt: now() }),
    relations: {
      user: one("user", "userId"),
      searchApiCall: one("stay22ApiCall", "searchApiCallId"),
    },
  },
  cityPackClaim: {
    id: "id",
    generatedId: true,
    updatedAt: false,
    defaults: () => ({ createdAt: now() }),
    relations: { user: one("user", "userId") },
  },
  coinPurchase: {
    id: "id",
    generatedId: true,
    updatedAt: true,
    defaults: () => ({
      stripePaymentIntentId: null,
      status: "pending",
      fulfilledAt: null,
      createdAt: now(),
    }),
    relations: { user: one("user", "userId") },
  },
  savedCard: {
    id: "id",
    generatedId: true,
    updatedAt: true,
    defaults: () => ({
      edition: 1,
      xp: 0,
      trophies: 0,
      wins: 0,
      losses: 0,
      timesMvp: 0,
      dateAcquired: now(),
      createdAt: now(),
    }),
    relations: {
      user: one("user", "userId"),
      snapshot: one("hotelSnapshot", "snapshotId"),
    },
  },
  tournament: {
    id: "id",
    generatedId: true,
    updatedAt: false,
    defaults: () => ({ createdAt: now() }),
    relations: {
      user: one("user", "userId"),
      searchApiCall: one("stay22ApiCall", "searchApiCallId"),
      presentationRecap: one("presentationRecap", "id", "tournamentId"),
    },
  },
  presentationRecap: {
    id: "tournamentId",
    generatedId: false,
    updatedAt: false,
    defaults: () => ({ createdAt: now() }),
    relations: { tournament: one("tournament", "tournamentId") },
  },
  presentationAudio: {
    id: "cacheKey",
    generatedId: false,
    updatedAt: false,
    defaults: () => ({ createdAt: now() }),
    relations: {},
  },
  presentationUsage: {
    id: "period",
    generatedId: false,
    updatedAt: true,
    defaults: () => ({ characterCount: 0, generationCount: 0 }),
    relations: {},
  },
  duel: {
    id: "id",
    generatedId: true,
    updatedAt: true,
    defaults: () => ({
      player2Id: null,
      player2CardIds: null,
      turnPlayerId: null,
      rounds: [],
      player1Wins: 0,
      player2Wins: 0,
      winnerId: null,
      createdAt: now(),
    }),
    relations: {
      player1: one("user", "player1Id"),
      player2: one("user", "player2Id"),
      bonusKaraoke: one("karaokeDuel", "id", "sourceDuelId"),
    },
  },
  karaokeDuel: {
    id: "id",
    generatedId: true,
    updatedAt: true,
    defaults: () => ({
      player1CardId: null,
      player2CardId: null,
      player1Lyrics: null,
      player2Lyrics: null,
      player1AudioCacheKey: null,
      player2AudioCacheKey: null,
      player1LoudnessScore: null,
      player2LoudnessScore: null,
      winnerId: null,
      verdict: null,
      createdAt: now(),
    }),
    relations: {
      sourceDuel: one("duel", "sourceDuelId"),
      player1: one("user", "player1Id"),
      player2: one("user", "player2Id"),
    },
  },
  karaokeSongAudio: {
    id: "cacheKey",
    generatedId: false,
    updatedAt: false,
    defaults: () => ({ createdAt: now() }),
    relations: {},
  },
  karaokeUsage: {
    id: "period",
    generatedId: false,
    updatedAt: true,
    defaults: () => ({ generationCount: 0 }),
    relations: {},
  },
} satisfies Record<ModelName, ModelSpec>;
type Tables = Record<ModelName, Row[]>;

function emptyTables(): Tables {
  return Object.fromEntries(Object.keys(MODELS).map((name) => [name, []])) as unknown as Tables;
}

let tables: Tables | null = null;
let loadedVersion: string | null = null;
let dirty = false;

function db(): Tables {
  if (!tables) throw new Error("Local database accessed outside withDb()");
  return tables;
}

function spec(model: ModelName): ModelSpec {
  return MODELS[model];
}

function newId(): string {
  const random = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) =>
    b.toString(36).padStart(2, "0"),
  ).join("");
  return `c${Date.now().toString(36)}${random}`.slice(0, 25);
}

const clone = <T>(value: T): T => structuredClone(value);

// ---------- where / orderBy ----------

const FILTER_KEYS = new Set([
  "equals", "in", "notIn", "not", "gt", "gte", "lt", "lte", "contains", "startsWith", "endsWith",
]);

const comparable = (value: any) => (value instanceof Date ? value.getTime() : value);

function isPlainObject(value: unknown): value is Record<string, any> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    !(value instanceof Date) &&
    !(value instanceof Uint8Array)
  );
}

function valueEquals(a: any, b: any): boolean {
  if (a === undefined) a = null;
  if (b === undefined) b = null;
  return comparable(a) === comparable(b);
}

function matchFilter(value: any, filter: Record<string, any>): boolean {
  for (const [op, operand] of Object.entries(filter)) {
    if (operand === undefined) continue;
    const v = comparable(value);
    const o = comparable(operand);
    switch (op) {
      case "equals": if (!valueEquals(value, operand)) return false; break;
      case "in": if (!operand.some((x: any) => valueEquals(value, x))) return false; break;
      case "notIn": if (operand.some((x: any) => valueEquals(value, x))) return false; break;
      case "not":
        if (isPlainObject(operand) ? matchFilter(value, operand) : valueEquals(value, operand)) return false;
        break;
      case "gt": if (!(value != null && v > o)) return false; break;
      case "gte": if (!(value != null && v >= o)) return false; break;
      case "lt": if (!(value != null && v < o)) return false; break;
      case "lte": if (!(value != null && v <= o)) return false; break;
      case "contains": if (typeof value !== "string" || !value.includes(operand)) return false; break;
      case "startsWith": if (typeof value !== "string" || !value.startsWith(operand)) return false; break;
      case "endsWith": if (typeof value !== "string" || !value.endsWith(operand)) return false; break;
    }
  }
  return true;
}

function matches(row: Row, where: Args | undefined): boolean {
  if (!where) return true;
  for (const [key, cond] of Object.entries(where)) {
    if (cond === undefined) continue;
    if (key === "OR") {
      if (!(cond as Args[]).some((w) => matches(row, w))) return false;
    } else if (key === "AND") {
      const all = Array.isArray(cond) ? cond : [cond];
      if (!all.every((w) => matches(row, w))) return false;
    } else if (key === "NOT") {
      const all = Array.isArray(cond) ? cond : [cond];
      if (all.some((w) => matches(row, w))) return false;
    } else if (isPlainObject(cond)) {
      const keys = Object.keys(cond);
      const isFilter = keys.length > 0 && keys.every((k) => FILTER_KEYS.has(k));
      // Compound unique selectors (e.g. userId_normalizedCity) nest a plain where.
      if (isFilter ? !matchFilter(row[key], cond) : !matches(row, cond)) return false;
    } else if (!valueEquals(row[key], cond)) {
      return false;
    }
  }
  return true;
}

function sortRows(rows: Row[], orderBy: Args | Args[] | undefined): Row[] {
  if (!orderBy) return rows;
  const orders = (Array.isArray(orderBy) ? orderBy : [orderBy]).flatMap((o) => Object.entries(o));
  return [...rows].sort((a, b) => {
    for (const [field, direction] of orders) {
      const av = comparable(a[field]);
      const bv = comparable(b[field]);
      if (av === bv) continue;
      const result = av == null ? -1 : bv == null ? 1 : av < bv ? -1 : 1;
      return direction === "desc" ? -result : result;
    }
    return 0;
  });
}

// ---------- shaping (select / include) ----------

function relatedRows(model: ModelName, row: Row, relation: RelationSpec): Row[] {
  const key = row[relation.from];
  if (key == null) return [];
  return db()[relation.model].filter((r) => valueEquals(r[relation.to], key));
}

function loadRelation(model: ModelName, row: Row, name: string, args: true | Args) {
  const relation = spec(model).relations[name];
  if (!relation) throw new Error(`Unknown relation ${model}.${name}`);
  const nested = args === true ? {} : args;
  let rows = relatedRows(model, row, relation);
  if (relation.many) {
    rows = sortRows(rows.filter((r) => matches(r, nested.where)), nested.orderBy);
    if (nested.skip) rows = rows.slice(nested.skip);
    if (nested.take != null) rows = rows.slice(0, nested.take);
    return rows.map((r) => shape(relation.model, r, nested));
  }
  return rows[0] ? shape(relation.model, rows[0], nested) : null;
}

function shape(model: ModelName, row: Row, args: Args = {}): Row {
  const relations = spec(model).relations;
  if (args.select) {
    const out: Row = {};
    for (const [key, value] of Object.entries(args.select)) {
      if (!value) continue;
      out[key] = key in relations ? loadRelation(model, row, key, value as true | Args) : clone(row[key]);
    }
    return out;
  }
  const out = clone(row);
  if (args.include) {
    for (const [key, value] of Object.entries(args.include)) {
      if (value) out[key] = loadRelation(model, row, key, value as true | Args);
    }
  }
  return out;
}

// ---------- writes ----------

const UPDATE_OPS = new Set(["set", "increment", "decrement", "multiply", "divide"]);

function applyData(model: ModelName, row: Row, data: Args): { nested: [string, Args][] } {
  const relations = spec(model).relations;
  const nested: [string, Args][] = [];
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue;
    if (key in relations) {
      nested.push([key, value]);
      continue;
    }
    const keys = isPlainObject(value) ? Object.keys(value) : [];
    if (keys.length > 0 && keys.every((k) => UPDATE_OPS.has(k))) {
      const op = value as Args;
      let current = row[key] ?? 0;
      if (op.set !== undefined) current = op.set;
      if (op.increment !== undefined) current += op.increment;
      if (op.decrement !== undefined) current -= op.decrement;
      if (op.multiply !== undefined) current *= op.multiply;
      if (op.divide !== undefined) current /= op.divide;
      row[key] = current;
    } else {
      row[key] = clone(value);
    }
  }
  for (const field of spec(model).dropOnWrite ?? []) {
    if (field in row) row[field] = null;
  }
  if (spec(model).updatedAt) row.updatedAt = now();
  return { nested };
}

function insert(model: ModelName, data: Args): Row {
  const s = spec(model);
  const row: Row = { ...s.defaults() };
  if (s.generatedId) row[s.id] = newId();
  const { nested } = applyData(model, row, data);
  if (s.generatedId && data[s.id]) row[s.id] = data[s.id];
  db()[model].push(row);
  dirty = true;
  for (const [name, write] of nested) {
    const relation = s.relations[name];
    if (relation.many && write.create) {
      const children = Array.isArray(write.create) ? write.create : [write.create];
      for (const child of children) insert(relation.model, { ...child, [relation.to]: row[relation.from] });
    } else if (!relation.many && write.connect) {
      row[relation.from] = write.connect[relation.to];
    }
  }
  return row;
}

function findRows(model: ModelName, args: Args = {}): Row[] {
  let rows = sortRows(db()[model].filter((r) => matches(r, args.where)), args.orderBy);
  if (args.skip) rows = rows.slice(args.skip);
  if (args.take != null) rows = rows.slice(0, args.take);
  return rows;
}

class NotFoundError extends Error {
  code = "P2025";
}

function delegate(model: ModelName) {
  const first = (args: Args = {}) => findRows(model, args)[0];
  const orThrow = (row: Row | undefined, args: Args) => {
    if (!row) throw new NotFoundError(`No ${model} record found`);
    return shape(model, row, args);
  };
  return {
    async findUnique(args: Args) {
      const row = first(args);
      return row ? shape(model, row, args) : null;
    },
    async findUniqueOrThrow(args: Args) {
      return orThrow(first(args), args);
    },
    async findFirst(args: Args = {}) {
      const row = first(args);
      return row ? shape(model, row, args) : null;
    },
    async findFirstOrThrow(args: Args = {}) {
      return orThrow(first(args), args);
    },
    async findMany(args: Args = {}) {
      return findRows(model, args).map((row) => shape(model, row, args));
    },
    async count(args: Args = {}) {
      return findRows(model, args).length;
    },
    async create(args: Args) {
      return shape(model, insert(model, args.data), args);
    },
    async createMany(args: Args) {
      const items = Array.isArray(args.data) ? args.data : [args.data];
      items.forEach((item: Args) => insert(model, item));
      return { count: items.length };
    },
    async update(args: Args) {
      const row = first({ where: args.where });
      if (!row) throw new NotFoundError(`No ${model} record found to update`);
      applyData(model, row, args.data);
      dirty = true;
      return shape(model, row, args);
    },
    async updateMany(args: Args) {
      const rows = findRows(model, { where: args.where });
      rows.forEach((row) => applyData(model, row, args.data));
      if (rows.length > 0) dirty = true;
      return { count: rows.length };
    },
    async upsert(args: Args) {
      const row = first({ where: args.where });
      if (row) {
        applyData(model, row, args.update);
        dirty = true;
        return shape(model, row, args);
      }
      return shape(model, insert(model, args.create), args);
    },
    async delete(args: Args) {
      const row = first({ where: args.where });
      if (!row) throw new NotFoundError(`No ${model} record found to delete`);
      db()[model] = db()[model].filter((r) => r !== row);
      dirty = true;
      return clone(row);
    },
    async deleteMany(args: Args = {}) {
      const before = db()[model].length;
      db()[model] = db()[model].filter((r) => !matches(r, args.where));
      const count = before - db()[model].length;
      if (count > 0) dirty = true;
      return { count };
    },
  };
}

type Delegate = ReturnType<typeof delegate>;
type AnyDelegate = { [K in Exclude<keyof Delegate, "findMany">]: (...args: any[]) => Promise<any> } & {
  findMany(args?: Args): Promise<any[]>;
};

export type LocalDb = { [K in ModelName]: AnyDelegate } & {
  $transaction<T>(input: (tx: LocalDb) => Promise<T>): Promise<T>;
  $transaction<T>(input: Promise<T>[]): Promise<T[]>;
};

const delegates = Object.fromEntries(
  (Object.keys(MODELS) as ModelName[]).map((name) => [name, delegate(name)]),
) as unknown as { [K in ModelName]: AnyDelegate };

export const prisma: LocalDb = {
  ...delegates,
  async $transaction(input: any): Promise<any> {
    if (Array.isArray(input)) return Promise.all(input);
    const snapshot = clone(db());
    try {
      return await input(prisma);
    } catch (error) {
      tables = snapshot;
      throw error;
    }
  },
};

// ---------- persistence ----------

const IDB_NAME = "check-in-champions";
const IDB_STORE = "kv";
const IDB_KEY = "db";
const VERSION_KEY = "cic-db-version";

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const request = indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(IDB_STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

let idbPromise: Promise<IDBDatabase | null> | null = null;
const idb = () => (idbPromise ??= openIdb());

async function idbGet(): Promise<Tables | undefined> {
  const handle = await idb();
  if (!handle) return undefined;
  return new Promise((resolve) => {
    const request = handle.transaction(IDB_STORE).objectStore(IDB_STORE).get(IDB_KEY);
    request.onsuccess = () => resolve(request.result as Tables | undefined);
    request.onerror = () => resolve(undefined);
  });
}

async function idbPut(value: Tables): Promise<void> {
  const handle = await idb();
  if (!handle) return;
  await new Promise<void>((resolve, reject) => {
    const tx = handle.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put(value, IDB_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function storedVersion(): string | null {
  try {
    return localStorage.getItem(VERSION_KEY);
  } catch {
    return null;
  }
}

async function ensureLoaded() {
  const version = storedVersion();
  if (tables && version === loadedVersion) return;
  const stored = await idbGet();
  tables = { ...emptyTables(), ...(stored ?? {}) };
  loadedVersion = version;
}

async function persist() {
  if (!dirty || !tables) return;
  dirty = false;
  await idbPut(tables);
  const version = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  try {
    localStorage.setItem(VERSION_KEY, version);
  } catch {
    // Storage may be unavailable (private mode); in-memory state still works.
  }
  loadedVersion = version;
}

let tabQueue: Promise<unknown> = Promise.resolve();

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    return navigator.locks.request("cic-local-db", fn) as Promise<T>;
  }
  const run = tabQueue.then(fn, fn);
  tabQueue = run.catch(() => undefined);
  return run;
}

/** Run one unit of work (one API request) against the local database. */
export function withDb<T>(fn: () => Promise<T>): Promise<T> {
  return withLock(async () => {
    await ensureLoaded();
    try {
      return await fn();
    } finally {
      await persist();
    }
  });
}
