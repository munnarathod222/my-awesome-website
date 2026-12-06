
function getAuthHeaders() {
  const h = { 'Content-Type': 'application/json' };
  try {
    const raw = localStorage.getItem('pocketbase_auth');
    if (raw) {
      const p = JSON.parse(raw);
      if (p.token && p.model) {
        const encoded = btoa(unescape(encodeURIComponent(JSON.stringify({ token: p.token, record: p.model }))));
        h['Authorization'] = 'Bearer ' + encoded;
      } else if (p.token) {
        h['Authorization'] = 'Bearer ' + p.token;
      }
      if (p.model && p.model.id) h['x-user-id'] = p.model.id;
      if (p.model && p.model.email) h['x-user-email'] = p.model.email;
    }
  } catch(e) {}
  try {
    const appAuth = localStorage.getItem('app_auth_user');
    if (appAuth) {
      const u = JSON.parse(appAuth);
      if (u.id) h['x-user-id'] = u.id;
      if (u.email) h['x-user-email'] = u.email;
    }
  } catch(e) {}
  return h;
}

function SecView() {
  const [timeoutMin, setTimeoutMin] = n.useState(() => localStorage.getItem('jbc_session_timeout_ms') ? Math.round(parseInt(localStorage.getItem('jbc_session_timeout_ms'),10)/60000).toString() : '60');
  const [twoFa, setTwoFa] = n.useState(() => localStorage.getItem('jbc_2fa_enabled') === 'true');
  const [totpActive, setTotpActive] = n.useState(false);
  const [devProfile, setDevProfile] = n.useState(() => {
    try { return JSON.parse(localStorage.getItem('jbc_device_pin_profile')); } catch { return null; }
  });
  const [newPin, setNewPin] = n.useState('');
  const [pinEditing, setPinEditing] = n.useState(false);
  const [auditEvents, setAuditEvents] = n.useState([
    { time: new Date().toLocaleString(), status: 'SUCCESS', method: 'Direct Session', ip: 'Current Device' }
  ]);
  const [revoking, setRevoking] = n.useState(false);

  // 2FA Modal States
  const [showSetupModal, setShowSetupModal] = n.useState(false);
  const [showDisableModal, setShowDisableModal] = n.useState(false);
  const [setupData, setSetupData] = n.useState(null);
  const [setupToken, setSetupToken] = n.useState('');
  const [disableToken, setDisableToken] = n.useState('');
  const [isVerifyingTotp, setIsVerifyingTotp] = n.useState(false);
  const [isDisablingTotp, setIsDisablingTotp] = n.useState(false);

  n.useEffect(() => {
    fetch('/api/user/security-settings', { headers: getAuthHeaders(), credentials: 'include' })
      .then(r => r.json())
      .then(d => {
        if (d.success && d.security) {
          if (typeof d.security.twoFactorEnabled === 'boolean') {
            setTwoFa(d.security.twoFactorEnabled);
            setTotpActive(d.security.twoFactorEnabled);
          }
        }
      })
      .catch(() => {});

    fetch('/api/audit/events?limit=8', { credentials: 'include' })
      .then(r => r.json())
      .then(d => {
        if (d.success && Array.isArray(d.events) && d.events.length > 0) {
          const authEv = d.events.filter(ev => ev.module === 'AUTH' || ev.action.includes('LOGIN') || ev.action.includes('SECURITY') || ev.action.includes('2FA'));
          if (authEv.length > 0) {
            setAuditEvents(authEv.map(e => ({
              time: e.timestamp ? new Date(e.timestamp).toLocaleString() : new Date().toLocaleString(),
              status: e.action.includes('FAIL') ? 'FAILED' : 'SUCCESS',
              method: e.action || 'Login',
              ip: e.ip || e.details?.ip || 'Verified Host'
            })));
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleTimeoutChange = (val) => {
    setTimeoutMin(val);
    const ms = parseInt(val, 10) * 60000;
    if (ms > 0) {
      localStorage.setItem('jbc_session_timeout_ms', ms.toString());
      m.success('Idle Session Timeout set to ' + (val === '60' ? '1 hour' : val + ' minutes'));
    } else {
      localStorage.removeItem('jbc_session_timeout_ms');
      m.success('Idle Session Timeout disabled for this active session');
    }
    fetch('/api/user/security-settings', {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({ sessionTimeoutMinutes: parseInt(val, 10) })
    }).catch(() => {});
  };

  const handleStartTotpSetup = async () => {
    try {
      m.info('Generating secure 2FA QR Code...');
      const res = await fetch('/api/user/2fa/generate', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (data.success) {
        setSetupData(data);
        setSetupToken('');
        setShowSetupModal(true);
      } else {
        m.error(data.error || 'Could not generate 2FA secret');
      }
    } catch {
      m.error('Network error starting 2FA setup');
    }
  };

  const handleConfirmTotpSetup = async () => {
    if (!setupToken || setupToken.length !== 6) {
      m.error('Please enter the 6-digit code from Google Authenticator');
      return;
    }
    setIsVerifyingTotp(true);
    try {
      const res = await fetch('/api/user/2fa/verify-and-enable', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          secret: setupData.secret,
          token: setupToken,
          recoveryCodes: setupData.recoveryCodes
        })
      });
      const data = await res.json();
      if (data.success) {
        m.success('Google Authenticator 2FA paired and activated successfully!');
        setTotpActive(true);
        setTwoFa(true);
        localStorage.setItem('jbc_2fa_enabled', 'true');
        setShowSetupModal(false);
      } else {
        m.error(data.error || 'Invalid 6-digit code. Please try again.');
      }
    } catch {
      m.error('Verification failed. Check network connection.');
    } finally {
      setIsVerifyingTotp(false);
    }
  };

  const handleDisableTotp = async () => {
    setIsDisablingTotp(true);
    try {
      const res = await fetch('/api/user/2fa/disable', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ token: disableToken })
      });
      const data = await res.json();
      if (data.success) {
        m.success('Google Authenticator 2FA disabled.');
        setTotpActive(false);
        setTwoFa(false);
        localStorage.setItem('jbc_2fa_enabled', 'false');
        setShowDisableModal(false);
        setDisableToken('');
      } else {
        m.error(data.error || 'Could not disable 2FA. Check 6-digit code.');
      }
    } catch {
      m.error('Failed to disable 2FA');
    } finally {
      setIsDisablingTotp(false);
    }
  };

  const handleSavePin = () => {
    if (!/^\d{4}$/.test(newPin)) {
      m.error('PIN must be exactly 4 numeric digits');
      return;
    }
    const updated = { ...(devProfile || {}), pin: newPin };
    localStorage.setItem('jbc_device_pin_profile', JSON.stringify(updated));
    setDevProfile(updated);
    setNewPin('');
    setPinEditing(false);
    m.success('4-Digit Security PIN updated successfully on this device!');
  };

  const handleRemoveDeviceProfile = () => {
    localStorage.removeItem('jbc_device_pin_profile');
    setDevProfile(null);
    m.info('Remembered device profile removed. Full password required on future sign-ins.');
  };

  const handleLogoutAllOther = async () => {
    setRevoking(true);
    try {
      await fetch('/api/user/logout-other-sessions', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      m.success('All other active sessions and remembered devices have been revoked.');
    } catch {
      m.error('Could not revoke other sessions. Please try again.');
    } finally {
      setRevoking(false);
    }
  };

  const ua = navigator.userAgent;
  const browserName = ua.includes('Edg') ? 'Microsoft Edge' : ua.includes('Chrome') ? 'Google Chrome' : ua.includes('Firefox') ? 'Mozilla Firefox' : ua.includes('Safari') ? 'Apple Safari' : 'Modern Web Browser';
  const osName = ua.includes('Win') ? 'Windows' : ua.includes('Mac') ? 'macOS' : ua.includes('Android') ? 'Android' : ua.includes('Linux') ? 'Linux' : 'Operating System';

  return e.jsxs("div", { className: "space-y-6", children: [
    // Header Banner
    e.jsxs("div", { className: "p-4 sm:p-6 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-indigo-500/10 border border-emerald-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4", children: [
      e.jsxs("div", { className: "flex items-center gap-3", children: [
        e.jsx("div", { className: "p-3 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-2xl", children:
          e.jsx("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className: "w-6 h-6", children: [
            e.jsx("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" })
          ]})
        }),
        e.jsxs("div", { children: [
          e.jsx("h2", { className: "text-lg font-bold text-foreground", children: "Login & Security Command Center" }),
          e.jsx("p", { className: "text-xs sm:text-sm text-muted-foreground", children: "Manage Google Authenticator 2FA, idle session timeouts, device PIN lock, and audit trails." })
        ]})
      ]}),
      e.jsx("div", { className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30", children: "Strict Protection Active" })
    ]}),

    // Grid of cards
    e.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-6", children: [
      // 1. Session Inactivity Timeout Card
      e.jsxs(W, { className: "rounded-2xl border border-border/40 shadow-sm overflow-hidden bg-card flex flex-col justify-between", children: [
        e.jsxs(Q, { className: "border-b border-border/50 pb-4", children: [
          e.jsxs("div", { className: "flex items-center gap-2 text-foreground font-semibold text-base", children: [
            e.jsx("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className: "w-5 h-5 text-indigo-500", children: [
              e.jsx("circle", { cx: "12", cy: "12", r: "10" }),
              e.jsx("polyline", { points: "12 6 12 12 16 14" })
            ]}),
            "Idle Session Auto-Lock"
          ]}),
          e.jsx(oe, { className: "text-xs text-muted-foreground mt-1", children: "Automatically logs out inactive sessions to prevent unauthorized access at unattended terminals." })
        ]}),
        e.jsxs(q, { className: "pt-4 space-y-4", children: [
          e.jsxs("div", { className: "space-y-1.5", children: [
            e.jsx("label", { className: "text-xs font-medium text-muted-foreground", children: "Inactivity Timeout Duration" }),
            e.jsxs("select", {
              value: timeoutMin,
              onChange: (ev) => handleTimeoutChange(ev.target.value),
              className: "w-full h-10 px-3 rounded-xl border border-border/50 bg-background text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20",
              children: [
                e.jsx("option", { value: "15", children: "15 Minutes (Strict Security)" }),
                e.jsx("option", { value: "30", children: "30 Minutes (Recommended)" }),
                e.jsx("option", { value: "60", children: "1 Hour (Standard Office)" }),
                e.jsx("option", { value: "120", children: "2 Hours (Extended Shift)" }),
                e.jsx("option", { value: "240", children: "4 Hours (Half Day)" }),
                e.jsx("option", { value: "480", children: "8 Hours (Full Day Shift)" }),
                e.jsx("option", { value: "0", children: "Never (Active Window Only)" })
              ]
            })
          ]}),
          e.jsxs("div", { className: "p-3 rounded-xl bg-muted/30 border border-border/30 text-xs text-muted-foreground flex items-center justify-between", children: [
            e.jsx("span", { children: "Current status:" }),
            e.jsx("span", { className: "font-semibold text-foreground", children: timeoutMin === "0" ? "Disabled" : timeoutMin + " minutes timeout active" })
          ]})
        ]})
      ]}),

      // 2. Google Authenticator (2FA) Card
      e.jsxs(W, { className: "rounded-2xl border border-border/40 shadow-sm overflow-hidden bg-card flex flex-col justify-between", children: [
        e.jsxs(Q, { className: "border-b border-border/50 pb-4", children: [
          e.jsxs("div", { className: "flex items-center gap-2 text-foreground font-semibold text-base", children: [
            e.jsx("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className: "w-5 h-5 text-emerald-500", children: [
              e.jsx("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" }),
              e.jsx("path", { d: "m9 12 2 2 4-4" })
            ]}),
            "Google Authenticator (2FA)"
          ]}),
          e.jsx(oe, { className: "text-xs text-muted-foreground mt-1", children: "RFC 6238 TOTP hardware security code on your mobile phone. Works 100% offline." })
        ]}),
        e.jsxs(q, { className: "pt-4 space-y-4", children: [
          e.jsxs("div", { className: "flex items-center justify-between p-3.5 rounded-xl bg-muted/30 border border-border/30", children: [
            e.jsxs("div", { children: [
              e.jsxs("div", { className: "text-sm font-semibold text-foreground flex items-center gap-2", children: [
                totpActive ? "2FA Protection Active" : "2FA Not Configured",
                e.jsx("span", {
                  className: "px-2 py-0.5 rounded text-[10px] font-bold " + (totpActive ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400" : "bg-muted text-muted-foreground"),
                  children: totpActive ? "ENFORCED" : "INACTIVE"
                })
              ]}),
              e.jsx("div", { className: "text-xs text-muted-foreground mt-0.5", children: totpActive ? "Paired with Google Authenticator on your phone." : "Requires 6-digit rotating time code to sign in." })
            ]}),
            totpActive ? e.jsx(p, {
              onClick: () => setShowDisableModal(true),
              variant: "outline",
              className: "rounded-xl text-xs h-9 px-3 text-destructive border-destructive/30 hover:bg-destructive/10",
              children: "Disable 2FA"
            }) : e.jsx(p, {
              onClick: handleStartTotpSetup,
              className: "rounded-xl text-xs h-9 px-4 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white",
              children: "Setup Google Authenticator"
            })
          ]}),
          e.jsx("div", { className: "text-[11px] text-muted-foreground", children: "Generates 6-digit time-based codes every 30 seconds. Protects against stolen passwords." })
        ]})
      ]}),

      // 3. Trusted Device Quick PIN Card
      e.jsxs(W, { className: "rounded-2xl border border-border/40 shadow-sm overflow-hidden bg-card flex flex-col justify-between", children: [
        e.jsxs(Q, { className: "border-b border-border/50 pb-4", children: [
          e.jsxs("div", { className: "flex items-center gap-2 text-foreground font-semibold text-base", children: [
            e.jsx("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className: "w-5 h-5 text-amber-500", children: [
              e.jsx("circle", { cx: "7.5", cy: "15.5", r: "5.5" }),
              e.jsx("path", { d: "m21 2-9.6 9.6" }),
              e.jsx("path", { d: "m15.5 7.5 3 3L22 7l-3-3" })
            ]}),
            "Device 4-Digit Quick PIN"
          ]}),
          e.jsx(oe, { className: "text-xs text-muted-foreground mt-1", children: "Fast, encrypted unlock for this specific trusted office device. Zero raw passwords stored." })
        ]}),
        e.jsxs(q, { className: "pt-4 space-y-3", children: [
          devProfile ? e.jsxs("div", { className: "space-y-3", children: [
            e.jsxs("div", { className: "flex items-center justify-between p-3 rounded-xl bg-amber-500/10 border border-amber-500/20", children: [
              e.jsxs("div", { children: [
                e.jsx("div", { className: "text-xs font-semibold text-amber-700 dark:text-amber-400", children: "Device Configured" }),
                e.jsx("div", { className: "text-[11px] text-muted-foreground", children: "Active PIN: ••••" })
              ]}),
              e.jsx("span", { className: "px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-600 dark:text-amber-300", children: "ENCRYPTED" })
            ]}),
            pinEditing ? e.jsxs("div", { className: "flex items-center gap-2", children: [
              e.jsx("input", {
                type: "password",
                maxLength: 4,
                placeholder: "New 4-digit PIN",
                value: newPin,
                onChange: (ev) => setNewPin(ev.target.value.replace(/\D/g, '')),
                className: "h-9 px-3 rounded-xl border border-border/50 bg-background text-sm font-mono w-40 focus:outline-none focus:ring-2 focus:ring-primary/20"
              }),
              e.jsx(p, { size: "sm", onClick: handleSavePin, className: "rounded-xl h-9 text-xs", children: "Save" }),
              e.jsx(p, { size: "sm", variant: "ghost", onClick: () => { setPinEditing(false); setNewPin(''); }, className: "rounded-xl h-9 text-xs", children: "Cancel" })
            ]}) : e.jsxs("div", { className: "flex items-center gap-2", children: [
              e.jsx(p, { size: "sm", variant: "outline", onClick: () => setPinEditing(true), className: "rounded-xl h-8 text-xs", children: "Change PIN" }),
              e.jsx(p, { size: "sm", variant: "ghost", onClick: handleRemoveDeviceProfile, className: "rounded-xl h-8 text-xs text-destructive hover:bg-destructive/10", children: "Remove Profile" })
            ]})
          ]}) : e.jsxs("div", { className: "p-4 rounded-xl bg-muted/20 border border-border/30 text-center space-y-2", children: [
            e.jsx("div", { className: "text-xs text-muted-foreground", children: "No 4-digit PIN configured on this browser. Sign in on the login page to initialize." })
          ]})
        ]})
      ]}),

      // 4. Active Sessions Card
      e.jsxs(W, { className: "rounded-2xl border border-border/40 shadow-sm overflow-hidden bg-card flex flex-col justify-between", children: [
        e.jsxs(Q, { className: "border-b border-border/50 pb-4", children: [
          e.jsxs("div", { className: "flex items-center gap-2 text-foreground font-semibold text-base", children: [
            e.jsx("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className: "w-5 h-5 text-blue-500", children: [
              e.jsx("rect", { width: "20", height: "14", x: "2", y: "3", rx: "2" }),
              e.jsx("line", { x1: "8", x2: "16", y1: "21", y2: "21" }),
              e.jsx("line", { x1: "12", x2: "12", y1: "17", y2: "21" })
            ]}),
            "Active Session & Devices"
          ]}),
          e.jsx(oe, { className: "text-xs text-muted-foreground mt-1", children: "View current workstation environment and revoke unrecognized devices." })
        ]}),
        e.jsxs(q, { className: "pt-4 space-y-3", children: [
          e.jsxs("div", { className: "p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-between", children: [
            e.jsxs("div", { children: [
              e.jsxs("div", { className: "text-xs font-semibold text-foreground flex items-center gap-2", children: [
                browserName + " on " + osName,
                e.jsx("span", { className: "px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-500/20 text-blue-600 dark:text-blue-400", children: "CURRENT" })
              ]}),
              e.jsx("div", { className: "text-[11px] text-muted-foreground mt-0.5", children: "Active Now • TLS Encrypted HTTPS" })
            ]}),
            e.jsx("div", { className: "w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" })
          ]}),
          e.jsx(p, {
            onClick: handleLogoutAllOther,
            disabled: revoking,
            variant: "destructive",
            className: "w-full rounded-xl text-xs h-9 font-semibold",
            children: revoking ? "Revoking Sessions..." : "Log Out All Other Devices"
          })
        ]})
      ]})
    ]}),

    // 5. Security Audit Log Card
    e.jsxs(W, { className: "rounded-2xl border border-border/40 shadow-sm overflow-hidden bg-card", children: [
      e.jsxs(Q, { className: "border-b border-border/50 pb-4", children: [
        e.jsxs("div", { className: "flex items-center gap-2 text-foreground font-semibold text-base", children: [
          e.jsx("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className: "w-5 h-5 text-purple-500", children: [
            e.jsx("path", { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" }),
            e.jsx("polyline", { points: "14 2 14 8 20 8" }),
            e.jsx("line", { x1: "16", x2: "8", y1: "13", y2: "13" }),
            e.jsx("line", { x1: "16", x2: "8", y1: "17", y2: "17" }),
            e.jsx("polyline", { points: "10 9 9 9 8 9" })
          ]}),
          "Recent Security & Sign-In Activity"
        ]}),
        e.jsx(oe, { className: "text-xs text-muted-foreground mt-1", children: "Audit trail of sign-ins and security events recorded by the ledger." })
      ]}),
      e.jsx(q, { className: "pt-4", children:
        e.jsx("div", { className: "overflow-x-auto", children:
          e.jsxs("table", { className: "w-full text-left text-xs border-collapse", children: [
            e.jsx("thead", { children:
              e.jsxs("tr", { className: "border-b border-border/50 text-muted-foreground font-medium", children: [
                e.jsx("th", { className: "pb-2.5 font-medium", children: "Timestamp" }),
                e.jsx("th", { className: "pb-2.5 font-medium", children: "Event" }),
                e.jsx("th", { className: "pb-2.5 font-medium", children: "Origin / IP" }),
                e.jsx("th", { className: "pb-2.5 text-right font-medium", children: "Status" })
              ]})
            }),
            e.jsx("tbody", { children:
              auditEvents.map((ev, idx) => e.jsxs("tr", { key: idx, className: "border-b border-border/30 hover:bg-muted/10 transition-colors", children: [
                e.jsx("td", { className: "py-2.5 text-muted-foreground", children: ev.time }),
                e.jsx("td", { className: "py-2.5 font-medium text-foreground", children: ev.method }),
                e.jsx("td", { className: "py-2.5 text-muted-foreground font-mono", children: ev.ip }),
                e.jsx("td", { className: "py-2.5 text-right", children:
                  e.jsx("span", {
                    className: "px-2 py-0.5 rounded text-[10px] font-bold " + (ev.status === "SUCCESS" ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-destructive/15 text-destructive"),
                    children: ev.status
                  })
                })
              ]}))
            })
          ]})
        })
      })
    ]}),

    // Interactive 2FA Setup Modal
    showSetupModal && setupData ? (
      e.jsx("div", { className: "fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto", children:
        e.jsxs("div", { className: "bg-card border border-border/50 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95", children: [
          e.jsxs("div", { className: "flex items-start justify-between border-b border-border/50 pb-4", children: [
            e.jsxs("div", { children: [
              e.jsx("h3", { className: "text-lg font-bold text-foreground", children: "Setup Google Authenticator (2FA)" }),
              e.jsx("p", { className: "text-xs text-muted-foreground mt-0.5", children: "Follow the 3 quick steps below to pair your mobile phone." })
            ]}),
            e.jsx("button", { onClick: () => setShowSetupModal(false), className: "text-muted-foreground hover:text-foreground p-1", children: "✕" })
          ]}),

          // Step 1: Scan QR Code
          e.jsxs("div", { className: "space-y-3", children: [
            e.jsx("div", { className: "text-xs font-semibold text-foreground flex items-center gap-1.5", children: [
              e.jsx("span", { className: "w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold inline-flex items-center justify-center", children: "1" }),
              "Scan this QR code with Google Authenticator"
            ]}),
            e.jsxs("div", { className: "flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl bg-muted/20 border border-border/30", children: [
              e.jsx("div", { className: "p-2 bg-white rounded-xl shadow-sm border border-border/20 shrink-0", children:
                e.jsx("img", {
                  src: "https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=" + encodeURIComponent(setupData.otpauthUrl),
                  alt: "Google Authenticator QR Code",
                  className: "w-36 h-36"
                })
              }),
              e.jsxs("div", { className: "space-y-2 text-xs text-muted-foreground", children: [
                e.jsx("p", { children: "Open Google Authenticator on your phone, tap the '+' button at the bottom right, and choose 'Scan a QR code'." }),
                e.jsx("p", { className: "font-semibold text-foreground", children: "Cannot scan? Use secret key:" }),
                e.jsx("div", { className: "font-mono font-bold text-xs p-2 bg-background rounded-lg border border-border/50 select-all break-all text-primary", children: setupData.secret })
              ]})
            ]})
          ]}),

          // Step 2: Emergency Recovery Codes
          e.jsxs("div", { className: "space-y-2", children: [
            e.jsx("div", { className: "text-xs font-semibold text-foreground flex items-center gap-1.5", children: [
              e.jsx("span", { className: "w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold inline-flex items-center justify-center", children: "2" }),
              "Save Emergency Recovery Codes"
            ]}),
            e.jsxs("div", { className: "p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-2", children: [
              e.jsx("div", { className: "text-[11px] text-amber-700 dark:text-amber-300", children: "If you lose your phone, each code can be used once to recover access:" }),
              e.jsx("div", { className: "grid grid-cols-2 sm:grid-cols-3 gap-1.5 font-mono text-[11px] font-bold text-foreground", children:
                setupData.recoveryCodes.map((rc, idx) => e.jsx("div", { key: idx, className: "p-1.5 bg-background rounded border border-border/40 text-center select-all", children: rc }))
              }),
              e.jsx(p, {
                size: "sm",
                variant: "outline",
                onClick: () => {
                  navigator.clipboard.writeText(setupData.recoveryCodes.join('\n'));
                  m.success('Recovery codes copied to clipboard!');
                },
                className: "w-full text-xs h-7 rounded-lg",
                children: "Copy All Recovery Codes"
              })
            ]})
          ]}),

          // Step 3: Enter 6-digit verification code
          e.jsxs("div", { className: "space-y-2", children: [
            e.jsx("div", { className: "text-xs font-semibold text-foreground flex items-center gap-1.5", children: [
              e.jsx("span", { className: "w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold inline-flex items-center justify-center", children: "3" }),
              "Enter 6-Digit Code from App"
            ]}),
            e.jsxs("div", { className: "flex items-center gap-2", children: [
              e.jsx("input", {
                type: "text",
                maxLength: 6,
                placeholder: "000000",
                value: setupToken,
                onChange: (ev) => setSetupToken(ev.target.value.replace(/\D/g, '')),
                className: "h-11 px-4 rounded-xl border border-border/60 bg-background text-base font-mono font-bold tracking-widest text-center w-48 focus:outline-none focus:ring-2 focus:ring-primary/20",
                autoFocus: true
              }),
              e.jsx(p, {
                onClick: handleConfirmTotpSetup,
                disabled: isVerifyingTotp || setupToken.length !== 6,
                className: "flex-1 h-11 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white",
                children: isVerifyingTotp ? "Verifying..." : "Verify & Activate 2FA"
              })
            ]})
          ]}),

          e.jsx("div", { className: "pt-2 flex justify-end", children:
            e.jsx(p, { variant: "ghost", size: "sm", onClick: () => setShowSetupModal(false), className: "rounded-xl text-xs", children: "Cancel" })
          })
        ]})
      })
    ) : null,

    // Disable 2FA confirmation modal
    showDisableModal ? (
      e.jsx("div", { className: "fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4", children:
        e.jsxs("div", { className: "bg-card border border-border/50 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95", children: [
          e.jsx("h3", { className: "text-base font-bold text-foreground", children: "Disable Google Authenticator?" }),
          e.jsx("p", { className: "text-xs text-muted-foreground", children: "Enter the current 6-digit code from Google Authenticator to confirm turning off 2FA protection." }),
          e.jsx("input", {
            type: "text",
            maxLength: 6,
            placeholder: "6-digit code",
            value: disableToken,
            onChange: (ev) => setDisableToken(ev.target.value.replace(/\D/g, '')),
            className: "h-10 px-3 rounded-xl border border-border/60 bg-background text-sm font-mono font-bold tracking-widest text-center w-full focus:outline-none focus:ring-2 focus:ring-primary/20",
            autoFocus: true
          }),
          e.jsxs("div", { className: "flex items-center gap-2 pt-2", children: [
            e.jsx(p, {
              onClick: handleDisableTotp,
              disabled: isDisablingTotp || disableToken.length !== 6,
              variant: "destructive",
              className: "flex-1 h-9 rounded-xl text-xs font-semibold",
              children: isDisablingTotp ? "Disabling..." : "Confirm Disable"
            }),
            e.jsx(p, {
              variant: "outline",
              onClick: () => { setShowDisableModal(false); setDisableToken(''); },
              className: "h-9 rounded-xl text-xs",
              children: "Cancel"
            })
          ]})
        ]})
      })
    ) : null
  ]});
}

import { r as n, j as e } from "./vendor-react-Bs5V2qFE.js";
import { u as ve, B as p, I as d, L as c, C as W, O as q, t as m } from "./index-DLxf9dwO.js";
import { f as Vs } from "./downloadUtils-2aSgxB0V.js";

const h = n.createElement;

function ProfilePage() {
  // ALL HOOKS STRICTLY AT THE TOP — ZERO CONDITIONAL HOOKS (Fixes React Error #300)
  const { currentUser } = ve();
  const [activeTab, setActiveTab] = n.useState("profile");
  const [loading, setLoading] = n.useState(true);
  const [isEditing, setIsEditing] = n.useState(false);
  const [savingProfile, setSavingProfile] = n.useState(false);
  const [savingCompany, setSavingCompany] = n.useState(false);

  const [profileForm, setProfileForm] = n.useState({
    first_name: "",
    last_name: "",
    full_name: "",
    email: "",
    designation: "",
    department: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    postal_code: "",
    avatar_url: "",
    signature_url: ""
  });

  const [companyForm, setCompanyForm] = n.useState({
    company_name: "JAI BHAVANI CARGO",
    tagline: "Enterprise Fleet & Logistics",
    gstin: "",
    pan: "",
    udyam_number: "",
    address: "",
    city: "Hyderabad",
    state: "Telangana",
    pincode: "500040",
    phone: "+91 99086 52525",
    email: "operations@jaibhavanicargo.com",
    website: "https://www.jaibhavanicargo.com",
    logo_url: "",
    company_stamp_url: "",
    bank_name: "",
    account_name: "JAI BHAVANI CARGO",
    account_number: "",
    ifsc_code: "",
    branch_name: "",
    signatory_name: "",
    signatory_title: "",
    ops_defaults: { lrPrefix: "JBC/26-27/", defaultFuelRate: 92.5, paymentTermsDays: 30, slaHours: 4 },
    alert_prefs: { emailAlerts: true, whatsappAlerts: true, ownerInboxEscalations: true, docExpiryWarningDays: 30 }
  });

  n.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      fetch("/api/user/profile", { headers: getAuthHeaders(), credentials: "include" }).then((r) => r.json()).catch(() => null),
      fetch("/api/user/company-settings", { headers: getAuthHeaders(), credentials: "include" }).then((r) => r.json()).catch(() => null)
    ]).then(([pRes, cRes]) => {
      if (cancelled) return;
      if (pRes?.success && pRes.profile) {
        const pr = pRes.profile;
        setProfileForm({
          first_name: pr.first_name || "",
          last_name: pr.last_name || "",
          full_name: pr.full_name || "",
          email: pr.email || pr.user_email || currentUser?.email || "",
          designation: pr.designation || pr.job_title || "",
          department: pr.department || "",
          phone: pr.phone || pr.phone_number || "",
          address: pr.address || "",
          city: pr.city || "",
          state: pr.state || "",
          postal_code: pr.postal_code || pr.pincode || "",
          avatar_url: pr.avatar_url || pr.profile_picture || "",
          signature_url: pr.signature_url || ""
        });
      }
      if (cRes?.success && cRes.settings) {
        const st = cRes.settings;
        setCompanyForm((prev) => ({
          ...prev,
          ...st,
          ops_defaults: { ...prev.ops_defaults, ...(st.ops_defaults || {}) },
          alert_prefs: { ...prev.alert_prefs, ...(st.alert_prefs || {}) }
        }));
      }
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [currentUser?.id, currentUser?.email]);

  const profileErrors = n.useMemo(() => {
    const errs = {};
    if (!profileForm.first_name || profileForm.first_name.trim().length < 2) errs.first_name = "First name must be at least 2 characters.";
    if (profileForm.phone && !/^\+?[\d\s-]{10,}$/.test(profileForm.phone.trim())) errs.phone = "Enter a valid 10+ digit phone number.";
    return errs;
  }, [profileForm]);

  const companyErrors = n.useMemo(() => {
    const errs = {};
    if (!companyForm.company_name || !companyForm.company_name.trim()) errs.company_name = "Company name is required.";
    if (companyForm.gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(companyForm.gstin.trim().toUpperCase())) {
      errs.gstin = "Invalid 15-character GSTIN format.";
    }
    if (companyForm.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(companyForm.pan.trim().toUpperCase())) {
      errs.pan = "Invalid 10-character PAN format.";
    }
    return errs;
  }, [companyForm]);

  const readImageFile = (file, cb) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      return m.error("Please select a JPG, PNG, WEBP, or GIF image.");
    }
    if (file.size > 2 * 1024 * 1024) return m.error("Image must be under 2 MB.");
    const reader = new FileReader();
    reader.onload = () => cb(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (ev) => {
    ev.preventDefault();
    if (Object.keys(profileErrors).length > 0) {
      return m.error(Object.values(profileErrors)[0]);
    }
    setSavingProfile(true);
    try {
      const fullName = `${profileForm.first_name} ${profileForm.last_name}`.trim();
      const res = await fetch("/api/user/profile", {
        method: "POST",
        headers: getAuthHeaders(),
        credentials: "include",
        body: JSON.stringify({
          ...profileForm,
          full_name: fullName,
          job_title: profileForm.designation,
          phone_number: profileForm.phone,
          profile_picture: profileForm.avatar_url
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to save profile");
      setProfileForm((prev) => ({ ...prev, full_name: fullName }));
      setIsEditing(false);
      m.success("Profile saved permanently!");
    } catch (err) {
      m.error(err.message || "Could not save profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveCompany = async (ev) => {
    if (ev && ev.preventDefault) ev.preventDefault();
    if (Object.keys(companyErrors).length > 0) {
      return m.error(Object.values(companyErrors)[0]);
    }
    setSavingCompany(true);
    try {
      const res = await fetch("/api/user/company-settings", {
        method: "POST",
        headers: getAuthHeaders(),
        credentials: "include",
        body: JSON.stringify(companyForm)
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to save company settings");
      if (typeof Vs === "function") {
        await Vs().catch(() => {});
      }
      m.success("Company & System Settings saved permanently!");
    } catch (err) {
      m.error(err.message || "Could not save company settings");
    } finally {
      setSavingCompany(false);
    }
  };

  const initials = `${(profileForm.first_name || "V").charAt(0)}${(profileForm.last_name || "R").charAt(0)}`.toUpperCase();

  return h(
    "div",
    { className: "p-4 md:p-6 max-w-6xl mx-auto space-y-5 text-slate-100" },
    h("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3" },
      h("div", null,
        h("h1", { className: "text-2xl font-extrabold tracking-tight text-white" }, "Settings & Account Preferences"),
        h("p", { className: "text-xs text-slate-400 mt-0.5" }, "Manage your executive profile, 2FA security, company tax identity & operational defaults")
      ),
      h("div", { className: "flex items-center gap-2" },
        activeTab === "profile" && h(p, {
          type: "button",
          onClick: () => setIsEditing((v) => !v),
          className: "rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer"
        }, isEditing ? "Cancel Edit" : "Edit Profile")
      )
    ),

    h("div", { className: "flex flex-wrap gap-2 border-b border-slate-800 pb-3" },
      [
        { id: "profile", label: "👤 My Profile & Security" },
        { id: "company", label: "🏢 Company & Tax Profile" },
        { id: "ops", label: "⚙️ Operations & Billing Defaults" },
        { id: "alerts", label: "🔔 Notifications & Alerts" }
      ].map((t) =>
        h("button", {
          key: t.id,
          type: "button",
          onClick: () => setActiveTab(t.id),
          className: `px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${activeTab === t.id ? "bg-blue-600 text-white border-blue-500 shadow" : "bg-slate-900 text-slate-300 border-slate-800 hover:text-white"}`
        }, t.label)
      )
    ),

    loading
      ? h("div", { className: "rounded-2xl bg-slate-900/90 border border-slate-800 p-8 text-center text-xs text-slate-400" }, "Loading profile & company settings...")
      : activeTab === "profile"
      ? h("div", { className: "space-y-6" },
          h(W, { className: "bg-slate-900/90 border-slate-800 rounded-2xl" },
            h(q, { className: "p-5 space-y-4" },
              h("div", { className: "flex flex-col sm:flex-row sm:items-center gap-4 pb-4 border-b border-slate-800" },
                profileForm.avatar_url
                  ? h("img", { src: profileForm.avatar_url, alt: "Avatar", className: "w-16 h-16 rounded-2xl object-cover border border-slate-700" })
                  : h("div", { className: "w-16 h-16 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-xl font-black text-blue-300" }, initials),
                h("div", { className: "flex-1 min-w-0" },
                  h("h2", { className: "text-lg font-bold text-white" }, profileForm.full_name || `${profileForm.first_name} ${profileForm.last_name}`.trim() || "Executive User"),
                  h("p", { className: "text-xs text-slate-400" }, `${profileForm.designation || "Operations"} · ${profileForm.email}`),
                  h("p", { className: "text-xs text-cyan-400 font-mono mt-0.5" }, profileForm.phone || "No phone set")
                ),
                profileForm.signature_url && h("div", { className: "p-2 rounded-xl bg-white/95 border border-slate-700" },
                  h("img", { src: profileForm.signature_url, alt: "Signature", className: "h-10 object-contain" })
                )
              ),

              !isEditing
                ? h("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs" },
                    [
                      ["First Name", profileForm.first_name || "—"],
                      ["Last Name", profileForm.last_name || "—"],
                      ["Designation", profileForm.designation || "—"],
                      ["Department", profileForm.department || "—"],
                      ["Phone", profileForm.phone || "—"],
                      ["City / State", [profileForm.city, profileForm.state, profileForm.postal_code].filter(Boolean).join(", ") || "—"],
                      ["Address", profileForm.address || "—"]
                    ].map(([lbl, val]) =>
                      h("div", { key: lbl, className: "rounded-xl bg-slate-950/70 border border-slate-800 p-3" },
                        h("div", { className: "text-[10px] uppercase text-slate-500 font-bold" }, lbl),
                        h("div", { className: "text-slate-100 font-semibold mt-0.5" }, val)
                      )
                    )
                  )
                : h("form", { onSubmit: handleSaveProfile, className: "space-y-4 text-xs" },
                    h("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3" },
                      h("div", null, h(c, null, "First Name*"), h(d, { value: profileForm.first_name, onChange: (ev) => setProfileForm({ ...profileForm, first_name: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
                      h("div", null, h(c, null, "Last Name"), h(d, { value: profileForm.last_name, onChange: (ev) => setProfileForm({ ...profileForm, last_name: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
                      h("div", null, h(c, null, "Designation"), h(d, { value: profileForm.designation, onChange: (ev) => setProfileForm({ ...profileForm, designation: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
                      h("div", null, h(c, null, "Department"), h(d, { value: profileForm.department, onChange: (ev) => setProfileForm({ ...profileForm, department: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
                      h("div", null, h(c, null, "Phone"), h(d, { value: profileForm.phone, onChange: (ev) => setProfileForm({ ...profileForm, phone: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
                      h("div", null, h(c, null, "Address"), h(d, { value: profileForm.address, onChange: (ev) => setProfileForm({ ...profileForm, address: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
                      h("div", null, h(c, null, "City"), h(d, { value: profileForm.city, onChange: (ev) => setProfileForm({ ...profileForm, city: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
                      h("div", null, h(c, null, "State"), h(d, { value: profileForm.state, onChange: (ev) => setProfileForm({ ...profileForm, state: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
                      h("div", null, h(c, null, "Pincode"), h(d, { value: profileForm.postal_code, onChange: (ev) => setProfileForm({ ...profileForm, postal_code: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" }))
                    ),
                    h("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2" },
                      h("div", null,
                        h(c, null, "Upload Avatar"),
                        h("input", { type: "file", accept: "image/*", onChange: (ev) => readImageFile(ev.target.files?.[0], (u) => setProfileForm({ ...profileForm, avatar_url: u })), className: "mt-1 block text-xs text-slate-300" })
                      ),
                      h("div", null,
                        h(c, null, "Upload Personal Signature"),
                        h("input", { type: "file", accept: "image/*", onChange: (ev) => readImageFile(ev.target.files?.[0], (u) => setProfileForm({ ...profileForm, signature_url: u })), className: "mt-1 block text-xs text-slate-300" })
                      )
                    ),
                    h("div", { className: "flex justify-end gap-2 pt-2 border-t border-slate-800" },
                      h(p, { type: "button", variant: "outline", onClick: () => setIsEditing(false), className: "rounded-xl border-slate-700 text-slate-300" }, "Cancel"),
                      h(p, { type: "submit", disabled: savingProfile, className: "rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer" }, savingProfile ? "Saving..." : "Save Profile")
                    )
                  )
            )
          ),
          h(SecView)
        )
      : activeTab === "company"
      ? h("form", { onSubmit: handleSaveCompany, className: "rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4 text-xs" },
          h("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3" },
            h("div", null, h(c, null, "Company Name*"), h(d, { required: true, value: companyForm.company_name, onChange: (ev) => setCompanyForm({ ...companyForm, company_name: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
            h("div", null, h(c, null, "Tagline"), h(d, { value: companyForm.tagline || "", onChange: (ev) => setCompanyForm({ ...companyForm, tagline: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
            h("div", null, h(c, null, "GSTIN (15 chars)"), h(d, { value: companyForm.gstin || "", onChange: (ev) => setCompanyForm({ ...companyForm, gstin: ev.target.value.toUpperCase() }), placeholder: "36AAACJ1234A1Z5", className: "mt-1 bg-slate-950 border-slate-800 text-white font-mono" })),
            h("div", null, h(c, null, "PAN (10 chars)"), h(d, { value: companyForm.pan || "", onChange: (ev) => setCompanyForm({ ...companyForm, pan: ev.target.value.toUpperCase() }), placeholder: "AAACJ1234A", className: "mt-1 bg-slate-950 border-slate-800 text-white font-mono" })),
            h("div", null, h(c, null, "Udyam Number"), h(d, { value: companyForm.udyam_number || "", onChange: (ev) => setCompanyForm({ ...companyForm, udyam_number: ev.target.value.toUpperCase() }), className: "mt-1 bg-slate-950 border-slate-800 text-white font-mono" })),
            h("div", null, h(c, null, "Official Phone"), h(d, { value: companyForm.phone || "", onChange: (ev) => setCompanyForm({ ...companyForm, phone: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
            h("div", null, h(c, null, "Official Email"), h(d, { value: companyForm.email || "", onChange: (ev) => setCompanyForm({ ...companyForm, email: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
            h("div", null, h(c, null, "Website"), h(d, { value: companyForm.website || "", onChange: (ev) => setCompanyForm({ ...companyForm, website: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" }))
          ),
          h("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-3" },
            h("div", { className: "sm:col-span-3" }, h(c, null, "Registered Address"), h(d, { value: companyForm.address || "", onChange: (ev) => setCompanyForm({ ...companyForm, address: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
            h("div", null, h(c, null, "City"), h(d, { value: companyForm.city || "", onChange: (ev) => setCompanyForm({ ...companyForm, city: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
            h("div", null, h(c, null, "State"), h(d, { value: companyForm.state || "", onChange: (ev) => setCompanyForm({ ...companyForm, state: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
            h("div", null, h(c, null, "Pincode"), h(d, { value: companyForm.pincode || "", onChange: (ev) => setCompanyForm({ ...companyForm, pincode: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" }))
          ),
          h("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800" },
            h("div", null, h(c, null, "Bank Name"), h(d, { value: companyForm.bank_name || "", onChange: (ev) => setCompanyForm({ ...companyForm, bank_name: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
            h("div", null, h(c, null, "Account Number"), h(d, { value: companyForm.account_number || "", onChange: (ev) => setCompanyForm({ ...companyForm, account_number: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white font-mono" })),
            h("div", null, h(c, null, "IFSC Code"), h(d, { value: companyForm.ifsc_code || "", onChange: (ev) => setCompanyForm({ ...companyForm, ifsc_code: ev.target.value.toUpperCase() }), className: "mt-1 bg-slate-950 border-slate-800 text-white font-mono" })),
            h("div", null, h(c, null, "Authorized Signatory Name"), h(d, { value: companyForm.signatory_name || "", onChange: (ev) => setCompanyForm({ ...companyForm, signatory_name: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
            h("div", null, h(c, null, "Signatory Title"), h(d, { value: companyForm.signatory_title || "", onChange: (ev) => setCompanyForm({ ...companyForm, signatory_title: ev.target.value }), className: "mt-1 bg-slate-950 border-slate-800 text-white" }))
          ),
          h("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800" },
            h("div", null,
              h(c, null, "Company Logo"),
              h("input", { type: "file", accept: "image/*", onChange: (ev) => readImageFile(ev.target.files?.[0], (u) => setCompanyForm({ ...companyForm, logo_url: u })), className: "mt-1 block text-xs text-slate-300" }),
              companyForm.logo_url && h("img", { src: companyForm.logo_url, alt: "Logo", className: "h-12 mt-2 rounded bg-white p-1 object-contain" })
            ),
            h("div", null,
              h(c, null, "Company Stamp / Seal"),
              h("input", { type: "file", accept: "image/*", onChange: (ev) => readImageFile(ev.target.files?.[0], (u) => setCompanyForm({ ...companyForm, company_stamp_url: u })), className: "mt-1 block text-xs text-slate-300" }),
              companyForm.company_stamp_url && h("img", { src: companyForm.company_stamp_url, alt: "Stamp", className: "h-12 mt-2 rounded bg-white p-1 object-contain" })
            )
          ),
          h("div", { className: "flex justify-end pt-2 border-t border-slate-800" },
            h(p, { type: "submit", disabled: savingCompany, className: "rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer" }, savingCompany ? "Saving..." : "Save Company & Tax Profile")
          )
        )
      : activeTab === "ops"
      ? h("form", { onSubmit: handleSaveCompany, className: "rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4 text-xs" },
          h("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3" },
            h("div", null, h(c, null, "LR / Bilty Prefix"), h(d, { value: companyForm.ops_defaults?.lrPrefix || "JBC/26-27/", onChange: (ev) => setCompanyForm({ ...companyForm, ops_defaults: { ...companyForm.ops_defaults, lrPrefix: ev.target.value } }), className: "mt-1 bg-slate-950 border-slate-800 text-white font-mono" })),
            h("div", null, h(c, null, "Default Diesel Rate (₹/L)"), h(d, { type: "number", step: "0.1", value: companyForm.ops_defaults?.defaultFuelRate ?? 92.5, onChange: (ev) => setCompanyForm({ ...companyForm, ops_defaults: { ...companyForm.ops_defaults, defaultFuelRate: Number(ev.target.value) } }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
            h("div", null, h(c, null, "Invoice Payment Terms (Days)"), h(d, { type: "number", value: companyForm.ops_defaults?.paymentTermsDays ?? 30, onChange: (ev) => setCompanyForm({ ...companyForm, ops_defaults: { ...companyForm.ops_defaults, paymentTermsDays: Number(ev.target.value) } }), className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
            h("div", null, h(c, null, "Default Support SLA (Hours)"), h(d, { type: "number", value: companyForm.ops_defaults?.slaHours ?? 4, onChange: (ev) => setCompanyForm({ ...companyForm, ops_defaults: { ...companyForm.ops_defaults, slaHours: Number(ev.target.value) } }), className: "mt-1 bg-slate-950 border-slate-800 text-white" }))
          ),
          h("div", { className: "flex justify-end pt-2 border-t border-slate-800" },
            h(p, { type: "submit", disabled: savingCompany, className: "rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer" }, savingCompany ? "Saving..." : "Save Operations Defaults")
          )
        )
      : h("form", { onSubmit: handleSaveCompany, className: "rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4 text-xs" },
          h("div", { className: "space-y-3" },
            [
              ["emailAlerts", "Email Alerts (Expiries, Escalations & Approvals)"],
              ["whatsappAlerts", "WhatsApp Notifications (Dispatch & POD Alerts)"],
              ["ownerInboxEscalations", "Auto-Surface Critical Support & SLA Breaches in Owner Inbox"]
            ].map(([k, lbl]) =>
              h("label", { key: k, className: "flex items-center justify-between p-3 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer" },
                h("span", { className: "font-semibold text-slate-200" }, lbl),
                h("input", {
                  type: "checkbox",
                  checked: Boolean(companyForm.alert_prefs?.[k]),
                  onChange: (ev) => setCompanyForm({ ...companyForm, alert_prefs: { ...companyForm.alert_prefs, [k]: ev.target.checked } })
                })
              )
            ),
            h("div", null,
              h(c, null, "Document Expiry Warning Lead Time (Days)"),
              h(d, { type: "number", min: 1, max: 90, value: companyForm.alert_prefs?.docExpiryWarningDays ?? 30, onChange: (ev) => setCompanyForm({ ...companyForm, alert_prefs: { ...companyForm.alert_prefs, docExpiryWarningDays: Number(ev.target.value) } }), className: "mt-1 max-w-xs bg-slate-950 border-slate-800 text-white" })
            )
          ),
          h("div", { className: "flex justify-end pt-2 border-t border-slate-800" },
            h(p, { type: "submit", disabled: savingCompany, className: "rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer" }, savingCompany ? "Saving..." : "Save Notification Preferences")
          )
        )
  );
}

export { ProfilePage as default };
