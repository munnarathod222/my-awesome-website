/**
 * routeZoneGeometry.js
 * Pure geometry helpers for checking route polylines against No-Entry polygons and pins.
 */

export function decodePolyline(encoded) {
  if (!encoded || typeof encoded !== 'string') return [];
  let idx = 0;
  let lat = 0;
  let lng = 0;
  const pts = [];
  while (idx < encoded.length) {
    let b;
    let shift = 0;
    let res = 0;
    do {
      b = encoded.charCodeAt(idx++) - 63;
      res |= (b & 31) << shift;
      shift += 5;
    } while (b >= 32);
    lat += (res & 1) ? ~(res >> 1) : (res >> 1);
    shift = 0;
    res = 0;
    do {
      b = encoded.charCodeAt(idx++) - 63;
      res |= (b & 31) << shift;
      shift += 5;
    } while (b >= 32);
    lng += (res & 1) ? ~(res >> 1) : (res >> 1);
    pts.push([lat / 1e5, lng / 1e5]);
  }
  return pts;
}

export function pointInPolygon(lat, lng, vertices) {
  if (!Array.isArray(vertices) || vertices.length < 3) return false;
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const xi = Number(vertices[i].lat);
    const yi = Number(vertices[i].lng);
    const xj = Number(vertices[j].lat);
    const yj = Number(vertices[j].lng);
    const intersect = ((yi > lng) !== (yj > lng)) &&
      (lat < ((xj - xi) * (lng - yi)) / ((yj - yi) || 1e-12) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function orient(p, q, r) {
  const val = (q[1] - p[1]) * (r[0] - q[0]) - (q[0] - p[0]) * (r[1] - q[1]);
  if (Math.abs(val) < 1e-12) return 0;
  return val > 0 ? 1 : 2;
}

function onSegment(p, q, r) {
  return q[0] <= Math.max(p[0], r[0]) + 1e-12 &&
    q[0] >= Math.min(p[0], r[0]) - 1e-12 &&
    q[1] <= Math.max(p[1], r[1]) + 1e-12 &&
    q[1] >= Math.min(p[1], r[1]) - 1e-12;
}

export function segmentsIntersect(p1, q1, p2, q2) {
  const o1 = orient(p1, q1, p2);
  const o2 = orient(p1, q1, q2);
  const o3 = orient(p2, q2, p1);
  const o4 = orient(p2, q2, q1);
  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSegment(p1, p2, q1)) return true;
  if (o2 === 0 && onSegment(p1, q2, q1)) return true;
  if (o3 === 0 && onSegment(p2, p1, q2)) return true;
  if (o4 === 0 && onSegment(p2, q1, q2)) return true;
  return false;
}

export function pointToSegmentDistanceMeters(pLat, pLng, aLat, aLng, bLat, bLng) {
  const refLatRad = (pLat * Math.PI) / 180;
  const mPerDegLat = 111132.92;
  const mPerDegLng = 111412.84 * Math.cos(refLatRad);

  const px = 0;
  const py = 0;
  const ax = (aLng - pLng) * mPerDegLng;
  const ay = (aLat - pLat) * mPerDegLat;
  const bx = (bLng - pLng) * mPerDegLng;
  const by = (bLat - pLat) * mPerDegLat;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) {
    return Math.hypot(px - ax, py - ay);
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return Math.hypot(px - projX, py - projY);
}

export function routeHitsZone(polyline, zone) {
  if (!Array.isArray(polyline) || polyline.length < 2 || !zone || zone.is_active === false) {
    return false;
  }

  if (zone.zone_type === 'POLYGON') {
    const verts = Array.isArray(zone.coordinates) ? zone.coordinates : [];
    if (verts.length < 3) return false;

    // Quick bounding box pre-check
    let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
    for (const v of verts) {
      const lat = Number(v.lat);
      const lng = Number(v.lng);
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }

    for (let i = 0; i < polyline.length; i++) {
      const [lat, lng] = polyline[i];
      if (lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng) {
        if (pointInPolygon(lat, lng, verts)) return true;
      }
    }

    for (let i = 0; i < polyline.length - 1; i++) {
      const a = polyline[i];
      const b = polyline[i + 1];
      const segMinLat = Math.min(a[0], b[0]);
      const segMaxLat = Math.max(a[0], b[0]);
      const segMinLng = Math.min(a[1], b[1]);
      const segMaxLng = Math.max(a[1], b[1]);
      if (segMaxLat < minLat || segMinLat > maxLat || segMaxLng < minLng || segMinLng > maxLng) {
        continue;
      }
      for (let j = 0; j < verts.length; j++) {
        const v1 = verts[j];
        const v2 = verts[(j + 1) % verts.length];
        if (segmentsIntersect(a, b, [Number(v1.lat), Number(v1.lng)], [Number(v2.lat), Number(v2.lng)])) {
          return true;
        }
      }
    }
    return false;
  }

  if (zone.zone_type === 'PIN') {
    const c = zone.coordinates || {};
    const cLat = Number(c.lat);
    const cLng = Number(c.lng);
    const radius = Math.max(25, Number(c.radius_meters || c.radiusMeters || 350));
    if (!Number.isFinite(cLat) || !Number.isFinite(cLng)) return false;

    for (let i = 0; i < polyline.length - 1; i++) {
      const [aLat, aLng] = polyline[i];
      const [bLat, bLng] = polyline[i + 1];
      const d = pointToSegmentDistanceMeters(cLat, cLng, aLat, aLng, bLat, bLng);
      if (d <= radius) return true;
    }
    return false;
  }

  return false;
}

export function findHitZones(polyline, zones = []) {
  return (Array.isArray(zones) ? zones : []).filter((z) => routeHitsZone(polyline, z));
}
