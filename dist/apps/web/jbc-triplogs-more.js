/* Jai Bhavani Cargo — Trip Logs Clean "⋯ More" Actions Menu (Wave 5)
 * Uses CSS-hide + proxy .click() so React's DOM tree is NEVER disrupted (zero removeChild errors).
 * Keeps primary buttons (POD, Share, Edit) visible; groups secondary icon buttons under "⋯".
 */
(function () {
  if (window.__JBC_TRIPLOGS_MORE__) return;
  window.__JBC_TRIPLOGS_MORE__ = true;

  var openMenu = null;

  function ensureStyles() {
    if (document.getElementById('jbc-tlmore-style')) return;
    var st = document.createElement('style');
    st.id = 'jbc-tlmore-style';
    st.textContent = [
      '.jbc-tl-sec-hidden{display:none!important;}',
      '.jbc-tl-more-btn{height:28px;min-width:28px;padding:0 8px;border-radius:999px;border:1px solid rgba(148,163,184,.35);background:rgba(15,23,42,.9);color:#e2e8f0;font-size:14px;font-weight:800;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}',
      '.jbc-tl-more-btn:hover{background:rgba(59,130,246,.22);border-color:#60a5fa;color:#fff;}',
      '.jbc-tl-menu{position:fixed;z-index:2147483645;min-width:200px;max-width:260px;background:#0f172a;border:1px solid rgba(148,163,184,.3);border-radius:12px;padding:6px;box-shadow:0 16px 40px rgba(0,0,0,.6);font-family:Inter,system-ui,sans-serif;}',
      '.jbc-tl-menu-item{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;background:transparent;border:0;color:#e2e8f0;padding:8px 10px;border-radius:8px;font-size:12.5px;font-weight:600;text-align:left;cursor:pointer;}',
      '.jbc-tl-menu-item:hover{background:rgba(59,130,246,.22);color:#fff;}',
      '.jbc-tl-menu-item.danger{color:#fda4af;}',
      '.jbc-tl-menu-item.danger:hover{background:rgba(244,63,94,.18);color:#fecdd3;}'
    ].join('');
    document.head.appendChild(st);
  }

  function closeMenu() {
    if (openMenu) {
      openMenu.remove();
      openMenu = null;
    }
  }

  function isPrimaryBtn(btn) {
    var txt = (btn.textContent || '').trim();
    var title = (btn.getAttribute('title') || btn.getAttribute('aria-label') || '').toLowerCase();
    if (/share/i.test(txt) || /share/i.test(title)) return true;
    if (/pod/i.test(title) || txt === '📄↑' || txt === '📄✓') return true;
    if (/\bedit\b/i.test(title) || /\bedit\b/i.test(txt)) return true;
    return false;
  }

  function getBtnLabel(btn, idx) {
    var title = (btn.getAttribute('title') || btn.getAttribute('aria-label') || '').trim();
    if (title) return title;
    var txt = (btn.textContent || '').trim();
    if (txt && txt.length <= 24) return txt;
    var html = btn.innerHTML || '';
    if (/trash|delete/i.test(html)) return 'Delete Trip';
    if (/dollar|payment|indianrupee|rupee/i.test(html)) return 'Payment / Financials';
    if (/mail|envelope/i.test(html)) return 'Send Email';
    if (/clock|history|timer/i.test(html)) return 'Timeline / ETA';
    if (/shield|check/i.test(html)) return 'Compliance / Verify';
    if (/refresh|sync|rotate/i.test(html)) return 'Sync / Refresh';
    if (/send|navigation|plane/i.test(html)) return 'Dispatch / Nav Link';
    if (/box|package|truck/i.test(html)) return 'POD / Courier';
    if (/megaphone|volume|speaker/i.test(html)) return 'Broadcast / Alert';
    return 'Action ' + (idx + 1);
  }

  function enhanceRows() {
    if (!/\/trip-logs/i.test(location.pathname)) return;
    ensureStyles();
    var rows = document.querySelectorAll('table tbody tr');
    rows.forEach(function (tr) {
      var tds = tr.querySelectorAll('td');
      if (!tds.length) return;
      var actionTd = tds[tds.length - 1];
      if (actionTd.getAttribute('data-jbc-tlmore') === '1') return;
      var btns = Array.prototype.slice.call(actionTd.querySelectorAll('button')).filter(function (b) {
        return !b.classList.contains('jbc-tl-more-btn');
      });
      if (btns.length < 6) return;

      var secondary = [];
      btns.forEach(function (b) {
        if (!isPrimaryBtn(b)) secondary.push(b);
      });
      if (secondary.length < 3) return;

      actionTd.setAttribute('data-jbc-tlmore', '1');
      secondary.forEach(function (b) { b.classList.add('jbc-tl-sec-hidden'); });

      var moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'jbc-tl-more-btn';
      moreBtn.title = 'More actions (' + secondary.length + ')';
      moreBtn.textContent = '⋯';
      moreBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var wasSame = openMenu && openMenu._owner === moreBtn;
        closeMenu();
        if (wasSame) return;

        var menu = document.createElement('div');
        menu.className = 'jbc-tl-menu';
        menu._owner = moreBtn;
        var copyItem = document.createElement('button');
        copyItem.type = 'button';
        copyItem.className = 'jbc-tl-menu-item';
        copyItem.textContent = '📋 Copy Trip Summary';
        copyItem.addEventListener('click', function (mev) {
          mev.stopPropagation();
          closeMenu();
          var summary = Array.prototype.slice.call(tr.querySelectorAll('td'), 0, -1)
            .map(function (td) { return (td.innerText || '').replace(/\s+/g, ' ').trim(); })
            .filter(Boolean)
            .join(' | ');
          if (navigator.clipboard && summary) {
            navigator.clipboard.writeText('Jai Bhavani Cargo — ' + summary).catch(function () {});
          }
        });
        menu.appendChild(copyItem);
        secondary.forEach(function (orig, idx) {
          var lbl = getBtnLabel(orig, idx);
          var item = document.createElement('button');
          item.type = 'button';
          var isDanger = /delete|remove|trash/i.test(lbl) || /rose|red/i.test(orig.className || '');
          item.className = 'jbc-tl-menu-item' + (isDanger ? ' danger' : '');
          item.textContent = lbl;
          item.addEventListener('click', function (mev) {
            mev.stopPropagation();
            closeMenu();
            orig.click();
          });
          menu.appendChild(item);
        });

        document.body.appendChild(menu);
        var rect = moreBtn.getBoundingClientRect();
        var mw = menu.offsetWidth || 210;
        var mh = menu.offsetHeight || 200;
        var left = Math.max(8, Math.min(window.innerWidth - mw - 8, rect.right - mw));
        var top = (rect.bottom + mh + 8 > window.innerHeight) ? Math.max(8, rect.top - mh - 6) : rect.bottom + 6;
        menu.style.left = left + 'px';
        menu.style.top = top + 'px';
        openMenu = menu;
      });

      var parent = secondary[0].parentElement || actionTd;
      parent.appendChild(moreBtn);
    });
  }

  document.addEventListener('click', closeMenu);
  window.addEventListener('scroll', closeMenu, true);
  window.addEventListener('resize', closeMenu);

  var t = null;
  function schedule() {
    clearTimeout(t);
    t = setTimeout(enhanceRows, 220);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule);
  else schedule();
  var obs = new MutationObserver(schedule);
  var startObs = function () { if (document.body) obs.observe(document.body, { childList: true, subtree: true }); };
  if (document.body) startObs();
  else document.addEventListener('DOMContentLoaded', startObs);
  window.addEventListener('popstate', function () { closeMenu(); schedule(); });
})();
