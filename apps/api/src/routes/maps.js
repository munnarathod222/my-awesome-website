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
  const intermediates = Array.isArray(req.body?.intermediates)
    ? req.body.intermediates.map((s) => String(s || '').trim()).filter(Boolean)
    : [];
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

  const cacheKey = `${origin.toLowerCase()}|${intermediates.join('>').toLowerCase()}|${destination.toLowerCase()}`;
  const cached = routeCache.get(cacheKey);
  if (cached && (Date.now() - cached.ts) < 24 * 3600 * 1000) {
    return res.json({ success: true, cached: true, ...cached.data });
  }

  try {
    const url = 'https://routes.googleapis.com/directions/v2:computeRoutes';
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.startLocation,routes.legs.endLocation',
      },
      body: JSON.stringify({
        origin: { address: origin },
        destination: { address: destination },
        ...(intermediates.length > 0 ? { intermediates: intermediates.map((addr) => ({ address: addr, via: true })) } : {}),
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_UNAWARE',
        routeModifiers: { avoidFerries: true },
        regionCode: 'IN',
        units: 'METRIC',
      }),
      signal: AbortSignal.timeout(12000),
    });
    const json = await resp.json();

    if (!resp.ok || !json.routes?.[0]) {
      return res.status(400).json({
        success: false,
        error: json?.error?.message || `Google Routes API error (${resp.status})`,
      });
    }

    const route = json.routes[0];
    const leg = route.legs?.[0] || {};
    const meters = Number(route.distanceMeters || 0);
    const secs = parseInt(String(route.duration || '0s').replace(/[^0-9]/g, ''), 10) || 0;
    const hrs = Math.floor(secs / 3600);
    const mins = Math.round((secs % 3600) / 60);
    const durationText = hrs > 0 ? `${hrs} hr ${mins} mins` : `${mins} mins`;

    const data = {
      distanceKm: Math.round((meters / 1000) * 10) / 10,
      distanceText: `${Math.round((meters / 1000) * 10) / 10} km`,
      durationText,
      durationSeconds: secs,
      startAddress: origin,
      endAddress: destination,
      originCoords: leg.startLocation?.latLng ? { lat: leg.startLocation.latLng.latitude, lng: leg.startLocation.latLng.longitude } : null,
      destinationCoords: leg.endLocation?.latLng ? { lat: leg.endLocation.latLng.latitude, lng: leg.endLocation.latLng.longitude } : null,
      overviewPolyline: route.polyline?.encodedPolyline || '',
    };

    routeCache.set(cacheKey, { ts: Date.now(), data });
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(502).json({ success: false, error: `Google Maps request failed: ${err.message}` });
  }
});

export default router;
