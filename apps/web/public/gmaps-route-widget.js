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
  var lastRouteData = null;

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

  function setReactInputValue(el, value) {
    if (!el) return;
    var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function applyToOpenCorridorModal() {
    if (!lastRouteData) return;
    var dialog = document.querySelector('[role="dialog"]');
    if (!dialog) {
      alert('Open "+ Add Route Corridor" first, then click Apply to Corridor Form.');
      return;
    }
    var inputs = Array.from(dialog.querySelectorAll('input'));
    for (var i = 0; i < inputs.length; i++) {
      var ph = (inputs[i].getAttribute('placeholder') || '').toLowerCase();
      var nm = (inputs[i].getAttribute('name') || '').toLowerCase();
      if (ph.includes('origin') || ph.includes('hyderabad') || nm.includes('origin')) {
        setReactInputValue(inputs[i], lastRouteData.origin);
      } else if (ph.includes('destination') || ph.includes('bengaluru') || nm.includes('destination')) {
        setReactInputValue(inputs[i], lastRouteData.destination);
      } else if (ph.includes('570') || nm.includes('distance') || nm.includes('km')) {
        setReactInputValue(inputs[i], String(lastRouteData.distanceKm));
      } else if (ph.includes('10.5') || nm.includes('duration') || nm.includes('hour')) {
        var hrs = Math.round((lastRouteData.durationSeconds / 3600) * 10) / 10;
        setReactInputValue(inputs[i], String(hrs));
      }
    }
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
      panel.style.cssText = 'display:none;position:fixed;bottom:72px;right:20px;z-index:9999;width:min(440px,calc(100vw - 32px));max-height:82vh;overflow-y:auto;background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:18px;padding:16px;box-shadow:0 20px 50px rgba(0,0,0,0.65);font-family:system-ui,-apple-system,sans-serif;';
      panel.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
          '<div style="font-weight:800;font-size:14px;">🧭 Truck Route &amp; Via-Stop Finder</div>' +
          '<button id="jbc-gmaps-close" type="button" style="background:transparent;border:none;color:#94a3b8;font-size:18px;cursor:pointer;line-height:1;">&times;</button>' +
        '</div>' +
        '<form id="jbc-gmaps-form" style="display:grid;gap:8px;margin-bottom:10px;">' +
          '<input id="jbc-gmaps-origin" type="text" placeholder="Origin (e.g., Hyderabad)" style="width:100%;padding:9px 12px;border-radius:10px;border:1px solid #334155;background:#020617;color:#f8fafc;font-size:13px;box-sizing:border-box;" />' +
          '<div id="jbc-gmaps-vias" style="display:grid;gap:6px;"></div>' +
          '<button id="jbc-gmaps-add-via" type="button" style="background:#1e293b;color:#93c5fd;border:1px dashed #3b82f6;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:600;cursor:pointer;text-align:left;">+ Add Via Stop / Highway Waypoint (avoid car shortcuts)</button>' +
          '<input id="jbc-gmaps-dest" type="text" placeholder="Destination (e.g., Pune)" style="width:100%;padding:9px 12px;border-radius:10px;border:1px solid #334155;background:#020617;color:#f8fafc;font-size:13px;box-sizing:border-box;" />' +
          '<div style="display:flex;gap:8px;">' +
            '<button id="jbc-gmaps-submit" type="submit" style="flex:1;padding:9px 12px;border-radius:10px;border:none;background:#2563eb;color:#fff;font-weight:700;font-size:13px;cursor:pointer;">🔍 Search Truck Route</button>' +
            '<button id="jbc-gmaps-apply" type="button" style="display:none;padding:9px 12px;border-radius:10px;border:1px solid #10b981;background:rgba(16,185,129,0.15);color:#6ee7b7;font-weight:700;font-size:12px;cursor:pointer;">Apply to Form</button>' +
          '</div>' +
        '</form>' +
        '<div id="jbc-gmaps-stats" style="display:none;gap:6px;margin-bottom:10px;flex-wrap:wrap;"></div>' +
        '<div id="jbc-gmaps-map" style="width:100%;height:220px;border-radius:12px;border:1px solid #334155;background:#020617;display:flex;align-items:center;justify-content:center;color:#64748b;font-size:12px;">Enter Origin, optional Via Stops &amp; Destination</div>';

      document.body.appendChild(panel);

      document.getElementById('jbc-gmaps-close').onclick = function () {
        panel.style.display = 'none';
      };

      document.getElementById('jbc-gmaps-apply').onclick = applyToOpenCorridorModal;

      document.getElementById('jbc-gmaps-add-via').onclick = function () {
        var container = document.getElementById('jbc-gmaps-vias');
        var row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:6px;align-items:center;';
        row.innerHTML =
          '<input class="jbc-via-input" type="text" placeholder="Via Highway / City (e.g., Solapur)" style="flex:1;padding:7px 10px;border-radius:8px;border:1px solid #334155;background:#020617;color:#f8fafc;font-size:12px;" />' +
          '<button type="button" style="background:#334155;color:#f8fafc;border:none;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:12px;">&times;</button>';
        row.querySelector('button').onclick = function () { row.remove(); };
        container.appendChild(row);
      };

      document.getElementById('jbc-gmaps-form').onsubmit = async function (e) {
        e.preventDefault();
        var origin = (document.getElementById('jbc-gmaps-origin').value || '').trim();
        var dest = (document.getElementById('jbc-gmaps-dest').value || '').trim();
        var intermediates = Array.from(document.querySelectorAll('.jbc-via-input'))
          .map(function (el) { return (el.value || '').trim(); })
          .filter(Boolean);
        var submitBtn = document.getElementById('jbc-gmaps-submit');
        var applyBtn = document.getElementById('jbc-gmaps-apply');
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
            body: JSON.stringify({ origin: origin, destination: dest, intermediates: intermediates })
          });
          var data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.error || 'Route lookup failed');
          }

          lastRouteData = {
            origin: origin,
            destination: dest,
            intermediates: intermediates,
            distanceKm: data.distanceKm,
            durationSeconds: data.durationSeconds || 0
          };
          applyBtn.style.display = 'inline-block';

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
          submitBtn.textContent = '🔍 Search Truck Route';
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
