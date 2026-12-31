import logger from '../utils/logger.js';

const lastAlertAt = new Map();
const DEFAULT_COOLDOWN_MS = 15 * 60 * 1000;

/**
 * Optional, fire-and-forget admin crash / cron failure alert dispatcher.
 * Controlled entirely via env vars — zero external impact when unconfigured.
 * - OPS_ALERT_WEBHOOK_URL: Discord / Slack / generic JSON webhook URL
 * - OPS_ALERT_COOLDOWN_MS: optional dedup window (default 15 min)
 */
export async function sendOpsAlert({ key = 'general', level = 'error', title = 'JBC Server Alert', message = '', meta = null } = {}) {
  try {
    const webhookUrl = String(process.env.OPS_ALERT_WEBHOOK_URL || '').trim();
    if (!webhookUrl) return false;

    const cooldown = Number(process.env.OPS_ALERT_COOLDOWN_MS || DEFAULT_COOLDOWN_MS) || DEFAULT_COOLDOWN_MS;
    const now = Date.now();
    const prev = lastAlertAt.get(key) || 0;
    if (now - prev < cooldown) return false;
    lastAlertAt.set(key, now);

    // Keep map bounded
    if (lastAlertAt.size > 200) {
      const oldestKey = lastAlertAt.keys().next().value;
      if (oldestKey) lastAlertAt.delete(oldestKey);
    }

    const cleanMsg = String(message || '').slice(0, 1200);
    const metaLine = meta ? `\n${JSON.stringify(meta).slice(0, 500)}` : '';
    const text = `[JBC ${level.toUpperCase()}] ${title}\n${cleanMsg}${metaLine}\nTime: ${new Date().toISOString()}`;

    const isDiscord = /discord(?:app)?\.com\/api\/webhooks/i.test(webhookUrl);
    const payload = isDiscord
      ? { content: text.slice(0, 1950) }
      : { text, level, title, message: cleanMsg, meta, timestamp: new Date().toISOString() };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));
    return true;
  } catch (err) {
    logger.warn(`[OpsAlert] Could not deliver alert (${key}): ${err.message}`);
    return false;
  }
}

export default { sendOpsAlert };
