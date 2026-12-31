/* Jai Bhavani Cargo — Scoped Vault Session Cookie Mirror (Wave 8)
 * Mirrors the logged-in user's PocketBase token into a SameSite=Lax cookie scoped
 * strictly to Path=/assets/docs so authenticated Company Vault previews of private
 * Director ID & Bank PDFs keep working seamlessly inside <img> and <iframe> tags.
 */
(function () {
  if (window.__JBC_VAULT_COOKIE_SYNC__) return;
  window.__JBC_VAULT_COOKIE_SYNC__ = true;

  function syncCookie() {
    try {
      var raw = localStorage.getItem('pocketbase_auth');
      var tok = '';
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.token) tok = String(parsed.token).trim();
      }
      var secure = location.protocol === 'https:' ? '; Secure' : '';
      if (tok && tok.length >= 20) {
        document.cookie = 'jbc_vault_auth=' + encodeURIComponent(tok) + '; Path=/assets/docs; SameSite=Lax; Max-Age=43200' + secure;
      } else {
        document.cookie = 'jbc_vault_auth=; Path=/assets/docs; SameSite=Lax; Max-Age=0' + secure;
      }
    } catch (_) {}
  }

  syncCookie();
  setInterval(syncCookie, 15000);
  window.addEventListener('storage', syncCookie);
})();
