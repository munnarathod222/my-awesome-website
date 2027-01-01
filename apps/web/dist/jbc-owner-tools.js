/* Jai Bhavani Cargo — Owner Tools Overlay (Wave 13: Auth-Gated, Header-Docked & Full-Width P&L) */
(function () {
  if (window.__JBC_OWNER_TOOLS_V13__) return;
  window.__JBC_OWNER_TOOLS_V13__ = true;

  var PUBLIC_PATH_RE = /^\/($|(driver-nav|track|bilty|public-bilty|public-quote|login|signup|apply|vendorship|qr-verify)(\/|$))/i;

  var modal = null;
  var activeTab = 'pnl';
  var pnlData = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function inr(n) {
    return '\u20B9' + Math.round(Number(n) || 0).toLocaleString('en-IN');
  }
  function fmtPlate(raw) {
    var s = String(raw || '').toUpperCase().replace(/\s+/g, ' ').trim();
    var m = s.match(/^([A-Z]{2})\s?(\d{2})\s?([A-Z]{1,3})\s?(\d{4})$/);
    return m ? (m[1] + m[2] + ' ' + m[3] + ' ' + m[4]) : s;
  }
  function getAuthToken() {
    try {
      var raw = localStorage.getItem('pocketbase_auth');
      if (!raw) return '';
      var parsed = JSON.parse(raw);
      return parsed && parsed.token && String(parsed.token).length >= 20 ? String(parsed.token) : '';
    } catch (_) { return ''; }
  }
  function getAuthHeaders() {
    var tok = getAuthToken();
    return tok ? { Authorization: tok } : {};
  }
  function isPortalAllowed() {
    if (PUBLIC_PATH_RE.test(location.pathname)) return false;
    return Boolean(getAuthToken());
  }
  function thisMonth() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }

  function ensureStyles() {
    if (document.getElementById('jbc-ot-style-v13')) return;
    var st = document.createElement('style');
    st.id = 'jbc-ot-style-v13';
    st.textContent = [
      '#jbc-hdr-ot-btn{height:30px;padding:0 10px;border-radius:8px;border:1px solid rgba(250,204,21,.45);background:rgba(250,204,21,.10);color:#fde047;font-size:11.5px;font-weight:700;display:inline-flex;align-items:center;gap:5px;cursor:pointer;white-space:nowrap;flex-shrink:0;transition:all .15s ease;font-family:Inter,system-ui,sans-serif;}',
      '#jbc-hdr-ot-btn:hover{border-color:#fde047;background:rgba(250,204,21,.18);color:#fef08a;}',
      '#jbc-ot-backdrop{position:fixed;inset:0;z-index:2147483642;background:rgba(2,6,23,.82);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,sans-serif;color:#f1f5f9;}',
      '#jbc-ot-shell{width:100%;max-width:min(96vw,1360px);max-height:92vh;background:#0b1120;border:1px solid rgba(99,102,241,.28);border-radius:18px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 28px 80px rgba(0,0,0,.72);}',
      '.jbc-ot-hdr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 22px;background:linear-gradient(180deg,#0f172a,#0c1425);border-bottom:1px solid rgba(148,163,184,.16);}',
      '.jbc-ot-tabs{display:flex;gap:8px;padding:10px 22px;background:#0c1322;border-bottom:1px solid rgba(148,163,184,.14);overflow-x:auto;}',
      '.jbc-ot-tab{padding:7px 14px;border-radius:10px;border:1px solid rgba(148,163,184,.2);background:rgba(15,23,42,.6);color:#cbd5e1;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap;transition:all .14s ease;}',
      '.jbc-ot-tab:hover{border-color:rgba(99,102,241,.5);color:#fff;}',
      '.jbc-ot-tab.active{background:linear-gradient(135deg,#2563eb,#4f46e5);border-color:#6366f1;color:#fff;box-shadow:0 4px 14px rgba(59,130,246,.32);}',
      '.jbc-ot-body{padding:18px 22px;overflow:auto;flex:1;}',
      '.jbc-ot-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;}',
      '.jbc-ot-kpi{background:linear-gradient(180deg,#111b30,#0d1628);border:1px solid rgba(148,163,184,.18);border-radius:12px;padding:14px 16px;}',
      '.jbc-ot-kpi-lbl{font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#94a3b8;}',
      '.jbc-ot-kpi-val{font-size:22px;font-weight:900;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums;margin-top:5px;color:#f8fafc;}',
      '.jbc-ot-tbl{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums;}',
      '.jbc-ot-tbl th,.jbc-ot-tbl td{padding:10px 8px;border-bottom:1px solid rgba(148,163,184,.12);text-align:right;white-space:nowrap;}',
      '.jbc-ot-tbl th:first-child,.jbc-ot-tbl td:first-child{text-align:left;padding-left:12px;}',
      '.jbc-ot-tbl th:last-child,.jbc-ot-tbl td:last-child{padding-right:12px;}',
      '.jbc-ot-tbl tbody tr:hover{background:rgba(30,41,59,.45);}',
      '.jbc-ot-tbl th{font-size:10px;letter-spacing:.05em;text-transform:uppercase;color:#94a3b8;background:#0f172a;position:sticky;top:0;font-weight:700;}',
      '.jbc-ot-btn{padding:7px 13px;border-radius:9px;border:1px solid rgba(148,163,184,.28);background:#1e293b;color:#f8fafc;font-size:12px;font-weight:700;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px;transition:filter .14s ease;}',
      '.jbc-ot-btn.primary{background:#2563eb;border-color:#3b82f6;color:#fff;}',
      '.jbc-ot-btn.green{background:#059669;border-color:#10b981;color:#fff;}',
      '.jbc-ot-btn:hover{filter:brightness(1.12);}',
      '.jbc-ot-plate{display:inline-flex;align-items:center;gap:4px;background:linear-gradient(180deg,#ffd400,#ffc107);color:#0f172a;border:1.5px solid #0f172a;border-radius:5px;padding:2px 7px;font-family:ui-monospace,monospace;font-weight:900;font-size:11px;letter-spacing:.4px;box-shadow:0 1px 3px rgba(0,0,0,.35);}',
      '.jbc-ot-inp{background:#0f172a;border:1px solid rgba(148,163,184,.32);border-radius:8px;color:#fff;padding:6px 10px;font-size:12.5px;color-scheme:dark;outline:none;}',
      '.jbc-ot-inp:focus{border-color:#6366f1;}',
      '@media(max-width:960px){#jbc-hdr-ot-btn .jbc-lbl-txt{display:none;}}',
      '@media print{#jbc-hdr-ot-btn,#jbc-ot-backdrop{display:none!important;}}'
    ].join('');
    document.head.appendChild(st);
  }

  function closeModal() {
    if (modal) { modal.remove(); modal = null; }
  }

  function setActiveTabUI() {
    if (!modal) return;
    Array.prototype.forEach.call(modal.querySelectorAll('.jbc-ot-tab'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-tab') === activeTab);
    });
  }

  function loadPnL(from, to) {
    var body = modal && modal.querySelector('#jbc-ot-content');
    if (!body) return;
    body.innerHTML = '<div style="padding:36px;text-align:center;color:#94a3b8;">Loading Per-Truck P&L…</div>';
    var qs = [];
    if (from) qs.push('from=' + encodeURIComponent(from));
    if (to) qs.push('to=' + encodeURIComponent(to));
    fetch('/api/reports/truck-pnl' + (qs.length ? '?' + qs.join('&') : ''), { headers: getAuthHeaders() })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.success) throw new Error(d.error || 'Failed to load P&L');
        pnlData = d;
        var t = d.totals || {};
        var netCls = (t.netProfit || 0) >= 0 ? '#34d399' : '#fb7185';
        var rowsHtml = (d.trucks || []).map(function (r) {
          var pCls = r.netProfit >= 0 ? '#34d399' : '#fb7185';
          var fuelTot = (Number(r.fuel) || 0) + (Number(r.surcharge) || 0);
          var opsTot = (Number(r.loadingUnloading) || 0) + (Number(r.broker) || 0) + (Number(r.other) || 0);
          var fuelTip = 'Fuel: ' + inr(r.fuel) + ' | Surcharge: ' + inr(r.surcharge);
          var opsTip = 'Load/Unld: ' + inr(r.loadingUnloading) + ' | Broker: ' + inr(r.broker) + ' | Other: ' + inr(r.other);
          return '<tr>' +
            '<td><span class="jbc-ot-plate">IND ' + esc(fmtPlate(r.truckNumber)) + '</span></td>' +
            '<td>' + esc(r.tripsCount) + '</td>' +
            '<td>' + Math.round(r.totalKms || 0).toLocaleString('en-IN') + '</td>' +
            '<td style="color:#60a5fa;font-weight:700;">' + inr(r.revenue) + '</td>' +
            '<td title="' + esc(fuelTip) + '">' + inr(fuelTot) + '</td>' +
            '<td>' + inr(r.toll) + '</td>' +
            '<td>' + inr(r.maintenance) + '</td>' +
            '<td title="' + esc(opsTip) + '">' + inr(opsTot) + '</td>' +
            '<td>' + inr(r.driverSalaryAdv) + '</td>' +
            '<td>' + inr(r.emi) + '</td>' +
            '<td style="color:' + pCls + ';font-weight:900;background:rgba(15,23,42,.55);">' + inr(r.netProfit) + '</td>' +
            '<td style="color:#cbd5e1;font-weight:700;">' + inr(r.profitPerKm) + '</td>' +
            '<td style="color:#cbd5e1;">' + (r.avgKmpl ? r.avgKmpl.toFixed(2) : '—') + '</td>' +
          '</tr>';
        }).join('');
        body.innerHTML =
          '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:16px;">' +
            '<label style="font-size:12px;color:#94a3b8;display:flex;align-items:center;gap:6px;">From <input id="ot-pnl-from" type="date" class="jbc-ot-inp" value="' + esc(from || '') + '" /></label>' +
            '<label style="font-size:12px;color:#94a3b8;display:flex;align-items:center;gap:6px;">To <input id="ot-pnl-to" type="date" class="jbc-ot-inp" value="' + esc(to || '') + '" /></label>' +
            '<button type="button" class="jbc-ot-btn primary" id="ot-pnl-go">Apply</button>' +
            '<button type="button" class="jbc-ot-btn" id="ot-pnl-month">This Month</button>' +
            '<button type="button" class="jbc-ot-btn" id="ot-pnl-all">All Time</button>' +
            '<button type="button" class="jbc-ot-btn green" id="ot-pnl-csv" style="margin-left:auto;">⬇ Export CSV</button>' +
          '</div>' +
          '<div class="jbc-ot-kpis">' +
            '<div class="jbc-ot-kpi"><div class="jbc-ot-kpi-lbl">Total Revenue</div><div class="jbc-ot-kpi-val" style="color:#60a5fa;">' + inr(t.revenue) + '</div></div>' +
            '<div class="jbc-ot-kpi"><div class="jbc-ot-kpi-lbl">Total Expenses</div><div class="jbc-ot-kpi-val" style="color:#fbbf24;">' + inr(t.totalExpense) + '</div></div>' +
            '<div class="jbc-ot-kpi"><div class="jbc-ot-kpi-lbl">Net Profit</div><div class="jbc-ot-kpi-val" style="color:' + netCls + ';">' + inr(t.netProfit) + '</div></div>' +
            '<div class="jbc-ot-kpi"><div class="jbc-ot-kpi-lbl">Trips / KMs</div><div class="jbc-ot-kpi-val">' + esc(t.tripsCount || 0) + ' / ' + Math.round(t.totalKms || 0).toLocaleString('en-IN') + '</div></div>' +
          '</div>' +
          '<div style="overflow-x:auto;border:1px solid rgba(148,163,184,.16);border-radius:12px;background:#0d1526;">' +
            '<table class="jbc-ot-tbl"><thead><tr>' +
              '<th>Truck</th><th>Trips</th><th>KMs</th><th>Revenue</th><th title="Fuel + Fuel Surcharge">Fuel &amp; Surch.</th><th>Toll</th><th>Maint.</th><th title="Loading/Unloading + Broker + Other">Ops &amp; Broker</th><th>Salary/Adv</th><th>EMI</th><th>Net Profit</th><th>₹/KM</th><th>KM/L</th>' +
            '</tr></thead><tbody>' + (rowsHtml || '<tr><td colspan="13" style="text-align:center;color:#64748b;padding:24px;">No trips/expenses in selected period.</td></tr>') + '</tbody></table>' +
          '</div>' +
          '<div style="font-size:11px;color:#64748b;margin-top:8px;">Tip: Hover over <b>Fuel &amp; Surch.</b> or <b>Ops &amp; Broker</b> values for the exact itemized split. Export CSV includes every individual column.</div>';
        body.querySelector('#ot-pnl-go').onclick = function () {
          var f = body.querySelector('#ot-pnl-from').value;
          var tVal = body.querySelector('#ot-pnl-to').value;
          try { sessionStorage.setItem('jbc_ot_from', f); sessionStorage.setItem('jbc_ot_to', tVal); } catch (_) {}
          loadPnL(f, tVal);
        };
        body.querySelector('#ot-pnl-month').onclick = function () {
          var ym = thisMonth();
          var last = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();
          var f = ym + '-01', tVal = ym + '-' + String(last).padStart(2, '0');
          try { sessionStorage.setItem('jbc_ot_from', f); sessionStorage.setItem('jbc_ot_to', tVal); } catch (_) {}
          loadPnL(f, tVal);
        };
        body.querySelector('#ot-pnl-all').onclick = function () {
          try { sessionStorage.removeItem('jbc_ot_from'); sessionStorage.removeItem('jbc_ot_to'); } catch (_) {}
          loadPnL('', '');
        };
        body.querySelector('#ot-pnl-csv').onclick = function () {
          if (!pnlData || !pnlData.trucks) return;
          var cols = ['truckNumber','tripsCount','totalKms','revenue','fuel','surcharge','toll','maintenance','loadingUnloading','broker','driverSalaryAdv','emi','other','totalExpense','netProfit','profitPerKm','avgKmpl'];
          var csv = [cols.join(',')].concat(pnlData.trucks.map(function (r) {
            return cols.map(function (c) { return '"' + String(r[c] == null ? '' : r[c]).replace(/"/g, '""') + '"'; }).join(',');
          })).join('\n');
          var a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
          a.download = 'JBC_Truck_PnL_' + (from || 'ALL') + '.csv';
          a.click();
        };
      })
      .catch(function (err) {
        body.innerHTML = '<div style="padding:24px;color:#fda4af;">Error: ' + esc(err.message) + '</div>';
      });
  }

  function loadGst() {
    var body = modal && modal.querySelector('#jbc-ot-content');
    if (!body) return;
    var ym = thisMonth();
    body.innerHTML = '<div style="padding:32px;text-align:center;color:#94a3b8;">Loading Tax &amp; GST summary…</div>';
    fetch('/api/tax/summary', { headers: getAuthHeaders() })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var s = (d && d.data) || {};
        body.innerHTML =
          '<div class="jbc-ot-kpis">' +
            '<div class="jbc-ot-kpi"><div class="jbc-ot-kpi-lbl">Total Client Revenue</div><div class="jbc-ot-kpi-val" style="color:#60a5fa;">' + inr(s.totalClientRevenue) + '</div></div>' +
            '<div class="jbc-ot-kpi"><div class="jbc-ot-kpi-lbl">TDS Receivable</div><div class="jbc-ot-kpi-val" style="color:#34d399;">' + inr(s.totalTdsReceivable) + '</div></div>' +
            '<div class="jbc-ot-kpi"><div class="jbc-ot-kpi-lbl">TDS Payable (Attached)</div><div class="jbc-ot-kpi-val" style="color:#fbbf24;">' + inr(s.totalTdsPayable) + '</div></div>' +
            '<div class="jbc-ot-kpi"><div class="jbc-ot-kpi-lbl">Total Expenses</div><div class="jbc-ot-kpi-val">' + inr(s.totalExpenses) + '</div></div>' +
          '</div>' +
          '<div style="background:#111b30;border:1px solid rgba(148,163,184,.18);border-radius:14px;padding:20px;">' +
            '<h3 style="margin:0 0 8px;font-size:15px;color:#fff;">CA-Ready GSTR-1 &amp; ITC Export</h3>' +
            '<p style="margin:0 0 14px;font-size:12.5px;color:#94a3b8;">Generates a 3-sheet Excel workbook: <b>Monthly Summary</b>, <b>GSTR-1 Sales (B2B)</b>, and <b>ITC Purchases (Expenses)</b>.</p>' +
            '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">' +
              '<label style="font-size:12px;color:#cbd5e1;display:flex;align-items:center;gap:6px;">Month <input id="ot-gst-month" type="month" class="jbc-ot-inp" value="' + esc(ym) + '" /></label>' +
              '<button type="button" class="jbc-ot-btn green" id="ot-gst-xlsx">⬇ Download Excel (.xlsx)</button>' +
              '<button type="button" class="jbc-ot-btn primary" id="ot-gst-csv">⬇ Download CSV</button>' +
              '<button type="button" class="jbc-ot-btn" id="ot-gst-all">⬇ All-Time Excel</button>' +
            '</div>' +
          '</div>';
        body.querySelector('#ot-gst-xlsx').onclick = function () {
          var m = body.querySelector('#ot-gst-month').value;
          window.open('/api/tax/gstr1-export?format=xlsx' + (m ? '&month=' + encodeURIComponent(m) : ''), '_blank');
        };
        body.querySelector('#ot-gst-csv').onclick = function () {
          var m = body.querySelector('#ot-gst-month').value;
          window.open('/api/tax/gstr1-export?format=csv' + (m ? '&month=' + encodeURIComponent(m) : ''), '_blank');
        };
        body.querySelector('#ot-gst-all').onclick = function () {
          window.open('/api/tax/gstr1-export?format=xlsx', '_blank');
        };
      })
      .catch(function (err) {
        body.innerHTML = '<div style="padding:24px;color:#fda4af;">Error: ' + esc(err.message) + '</div>';
      });
  }

  function loadBriefing() {
    var body = modal && modal.querySelector('#jbc-ot-content');
    if (!body) return;
    body.innerHTML = '<div style="padding:32px;text-align:center;color:#94a3b8;">Building live briefing preview…</div>';
    fetch('/api/reports/daily-briefing-preview', { headers: getAuthHeaders() })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var badge = d.cronEnabled
          ? '<span style="background:rgba(16,185,129,.18);color:#34d399;border:1px solid rgba(16,185,129,.4);padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800;">AUTO-SEND ON (8 AM IST)</span>'
          : '<span style="background:rgba(250,204,21,.15);color:#fde047;border:1px solid rgba(250,204,21,.35);padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800;">PREVIEW MODE</span>';
        body.innerHTML =
          '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px;">' +
            '<div>' + badge + ' <span style="font-size:12px;color:#94a3b8;margin-left:8px;">Date: ' + esc(d.date) + '</span></div>' +
            '<div style="display:flex;gap:8px;">' +
              '<button type="button" class="jbc-ot-btn green" id="ot-br-copy">📋 Copy for WhatsApp</button>' +
              '<a class="jbc-ot-btn primary" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(d.message || '') + '">Open in WhatsApp</a>' +
            '</div>' +
          '</div>' +
          '<pre style="background:#0f172a;border:1px solid rgba(148,163,184,.2);border-radius:12px;padding:18px;white-space:pre-wrap;font-size:13.5px;line-height:1.65;color:#e2e8f0;margin:0;">' + esc(d.message || '') + '</pre>';
        body.querySelector('#ot-br-copy').onclick = function () {
          navigator.clipboard && navigator.clipboard.writeText(d.message || '');
          this.textContent = '✓ Copied!';
        };
      })
      .catch(function (err) {
        body.innerHTML = '<div style="padding:24px;color:#fda4af;">Error: ' + esc(err.message) + '</div>';
      });
  }

  function loadReminders(showAll) {
    var body = modal && modal.querySelector('#jbc-ot-content');
    if (!body) return;
    body.innerHTML = '<div style="padding:32px;text-align:center;color:#94a3b8;">Scanning overdue payment requests…</div>';
    fetch('/api/reports/overdue-reminders-preview' + (showAll ? '?all=1' : ''), { headers: getAuthHeaders() })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var rows = (d.reminders || []).map(function (r) {
          var phone = String(r.phone || '').replace(/\D/g, '');
          var waUrl = phone ? ('https://wa.me/' + (phone.length === 10 ? '91' + phone : phone) + '?text=' + encodeURIComponent(r.draftMessage || '')) : ('https://wa.me/?text=' + encodeURIComponent(r.draftMessage || ''));
          return '<tr>' +
            '<td style="text-align:left;font-weight:700;color:#fff;">' + esc(r.clientName) + '</td>' +
            '<td>' + esc(r.reference) + '</td>' +
            '<td>' + esc(r.dueDate) + '</td>' +
            '<td style="color:#fda4af;font-weight:700;">' + esc(r.stage) + '</td>' +
            '<td style="color:#fbbf24;font-weight:800;">' + inr(r.amount) + '</td>' +
            '<td><a class="jbc-ot-btn green" target="_blank" rel="noopener" href="' + waUrl + '">WhatsApp</a></td>' +
          '</tr>';
        }).join('');
        body.innerHTML =
          '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px;">' +
            '<div style="font-size:12.5px;color:#cbd5e1;"><b>' + esc(d.count) + '</b> overdue request(s) · Total: <b style="color:#fbbf24;">' + inr(d.totalAmount) + '</b></div>' +
            '<div style="display:flex;gap:6px;">' +
              '<button type="button" class="jbc-ot-btn' + (showAll ? '' : ' primary') + '" id="ot-rem-sched">Due / +3d / +7d</button>' +
              '<button type="button" class="jbc-ot-btn' + (showAll ? ' primary' : '') + '" id="ot-rem-all">All Overdue</button>' +
            '</div>' +
          '</div>' +
          '<div style="overflow-x:auto;border:1px solid rgba(148,163,184,.16);border-radius:12px;background:#0d1526;">' +
            '<table class="jbc-ot-tbl"><thead><tr><th>Client</th><th>Ref / Invoice</th><th>Due Date</th><th>Stage</th><th>Amount</th><th>Action</th></tr></thead><tbody>' +
            (rows || '<tr><td colspan="6" style="text-align:center;color:#64748b;padding:24px;">No matching overdue requests.</td></tr>') +
            '</tbody></table>' +
          '</div>';
        body.querySelector('#ot-rem-sched').onclick = function () { loadReminders(false); };
        body.querySelector('#ot-rem-all').onclick = function () { loadReminders(true); };
      })
      .catch(function (err) {
        body.innerHTML = '<div style="padding:24px;color:#fda4af;">Error: ' + esc(err.message) + '</div>';
      });
  }

  function loadHealth() {
    var body = modal && modal.querySelector('#jbc-ot-content');
    if (!body) return;
    body.innerHTML = '<div style="padding:32px;text-align:center;color:#94a3b8;">Loading live system metrics…</div>';
    fetch('/api/health/metrics', { headers: getAuthHeaders() })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status + ' (sign in required)'); return r.json(); })
      .then(function (d) {
        var mem = d.memoryMB || {};
        var au = d.authAudit || {};
        var rc = (d.caches && d.caches.reports) || {};
        var tc = (d.caches && d.caches.tax) || {};
        var auRows = (au.routes || []).slice(0, 20).map(function (r) {
          return '<tr><td style="text-align:left;font-family:ui-monospace,monospace;">' + esc(r.route) + '</td><td>' + esc(r.count) + '</td><td>' + esc(String(r.lastSeen || '').slice(0, 19).replace('T', ' ')) + '</td></tr>';
        }).join('');
        body.innerHTML =
          '<div class="jbc-ot-kpis">' +
            '<div class="jbc-ot-kpi"><div class="jbc-ot-kpi-lbl">Node RSS / Heap</div><div class="jbc-ot-kpi-val">' + esc(mem.rss || 0) + ' / ' + esc(mem.heapUsed || 0) + ' MB</div></div>' +
            '<div class="jbc-ot-kpi"><div class="jbc-ot-kpi-lbl">Uptime</div><div class="jbc-ot-kpi-val">' + Math.floor((d.uptimeSec || 0) / 60) + 'm</div></div>' +
            '<div class="jbc-ot-kpi"><div class="jbc-ot-kpi-lbl">Cache Hits / Miss</div><div class="jbc-ot-kpi-val">' + esc((rc.hits || 0) + (tc.hits || 0)) + ' / ' + esc((rc.misses || 0) + (tc.misses || 0)) + '</div></div>' +
            '<div class="jbc-ot-kpi"><div class="jbc-ot-kpi-lbl">Auth Audit Mode</div><div class="jbc-ot-kpi-val" style="color:#fde047;">' + esc(au.mode || 'LOG_ONLY') + '</div></div>' +
          '</div>' +
          '<div style="font-size:12px;color:#94a3b8;margin-bottom:8px;">Unauthenticated mutation hits observed since restart (' + esc(au.trackedRoutes || 0) + '):</div>' +
          '<div style="overflow-x:auto;border:1px solid rgba(148,163,184,.16);border-radius:12px;background:#0d1526;">' +
            '<table class="jbc-ot-tbl"><thead><tr><th>Route</th><th>Hits</th><th>Last Seen (UTC)</th></tr></thead><tbody>' +
            (auRows || '<tr><td colspan="3" style="text-align:center;color:#34d399;padding:18px;">✓ Clean — zero unauthenticated mutation hits recorded.</td></tr>') +
            '</tbody></table>' +
          '</div>';
      })
      .catch(function (err) {
        body.innerHTML = '<div style="padding:24px;color:#fda4af;">' + esc(err.message) + '</div>';
      });
  }

  function renderTab(tab) {
    activeTab = tab;
    setActiveTabUI();
    if (tab === 'pnl') loadPnL(sessionStorage.getItem('jbc_ot_from') || '', sessionStorage.getItem('jbc_ot_to') || '');
    else if (tab === 'gst') loadGst();
    else if (tab === 'briefing') loadBriefing();
    else if (tab === 'reminders') loadReminders(true);
    else if (tab === 'health') loadHealth();
  }

  function open(tab) {
    if (!isPortalAllowed()) return;
    ensureStyles();
    if (modal) { if (tab) renderTab(tab); return; }
    modal = document.createElement('div');
    modal.id = 'jbc-ot-backdrop';
    modal.innerHTML =
      '<div id="jbc-ot-shell" role="dialog" aria-label="Jai Bhavani Cargo Owner Tools">' +
        '<div class="jbc-ot-hdr">' +
          '<div style="display:flex;align-items:center;gap:12px;">' +
            '<div style="width:36px;height:36px;border-radius:10px;background:rgba(250,204,21,.15);border:1px solid rgba(250,204,21,.35);display:flex;align-items:center;justify-content:center;font-size:18px;">⚡</div>' +
            '<div><div style="font-weight:900;font-size:16px;color:#fff;letter-spacing:-.01em;">Owner Tools</div><div style="font-size:11.5px;color:#94a3b8;">Fleet Profitability, GST Filing &amp; Payment Automation</div></div>' +
          '</div>' +
          '<button type="button" class="jbc-ot-btn" id="jbc-ot-close">✕ Close</button>' +
        '</div>' +
        '<div class="jbc-ot-tabs">' +
          '<button type="button" class="jbc-ot-tab" data-tab="pnl">🚛 Truck P&amp;L</button>' +
          '<button type="button" class="jbc-ot-tab" data-tab="gst">📑 GSTR-1 &amp; Tax</button>' +
          '<button type="button" class="jbc-ot-tab" data-tab="briefing">☀️ Daily Briefing</button>' +
          '<button type="button" class="jbc-ot-tab" data-tab="reminders">🔔 Overdue Reminders</button>' +
          '<button type="button" class="jbc-ot-tab" data-tab="health">🩺 Health</button>' +
        '</div>' +
        '<div class="jbc-ot-body" id="jbc-ot-content"></div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    modal.querySelector('#jbc-ot-close').onclick = closeModal;
    Array.prototype.forEach.call(modal.querySelectorAll('.jbc-ot-tab'), function (b) {
      b.onclick = function () { renderTab(b.getAttribute('data-tab')); };
    });
    renderTab(tab || 'pnl');
  }

  window.addEventListener('jbc-open-owner-tools', function (e) { open((e && e.detail && e.detail.tab) || 'pnl'); });
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal) closeModal(); });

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
    var existing = document.getElementById('jbc-hdr-ot-btn');
    if (!isPortalAllowed()) {
      if (existing) existing.remove();
      closeModal();
      return;
    }
    if (existing && document.body.contains(existing)) return;
    var slot = findHeaderSlot();
    if (!slot) return;
    ensureStyles();
    var btn = document.createElement('button');
    btn.id = 'jbc-hdr-ot-btn';
    btn.type = 'button';
    btn.title = 'Owner Tools — Truck P&L, GST & Reminders';
    btn.innerHTML = '<span>⚡</span><span class="jbc-lbl-txt">Owner Tools</span>';
    btn.onclick = function () { open('pnl'); };
    slot.insertBefore(btn, slot.firstChild);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncHeaderBtn);
  else syncHeaderBtn();
  setInterval(syncHeaderBtn, 1500);
  window.addEventListener('popstate', syncHeaderBtn);
  window.addEventListener('storage', syncHeaderBtn);
})();
