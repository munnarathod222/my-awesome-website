/**
 * Lightweight in-memory TTL cache for read-heavy aggregation endpoints.
 * Automatically expires entries after ttlMs, supports prefix invalidation on writes,
 * and exports a bounded createTtlCache() factory for heap-safe per-route caches.
 */
const store = new Map();
const inflight = new Map();

export async function withTtlCache(key, ttlMs, loader) {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && now - hit.ts < ttlMs) {
    return hit.value;
  }
  if (inflight.has(key)) {
    return inflight.get(key);
  }
  const p = Promise.resolve()
    .then(() => loader())
    .then((val) => {
      store.set(key, { ts: Date.now(), value: val });
      if (store.size > 100) {
        const oldest = store.keys().next().value;
        if (oldest !== undefined) store.delete(oldest);
      }
      inflight.delete(key);
      return val;
    })
    .catch((err) => {
      inflight.delete(key);
      throw err;
    });
  inflight.set(key, p);
  return p;
}

export function invalidateTtlPrefix(prefix) {
  for (const k of store.keys()) {
    if (k.startsWith(prefix)) store.delete(k);
  }
}

export function createTtlCache({ maxEntries = 30, defaultTtlMs = 30000 } = {}) {
  const local = new Map();
  let hits = 0;
  let misses = 0;

  return {
    get(key) {
      const entry = local.get(key);
      if (!entry) {
        misses++;
        return undefined;
      }
      if (Date.now() >= entry.exp) {
        local.delete(key);
        misses++;
        return undefined;
      }
      hits++;
      return entry.val;
    },
    set(key, val, ttlMs = defaultTtlMs) {
      local.set(key, { val, exp: Date.now() + ttlMs });
      if (local.size > maxEntries) {
        const oldest = local.keys().next().value;
        if (oldest !== undefined) local.delete(oldest);
      }
    },
    clear() {
      local.clear();
    },
    stats() {
      return { size: local.size, maxEntries, hits, misses };
    },
  };
}

export default createTtlCache;
