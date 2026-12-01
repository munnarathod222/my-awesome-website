/**
 * supabaseWorkforceClient.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-only Supabase PostgREST client for Biometric Attendance & Workforce.
 * Uses SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY exclusively on the backend.
 * Never exposes secrets to frontend bundles and never falls back to mock data
 * in production.
 */

const DEFAULT_SUPABASE_URL = 'https://bwyashgnriarmuhosqov.supabase.co';

export function WorkforceStorageError(code = 'SUPABASE_UNAVAILABLE', message = 'Workforce database unavailable', status = 503) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  return err;
}

let testOverrideClient = null;
export function __setTestWorkforceClient(client) {
  testOverrideClient = client || null;
}

export function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL).trim().replace(/\/+$/, '');
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_KEY ||
    process.env.SUPABASE_SECRET ||
    ''
  ).trim();
  return { url, key, configured: Boolean(url && key) };
}

export function createWorkforceClient({ url, key, fetcher = fetch } = {}) {
  const cfg = url && key ? { url: url.replace(/\/+$/, ''), key, configured: true } : getSupabaseConfig();

  function assertConfigured() {
    if (!cfg.configured) {
      throw WorkforceStorageError(
        'SUPABASE_NOT_CONFIGURED',
        'Supabase service role key is not configured on backend server.',
        503
      );
    }
    const parsed = new URL(cfg.url);
    if (parsed.protocol !== 'https:' && !parsed.hostname.includes('localhost') && parsed.hostname !== '127.0.0.1') {
      throw WorkforceStorageError('SUPABASE_INVALID_URL', 'Supabase URL must use HTTPS.', 503);
    }
  }

  async function request(table, { method = 'GET', query = {}, body, prefer = 'return=representation', countExact = false } = {}) {
    assertConfigured();
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') qs.append(k, String(v));
    }
    const queryStr = qs.toString();
    const endpoint = `${cfg.url}/rest/v1/${encodeURIComponent(table)}${queryStr ? `?${queryStr}` : ''}`;

    const headers = {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      'Content-Type': 'application/json',
      Prefer: countExact ? `${prefer},count=exact` : prefer,
    };

    let response;
    try {
      response = await fetcher(endpoint, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
      });
    } catch (netErr) {
      throw WorkforceStorageError('SUPABASE_NETWORK_ERROR', `Database request failed: ${netErr.message}`, 503);
    }

    const contentRange = response.headers?.get?.('content-range') || '';
    const text = await response.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch { data = text; }
    }

    if (!response.ok) {
      const msg = (data && (data.message || data.error_description || data.hint)) || `Supabase error (${response.status})`;
      if (response.status === 404 || (typeof msg === 'string' && msg.includes('Could not find the table'))) {
        throw WorkforceStorageError('SCHEMA_NOT_MIGRATED', `Supabase table "${table}" is not initialized yet. Run migration 20261201_biometric_attendance.sql.`, 503);
      }
      if (response.status === 409 || (data && data.code === '23505')) {
        throw WorkforceStorageError('CONFLICT', msg, 409);
      }
      throw WorkforceStorageError('SUPABASE_QUERY_ERROR', msg, response.status >= 400 && response.status < 500 ? response.status : 502);
    }

    let total = null;
    if (contentRange.includes('/')) {
      const totalPart = contentRange.split('/')[1];
      if (totalPart && totalPart !== '*') total = Number(totalPart);
    }
    return countExact ? { rows: Array.isArray(data) ? data : [], total } : data;
  }

  return {
    isConfigured: () => cfg.configured,
    select: (table, query = {}, opts = {}) => request(table, { method: 'GET', query, ...opts }),
    selectWithCount: (table, query = {}) => request(table, { method: 'GET', query, countExact: true }),
    insert: (table, payload, query = {}) => request(table, { method: 'POST', query, body: payload }),
    upsert: (table, payload, onConflict, query = {}) =>
      request(table, {
        method: 'POST',
        query: onConflict ? { ...query, on_conflict: onConflict } : query,
        body: payload,
        prefer: 'resolution=merge-duplicates,return=representation',
      }),
    insertIgnoreDuplicates: (table, payload, onConflict) =>
      request(table, {
        method: 'POST',
        query: onConflict ? { on_conflict: onConflict } : {},
        body: payload,
        prefer: 'resolution=ignore-duplicates,return=representation',
      }),
    update: (table, query, payload) => request(table, { method: 'PATCH', query, body: payload }),
    remove: (table, query) => request(table, { method: 'DELETE', query }),
    rpc: async (fnName, params = {}) => {
      assertConfigured();
      const endpoint = `${cfg.url}/rest/v1/rpc/${encodeURIComponent(fnName)}`;
      const response = await fetcher(endpoint, {
        method: 'POST',
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
        signal: AbortSignal.timeout(15000),
      });
      const text = await response.text();
      let data = null;
      if (text) {
        try { data = JSON.parse(text); } catch { data = text; }
      }
      if (!response.ok) {
        const msg = (data && (data.message || data.hint || data.details)) || `RPC error (${response.status})`;
        if (response.status === 404 || (typeof msg === 'string' && msg.includes('Could not find the function'))) {
          throw WorkforceStorageError('SCHEMA_NOT_MIGRATED', `Supabase RPC "${fnName}" is not initialized yet. Run migration 20261204_production_ops_finance_rules.sql.`, 503);
        }
        throw WorkforceStorageError('SUPABASE_RPC_ERROR', msg, response.status >= 400 && response.status < 500 ? response.status : 502);
      }
      return data;
    },
  };
}

export function getWorkforceDb() {
  if (testOverrideClient) return testOverrideClient;
  return createWorkforceClient();
}

export default getWorkforceDb;
