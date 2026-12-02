/**
 * maps.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Lightweight Google Maps Platform proxy for Type & Search Route Widget.
 * Uses GOOGLE_MAPS_API_KEY (server) and GOOGLE_MAPS_BROWSER_KEY (optional).
 */

import express from 'express';

const router = express.Router();
const routeCache = new Map();

function getServerKey() {
  return String(process.env.GOOGLE_MAPS_API_KEY || '').trim();
}

function getBrowserKey() {
  return String(process.env.GOOGLE_MAPS_BROWSER_KEY || process.env.GOOGLE_MAPS_API_KEY || '').trim();
}

router.get('/config', (req, res) => {
  const browserKey = getBrowserKey();
  res.json({
    success: true,
    enabled: Boolean(browserKey),
    browserKey,
  });
});

router.post('/route', async (req, res) => {
  const origin = String(req.body?.origin || '').trim();
  const destination = String(req.body?.destination || '').trim();
  if (!origin || !destination) {
    return res.status(400).json({ success: false, error: 'Origin and destination are required.' });
  }

  const key = getServerKey();
  if (!key) {
    return res.status(503).json({
      success: false,
      code: 'MAPS_KEY_MISSING',
      error: 'GOOGLE_MAPS_API_KEY is not configured in Render environment variables.',
    });
  }

  const cacheKey = `${origin.toLowerCase()}|${destination.toLowerCase()}`;
  const cached = routeCache.get(cacheKey);
  if (cached && (Date.now() - cached.ts) < 24 * 3600 * 1000) {
    return res.json({ success: true, cached: true, ...cached.data });
  }

  try {
    const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&region=in&units=metric&key=${encodeURIComponent(key)}`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(12000) });
    const json = await resp.json();

    if (json.status !== 'OK' || !json.routes?.[0]?.legs?.[0]) {
      return res.status(400).json({
        success: false,
        error: json.error_message || `Google Directions returned status: ${json.status}`,
      });
    }

    const route = json.routes[0];
    const leg = route.legs[0];
    const data = {
      distanceKm: Math.round((Number(leg.distance?.value || 0) / 1000) * 10) / 10,
      distanceText: leg.distance?.text || '',
      durationText: leg.duration?.text || '',
      durationSeconds: Number(leg.duration?.value || 0),
      startAddress: leg.start_address || origin,
      endAddress: leg.end_address || destination,
      originCoords: leg.start_location || null,
      destinationCoords: leg.end_location || null,
      overviewPolyline: route.overview_polyline?.points || '',
    };

    routeCache.set(cacheKey, { ts: Date.now(), data });
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(502).json({ success: false, error: `Google Maps request failed: ${err.message}` });
  }
});

export default router;
