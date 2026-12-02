(function () {
  if (window.__JBC_GMAPS_WIDGET_LOADED__) return;
  window.__JBC_GMAPS_WIDGET_LOADED__ = true;

  var TARGET_ROUTES = [
    '/routes-master',
    '/dashboard/trip-overview',
    '/quotes-manager',
    '/marketplace',
    '/quote',
    '/trip-logs',
    '/tracking',
    '/gps',
    '/reservations/return-loads',
    '/courier-address-catalogue'
  ];

  var gmapsPromise = null;
  var mapInstance = null;
  var overlays = [];

  function isTargetRoute() {
    var p = window.location.pathname || '/';
    return TARGET_ROUTES.some(function (r) { return p === r || p.startsWith(r + '/'); });
  }

  function loadGoogleMapsOnce() {
    if (window.google && window.google.maps) return Promise.resolve(window.google.maps);
    if (gmapsPromise) return gmapsPromise;

    gmapsPromise = fetch('/api/maps/config')
      .then(function (r) { return r.json(); })
      .then(function (cfg) {
        if (!cfg || !cfg.enabled || !cfg.browserKey) return null;
        return new Promise(function (resolve, reject) {
          var s = document.createElement('script');
          s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(cfg.browserKey) + '&libraries=places,geometry';
          s.async = true;
          s.defer = true;
          s.onload = function () { resolve(window.google && window.google.maps ? window.google.maps : null); };
          s.onerror = function () { reject(new Error('Google Maps JS failed to load')); };
          document.head.appendChild(s);
        });
      })
      .catch(function () {
        gmapsPromise = null;
        return null;
      });
    return gmapsPromise;
  }

  function ensureWidgetDom() {
    var btn = document.getElementById('jbc-gmaps-fab');
    var panel = document.getElementById('jbc-gmaps-panel');

    if (!isTargetRoute()) {
      if (btn) btn.style.display = 'none';
      if (panel) panel.style.display = 'none';
      return;
    }

    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'jbc-gmaps-fab';
      btn.type = 'button';
      btn.innerHTML = '🧭 Google Maps Route &amp; KM';
      btn.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:9998;background:#2563eb;color:#fff;border:1px solid rgba(255,255,255,0.2);border-radius:14px;padding:10px 16px;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 10px 25px rgba(0,0,0,0.45);display:flex;align-items:center;gap:6px;';
      btn.onclick = function () {
        var p = document.getElementById('jbc-gmaps-panel');
        if (p) p.style.display = p.style.display === 'none' ? 'block' : 'none';
      };
      document.body.appendChild(btn);
    }
    btn.style.display = 'flex';

    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'jbc-gmaps-panel';
      panel.style.cssText = 'display:none;position:fixed;bottom:72px;right:20px;z-index:9999;width:min(420px,calc(100vw - 32px));background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:18px;padding:16px;box-shadow:0 20px 50px rgba(0,0,0,0.65);font-family:system-ui,-apple-system,sans-serif;';
      panel.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
          '<div style="font-weight:800;font-size:14px;">🧭 Google Maps Route &amp; KM Finder</div>' +
          '<button id="jbc-gmaps-close" type="button" style="background:transparent;border:none;color:#94a3b8;font-size:18px;cursor:pointer;line-height:1;">&times;</button>' +
        '</div>' +
        '<form id="jbc-gmaps-form" style="display:grid;gap:8px;margin-bottom:10px;">' +
          '<input id="jbc-gmaps-origin" type="text" placeholder="Origin (e.g., Hyderabad)" style="width:100%;padding:9px 12px;border-radius:10px;border:1px solid #334155;background:#020617;color:#f8fafc;font-size:13px;box-sizing:border-box;" />' +
          '<input id="jbc-gmaps-dest" type="text" placeholder="Destination (e.g., Pune)" style="width:100%;padding:9px 12px;border-radius:10px;border:1px solid #334155;background:#020617;color:#f8fafc;font-size:13px;box-sizing:border-box;" />' +
          '<button id="jbc-gmaps-submit" type="submit" style="width:100%;padding:9px 12px;border-radius:10px;border:none;background:#2563eb;color:#fff;font-weight:700;font-size:13px;cursor:pointer;">🔍 Search Route</button>' +
        '</form>' +
        '<div id="jbc-gmaps-stats" style="display:none;gap:8px;margin-bottom:10px;flex-wrap:wrap;"></div>' +
        '<div id="jbc-gmaps-map" style="width:100%;height:220px;border-radius:12px;border:1px solid #334155;background:#020617;display:flex;align-items:center;justify-content:center;color:#64748b;font-size:12px;">Enter Origin &amp; Destination and click Search</div>';

      document.body.appendChild(panel);

      document.getElementById('jbc-gmaps-close').onclick = function () {
        panel.style.display = 'none';
      };

      document.getElementById('jbc-gmaps-form').onsubmit = async function (e) {
        e.preventDefault();
        var origin = (document.getElementById('jbc-gmaps-origin').value || '').trim();
        var dest = (document.getElementById('jbc-gmaps-dest').value || '').trim();
        var submitBtn = document.getElementById('jbc-gmaps-submit');
        var statsEl = document.getElementById('jbc-gmaps-stats');
        var mapEl = document.getElementById('jbc-gmaps-map');

        if (!origin || !dest) {
          statsEl.style.display = 'flex';
          statsEl.innerHTML = '<span style="color:#fbbf24;font-size:12px;">Please enter both Origin and Destination.</span>';
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Searching...';
        try {
          var maps = await loadGoogleMapsOnce();
          var res = await fetch('/api/maps/route', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ origin: origin, destination: dest })
          });
          var data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.error || 'Route lookup failed');
          }

          var fuelLitres = Math.round((data.distanceKm / 4.2) * 10) / 10;
          var fuelCost = Math.round(fuelLitres * 92.5);
          var tollEst = Math.round(data.distanceKm * 2.5);
          var totalCost = fuelCost + tollEst + 1200 + 800;
          var floorQuote = Math.round(totalCost * 1.12);
          var recQuote = Math.round(totalCost * 1.25);

          statsEl.style.display = 'flex';
          statsEl.innerHTML =
            '<span style="background:rgba(59,130,246,0.2);color:#93c5fd;border:1px solid rgba(59,130,246,0.4);padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;">🛣️ ' + data.distanceKm + ' km</span>' +
            '<span style="background:rgba(16,185,129,0.2);color:#6ee7b7;border:1px solid rgba(16,185,129,0.4);padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;">⏱️ ' + data.durationText + '</span>' +
            '<span style="background:rgba(244,63,94,0.18);color:#fda4af;border:1px solid rgba(244,63,94,0.35);padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;">Cost: ₹' + totalCost.toLocaleString('en-IN') + '</span>' +
            '<span style="background:rgba(16,185,129,0.22);color:#6ee7b7;border:1px solid rgba(16,185,129,0.45);padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;">Quote: ₹' + recQuote.toLocaleString('en-IN') + ' (Floor ₹' + floorQuote.toLocaleString('en-IN') + ')</span>';

          if (maps) {
            if (!mapInstance) {
              mapInstance = new maps.Map(mapEl, {
                center: data.originCoords || { lat: 20.5937, lng: 78.9629 },
                zoom: 6,
                mapTypeControl: false,
                streetViewControl: false
              });
            }
            overlays.forEach(function (ov) { if (ov && ov.setMap) ov.setMap(null); });
            overlays = [];
            var bounds = new maps.LatLngBounds();
            if (data.originCoords) {
              overlays.push(new maps.Marker({ position: data.originCoords, map: mapInstance, label: 'A', title: origin }));
              bounds.extend(data.originCoords);
            }
            if (data.destinationCoords) {
              overlays.push(new maps.Marker({ position: data.destinationCoords, map: mapInstance, label: 'B', title: dest }));
              bounds.extend(data.destinationCoords);
            }
            if (data.overviewPolyline && maps.geometry && maps.geometry.encoding) {
              var path = maps.geometry.encoding.decodePath(data.overviewPolyline);
              overlays.push(new maps.Polyline({ path: path, geodesic: true, strokeColor: '#3b82f6', strokeOpacity: 0.9, strokeWeight: 4, map: mapInstance }));
              path.forEach(function (pt) { bounds.extend(pt); });
            }
            if (!bounds.isEmpty()) mapInstance.fitBounds(bounds, 30);
          }
        } catch (err) {
          statsEl.style.display = 'flex';
          statsEl.innerHTML = '<span style="color:#fda4af;font-size:12px;">' + err.message + '</span>';
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = '🔍 Search Route';
        }
      };
    }
  }

  var origPush = history.pushState;
  history.pushState = function () {
    origPush.apply(this, arguments);
    setTimeout(ensureWidgetDom, 150);
  };
  window.addEventListener('popstate', function () { setTimeout(ensureWidgetDom, 150); });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureWidgetDom);
  } else {
    ensureWidgetDom();
  }
})();
