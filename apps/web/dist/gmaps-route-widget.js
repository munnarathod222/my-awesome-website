(function () {
  if (window.__JBC_GMAPS_WIDGET_LOADED__) return;
  window.__JBC_GMAPS_WIDGET_LOADED__ = true;

  var gmapsPromise = null;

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
      .catch(function () { gmapsPromise = null; return null; });
    return gmapsPromise;
  }

  function setReactInputValue(el, value) {
    if (!el) return;
    var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function injectIntoCorridorDialog(dialog) {
    // Replaced by native React <PlaceAutocompleteInput /> inside RoutesPage-v3-PROD.js
    return;
    var titleText = (dialog.textContent || '').toLowerCase();
    if (!titleText.includes('corridor') && !titleText.includes('route')) return;

    var form = dialog.querySelector('form') || dialog;
    var box = document.createElement('div');
    box.id = 'jbc-inline-gmaps';
    box.style.cssText = 'margin:0 0 10px;padding:8px 10px;border-radius:12px;border:1px solid #334155;background:#020617;color:#f8fafc;';
    box.innerHTML =
      '<button id="jbc-in-toggle" type="button" style="width:100%;display:flex;justify-content:space-between;align-items:center;background:transparent;border:none;color:#93c5fd;font-weight:700;font-size:12px;cursor:pointer;padding:2px 0;">' +
        '<span>🧭 Search Truck Route &amp; Via-Stops (Google Maps)</span>' +
        '<span id="jbc-in-arrow">▼</span>' +
      '</button>' +
      '<div id="jbc-in-body" style="display:none;margin-top:8px;gap:6px;">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">' +
          '<input id="jbc-in-origin" type="text" placeholder="Origin (e.g., Hyderabad)" style="padding:7px 10px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#f8fafc;font-size:12px;" />' +
          '<input id="jbc-in-dest" type="text" placeholder="Destination (e.g., Hubli)" style="padding:7px 10px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#f8fafc;font-size:12px;" />' +
        '</div>' +
        '<div id="jbc-in-vias" style="display:grid;gap:5px;"></div>' +
        '<div style="display:flex;gap:6px;">' +
          '<button id="jbc-in-add-via" type="button" style="flex:1;background:#1e293b;color:#93c5fd;border:1px dashed #3b82f6;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:600;cursor:pointer;">+ Add Via Stop (Highway)</button>' +
          '<button id="jbc-in-search" type="button" style="background:#2563eb;color:#fff;border:none;border-radius:8px;padding:6px 14px;font-size:12px;font-weight:700;cursor:pointer;">🔍 Search &amp; Auto-Fill</button>' +
        '</div>' +
        '<div id="jbc-in-stats" style="display:none;gap:6px;flex-wrap:wrap;margin-top:4px;"></div>' +
        '<div id="jbc-in-map" style="display:none;width:100%;height:150px;border-radius:10px;border:1px solid #334155;margin-top:4px;"></div>' +
      '</div>';

    form.insertBefore(box, form.firstChild);

    box.querySelector('#jbc-in-toggle').onclick = function () {
      var body = box.querySelector('#jbc-in-body');
      var arrow = box.querySelector('#jbc-in-arrow');
      var open = body.style.display === 'none';
      body.style.display = open ? 'grid' : 'none';
      arrow.textContent = open ? '▲' : '▼';
    };

    box.querySelector('#jbc-in-add-via').onclick = function () {
      var vias = box.querySelector('#jbc-in-vias');
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:5px;';
      row.innerHTML =
        '<input class="jbc-in-via-input" type="text" placeholder="Via Highway / City (e.g., Solapur)" style="flex:1;padding:6px 9px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#f8fafc;font-size:11px;" />' +
        '<button type="button" style="background:#334155;color:#fff;border:none;border-radius:8px;padding:4px 9px;cursor:pointer;font-size:11px;">&times;</button>';
      row.querySelector('button').onclick = function () { row.remove(); };
      vias.appendChild(row);
    };

    box.querySelector('#jbc-in-search').onclick = async function () {
      var origin = (box.querySelector('#jbc-in-origin').value || '').trim();
      var dest = (box.querySelector('#jbc-in-dest').value || '').trim();
      var intermediates = Array.from(box.querySelectorAll('.jbc-in-via-input')).map(function (el) { return (el.value || '').trim(); }).filter(Boolean);
      var btn = box.querySelector('#jbc-in-search');
      var statsEl = box.querySelector('#jbc-in-stats');
      var mapEl = box.querySelector('#jbc-in-map');

      if (!origin || !dest) {
        statsEl.style.display = 'flex';
        statsEl.innerHTML = '<span style="color:#fbbf24;font-size:11px;">Enter Origin and Destination first.</span>';
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Searching...';
      try {
        var maps = await loadGoogleMapsOnce();
        var res = await fetch('/api/maps/route', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ origin: origin, destination: dest, intermediates: intermediates })
        });
        var data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || 'Route lookup failed');

        var hrs = Math.round((Number(data.durationSeconds || 0) / 3600) * 10) / 10;
        statsEl.style.display = 'flex';
        statsEl.innerHTML =
          '<span style="background:rgba(59,130,246,0.2);color:#93c5fd;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700;">🛣️ ' + data.distanceKm + ' km</span>' +
          '<span style="background:rgba(16,185,129,0.2);color:#6ee7b7;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700;">⏱️ ' + data.durationText + ' (' + hrs + ' hrs)</span>';

        // Auto-fill the parent Corridor modal inputs
        var inputs = Array.from(dialog.querySelectorAll('input')).filter(function (el) { return !box.contains(el); });
        inputs.forEach(function (inp) {
          var ph = (inp.getAttribute('placeholder') || '').toLowerCase();
          var nm = (inp.getAttribute('name') || '').toLowerCase();
          if (ph.includes('origin') || ph.includes('hyderabad') || nm.includes('origin')) setReactInputValue(inp, origin);
          else if (ph.includes('destination') || ph.includes('bengaluru') || nm.includes('destination')) setReactInputValue(inp, dest);
          else if (ph.includes('570') || nm.includes('distance') || nm.includes('km')) setReactInputValue(inp, String(data.distanceKm));
          else if (ph.includes('10.5') || nm.includes('duration') || nm.includes('hour')) setReactInputValue(inp, String(hrs));
        });

        if (maps) {
          mapEl.style.display = 'block';
          var map = new maps.Map(mapEl, { center: data.originCoords || { lat: 20.5937, lng: 78.9629 }, zoom: 6, mapTypeControl: false, streetViewControl: false });
          var bounds = new maps.LatLngBounds();
          if (data.originCoords) { new maps.Marker({ position: data.originCoords, map: map, label: 'A' }); bounds.extend(data.originCoords); }
          if (data.destinationCoords) { new maps.Marker({ position: data.destinationCoords, map: map, label: 'B' }); bounds.extend(data.destinationCoords); }
          if (data.overviewPolyline && maps.geometry && maps.geometry.encoding) {
            var path = maps.geometry.encoding.decodePath(data.overviewPolyline);
            new maps.Polyline({ path: path, geodesic: true, strokeColor: '#3b82f6', strokeOpacity: 0.9, strokeWeight: 4, map: map });
            path.forEach(function (pt) { bounds.extend(pt); });
          }
          if (!bounds.isEmpty()) map.fitBounds(bounds, 24);
        }
      } catch (err) {
        statsEl.style.display = 'flex';
        statsEl.innerHTML = '<span style="color:#fda4af;font-size:11px;">' + err.message + '</span>';
      } finally {
        btn.disabled = false;
        btn.textContent = '🔍 Search & Auto-Fill';
      }
    };
  }

  var observer = new MutationObserver(function () {
    var dialogs = Array.from(document.querySelectorAll('[role="dialog"], div.fixed'));
    dialogs.forEach(function (d) {
      var txt = (d.textContent || '');
      if (txt.includes('Add New Route Corridor') || txt.includes('Edit Route Corridor')) {
        var card = d.querySelector('form') ? d.querySelector('form').parentElement : d.firstElementChild;
        if (card && card !== d) {
          injectIntoCorridorDialog(card);
        }
      }
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
