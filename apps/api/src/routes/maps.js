/**
 * maps.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Google Maps Platform proxy for commercial truck routing & toll estimation.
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

function toWaypoint(point) {
  if (!point) return null;
  if (typeof point === 'string') {
    const addr = point.trim();
    return addr ? { address: addr } : null;
  }
  if (point.placeId) {
    return { placeId: String(point.placeId).trim() };
  }
  const lat = Number(point.lat);
  const lng = Number(point.lng);
  if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
    return { location: { latLng: { latitude: lat, longitude: lng } } };
  }
  const addr = String(point.formattedAddress || point.city || point.address || '').trim();
  return addr ? { address: addr } : null;
}

function waypointKey(point) {
  if (!point) return '';
  if (typeof point === 'string') return point.trim().toLowerCase();
  if (point.placeId) return `pid:${point.placeId}`;
  if (Number.isFinite(Number(point.lat)) && Number.isFinite(Number(point.lng))) {
    return `${Number(point.lat).toFixed(4)},${Number(point.lng).toFixed(4)}`;
  }
  return String(point.formattedAddress || point.city || point.address || '').trim().toLowerCase();
}

function waypointLabel(point) {
  if (!point) return '';
  if (typeof point === 'string') return point.trim();
  return String(point.formattedAddress || point.city || point.address || '').trim();
}

router.get('/config', (req, res) => {
  const browserKey = getBrowserKey();
  res.json({
    success: true,
    enabled: Boolean(browserKey),
    browserKey,
  });
});

router.get('/reverse-geocode', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ success: false, error: 'Valid lat and lng are required.' });
  }
  const key = getServerKey();
  if (key) {
    try {
      const gRes = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${encodeURIComponent(key)}`,
        { signal: AbortSignal.timeout(8000) }
      );
      const gJson = await gRes.json();
      const top = gJson?.results?.[0];
      if (top) {
        const comps = Array.isArray(top.address_components) ? top.address_components : [];
        const pick = (t) => comps.find((c) => Array.isArray(c.types) && c.types.includes(t))?.long_name || '';
        return res.json({
          success: true,
          source: 'google',
          address: top.formatted_address || '',
          city: pick('locality') || pick('administrative_area_level_3') || pick('administrative_area_level_2'),
          state: pick('administrative_area_level_1'),
          pincode: pick('postal_code'),
          placeId: top.place_id || '',
        });
      }
    } catch (_) {}
  }
  // Fallback to Nominatim if Google Geocoding API is unavailable
  try {
    const nRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      { headers: { 'User-Agent': 'JaiBhavaniCargo/1.0' }, signal: AbortSignal.timeout(8000) }
    );
    const nJson = await nRes.json();
    const a = nJson?.address || {};
    return res.json({
      success: true,
      source: 'osm',
      address: nJson?.display_name || '',
      city: a.city || a.town || a.village || a.county || a.state_district || '',
      state: a.state || '',
      pincode: a.postcode || '',
      placeId: '',
    });
  } catch (err) {
    return res.json({ success: true, source: 'none', address: '', city: '', state: '', pincode: '', placeId: '' });
  }
});

router.post('/route', async (req, res) => {
  const rawOrigin = req.body?.origin;
  const rawDest = req.body?.destination;
  const rawIntermediates = Array.isArray(req.body?.intermediates) ? req.body.intermediates : [];

  const originWp = toWaypoint(rawOrigin);
  const destWp = toWaypoint(rawDest);
  const interWps = rawIntermediates
    .map((item) => toWaypoint(item))
    .filter(Boolean)
    .map((wp) => ({ ...wp, via: true }));

  if (!originWp || !destWp) {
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

  const axleMultiplier = Number(req.body?.axleMultiplier) > 0 ? Number(req.body.axleMultiplier) : 2.2;
  const cacheKey = `${waypointKey(rawOrigin)}|${rawIntermediates.map(waypointKey).join('>')}|${waypointKey(rawDest)}|ax:${axleMultiplier}`;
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
        'X-Goog-FieldMask': 'routes.description,routes.warnings,routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.startLocation,routes.legs.endLocation,routes.legs.steps.navigationInstruction,routes.travelAdvisory.tollInfo',
      },
      body: JSON.stringify({
        origin: originWp,
        destination: destWp,
        ...(interWps.length > 0 ? { intermediates: interWps } : {}),
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_AWARE_OPTIMAL',
        extraComputations: ['TOLLS'],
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
    const legs = Array.isArray(route.legs) ? route.legs : [];
    const firstLeg = legs[0] || {};
    const lastLeg = legs[legs.length - 1] || firstLeg;

    const meters = Number(route.distanceMeters || 0);
    const distanceKm = Math.round((meters / 1000) * 10) / 10;
    const secs = parseInt(String(route.duration || '0s').replace(/[^0-9]/g, ''), 10) || 0;
    const hrs = Math.floor(secs / 3600);
    const mins = Math.round((secs % 3600) / 60);
    const durationText = hrs > 0 ? `${hrs} hr ${mins} mins` : `${mins} mins`;
    // Commercial heavy-truck transit hours: base hours + 15% heavy-truck buffer (1 decimal place)
    const rawHours = secs / 3600;
    const durationHours = Math.max(0.5, Math.round((rawHours * 1.15) * 10) / 10);
    const suggestedDays = Math.max(1, Math.ceil((distanceKm / 380) + (distanceKm > 700 ? 0.5 : 0)));

    // Extract highway tags, state border crossings, and ghat sections
    const textChunks = [
      String(route.description || ''),
      ...(Array.isArray(route.warnings) ? route.warnings.map(String) : []),
    ];
    for (const leg of legs) {
      const steps = Array.isArray(leg.steps) ? leg.steps : [];
      for (const st of steps) {
        const instr = st?.navigationInstruction?.instructions;
        if (instr) textChunks.push(String(instr));
      }
    }
    const combinedRouteText = textChunks.join(' ');
    const hwMatches = combinedRouteText.match(/\b(?:NH|SH|NE|AH)[-\s]?\d+[A-Z]?\b/gi) || [];
    const highways = Array.from(new Set(hwMatches.map((h) => h.toUpperCase().replace(/\s+/g, '-')))).slice(0, 8);
    const crossesStateBorder = /\b(entering\s+[a-z\s]+|state\s*border|check\s*post|rto\s*border)\b/i.test(combinedRouteText) ||
      (() => {
        const s1 = waypointLabel(rawOrigin).toLowerCase();
        const s2 = waypointLabel(rawDest).toLowerCase();
        const states = ['telangana', 'andhra pradesh', 'maharashtra', 'karnataka', 'tamil nadu', 'gujarat', 'rajasthan', 'madhya pradesh', 'uttar pradesh', 'delhi', 'haryana', 'punjab', 'west bengal', 'odisha', 'chhattisgarh', 'kerala', 'jharkhand', 'bihar', 'assam', 'goa'];
        const f1 = states.find((st) => s1.includes(st));
        const f2 = states.find((st) => s2.includes(st));
        return Boolean(f1 && f2 && f1 !== f2);
      })();
    const hasGhatSection = /\b(ghat|ghats|hills|mountain\s*pass|kasara|khandala|bhor|shiradi|charmadi|thamarassery|anmod|chorla|malsej|lonavala|kumbharli|amba\s*ghat|tamhini)\b/i.test(combinedRouteText);

    let estimatedTollInr = 0;
    let tollSource = 'estimated';
    const prices = route.travelAdvisory?.tollInfo?.estimatedPrice;
    if (Array.isArray(prices) && prices.length > 0) {
      const inr = prices.find((p) => p.currencyCode === 'INR') || prices[0];
      const units = Number(inr?.units || 0);
      const nanos = Number(inr?.nanos || 0) / 1e9;
      if (units + nanos > 0) {
        estimatedTollInr = Math.round((units + nanos) * axleMultiplier);
        tollSource = 'google_tolls';
      }
    }
    if (estimatedTollInr <= 0 && distanceKm > 0) {
      estimatedTollInr = Math.round((distanceKm * 2.4 * axleMultiplier) / 10) * 10;
    }

    const data = {
      distanceKm,
      distanceText: `${distanceKm} km`,
      durationHours,
      suggestedDays,
      durationText,
      durationSeconds: secs,
      estimatedTollInr,
      tollSource,
      highways,
      crossesStateBorder,
      hasGhatSection,
      startAddress: waypointLabel(rawOrigin),
      endAddress: waypointLabel(rawDest),
      originCoords: firstLeg.startLocation?.latLng
        ? { lat: firstLeg.startLocation.latLng.latitude, lng: firstLeg.startLocation.latLng.longitude }
        : null,
      destinationCoords: lastLeg.endLocation?.latLng
        ? { lat: lastLeg.endLocation.latLng.latitude, lng: lastLeg.endLocation.latLng.longitude }
        : null,
      overviewPolyline: route.polyline?.encodedPolyline || '',
    };

    routeCache.set(cacheKey, { ts: Date.now(), data });
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(502).json({ success: false, error: `Google Maps request failed: ${err.message}` });
  }
});

export default router;
