/* Jai Bhavani Cargo — Global Ctrl+K Command Palette (Wave 13: Auth-Gated & Header-Docked) */
(function () {
  if (window.__JBC_CMD_PALETTE_V13__) return;
  window.__JBC_CMD_PALETTE_V13__ = true;

  var PUBLIC_PATH_RE = /^\/($|(driver-nav|track|bilty|public-bilty|public-quote|login|signup|apply|vendorship|qr-verify)(\/|$))/i;

  var PAGES = [
    { label: 'Dashboard', path: '/dashboard', icon: '📊', group: 'Main' },
    { label: 'Owner Inbox', path: '/owner-inbox', icon: '📥', group: 'Main' },
    { label: 'Bidding Intelligence', path: '/bidding-intelligence', icon: '🎯', group: 'Main' },
    { label: 'Analytics Hub', path: '/analytics', icon: '📈', group: 'Main' },
    { label: 'Reports Center', path: '/reports', icon: '📑', group: 'Main' },
    { label: 'Trip Logs & Operations', path: '/trip-logs', icon: '🚚', group: 'Fleet & Ops' },
    { label: 'Track Shipment', path: '/track-shipment', icon: '📍', group: 'Fleet & Ops' },
    { label: 'Lorry Receipts & POD Hub', path: '/lorry-receipts', icon: '🧾', group: 'Fleet & Ops' },
    { label: 'Fleet Reservation', path: '/fleet-reservation', icon: '📅', group: 'Fleet & Ops' },
    { label: 'Truck Manager', path: '/truck-manager', icon: '🚛', group: 'Fleet & Ops' },
    { label: 'Fuel Tracker & AI Scanner', path: '/fuel-tracker', icon: '⛽', group: 'Fleet & Ops' },
    { label: 'Tyres & Battery', path: '/tyre-management', icon: '🛞', group: 'Fleet & Ops' },
    { label: 'Vehicle Docs', path: '/vehicle-docs', icon: '📄', group: 'Fleet & Ops' },
    { label: 'Fleet Maintenance', path: '/maintenance', icon: '🔧', group: 'Fleet & Ops' },
    { label: 'Route Master', path: '/routes', icon: '🗺️', group: 'Fleet & Ops' },
    { label: 'Locations Directory', path: '/locations', icon: '🏢', group: 'Fleet & Ops' },
    { label: 'Insurance Manager', path: '/insurance', icon: '🛡️', group: 'Fleet & Ops' },
    { label: 'Leaderboard', path: '/leaderboard', icon: '🏆', group: 'Fleet & Ops' },
    { label: 'Driver Scorecard', path: '/driver-scorecard', icon: '⭐', group: 'Fleet & Ops' },
    { label: 'Cashbook', path: '/cashbook', icon: '💰', group: 'Finance' },
    { label: 'Expenses & Bills', path: '/expenses', icon: '💸', group: 'Finance' },
    { label: 'Payment Requests', path: '/payment-requests', icon: '🏦', group: 'Finance' },
    { label: 'Clients Directory', path: '/clients', icon: '🤝', group: 'Finance' },
    { label: 'Invoices & Billing', path: '/invoices', icon: '📃', group: 'Finance' },
    { label: 'Bank Reconciliation', path: '/bank-reconciliation', icon: '⚖️', group: 'Finance' },
    { label: 'Employees & Drivers', path: '/employees', icon: '👷', group: 'HR' },
    { label: 'Employee Docs', path: '/employee-docs', icon: '🪪', group: 'HR' },
    { label: 'Attendance', path: '/attendance', icon: '🕒', group: 'HR' },
    { label: 'Payroll', path: '/payroll', icon: '💵', group: 'HR' },
    { label: 'Company Vault', path: '/company-vault', icon: '🔐', group: 'Admin' },
    { label: 'Calendar & Dock Closures', path: '/calendar', icon: '📆', group: 'Admin' },
    { label: 'Exit Audit', path: '/exit-audit', icon: '✅', group: 'Admin' },
    { label: 'True Per-Truck P&L (Owner Tools)', icon: '🚛', group: 'Owner Tools', evtTab: 'pnl' },
    { label: 'GSTR-1 & ITC Export (.xlsx)', icon: '📑', group: 'Owner Tools', evtTab: 'gst' },
    { label: 'Daily 8 AM Briefing Preview', icon: '☀️', group: 'Owner Tools', evtTab: 'briefing' },
    { label: 'Overdue Payment Reminders', icon: '🔔', group: 'Owner Tools', evtTab: 'reminders' },
    { label: 'System Health & Auth Audit', icon: '🩺', group: 'Owner Tools', evtTab: 'health' },
  ];

  var styleEl = null;
  var overlay = null;
  var input = null;
  var listEl = null;
  var items = [];
  var activeIdx = 0;
  var debounceTimer = null;

  function getAuthToken() {
    try {
      var raw = localStorage.getItem('pocketbase_auth');
      if (!raw) return '';
      var parsed = JSON.parse(raw);
      return parsed && parsed.token && String(parsed.token).length >= 20 ? String(parsed.token) : '';
    } catch (_) {
      return '';
    }
  }

  function isPortalAllowed() {
    if (PUBLIC_PATH_RE.test(location.pathname)) return false;
    return Boolean(getAuthToken());
  }

  function injectStyles() {
    if (styleEl) return;
    styleEl = document.createElement('style');
    styleEl.textContent = [
      '#jbc-cmd-backdrop{position:fixed;inset:0;z-index:2147483640;background:rgba(2,6,23,.74);backdrop-filter:blur(6px);display:flex;align-items:flex-start;justify-content:center;padding:10vh 16px 16px;font-family:Inter,system-ui,sans-serif;}',
      '#jbc-cmd-box{width:100%;max-width:620px;background:#0f172a;border:1px solid rgba(148,163,184,.26);border-radius:16px;box-shadow:0 24px 70px rgba(0,0,0,.62);overflow:hidden;color:#f1f5f9;}',
      '#jbc-cmd-input{width:100%;box-sizing:border-box;background:transparent;border:0;border-bottom:1px solid rgba(148,163,184,.18);padding:15px 18px;font-size:15px;color:#fff;outline:none;}',
      '#jbc-cmd-input::placeholder{color:#64748b;}',
      '#jbc-cmd-list{max-height:56vh;overflow-y:auto;padding:6px;}',
      '.jbc-cmd-item{display:flex;align-items:center;gap:12px;padding:9px 12px;border-radius:10px;cursor:pointer;font-size:13.5px;}',
      '.jbc-cmd-item:hover,.jbc-cmd-item.active{background:rgba(59,130,246,.22);}',
      '.jbc-cmd-meta{font-size:11px;color:#94a3b8;margin-left:auto;text-align:right;white-space:nowrap;}',
      '.jbc-cmd-sub{font-size:11.5px;color:#94a3b8;}',
      '.jbc-cmd-plate{display:inline-flex;align-items:center;gap:4px;background:linear-gradient(180deg,#ffd400,#ffc107);color:#0f172a;border:1.5px solid #0f172a;border-radius:4px;padding:1px 6px;font-family:ui-monospace,monospace;font-weight:900;font-size:11px;letter-spacing:.3px;}',
      '.jbc-cmd-footer{display:flex;justify-content:space-between;padding:8px 14px;border-top:1px solid rgba(148,163,184,.14);font-size:11px;color:#64748b;background:#0b1220;}',
      '#jbc-hdr-cmd-btn{height:30px;padding:0 10px;border-radius:8px;border:1px solid rgba(71,85,105,.7);background:rgba(15,23,42,.85);color:#cbd5e1;font-size:11.5px;font-weight:600;display:inline-flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap;flex-shrink:0;transition:all .15s ease;font-family:Inter,system-ui,sans-serif;}',
      '#jbc-hdr-cmd-btn:hover{border-color:#60a5fa;color:#fff;background:rgba(30,41,59,.95);}',
      '#jbc-hdr-cmd-btn kbd{font-family:ui-monospace,monospace;font-size:10px;padding:1px 4px;border-radius:4px;background:rgba(51,65,85,.7);color:#e2e8f0;border:1px solid rgba(100,116,139,.4);}',
      '@media(max-width:960px){#jbc-hdr-cmd-btn .jbc-lbl-txt{display:none;}}',
      '@media(max-width:640px){#jbc-hdr-cmd-btn{display:none;}}',
      '@media print{#jbc-hdr-cmd-btn,#jbc-cmd-backdrop{display:none!important;}}'
    ].join('');
    document.head.appendChild(styleEl);
  }

  function navTo(path) {
    close();
    if (location.pathname === path) return;
    try {
      history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    } catch (_) {
      location.href = path;
    }
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function render() {
    if (!listEl) return;
    if (items.length === 0) {
      listEl.innerHTML = '<div style="padding:20px;text-align:center;color:#64748b;font-size:13px;">No matching trips, trucks, clients, or pages.</div>';
      return;
    }
    listEl.innerHTML = items.map(function (it, i) {
      var cls = 'jbc-cmd-item' + (i === activeIdx ? ' active' : '');
      var badge = it.plate ? '<span class="jbc-cmd-plate">IND ' + esc(it.plate) + '</span>' : esc(it.group || '');
      return '<div class="' + cls + '" data-idx="' + i + '">' +
        '<span style="font-size:16px;width:22px;text-align:center;">' + esc(it.icon) + '</span>' +
        '<div style="min-width:0;flex:1;">' +
          '<div style="font-weight:600;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(it.label) + '</div>' +
          (it.sub ? '<div class="jbc-cmd-sub" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(it.sub) + '</div>' : '') +
        '</div>' +
        '<div class="jbc-cmd-meta">' + badge + '</div>' +
      '</div>';
    }).join('');
    Array.prototype.forEach.call(listEl.querySelectorAll('.jbc-cmd-item'), function (el) {
      el.addEventListener('click', function () {
        var idx = Number(el.getAttribute('data-idx'));
        if (items[idx] && items[idx].action) items[idx].action();
      });
    });
    var activeEl = listEl.querySelector('.jbc-cmd-item.active');
    if (activeEl && activeEl.scrollIntoView) activeEl.scrollIntoView({ block: 'nearest' });
  }

  function pbSearch(col, filter, perPage) {
    var tok = getAuthToken();
    var headers = tok ? { Authorization: tok } : {};
    var url = '/hcgi/platform/api/collections/' + encodeURIComponent(col) + '/records?perPage=' + (perPage || 5) + '&filter=' + encodeURIComponent(filter);
    return fetch(url, { headers: headers })
      .then(function (r) { return r.ok ? r.json() : { items: [] }; })
      .then(function (d) { return Array.isArray(d && d.items) ? d.items : []; })
      .catch(function () { return []; });
  }

  function updateResults(q) {
    var query = String(q || '').trim();
    var lower = query.toLowerCase();
    var pageHits = PAGES.filter(function (p) {
      return !lower || p.label.toLowerCase().includes(lower) || p.group.toLowerCase().includes(lower) || (p.path && p.path.toLowerCase().includes(lower));
    }).slice(0, query ? 6 : 12).map(function (p) {
      return {
        icon: p.icon,
        label: p.label,
        sub: p.evtTab ? 'Open Owner Tools modal' : p.path,
        group: p.group,
        action: function () {
          if (p.evtTab) {
            close();
            window.dispatchEvent(new CustomEvent('jbc-open-owner-tools', { detail: { tab: p.evtTab } }));
          } else navTo(p.path);
        }
      };
    });

    items = pageHits;
    activeIdx = 0;
    render();

    if (query.length < 2) return;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      var safe = query.replace(/"/g, '');
      Promise.all([
        pbSearch('trip_logs', 'trip_id ~ "' + safe + '" || lr_number ~ "' + safe + '" || truck_number ~ "' + safe + '" || client_name ~ "' + safe + '" || driver_name ~ "' + safe + '"', 5),
        pbSearch('trucks', 'truck_number ~ "' + safe + '" || model ~ "' + safe + '"', 4),
        pbSearch('clients', 'company_name ~ "' + safe + '" || name ~ "' + safe + '" || phone ~ "' + safe + '"', 4),
        pbSearch('employees', 'name ~ "' + safe + '" || phone ~ "' + safe + '"', 4),
      ]).then(function (res) {
        if (!input || input.value.trim() !== query) return;
        var extra = [];
        res[0].forEach(function (t) {
          extra.push({ icon: '🚚', label: (t.trip_id || t.id) + (t.lr_number ? ' · LR #' + t.lr_number : ''), sub: (t.client_name || 'Client') + ' — ' + (t.route || ''), plate: t.truck_number || '', action: function () { navTo('/trip-logs?search=' + encodeURIComponent(t.trip_id || t.id)); } });
        });
        res[1].forEach(function (v) {
          extra.push({ icon: '🚛', label: v.truck_number || v.id, sub: v.model || v.vehicle_type || 'Fleet Vehicle', plate: v.truck_number || '', action: function () { navTo('/truck-manager'); } });
        });
        res[2].forEach(function (c) {
          extra.push({ icon: '🤝', label: c.company_name || c.name || 'Client', sub: c.phone || c.city || 'Client Directory', group: 'Client', action: function () { navTo('/clients'); } });
        });
        res[3].forEach(function (e) {
          extra.push({ icon: '👷', label: e.name || 'Employee', sub: (e.designation || e.role || 'Staff') + (e.phone ? ' · ' + e.phone : ''), group: 'Staff', action: function () { navTo('/employees'); } });
        });
        items = extra.concat(pageHits).slice(0, 18);
        activeIdx = 0;
        render();
      });
    }, 200);
  }

  function close() {
    if (overlay) { overlay.remove(); overlay = null; input = null; listEl = null; }
  }

  function open() {
    if (!isPortalAllowed()) return;
    if (overlay) { if (input) input.focus(); return; }
    injectStyles();
    overlay = document.createElement('div');
    overlay.id = 'jbc-cmd-backdrop';
    overlay.innerHTML =
      '<div id="jbc-cmd-box" role="dialog" aria-label="Quick Jump Command Palette">' +
        '<input id="jbc-cmd-input" type="text" placeholder="Search TRIP-xxx, LR #, truck, client, driver, or page…" autocomplete="off" />' +
        '<div id="jbc-cmd-list"></div>' +
        '<div class="jbc-cmd-footer"><span>↑↓ Navigate · Enter Open · Esc Close</span><span>Jai Bhavani Cargo</span></div>' +
      '</div>';
    document.body.appendChild(overlay);
    input = overlay.querySelector('#jbc-cmd-input');
    listEl = overlay.querySelector('#jbc-cmd-list');
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    input.addEventListener('input', function () { updateResults(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); activeIdx = Math.min(items.length - 1, activeIdx + 1); render(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); activeIdx = Math.max(0, activeIdx - 1); render(); }
      else if (e.key === 'Enter' && items[activeIdx]) { e.preventDefault(); items[activeIdx].action(); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    updateResults('');
    setTimeout(function () { if (input) input.focus(); }, 10);
  }

  window.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      if (!isPortalAllowed()) return;
      e.preventDefault();
      if (overlay) close();
      else open();
    }
  });

  function findHeaderSlot() {
    var hdr = document.querySelector('header');
    if (!hdr) return null;
    // Find the rightmost utility/profile flex cluster (holds Notification Bell, Profile Avatar, Logout)
    var children = Array.prototype.slice.call(hdr.querySelectorAll('div')).filter(function (el) {
      if (el.id === 'jbc-hdr-tools-wrap') return false;
      var style = window.getComputedStyle(el);
      if (style.display !== 'flex' && style.display !== 'inline-flex') return false;
      var rect = el.getBoundingClientRect();
      return rect.width > 120 && rect.left > (window.innerWidth * 0.45) && el.querySelector('button');
    });
    if (children.length > 0) {
      children.sort(function (a, b) { return b.getBoundingClientRect().right - a.getBoundingClientRect().right; });
      return children[0];
    }
    return hdr;
  }

  function syncHeaderBtn() {
    var existing = document.getElementById('jbc-hdr-cmd-btn');
    if (!isPortalAllowed()) {
      if (existing) existing.remove();
      close();
      return;
    }
    if (existing && document.body.contains(existing)) return;
    var slot = findHeaderSlot();
    if (!slot) return;
    injectStyles();
    var btn = document.createElement('button');
    btn.id = 'jbc-hdr-cmd-btn';
    btn.type = 'button';
    btn.title = 'Quick Jump (Ctrl+K)';
    btn.innerHTML = '<span>🔍</span><span class="jbc-lbl-txt">Search</span><kbd>⌘K</kbd>';
    btn.addEventListener('click', open);
    slot.insertBefore(btn, slot.firstChild);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncHeaderBtn);
  else syncHeaderBtn();
  setInterval(syncHeaderBtn, 1500);
  window.addEventListener('popstate', syncHeaderBtn);
  window.addEventListener('storage', syncHeaderBtn);
})();
