/* Jai Bhavani Cargo — Unified Commercial Yellow HSRP Truck Plate Enhancer (Wave 5)
 * Applies authentic IND yellow commercial number plates in Driver Nav header & Track Shipment.
 * Safe DOM-only leaf-text enhancer: skips inputs, scripts, styles, and already-plated elements.
 */
(function () {
  if (window.__JBC_HSRP_ENHANCER__) return;
  window.__JBC_HSRP_ENHANCER__ = true;

  var REG_RE = /\b([A-Z]{2}\s?\d{2}\s?[A-Z]{1,3}\s?\d{4})\b/g;
  var ALLOWED_PATH_RE = /^\/(driver-nav|track|track-shipment)(\/|$)/i;

  function ensureStyles() {
    if (document.getElementById('jbc-hsrp-style')) return;
    var st = document.createElement('style');
    st.id = 'jbc-hsrp-style';
    st.textContent = [
      '.jbc-hsrp-plate{display:inline-flex;align-items:center;gap:6px;background:linear-gradient(180deg,#ffd400 0%,#ffc107 100%);border:2px solid #0f172a;border-radius:6px;padding:3px 10px 3px 6px;box-shadow:0 2px 6px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.45);vertical-align:middle;line-height:1;print-color-adjust:exact;-webkit-print-color-adjust:exact;margin:1px 2px;}',
      '.jbc-hsrp-left{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding-right:5px;border-right:1px solid rgba(15,23,42,.22);}',
      '.jbc-hsrp-holo{width:9px;height:9px;border-radius:2px;background:radial-gradient(circle,#334155 18%,#cbd5e1 46%,#94a3b8 74%,#e2e8f0 100%);border:0.5px solid rgba(15,23,42,.35);}',
      '.jbc-hsrp-ind{font-size:6.5px;font-weight:900;color:#1e3a8a;letter-spacing:.4px;line-height:1;font-family:system-ui,sans-serif;}',
      '.jbc-hsrp-num{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13.5px;font-weight:900;color:#0f172a;letter-spacing:.9px;white-space:nowrap;}'
    ].join('');
    document.head.appendChild(st);
  }

  function makePlate(raw) {
    var clean = String(raw || '').toUpperCase().replace(/\s+/g, ' ').trim();
    var m = clean.match(/^([A-Z]{2})\s?(\d{2})\s?([A-Z]{1,3})\s?(\d{4})$/);
    var formatted = m ? (m[1] + m[2] + ' ' + m[3] + ' ' + m[4]) : clean;
    var span = document.createElement('span');
    span.className = 'jbc-hsrp-plate';
    span.setAttribute('data-jbc-hsrp', formatted);
    span.innerHTML =
      '<span class="jbc-hsrp-left"><span class="jbc-hsrp-holo"></span><span class="jbc-hsrp-ind">IND</span></span>' +
      '<span class="jbc-hsrp-num">' + formatted + '</span>';
    return span;
  }

  function scanAndPlate() {
    if (!ALLOWED_PATH_RE.test(location.pathname)) return;
    ensureStyles();
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !/[A-Z]{2}\s?\d{2}\s?[A-Z]{1,3}\s?\d{4}/.test(node.nodeValue)) {
          return NodeFilter.FILTER_REJECT;
        }
        var p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (p.closest('.jbc-hsrp-plate,.jbc-plate,script,style,input,textarea,select,option,code,pre,title,[contenteditable="true"],button[aria-label*="copy" i]')) {
          return NodeFilter.FILTER_REJECT;
        }
        // Skip URLs/long sentences with query strings
        if (/https?:|\/api\/|@|\.jpg|\.png|\.pdf/i.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    var n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (txtNode) {
      var val = txtNode.nodeValue;
      REG_RE.lastIndex = 0;
      if (!REG_RE.test(val)) return;
      REG_RE.lastIndex = 0;
      var frag = document.createDocumentFragment();
      var last = 0;
      var match;
      while ((match = REG_RE.exec(val)) !== null) {
        if (match.index > last) frag.appendChild(document.createTextNode(val.slice(last, match.index)));
        frag.appendChild(makePlate(match[1]));
        last = match.index + match[0].length;
      }
      if (last < val.length) frag.appendChild(document.createTextNode(val.slice(last)));
      if (txtNode.parentNode) txtNode.parentNode.replaceChild(frag, txtNode);
    });
  }

  var t = null;
  function scheduleScan() {
    clearTimeout(t);
    t = setTimeout(scanAndPlate, 180);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scheduleScan);
  else scheduleScan();

  var obs = new MutationObserver(scheduleScan);
  var startObs = function () {
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
  };
  if (document.body) startObs();
  else document.addEventListener('DOMContentLoaded', startObs);

  window.addEventListener('popstate', scheduleScan);
})();
