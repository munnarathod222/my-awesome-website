/**
 * Lightweight bounded in-memory TTL cache to protect Render's 256 MB Node heap
 * on heavy getFullList() aggregate routes (truck-pnl, tax/summary, analytics).
 */
export function createTtlCache({ maxEntries = 30, defaultTtlMs = 30000 } = {}) {
  const store = new Map();
  let hits = 0;
  let misses = 0;

  return {
    get(key) {
      const entry = store.get(key);
      if (!entry) {
        misses++;
        return undefined;
      }
      if (Date.now() >= entry.exp) {
        store.delete(key);
        misses++;
        return undefined;
      }
      hits++;
      return entry.val;
    },
    set(key, val, ttlMs = defaultTtlMs) {
      store.set(key, { val, exp: Date.now() + ttlMs });
      if (store.size > maxEntries) {
        const oldest = store.keys().next().value;
        if (oldest !== undefined) store.delete(oldest);
      }
    },
    clear() {
      store.clear();
    },
    stats() {
      return { size: store.size, maxEntries, hits, misses };
    },
  };
}

export default createTtlCache;
