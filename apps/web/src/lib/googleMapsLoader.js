/**
 * googleMapsLoader.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Singleton loader for Google Maps JavaScript API (Places + Geometry)
 * backed by `/api/maps/config` and `/api/maps/route`.
 */

let mapsPromise = null;
let cachedConfig = null;

export async function getMapsConfig() {
  if (cachedConfig) return cachedConfig;
  try {
    const res = await fetch('/api/maps/config');
    const json = await res.json();
    cachedConfig = json?.success ? json : { enabled: false, browserKey: '' };
  } catch {
    cachedConfig = { enabled: false, browserKey: '' };
  }
  return cachedConfig;
}

export function loadGoogleMapsScript() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (mapsPromise) return mapsPromise;

  mapsPromise = (async () => {
    const cfg = await getMapsConfig();
    if (!cfg?.enabled || !cfg.browserKey) return null;

    return await new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-jbc-gmaps="true"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.google?.maps || null));
        existing.addEventListener('error', () => reject(new Error('Failed to load Google Maps script')));
        return;
      }
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(cfg.browserKey)}&libraries=places,geometry`;
      script.async = true;
      script.defer = true;
      script.dataset.jbcGmaps = 'true';
      script.onload = () => resolve(window.google?.maps || null);
      script.onerror = () => reject(new Error('Failed to load Google Maps script'));
      document.head.appendChild(script);
    });
  })().catch(() => {
    mapsPromise = null;
    return null;
  });

  return mapsPromise;
}

export async function calculateGoogleRoute(origin, destination) {
  const res = await fetch('/api/maps/route', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ origin, destination }),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json?.error || 'Could not calculate route');
  }
  return json;
}

export const getIndianRouteDistance = calculateGoogleRoute;
