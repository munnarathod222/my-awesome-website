/**
 * Lightweight in-memory TTL cache for read-heavy aggregation endpoints.
 * Automatically expires entries after ttlMs and supports prefix invalidation on writes.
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
