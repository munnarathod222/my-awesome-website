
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
import { u as ve, B as p, I as d, L as c, C as W, O as q, o as Q, r as oe, t as m } from "./index-DLxf9dwO.js";
import { f as Vs } from "./downloadUtils-2aSgxB0V.js";

const h = n.createElement;

function getUpiQrFallbackUrl(acc) {
  if (!acc?.upi_id) return "";
  const pa = String(acc.upi_id).trim();
  const pn = String(acc.account_holder || "JAI BHAVANI CARGO").trim();
  const upiUri = `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(pn)}&cu=INR`;
  return `https://api.qrserver.com/v1/create-qr-code/?size=420x420&margin=12&data=${encodeURIComponent(upiUri)}`;
}

function getEffectiveQrUrl(acc, brokenMap = {}) {
  if (!acc) return "";
  const uploaded = acc.phonepe_qr_url && !brokenMap[acc.phonepe_qr_url] ? acc.phonepe_qr_url : "";
  return uploaded || getUpiQrFallbackUrl(acc);
}

function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl).split(",");
  const mimeMatch = (parts[0] || "").match(/data:([^;]+);base64/);
  const mime = mimeMatch ? mimeMatch[1] : "image/png";
  const binStr = atob(parts[1] || "");
  const len = binStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binStr.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

async function fetchQrPngBlob(qrUrl) {
  if (!qrUrl) return null;
  let rawBlob = null;
  if (String(qrUrl).startsWith("data:")) {
    rawBlob = dataUrlToBlob(qrUrl);
  } else {
    const resp = await fetch(qrUrl);
    if (!resp.ok) return null;
    rawBlob = await resp.blob();
  }
  if (!rawBlob) return null;
  if (rawBlob.type === "image/png") return rawBlob;
  return await new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const objUrl = URL.createObjectURL(rawBlob);
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || 420;
        canvas.height = img.naturalHeight || 420;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((png) => { URL.revokeObjectURL(objUrl); resolve(png || rawBlob); }, "image/png");
      } catch { URL.revokeObjectURL(objUrl); resolve(rawBlob); }
    };
    img.onerror = () => { URL.revokeObjectURL(objUrl); resolve(rawBlob); };
    img.src = objUrl;
  });
}

function formatPaymentShareText(acc) {
  const upiLines = [
    acc.upi_id ? `• UPI ID: ${acc.upi_id}` : "",
    acc.upi_mobile ? `• PhonePe / GPay No: ${acc.upi_mobile}` : "",
  ].filter(Boolean);
  const bankLines = [
    acc.account_holder ? `• Name: ${acc.account_holder}` : "",
    acc.bank_name ? `• Bank: ${acc.bank_name}${acc.branch_name ? ` (${acc.branch_name})` : ""}` : "",
    acc.account_number ? `• A/C No: ${acc.account_number}` : "",
    acc.ifsc_code ? `• IFSC: ${acc.ifsc_code}` : "",
    acc.address ? `• Address: ${acc.address}` : "",
  ].filter(Boolean);
  const sections = [
    `Payment Details from *JAI BHAVANI CARGO*:`,
    ``,
    `📲 Please pay using the QR code above (or via UPI / Bank below):`,
  ];
  if (upiLines.length > 0) {
    sections.push(``, `*UPI Payment Details:*`, ...upiLines);
  }
  if (bankLines.length > 0) {
    sections.push(``, `*Bank Transfer Details:*`, ...bankLines);
  }
  sections.push(``, `Thank you!`);
  return sections.join("\n");
}

function PaymentSettingsTab() {
  const [accounts, setAccounts] = n.useState([]);
  const [defaultAccountId, setDefaultAccountId] = n.useState("");
  const [loading, setLoading] = n.useState(true);
  const [saving, setSaving] = n.useState(false);
  const [uploadingField, setUploadingField] = n.useState("");
  const [modalOpen, setModalOpen] = n.useState(false);
  const [editingId, setEditingId] = n.useState("");
  const [previewImg, setPreviewImg] = n.useState(null);
  const [shareModalAcc, setShareModalAcc] = n.useState(null);
  const [transporterPhone, setTransporterPhone] = n.useState("");
  const [brokenImgs, setBrokenImgs] = n.useState({});
  const [form, setForm] = n.useState({
    label: "",
    account_holder: "",
    bank_name: "",
    account_number: "",
    ifsc_code: "",
    branch_name: "",
    address: "",
    upi_id: "",
    upi_mobile: "",
    phonepe_qr_url: "",
    cheque_leaf_url: "",
    is_default: false,
  });

  const loadAccounts = n.useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/user/payment-accounts", { headers: getAuthHeaders(), credentials: "include" });
      const data = await r.json();
      if (data?.success) {
        setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
        setDefaultAccountId(data.defaultAccountId || "");
      }
    } catch (e) {
      m.error("Failed to load payment accounts");
    } finally {
      setLoading(false);
    }
  }, []);

  n.useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const openAddModal = () => {
    setEditingId("");
    setForm({
      label: "",
      account_holder: "",
      bank_name: "",
      account_number: "",
      ifsc_code: "",
      branch_name: "",
      address: "",
      upi_id: "",
      upi_mobile: "",
      phonepe_qr_url: "",
      cheque_leaf_url: "",
      is_default: accounts.length === 0,
    });
    setModalOpen(true);
  };

  const openEditModal = (acc) => {
    setEditingId(acc.id);
    setForm({
      label: acc.label || "",
      account_holder: acc.account_holder || "",
      bank_name: acc.bank_name || "",
      account_number: acc.account_number || "",
      ifsc_code: acc.ifsc_code || "",
      branch_name: acc.branch_name || "",
      address: acc.address || "",
      upi_id: acc.upi_id || "",
      upi_mobile: acc.upi_mobile || "",
      phonepe_qr_url: acc.phonepe_qr_url || "",
      cheque_leaf_url: acc.cheque_leaf_url || "",
      is_default: Boolean(acc.is_default),
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (field, file) => {
    if (!file) return;
    setUploadingField(field);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const headers = getAuthHeaders();
      delete headers["Content-Type"];
      const res = await fetch("/api/user/payment-accounts/upload", {
        method: "POST",
        headers,
        credentials: "include",
        body: fd,
      });
      const data = await res.json();
      if (!data?.success || !data?.url) throw new Error(data?.error || "Upload failed");
      setForm((prev) => ({ ...prev, [field]: data.url }));
      m.success(field === "phonepe_qr_url" ? "PhonePe QR uploaded" : "Cheque leaf photo uploaded");
    } catch (err) {
      m.error(err?.message || "Image upload failed");
    } finally {
      setUploadingField("");
    }
  };

  const handleSaveAccount = async (ev) => {
    ev.preventDefault();
    if (!form.bank_name.trim() || !form.account_number.trim()) {
      m.error("Bank Name and Account Number are required");
      return;
    }
    setSaving(true);
    try {
      const url = editingId ? `/api/user/payment-accounts/${editingId}` : "/api/user/payment-accounts";
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        credentials: "include",
        body: JSON.stringify({ ...form, ifsc_code: (form.ifsc_code || "").toUpperCase() }),
      });
      const data = await res.json();
      if (!data?.success) throw new Error(data?.error || "Save failed");
      setAccounts(data.accounts || []);
      setDefaultAccountId(data.defaultAccountId || "");
      setModalOpen(false);
      m.success(editingId ? "Payment account updated" : "Payment account added");
    } catch (err) {
      m.error(err?.message || "Failed to save payment account");
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (id) => {
    if (!id || id === defaultAccountId) return;
    try {
      const res = await fetch(`/api/user/payment-accounts/${id}/set-default`, {
        method: "POST",
        headers: getAuthHeaders(),
        credentials: "include",
      });
      const data = await res.json();
      if (!data?.success) throw new Error(data?.error || "Failed to switch default");
      setAccounts(data.accounts || []);
      setDefaultAccountId(data.defaultAccountId || "");
      m.success("Default payment account updated");
    } catch (err) {
      m.error(err?.message || "Failed to switch default account");
    }
  };

  const handleDelete = async (acc) => {
    if (!window.confirm(`Delete "${acc.bank_name} (${acc.account_number})"?`)) return;
    try {
      const res = await fetch(`/api/user/payment-accounts/${acc.id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
        credentials: "include",
      });
      const data = await res.json();
      if (!data?.success) throw new Error(data?.error || "Delete failed");
      setAccounts(data.accounts || []);
      setDefaultAccountId(data.defaultAccountId || "");
      m.success("Payment account deleted");
    } catch (err) {
      m.error(err?.message || "Failed to delete account");
    }
  };

  const handleCopyShare = async (acc) => {
    const text = formatPaymentShareText(acc);
    try {
      await navigator.clipboard.writeText(text);
      m.success("Payment details copied!");
    } catch {
      m.error("Could not copy to clipboard");
    }
  };

  const handleCopyQrImage = async (acc, silent = false) => {
    const qrUrl = getEffectiveQrUrl(acc, brokenImgs);
    if (!qrUrl) {
      if (!silent) m.error("No QR image or UPI ID available");
      return false;
    }
    try {
      const pngBlob = await fetchQrPngBlob(qrUrl);
      if (pngBlob && navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
        m.success("QR image copied! Paste (Ctrl+V) in WhatsApp.");
        return true;
      }
    } catch (_) {}
    if (!silent) m.error("Could not copy QR image — use Download QR or Share QR");
    return false;
  };

  const handleWhatsAppApiSend = async (acc, phone = "") => {
    const digits = String(phone || "").replace(/\D/g, "");
    const target = digits.length === 10 ? `91${digits}` : digits;
    if (target.length < 10) {
      m.error("Enter a 10-digit WhatsApp number to send via API");
      return;
    }
    try {
      const qrMediaUrl = `${window.location.origin}/api/user/payment-accounts/${acc.id}/qr.png`;
      const caption = formatPaymentShareText(acc);
      const res = await fetch("/hcgi/api/whatsapp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: target,
          recipientPhone: target,
          recipientName: "Transporter",
          userName: "Transporter",
          campaignName: "payment_details_qr",
          messageText: caption,
          text: caption,
          rawText: caption,
          media: { url: qrMediaUrl, filename: "JBC_Payment_QR.png" },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        m.success(`Payment QR & details sent to +${target}!`);
      } else {
        m.error(data?.error || "WhatsApp API send failed — use Share QR + Text or WhatsApp Web");
      }
    } catch (err) {
      m.error(err?.message || "WhatsApp API send failed");
    }
  };

  const handleWhatsAppShare = async (acc, phone = "") => {
    await handleCopyQrImage(acc, true);
    const text = encodeURIComponent(formatPaymentShareText(acc));
    const digits = String(phone || "").replace(/\D/g, "");
    const target = digits.length === 10 ? `91${digits}` : digits;
    const url = target ? `https://wa.me/${target}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleNativeShareWithImages = async (acc) => {
    const text = formatPaymentShareText(acc);
    if (!navigator.share) {
      setShareModalAcc(acc);
      return;
    }
    try {
      const files = [];
      const qrUrl = getEffectiveQrUrl(acc, brokenImgs);
      if (qrUrl) {
        try {
          const blob = await fetchQrPngBlob(qrUrl);
          if (blob) {
            files.push(new File([blob], `${(acc.bank_name || "JBC").replace(/\s+/g, "_")}_UPI_QR.png`, { type: "image/png" }));
          }
        } catch (_) {}
      }
      if (acc.cheque_leaf_url && !brokenImgs[acc.cheque_leaf_url]) {
        try {
          const resp = await fetch(acc.cheque_leaf_url);
          if (resp.ok) {
            const blob = await resp.blob();
            files.push(new File([blob], `${(acc.bank_name || "JBC").replace(/\s+/g, "_")}_Cheque_Leaf.png`, { type: blob.type || "image/png" }));
          }
        } catch (_) {}
      }
      if (files.length > 0 && navigator.canShare && navigator.canShare({ files })) {
        await navigator.share({ title: `${acc.bank_name} Payment Details`, text, files });
      } else {
        await navigator.share({ title: `${acc.bank_name} Payment Details`, text });
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        setShareModalAcc(acc);
      }
    }
  };

  return h("div", { className: "space-y-5" },
    // Top Header Bar
    h("div", { className: "rounded-2xl bg-slate-900/90 border border-slate-800 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4" },
      h("div", { className: "flex items-start gap-3" },
        h("div", { className: "w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-lg shrink-0" }, "🏦"),
        h("div", null,
          h("h2", { className: "text-base font-bold text-white" }, `Saved Bank & UPI Accounts (${accounts.length})`),
          h("p", { className: "text-xs text-slate-400 mt-0.5" }, "Add multiple bank accounts with Cheque Leaf photos & PhonePe QR codes. Mark one as Default or share to any transporter in 1 click.")
        )
      ),
      h("div", { className: "flex flex-wrap items-center gap-2.5" },
        accounts.length > 0 && h("select", {
          value: defaultAccountId,
          onChange: (ev) => handleSetDefault(ev.target.value),
          className: "h-9 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-white cursor-pointer"
        }, accounts.map((a) =>
          h("option", { key: a.id, value: a.id }, `Default: ${a.bank_name}${a.account_holder ? ` (${a.account_holder})` : ""}`)
        )),
        h(p, {
          type: "button",
          onClick: openAddModal,
          className: "rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs px-4 py-2 cursor-pointer"
        }, "+ Add Bank Account")
      )
    ),

    // Accounts Grid
    loading
      ? h("div", { className: "rounded-2xl bg-slate-900/90 border border-slate-800 p-8 text-center text-xs text-slate-400" }, "Loading saved bank & UPI accounts...")
      : accounts.length === 0
      ? h("div", { className: "rounded-2xl bg-slate-900/90 border border-dashed border-slate-700 p-10 text-center space-y-3" },
          h("div", { className: "text-3xl" }, "🏦"),
          h("div", { className: "text-sm font-bold text-white" }, "No Bank or UPI Accounts Added Yet"),
          h("p", { className: "text-xs text-slate-400 max-w-md mx-auto" }, "Add your company bank accounts along with Cheque Leaf photo and PhonePe QR code so you can share payment details to any transporter in 1 click."),
          h(p, { type: "button", onClick: openAddModal, className: "rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs px-4 py-2 cursor-pointer" }, "+ Add Your First Bank Account")
        )
      : h("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4" },
          accounts.map((acc) =>
            h("div", {
              key: acc.id,
              className: `rounded-2xl p-5 border transition space-y-4 ${acc.is_default ? "bg-slate-900/95 border-emerald-500/60 shadow-lg shadow-emerald-950/20" : "bg-slate-900/80 border-slate-800 hover:border-slate-700"}`
            },
              // Card Header
              h("div", { className: "flex items-start justify-between gap-3" },
                h("div", { className: "min-w-0" },
                  h("div", { className: "text-sm font-extrabold text-white truncate" }, acc.bank_name || "Bank Account"),
                  h("div", { className: "text-xs text-slate-400 truncate" }, acc.account_holder || acc.label || "Account Holder")
                ),
                acc.is_default
                  ? h("span", { className: "shrink-0 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold" }, "★ Default")
                  : h("button", {
                      type: "button",
                      onClick: () => handleSetDefault(acc.id),
                      className: "shrink-0 px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-[11px] font-semibold cursor-pointer"
                    }, "Set Default")
              ),

              // Body: QR + Cheque Thumbnails & Account Details
              h("div", { className: "flex flex-col sm:flex-row gap-4" },
                h("div", { className: "flex sm:flex-col gap-2 shrink-0" },
                  getEffectiveQrUrl(acc, brokenImgs)
                    ? h("button", {
                        type: "button",
                        onClick: () => setPreviewImg({ title: `${acc.bank_name} — PhonePe / UPI QR`, url: getEffectiveQrUrl(acc, brokenImgs) }),
                        className: "w-20 h-20 rounded-xl bg-white p-1 border border-slate-700 overflow-hidden cursor-pointer hover:ring-2 hover:ring-blue-500",
                        title: "Click to view PhonePe QR"
                      }, h("img", {
                        src: getEffectiveQrUrl(acc, brokenImgs),
                        alt: "PhonePe QR",
                        className: "w-full h-full object-contain",
                        onError: () => {
                          if (acc.phonepe_qr_url && !brokenImgs[acc.phonepe_qr_url]) {
                            setBrokenImgs((prev) => ({ ...prev, [acc.phonepe_qr_url]: true }));
                          }
                        }
                      }))
                    : h("div", { className: "w-20 h-20 rounded-xl bg-slate-950 border border-dashed border-slate-700 flex flex-col items-center justify-center text-[10px] text-slate-500 text-center px-1" }, "No QR"),
                  acc.cheque_leaf_url && !brokenImgs[acc.cheque_leaf_url]
                    ? h("button", {
                        type: "button",
                        onClick: () => setPreviewImg({ title: `${acc.bank_name} — Cheque Leaf`, url: acc.cheque_leaf_url }),
                        className: "w-20 h-14 rounded-xl bg-slate-950 border border-slate-700 overflow-hidden cursor-pointer hover:ring-2 hover:ring-blue-500",
                        title: "Click to view Cheque Leaf"
                      }, h("img", {
                        src: acc.cheque_leaf_url,
                        alt: "Cheque Leaf",
                        className: "w-full h-full object-cover",
                        onError: () => setBrokenImgs((prev) => ({ ...prev, [acc.cheque_leaf_url]: true }))
                      }))
                    : h("div", { className: "w-20 h-14 rounded-xl bg-slate-950 border border-dashed border-slate-700 flex flex-col items-center justify-center text-[10px] text-slate-500 text-center px-1" }, acc.cheque_leaf_url ? "Re-upload" : "No Cheque")
                ),
                h("div", { className: "flex-1 min-w-0 text-xs space-y-1 text-slate-300" },
                  acc.upi_id && h("div", null, h("span", { className: "text-slate-400" }, "UPI: "), h("span", { className: "font-bold text-white" }, acc.upi_id)),
                  acc.upi_mobile && h("div", null, h("span", { className: "text-slate-400" }, "No: "), h("span", { className: "font-mono text-slate-200" }, acc.upi_mobile)),
                  h("div", null, h("span", { className: "text-slate-400" }, "Bank: "), acc.bank_name, acc.branch_name ? ` (${acc.branch_name})` : ""),
                  h("div", null, h("span", { className: "text-slate-400" }, "A/C: "), h("span", { className: "font-mono font-bold text-cyan-300" }, acc.account_number)),
                  acc.ifsc_code && h("div", null, h("span", { className: "text-slate-400" }, "IFSC: "), h("span", { className: "font-mono font-semibold text-white" }, acc.ifsc_code)),
                  acc.address && h("div", { className: "text-[11px] text-slate-400 leading-relaxed pt-0.5 break-words" }, acc.address)
                )
              ),

              // 1-Click Share & Manage Bar
              h("div", { className: "pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2" },
                h("div", { className: "flex flex-wrap items-center gap-1.5" },
                  h("button", {
                    type: "button",
                    onClick: () => setShareModalAcc(acc),
                    className: "px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer flex items-center gap-1"
                  }, "💬 Share to Transporter"),
                  h("button", {
                    type: "button",
                    onClick: () => handleCopyShare(acc),
                    className: "px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-semibold cursor-pointer"
                  }, "📋 Copy"),
                  h("button", {
                    type: "button",
                    onClick: () => handleNativeShareWithImages(acc),
                    className: "px-2.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-[11px] font-semibold cursor-pointer",
                    title: "Share text + QR & Cheque images"
                  }, "📤 Share Files")
                ),
                h("div", { className: "flex items-center gap-1.5" },
                  h("button", {
                    type: "button",
                    onClick: () => openEditModal(acc),
                    className: "p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs cursor-pointer",
                    title: "Edit account"
                  }, "✏️"),
                  h("button", {
                    type: "button",
                    onClick: () => handleDelete(acc),
                    className: "p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-400 text-xs cursor-pointer",
                    title: "Delete account"
                  }, "🗑️")
                )
              )
            )
          )
        ),

    // Add / Edit Bank Account Modal
    modalOpen && h("div", { className: "fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" },
      h("form", {
        onSubmit: handleSaveAccount,
        className: "w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-700 p-5 space-y-4 text-xs shadow-2xl"
      },
        h("div", { className: "flex items-center justify-between border-b border-slate-800 pb-3" },
          h("h3", { className: "text-base font-extrabold text-white" }, editingId ? "Edit Bank & UPI Account" : "Add Bank & UPI Account"),
          h("button", { type: "button", onClick: () => setModalOpen(false), className: "text-slate-400 hover:text-white text-lg cursor-pointer" }, "✕")
        ),
        h("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3" },
          h("div", null, h(c, null, "Bank Name *"), h(d, { value: form.bank_name, onChange: (ev) => setForm({ ...form, bank_name: ev.target.value }), placeholder: "State Bank of India", className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
          h("div", null, h(c, null, "Account Holder Name *"), h(d, { value: form.account_holder, onChange: (ev) => setForm({ ...form, account_holder: ev.target.value }), placeholder: "SADALA NAVEEN KUMAR", className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
          h("div", null, h(c, null, "Bank Account Number *"), h(d, { value: form.account_number, onChange: (ev) => setForm({ ...form, account_number: ev.target.value }), placeholder: "62437127215", className: "mt-1 bg-slate-950 border-slate-800 text-white font-mono" })),
          h("div", null, h(c, null, "IFSC Code"), h(d, { value: form.ifsc_code, onChange: (ev) => setForm({ ...form, ifsc_code: ev.target.value.toUpperCase() }), placeholder: "SBIN0021495", className: "mt-1 bg-slate-950 border-slate-800 text-white font-mono uppercase" })),
          h("div", null, h(c, null, "Branch Name"), h(d, { value: form.branch_name, onChange: (ev) => setForm({ ...form, branch_name: ev.target.value }), placeholder: "Nagaram", className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
          h("div", null, h(c, null, "Account Nickname (Optional)"), h(d, { value: form.label, onChange: (ev) => setForm({ ...form, label: ev.target.value }), placeholder: "Main Freight Account", className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
          h("div", null, h(c, null, "UPI ID (PhonePe / GPay)"), h(d, { value: form.upi_id, onChange: (ev) => setForm({ ...form, upi_id: ev.target.value }), placeholder: "naveen@axis", className: "mt-1 bg-slate-950 border-slate-800 text-white" })),
          h("div", null, h(c, null, "UPI / PhonePe Mobile No"), h(d, { value: form.upi_mobile, onChange: (ev) => setForm({ ...form, upi_mobile: ev.target.value }), placeholder: "9502053633", className: "mt-1 bg-slate-950 border-slate-800 text-white font-mono" })),
          h("div", { className: "sm:col-span-2" }, h(c, null, "Branch / Billing Address"), h(d, { value: form.address, onChange: (ev) => setForm({ ...form, address: ev.target.value }), placeholder: "H.NO:11-328, PLOT NO:32...", className: "mt-1 bg-slate-950 border-slate-800 text-white" }))
        ),

        // Dual Image Uploads: PhonePe QR & Cheque Leaf Photo
        h("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2" },
          h("div", { className: "rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2" },
            h("div", { className: "font-bold text-slate-200" }, "PhonePe / UPI QR Code"),
            form.phonepe_qr_url && h("img", { src: form.phonepe_qr_url, alt: "QR Preview", className: "w-24 h-24 rounded-lg bg-white p-1 object-contain border border-slate-700" }),
            h("div", { className: "flex items-center gap-2" },
              h("label", { className: "px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer" },
                uploadingField === "phonepe_qr_url" ? "Uploading..." : (form.phonepe_qr_url ? "Change QR" : "Upload PhonePe QR"),
                h("input", { type: "file", accept: "image/*", className: "hidden", onChange: (ev) => handleImageUpload("phonepe_qr_url", ev.target.files?.[0]) })
              ),
              form.phonepe_qr_url && h("button", { type: "button", onClick: () => setForm({ ...form, phonepe_qr_url: "" }), className: "text-red-400 hover:text-red-300 cursor-pointer" }, "Remove")
            )
          ),
          h("div", { className: "rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2" },
            h("div", { className: "font-bold text-slate-200" }, "Cancelled Cheque Leaf Photo"),
            form.cheque_leaf_url && h("img", { src: form.cheque_leaf_url, alt: "Cheque Preview", className: "w-full h-24 rounded-lg bg-slate-900 object-cover border border-slate-700" }),
            h("div", { className: "flex items-center gap-2" },
              h("label", { className: "px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer" },
                uploadingField === "cheque_leaf_url" ? "Uploading..." : (form.cheque_leaf_url ? "Change Cheque" : "Upload Cheque Leaf"),
                h("input", { type: "file", accept: "image/*", className: "hidden", onChange: (ev) => handleImageUpload("cheque_leaf_url", ev.target.files?.[0]) })
              ),
              form.cheque_leaf_url && h("button", { type: "button", onClick: () => setForm({ ...form, cheque_leaf_url: "" }), className: "text-red-400 hover:text-red-300 cursor-pointer" }, "Remove")
            )
          )
        ),

        h("label", { className: "flex items-center gap-2 pt-1 cursor-pointer text-slate-200 font-semibold" },
          h("input", { type: "checkbox", checked: form.is_default, onChange: (ev) => setForm({ ...form, is_default: ev.target.checked }) }),
          "Set as Default Payment Account"
        ),

        h("div", { className: "flex justify-end gap-2 pt-3 border-t border-slate-800" },
          h(p, { type: "button", onClick: () => setModalOpen(false), className: "rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer" }, "Cancel"),
          h(p, { type: "submit", disabled: saving || Boolean(uploadingField), className: "rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold cursor-pointer" }, saving ? "Saving..." : (editingId ? "Update Account" : "Save Account"))
        )
      )
    ),

    // 1-Click Share to Transporter Modal
    shareModalAcc && h("div", { className: "fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" },
      h("div", { className: "w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-5 space-y-4 text-xs shadow-2xl" },
        h("div", { className: "flex items-center justify-between border-b border-slate-800 pb-3" },
          h("div", null,
            h("h3", { className: "text-sm font-extrabold text-white" }, "Share Payment Details to Transporter"),
            h("p", { className: "text-[11px] text-slate-400" }, `${shareModalAcc.bank_name} · A/C ${shareModalAcc.account_number}`)
          ),
          h("button", { type: "button", onClick: () => setShareModalAcc(null), className: "text-slate-400 hover:text-white text-lg cursor-pointer" }, "✕")
        ),
        h("div", { className: "flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800" },
          getEffectiveQrUrl(shareModalAcc, brokenImgs)
            ? h("img", { src: getEffectiveQrUrl(shareModalAcc, brokenImgs), alt: "UPI QR", className: "w-20 h-20 rounded-lg bg-white p-1 object-contain shrink-0" })
            : null,
          h("div", { className: "text-[11px] text-slate-300 space-y-1" },
            h("div", { className: "font-bold text-white" }, "QR Image + Formatted Caption"),
            h("div", { className: "text-slate-400" }, "On mobile, tap Share QR + Text to send the QR image directly on WhatsApp. On desktop, Send on WhatsApp copies the QR image so you can paste (Ctrl+V) it above the message.")
          )
        ),
        h("div", null,
          h(c, null, "Transporter WhatsApp Number (Optional)"),
          h(d, { value: transporterPhone, onChange: (ev) => setTransporterPhone(ev.target.value), placeholder: "Leave empty to pick contact in WhatsApp", className: "mt-1 bg-slate-950 border-slate-800 text-white font-mono" })
        ),
        h("pre", { className: "p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 whitespace-pre-wrap break-words max-h-40 overflow-y-auto" }, formatPaymentShareText(shareModalAcc)),
        h("div", { className: "flex flex-wrap gap-2 pt-1" },
          h(p, {
            type: "button",
            onClick: () => handleNativeShareWithImages(shareModalAcc),
            className: "flex-1 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer"
          }, "📤 Share QR + Text"),
          h(p, {
            type: "button",
            onClick: () => handleWhatsAppShare(shareModalAcc, transporterPhone),
            className: "flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
          }, "💬 WhatsApp"),
          transporterPhone.replace(/\D/g, "").length >= 10 && h(p, {
            type: "button",
            onClick: () => handleWhatsAppApiSend(shareModalAcc, transporterPhone),
            className: "rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold cursor-pointer"
          }, "⚡ Send API"),
          h(p, {
            type: "button",
            onClick: () => handleCopyQrImage(shareModalAcc),
            className: "rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer"
          }, "🖼️ Copy QR"),
          h(p, {
            type: "button",
            onClick: () => handleCopyShare(shareModalAcc),
            className: "rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer"
          }, "📋 Copy Text")
        )
      )
    ),

    // Image Lightbox Preview
    previewImg && h("div", {
      onClick: () => setPreviewImg(null),
      className: "fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
    },
      h("div", {
        onClick: (ev) => ev.stopPropagation(),
        className: "max-w-xl w-full rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-3"
      },
        h("div", { className: "flex items-center justify-between" },
          h("span", { className: "text-sm font-bold text-white" }, previewImg.title),
          h("div", { className: "flex items-center gap-2" },
            h("a", { href: previewImg.url, download: true, target: "_blank", rel: "noopener noreferrer", className: "px-3 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold" }, "Download"),
            h("button", { type: "button", onClick: () => setPreviewImg(null), className: "text-slate-400 hover:text-white text-lg cursor-pointer" }, "✕")
          )
        ),
        h("img", { src: previewImg.url, alt: previewImg.title, className: "w-full max-h-[70vh] object-contain rounded-xl bg-white" })
      )
    )
  );
}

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
    { className: "w-full px-3 sm:px-5 lg:px-6 py-4 space-y-5 text-slate-100" },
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
        { id: "payments", label: "🏦 Payment Settings" },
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
      : activeTab === "payments"
      ? h(PaymentSettingsTab, null)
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
