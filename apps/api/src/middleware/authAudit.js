import logger from '../utils/logger.js';

/**
 * Wave 3A — Safe "Log-First, Enforce-Second" API Auth Audit Middleware.
 *
 * By default AUTH_ENFORCE is NOT 'true' (LOG_ONLY mode):
 * - NEVER blocks any request (zero risk of breaking web, Android app, or webhooks).
 * - Counts & rate-limited logs unauthenticated mutating requests (POST/PUT/PATCH/DELETE).
 * - Exposes summary stats via getAuthAuditStats() so the team can verify 48h of clean logs
 *   before optionally setting AUTH_ENFORCE=true in Render env vars.
 */

const PUBLIC_ALLOWLIST_PREFIXES = [
  '/health',
  '/api/health',
  '/auth',
  '/api/auth',
  '/mobile/v1/auth',
  '/trips/public-track',
  '/api/trips/public-track',
  '/bilty',
  '/api/bilty',
  '/driver/nav-docs',
  '/driver/nav-doc-view',
  '/driver/pdfjs',
  '/driver/login',
  '/driver/auth',
  '/driver/submit-public-quote',
  '/driver/submit-inquiry',
  '/driver/applications',
  '/calendar/check-dock-closure',
  '/pod-courier/webhook',
  '/api/pod-courier/webhook',
  '/whatsapp/webhook',
  '/aisensy/webhook',
  '/quotes/public-inquiry',
  '/quotes/public-rates',
  '/shared',
  '/api/shared',
  '/invitations',
];

const PUBLIC_ALLOWLIST_REGEXES = [
  /^\/(api\/)?locations\/[^/]+\/contacts\/?$/i,
  /^\/(api\/)?driver\/trips\/[^/]+\/(location|status|lr|pod|detention)/i,
  /^\/(api\/)?driver\/location\/?$/i,
];

const auditCounters = new Map();
const lastLogAt = new Map();
const LOG_COOLDOWN_MS = 5 * 60 * 1000;

function normalizePath(p) {
  return String(p || '')
    .split('?')[0]
    .replace(/\/[a-z0-9]{15}(?=\/|$)/gi, '/:id')
    .replace(/\/TRIP-\d+/gi, '/:tripId')
    .replace(/\/\d{4,}(?=\/|$)/g, '/:num');
}

function isPublicRoute(pathStr) {
  if (PUBLIC_ALLOWLIST_PREFIXES.some((pfx) => pathStr === pfx || pathStr.startsWith(pfx + '/'))) {
    return true;
  }
  return PUBLIC_ALLOWLIST_REGEXES.some((re) => re.test(pathStr));
}

function hasAnyAuthCredential(req) {
  const auth = String(req.headers?.authorization || '').trim();
  if (/^(Bearer|Token)\s+.{8,}/i.test(auth) || auth.length > 20) return true;
  if (req.headers?.['x-driver-token']) return true;
  if (req.headers?.['x-backup-token']) return true;
  if (req.headers?.['x-webhook-secret']) return true;
  if (req.headers?.['x-api-key']) return true;
  const cookie = String(req.headers?.cookie || '');
  if (/pb_auth=|jbc_session=|token=/i.test(cookie)) return true;
  return false;
}

export function getAuthAuditStats() {
  const enforce = String(process.env.AUTH_ENFORCE || 'false').toLowerCase() === 'true';
  const rows = Array.from(auditCounters.entries())
    .map(([key, v]) => ({ route: key, count: v.count, lastSeen: v.lastSeen, lastIp: v.lastIp }))
    .sort((a, b) => b.count - a.count);
  return {
    mode: enforce ? 'ENFORCE' : 'LOG_ONLY',
    trackedRoutes: rows.length,
    routes: rows.slice(0, 100),
  };
}

export function authAuditMiddleware(req, res, next) {
  const method = String(req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }

  const rawPath = String(req.originalUrl || req.url || req.path || '').split('?')[0];
  const stripped = rawPath.replace(/^\/hcgi\/api/, '').replace(/^\/api(?=\/)/, '');
  if (isPublicRoute(rawPath) || isPublicRoute(stripped)) {
    return next();
  }

  if (hasAnyAuthCredential(req)) {
    return next();
  }

  const normKey = `${method} ${normalizePath(rawPath)}`;
  const now = Date.now();
  const prev = auditCounters.get(normKey) || { count: 0, lastSeen: '', lastIp: '' };
  prev.count += 1;
  prev.lastSeen = new Date(now).toISOString();
  prev.lastIp = req.ip || '';
  auditCounters.set(normKey, prev);
  if (auditCounters.size > 200) {
    const oldest = auditCounters.keys().next().value;
    if (oldest) auditCounters.delete(oldest);
  }

  const lastLog = lastLogAt.get(normKey) || 0;
  if (now - lastLog >= LOG_COOLDOWN_MS) {
    lastLogAt.set(normKey, now);
    logger.warn(`[AUTH_AUDIT] ${normKey} no-token (hits=${prev.count}) ip=${prev.lastIp} ua=${String(req.headers['user-agent'] || '').slice(0, 60)}`);
  }

  const enforce = String(process.env.AUTH_ENFORCE || 'false').toLowerCase() === 'true';
  if (enforce) {
    return res.status(401).json({
      success: false,
      code: 'AUTH_REQUIRED',
      error: 'Authentication required for this action.',
    });
  }

  return next();
}

export default authAuditMiddleware;
