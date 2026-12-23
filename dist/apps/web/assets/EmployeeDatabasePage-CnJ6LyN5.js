
function DriverAppAccessModal({ isOpen, onClose, employee }) {
  const [loading, setLoading] = d.useState(true);
  const [accountStatus, setAccountStatus] = d.useState(null);
  const [customPassword, setCustomPassword] = d.useState('');
  const [generatedPassAlert, setGeneratedPassAlert] = d.useState(null);
  const [actionLoading, setActionLoading] = d.useState(false);
  const [copied, setCopied] = d.useState(false);
  const [errorMsg, setErrorMsg] = d.useState('');

  const requestDriverAccess = async (subPath, options = {}) => {
    const urls = [
      '/api/driver/office/driver-access' + subPath,
      '/api/office/driver-access' + subPath,
      '/hcgi/api/driver/office/driver-access' + subPath,
      '/hcgi/api/office/driver-access' + subPath
    ];
    let lastErr = null;
    for (const u of urls) {
      try {
        const res = await fetch(u, options);
        if (res.ok) {
          const data = await res.json();
          return data;
        }
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error('Failed to communicate with driver access server');
  };

  const fetchStatus = () => {
    if (!employee || !isOpen) return;
    setLoading(true);
    setErrorMsg('');
    requestDriverAccess('/status/' + employee.id)
      .then(data => {
        if (data && data.success) {
          setAccountStatus(data);
        } else {
          setAccountStatus({ hasAccount: false });
        }
      })
      .catch(err => {
        setErrorMsg('Network error: ' + err.message);
        setAccountStatus({ hasAccount: false });
      })
      .finally(() => setLoading(false));
  };

  d.useEffect(() => {
    if (isOpen && employee) {
      setGeneratedPassAlert(null);
      setCopied(false);
      setCustomPassword('');
      fetchStatus();
    }
  }, [isOpen, employee?.id]);

  if (!isOpen || !employee) return null;

  const handleCreate = () => {
    setActionLoading(true);
    setErrorMsg('');
    requestDriverAccess('/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        employeeId: employee.id,
        temporaryPassword: customPassword.trim() || undefined
      })
    })
      .then(res => {
        if (res.success) {
          setGeneratedPassAlert(res.temporaryPassword);
          setCustomPassword('');
          fetchStatus();
        } else {
          setErrorMsg(res.error || 'Failed to create driver account');
        }
      })
      .catch(e => setErrorMsg(e.message))
      .finally(() => setActionLoading(false));
  };

  const handleReset = () => {
    if (!confirm('Are you sure you want to reset credentials for ' + employee.name + '? All existing mobile sessions will be revoked.')) return;
    setActionLoading(true);
    setErrorMsg('');
    requestDriverAccess('/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        employeeId: employee.id,
        temporaryPassword: customPassword.trim() || undefined
      })
    })
      .then(res => {
        if (res.success) {
          setGeneratedPassAlert(res.temporaryPassword);
          setCustomPassword('');
          fetchStatus();
        } else {
          setErrorMsg(res.error || 'Failed to reset password');
        }
      })
      .catch(e => setErrorMsg(e.message))
      .finally(() => setActionLoading(false));
  };

  const handleToggle = (nextStatus) => {
    setActionLoading(true);
    setErrorMsg('');
    requestDriverAccess('/toggle-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employeeId: employee.id, status: nextStatus })
    })
      .then(res => {
        if (res.success) {
          fetchStatus();
        } else {
          setErrorMsg(res.error || 'Failed to update account status');
        }
      })
      .catch(e => setErrorMsg(e.message))
      .finally(() => setActionLoading(false));
  };

  const copyToClipboard = (text) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const empCode = employee.employee_code || (accountStatus && accountStatus.employeeCode) || 'Driver';

  return e.jsx("div", {
    className: "fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4",
    onClick: onClose,
    children: e.jsxs("div", {
      className: "bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-slate-100 animate-in fade-in zoom-in-95",
      onClick: ev => ev.stopPropagation(),
      children: [
        // Modal Header
        e.jsxs("div", {
          className: "px-6 py-4 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between",
          children: [
            e.jsxs("div", {
              className: "flex items-center gap-3",
              children: [
                e.jsx("div", {
                  className: "w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-xl shadow-inner",
                  children: "📱"
                }),
                e.jsxs("div", {
                  children: [
                    e.jsxs("h3", {
                      className: "font-bold text-base text-white flex items-center gap-2",
                      children: [
                        employee.name,
                        e.jsx("span", {
                          className: "px-2 py-0.5 text-xs font-mono font-black bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-md",
                          children: empCode
                        })
                      ]
                    }),
                    e.jsx("p", {
                      className: "text-xs text-slate-400",
                      children: "Office Driver App Access & Authentication Management"
                    })
                  ]
                })
              ]
            }),
            e.jsx("button", {
              onClick: onClose,
              className: "text-slate-400 hover:text-white rounded-lg p-1.5 transition-colors",
              children: "✕"
            })
          ]
        }),

        // Modal Body
        e.jsxs("div", {
          className: "p-6 space-y-4 max-h-[80vh] overflow-y-auto",
          children: [
            errorMsg && e.jsxs("div", {
              className: "p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center gap-2",
              children: [e.jsx("span", {}, "⚠️"), errorMsg]
            }),

            // Generated Password Alert (Shown ONCE only)
            generatedPassAlert && e.jsxs("div", {
              className: "p-4 bg-emerald-950/60 border-2 border-emerald-500/50 rounded-2xl space-y-3 shadow-lg",
              children: [
                e.jsxs("div", {
                  className: "flex items-center gap-2 text-emerald-300 font-bold text-sm",
                  children: [e.jsx("span", { className: "text-base" }, "🔑"), "Temporary Password Generated"]
                }),
                e.jsx("p", {
                  className: "text-xs text-emerald-200/90 leading-relaxed",
                  children: "Share this temporary password securely with the driver. For security, it will NOT be displayed again. The driver will be required to change it on their first login in the Android app."
                }),
                e.jsxs("div", {
                  className: "p-3 bg-slate-950 border border-emerald-500/40 rounded-xl flex items-center justify-between font-mono",
                  children: [
                    e.jsxs("div", {
                      children: [
                        e.jsx("div", { className: "text-[10px] text-slate-400 uppercase tracking-wider", children: "Temporary Password" }),
                        e.jsx("div", { className: "text-lg font-black tracking-widest text-emerald-400 select-all", children: generatedPassAlert })
                      ]
                    }),
                    e.jsx("button", {
                      onClick: () => copyToClipboard(generatedPassAlert),
                      className: "px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md active:scale-95",
                      children: copied ? "✓ Copied!" : "📋 Copy"
                    })
                  ]
                })
              ]
            }),

            loading ? e.jsxs("div", {
              className: "py-12 flex flex-col items-center justify-center gap-3 text-slate-400 text-sm",
              children: [
                e.jsx("div", { className: "w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" }),
                e.jsx("p", {}, "Checking driver app credentials...")
              ]
            }) : (
              accountStatus && accountStatus.hasAccount ? e.jsxs("div", {
                className: "space-y-4",
                children: [
                  // Status card
                  e.jsxs("div", {
                    className: "p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-3",
                    children: [
                      e.jsxs("div", {
                        className: "flex items-center justify-between pb-2 border-b border-slate-800/80",
                        children: [
                          e.jsx("span", { className: "text-xs text-slate-400 font-medium", children: "Login Identifier" }),
                          e.jsx("span", { className: "text-xs font-mono font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20", children: accountStatus.employeeCode })
                        ]
                      }),
                      e.jsxs("div", {
                        className: "flex items-center justify-between pb-2 border-b border-slate-800/80",
                        children: [
                          e.jsx("span", { className: "text-xs text-slate-400 font-medium", children: "Account Status" }),
                          e.jsx("span", {
                            className: "text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-wider " + (accountStatus.accountStatus === 'active' ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-red-500/20 text-red-400 border border-red-500/30"),
                            children: accountStatus.accountStatus
                          })
                        ]
                      }),
                      e.jsxs("div", {
                        className: "flex items-center justify-between pb-2 border-b border-slate-800/80",
                        children: [
                          e.jsx("span", { className: "text-xs text-slate-400 font-medium", children: "Password Status" }),
                          accountStatus.mustChangePassword ? e.jsx("span", { className: "text-[11px] font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30", children: "⚠️ First-login change pending" }) : e.jsx("span", { className: "text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30", children: "✓ Password established" })
                        ]
                      }),
                      e.jsxs("div", {
                        className: "flex items-center justify-between",
                        children: [
                          e.jsx("span", { className: "text-xs text-slate-400 font-medium", children: "Last Mobile Login" }),
                          e.jsx("span", { className: "text-xs text-slate-300 font-mono", children: accountStatus.lastLoginAt ? new Date(accountStatus.lastLoginAt).toLocaleString('en-IN') : 'Never logged in' })
                        ]
                      })
                    ]
                  }),

                  accountStatus.isLocked && e.jsxs("div", {
                    className: "p-3 bg-red-950/40 border border-red-500/40 rounded-xl text-red-300 text-xs flex items-center gap-2",
                    children: [e.jsx("span", {}, "🔒"), "Account is temporarily locked due to consecutive incorrect password attempts. Resetting the password will unlock the account immediately."]
                  }),

                  // Actions
                  e.jsxs("div", {
                    className: "pt-2 flex flex-col gap-2.5",
                    children: [
                      e.jsxs("div", {
                        className: "space-y-1.5 pb-1",
                        children: [
                          e.jsx("label", { className: "block text-xs font-semibold text-slate-300", children: "New Custom Temporary Password (Optional)" }),
                          e.jsx("input", {
                            type: "text",
                            value: customPassword,
                            onChange: ev => setCustomPassword(ev.target.value),
                            placeholder: "Leave empty to auto-generate password",
                            className: "w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono"
                          })
                        ]
                      }),
                      e.jsxs("button", {
                        onClick: handleReset,
                        disabled: actionLoading,
                        className: "w-full py-2.5 px-4 bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50",
                        children: [e.jsx("span", {}, "🔄"), actionLoading ? "Resetting..." : "Reset Temporary Password & Revoke Sessions"]
                      }),
                      accountStatus.accountStatus === 'active' ? e.jsxs("button", {
                        onClick: () => handleToggle('disabled'),
                        disabled: actionLoading,
                        className: "w-full py-2.5 px-4 bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50",
                        children: [e.jsx("span", {}, "🚫"), actionLoading ? "Updating..." : "Disable Driver App Access"]
                      }) : e.jsxs("button", {
                        onClick: () => handleToggle('active'),
                        disabled: actionLoading,
                        className: "w-full py-2.5 px-4 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50",
                        children: [e.jsx("span", {}, "✅"), actionLoading ? "Updating..." : "Re-Enable Driver App Access"]
                      })
                    ]
                  })
                ]
              }) : e.jsxs("div", {
                className: "space-y-4 py-2",
                children: [
                  e.jsxs("div", {
                    className: "p-4 bg-blue-950/30 border border-blue-500/30 rounded-2xl space-y-2",
                    children: [
                      e.jsxs("div", { className: "flex items-center gap-2 text-blue-400 font-bold text-sm", children: [e.jsx("span", {}, "ℹ️"), "No Active Mobile Account"] }),
                      e.jsx("p", { className: "text-xs text-slate-300 leading-relaxed", children: "This driver does not have mobile app login credentials yet. Creating access will register their permanent employee code and generate temporary credentials for the Android app." })
                    ]
                  }),
                  e.jsxs("div", {
                    className: "space-y-2",
                    children: [
                      e.jsx("label", { className: "block text-xs font-semibold text-slate-300", children: "Custom Temporary Password (Optional)" }),
                      e.jsx("input", {
                        type: "text",
                        value: customPassword,
                        onChange: ev => setCustomPassword(ev.target.value),
                        placeholder: "Leave empty to auto-generate strong password (recommended)",
                        className: "w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                      }),
                      e.jsx("p", { className: "text-[11px] text-slate-500", children: "If left blank, a secure password such as JBC-9xK2!4 will be generated automatically." })
                    ]
                  }),
                  e.jsxs("button", {
                    onClick: handleCreate,
                    disabled: actionLoading,
                    className: "w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-600/30 active:scale-[0.98] disabled:opacity-50",
                    children: [e.jsx("span", {}, "🔑"), actionLoading ? "Creating Credentials..." : "Generate Driver App Login"]
                  })
                ]
              })
            )
          ]
        }),

        // Modal Footer
        e.jsx("div", {
          className: "px-6 py-3 border-t border-slate-800 bg-slate-950/40 flex justify-end",
          children: e.jsx("button", {
            onClick: onClose,
            className: "px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-colors",
            children: "Close"
          })
        })
      ]
    })
  });
}


function BankDetailsModal({ isOpen, onClose, employee, initialBank, onSaved }) {
  const [bankName, setBankName] = d.useState('');
  const [accountNumber, setAccountNumber] = d.useState('');
  const [confirmAccNumber, setConfirmAccNumber] = d.useState('');
  const [ifscCode, setIfscCode] = d.useState('');
  const [holderName, setHolderName] = d.useState('');
  const [branchName, setBranchName] = d.useState('');
  const [accountType, setAccountType] = d.useState('Savings');
  const [upiId, setUpiId] = d.useState('');
  const [passbookDocUrl, setPassbookDocUrl] = d.useState('');
  const [uploadingDoc, setUploadingDoc] = d.useState(false);
  const docInputRef = d.useRef(null);
  const [ifscStatus, setIfscStatus] = d.useState('');
  const [saving, setSaving] = d.useState(false);
  const [showMasked, setShowMasked] = d.useState(false);
  const [isEditing, setIsEditing] = d.useState(false);

  d.useEffect(() => {
    if (employee && isOpen) {
      setBankName(initialBank?.bank_name || '');
      setAccountNumber(initialBank?.account_number || '');
      setConfirmAccNumber(initialBank?.account_number || '');
      setIfscCode(initialBank?.ifsc_code || '');
      setHolderName(initialBank?.account_holder_name || employee?.name || '');
      setBranchName(initialBank?.branch_name || '');
      setAccountType(initialBank?.account_type || 'Savings');
      setUpiId(initialBank?.upi_id || '');
      setPassbookDocUrl(initialBank?.passbook_doc_url || '');
      setIfscStatus('');
      setShowMasked(false);
      setIsEditing(!initialBank?.account_number);
    }
  }, [employee, initialBank, isOpen]);

  d.useEffect(() => {
    const clean = String(ifscCode || '').trim().toUpperCase();
    if (!isOpen || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(clean)) return;
    let cancelled = false;
    setIfscStatus('looking_up');
    fetch(`https://ifsc.razorpay.com/${clean}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('IFSC not found'))))
      .then((info) => {
        if (cancelled || !info) return;
        if (info.BANK) setBankName(info.BANK);
        if (info.BRANCH) setBranchName(info.CITY ? `${info.BRANCH}, ${info.CITY}` : info.BRANCH);
        setIfscStatus('verified');
      })
      .catch(() => {
        if (!cancelled) setIfscStatus('not_found');
      });
    return () => { cancelled = true; };
  }, [ifscCode, isOpen]);

  if (!employee) return null;

  const popularBanks = [
    'State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Bank of Baroda',
    'Punjab National Bank', 'Axis Bank', 'Canara Bank', 'Kotak Mahindra Bank'
  ];

  const handleUploadPassbook = async (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      k.error('File is too large (max 15 MB)');
      return;
    }
    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append('employee_id', employee.id);
      fd.append('document_type', 'Bank Details');
      fd.append('document_name', `Passbook / Cancelled Cheque - ${employee.name || 'Staff'}`);
      fd.append('status', 'Active');
      fd.append('expiry_date', new Date(Date.now() + 10 * 365 * 86400000).toISOString());
      fd.append('files', file);

      let rec = null;
      try {
        const res = await He.fetch('/driver/employee-documents', { method: 'POST', body: fd });
        if (res.ok) {
          const j = await res.json();
          if (j?.record) rec = j.record;
        }
      } catch (_) {}
      if (!rec) {
        rec = await _.collection('employee_documents').create(fd, { $autoCancel: false });
      }
      const fname = Array.isArray(rec?.files) ? rec.files[0] : (rec?.files || rec?.file || '');
      const url = fname ? _.files.getUrl(rec, fname) : '';
      if (!url) throw new Error('Uploaded but could not resolve file URL');
      setPassbookDocUrl(url);
      k.success('Passbook / Cancelled Cheque image uploaded!');
    } catch (err) {
      console.error('Passbook upload error:', err);
      k.error(err?.message || 'Failed to upload Passbook / Cancelled Cheque');
    } finally {
      setUploadingDoc(false);
      if (docInputRef.current) docInputRef.current.value = '';
    }
  };

  const handleSave = async (ev) => {
    ev?.preventDefault();
    const cleanAcc = String(accountNumber || '').replace(/[\s-]/g, '');
    const cleanConfirm = String(confirmAccNumber || '').replace(/[\s-]/g, '');
    const cleanIfsc = String(ifscCode || '').trim().toUpperCase();

    if (!bankName.trim()) return k.error('Please enter Bank Name');
    if (!cleanAcc || cleanAcc.length < 8) return k.error('Please enter valid Account Number (min 8 digits)');
    if (cleanAcc !== cleanConfirm) return k.error('Account numbers do not match. Please verify.');
    if (!cleanIfsc || cleanIfsc.length < 9) return k.error('Please enter a valid IFSC code (e.g. SBIN0020188)');

    setSaving(true);
    try {
      const payload = {
        employee_id: employee.id,
        employee_name: employee.name,
        account_holder_name: (holderName || employee.name).trim(),
        bank_name: bankName.trim(),
        account_number: cleanAcc,
        ifsc_code: cleanIfsc,
        branch_name: branchName.trim(),
        account_type: accountType || 'Savings',
        upi_id: upiId.trim(),
        passbook_doc_url: passbookDocUrl.trim()
      };

      const res = await fetch('/api/employee/bank-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save bank details');
      }

      k.success('Bank details saved for ' + employee.name);
      if (onSaved) onSaved(data.record || payload);
      onClose();
    } catch (err) {
      console.error(err);
      k.error(err.message || 'Could not save bank details');
    } finally {
      setSaving(false);
    }
  };

  return e.jsx(ms, {
    open: isOpen,
    onOpenChange: (open) => !open && !saving && onClose(),
    children: e.jsxs(us, {
      className: "sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl border border-border/60 bg-card p-6 shadow-2xl space-y-5",
      children: [
        e.jsxs(xs, {
          className: "space-y-1 pb-3 border-b border-border/50",
          children: [
            e.jsxs(hs, {
              className: "text-lg font-black text-foreground flex items-center gap-2",
              children: [
                e.jsx("span", { className: "text-xl", children: "🏦" }),
                " Bank Account & Payout Details"
              ]
            }),
            e.jsxs("p", {
              className: "text-xs text-muted-foreground",
              children: [
                "Employee: ",
                e.jsx("strong", { className: "text-foreground", children: employee.name }),
                " • Role: ",
                employee.employee_type || 'Staff'
              ]
            })
          ]
        }),

        // Banking Card Preview Widget if already linked
        initialBank?.account_number && e.jsxs("div", {
          className: "p-4 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-indigo-500/30 text-white shadow-xl space-y-3",
          children: [
            e.jsxs("div", {
              className: "flex justify-between items-start gap-2",
              children: [
                e.jsxs("div", {
                  children: [
                    e.jsx("span", { className: "text-[10px] font-mono tracking-widest text-indigo-400 font-bold uppercase", children: "Direct Disbursement Account" }),
                    e.jsx("h4", { className: "text-base font-extrabold text-white mt-0.5", children: initialBank.bank_name })
                  ]
                }),
                e.jsx("span", {
                  className: "px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/40",
                  children: "✓ Linked"
                })
              ]
            }),
            e.jsxs("div", {
              className: "py-1",
              children: [
                e.jsx("span", { className: "text-[9px] text-slate-400 block font-mono uppercase", children: "Account Number" }),
                e.jsxs("div", {
                  className: "flex items-center justify-between",
                  children: [
                    e.jsx("span", {
                      className: "font-mono text-lg font-black tracking-widest text-slate-100",
                      children: showMasked ? initialBank.account_number : "•••• •••• •••• " + String(initialBank.account_number).slice(-4)
                    }),
                    e.jsx("button", {
                      type: "button",
                      onClick: () => setShowMasked(!showMasked),
                      className: "text-[11px] font-bold text-indigo-300 hover:text-white underline cursor-pointer",
                      children: showMasked ? "Hide" : "Reveal"
                    })
                  ]
                })
              ]
            }),
            e.jsxs("div", {
              className: "grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-xs font-mono",
              children: [
                e.jsxs("div", {
                  children: [
                    e.jsx("span", { className: "text-[9px] text-slate-400 uppercase block", children: "IFSC Code" }),
                    e.jsx("span", { className: "font-bold text-amber-300", children: initialBank.ifsc_code })
                  ]
                }),
                e.jsxs("div", {
                  children: [
                    e.jsx("span", { className: "text-[9px] text-slate-400 uppercase block", children: "Type" }),
                    e.jsx("span", { className: "font-bold text-slate-200", children: initialBank.account_type || "Savings" })
                  ]
                }),
                e.jsxs("div", {
                  children: [
                    e.jsx("span", { className: "text-[9px] text-slate-400 uppercase block", children: "Branch" }),
                    e.jsx("span", { className: "font-bold text-slate-200 truncate block", children: initialBank.branch_name || "Main Branch" })
                  ]
                })
              ]
            }),
            initialBank.upi_id && e.jsxs("div", {
              className: "text-xs text-slate-300 flex items-center justify-between bg-black/30 px-3 py-1.5 rounded-xl font-mono",
              children: [
                e.jsxs("span", {
                  children: [
                    "UPI VPA: ",
                    e.jsx("strong", { className: "text-emerald-400", children: initialBank.upi_id })
                  ]
                }),
                e.jsx("button", {
                  type: "button",
                  onClick: () => { navigator.clipboard?.writeText(initialBank.upi_id); k.success("UPI ID copied!"); },
                  className: "text-[10px] text-indigo-300 hover:underline cursor-pointer",
                  children: "Copy UPI"
                })
              ]
            }),
            e.jsxs("div", {
              className: "flex gap-2 pt-1",
              children: [
                e.jsxs(b, {
                  type: "button",
                  size: "sm",
                  variant: "outline",
                  className: "h-7 text-[11px] rounded-lg border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/15",
                  onClick: () => {
                    const txt = `A/C: ${initialBank.account_number} | IFSC: ${initialBank.ifsc_code} | Name: ${initialBank.account_holder_name || employee.name}`;
                    navigator.clipboard?.writeText(txt);
                    k.success("Account + IFSC copied for payroll!");
                  },
                  children: ["📋 Copy A/C + IFSC"]
                }),
                e.jsxs(b, {
                  type: "button",
                  size: "sm",
                  variant: "outline",
                  className: "h-7 text-[11px] rounded-lg border-white/20 text-white hover:bg-white/10",
                  onClick: () => { navigator.clipboard?.writeText(initialBank.account_number); k.success("Account Number copied!"); },
                  children: ["📋 Copy A/C #"]
                }),
                e.jsxs(b, {
                  type: "button",
                  size: "sm",
                  variant: "outline",
                  className: "h-7 text-[11px] rounded-lg border-white/20 text-white hover:bg-white/10",
                  onClick: () => { navigator.clipboard?.writeText(initialBank.ifsc_code); k.success("IFSC Code copied!"); },
                  children: ["📋 Copy IFSC"]
                })
              ]
            })
          ]
        }),

        // Read-Only View Mode vs Edit Mode
        (!isEditing && initialBank?.account_number) ? e.jsxs("div", {
          className: "space-y-4",
          children: [
            initialBank.account_holder_name && e.jsxs("div", {
              className: "px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-border/50 flex items-center justify-between text-xs",
              children: [
                e.jsx("span", { className: "text-muted-foreground font-medium", children: "Account Holder / Beneficiary" }),
                e.jsx("span", { className: "font-bold text-foreground", children: initialBank.account_holder_name })
              ]
            }),
            initialBank.passbook_doc_url ? e.jsxs("div", {
              className: "p-3 rounded-2xl bg-slate-950/60 border border-emerald-500/30 flex items-center gap-3",
              children: [
                /\.pdf($|\?)/i.test(initialBank.passbook_doc_url)
                  ? e.jsx("div", { className: "w-12 h-12 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-xs font-bold text-rose-300 shrink-0", children: "PDF" })
                  : e.jsx("img", { src: initialBank.passbook_doc_url, alt: "Passbook / Cancelled Cheque", className: "w-16 h-16 rounded-xl object-cover border border-border shrink-0" }),
                e.jsxs("div", {
                  className: "min-w-0 flex-1 space-y-1",
                  children: [
                    e.jsx("div", { className: "text-xs font-bold text-emerald-400", children: "✓ Passbook / Cancelled Cheque Attached" }),
                    e.jsx("a", {
                      href: initialBank.passbook_doc_url,
                      target: "_blank",
                      rel: "noopener noreferrer",
                      className: "inline-flex items-center gap-1 text-xs font-bold text-sky-400 hover:underline",
                      children: "View Full Image / PDF ↗"
                    })
                  ]
                })
              ]
            }) : e.jsx("div", {
              className: "px-3.5 py-2.5 rounded-xl bg-slate-950/40 border border-dashed border-border/60 text-xs text-muted-foreground",
              children: "No passbook or cancelled cheque image attached yet. Click Edit Bank Details to upload one."
            }),
            e.jsxs($s, {
              className: "pt-4 border-t border-border/50 flex justify-between items-center gap-2",
              children: [
                e.jsx(b, {
                  type: "button",
                  variant: "outline",
                  onClick: onClose,
                  className: "rounded-xl text-xs",
                  children: "Close"
                }),
                e.jsx(b, {
                  type: "button",
                  onClick: () => setIsEditing(true),
                  className: "rounded-xl text-xs font-bold bg-primary text-primary-foreground shadow-sm",
                  children: "✏️ Edit Bank Details"
                })
              ]
            })
          ]
        }) : e.jsxs("form", {
          onSubmit: handleSave,
          className: "space-y-4",
          children: [
            e.jsxs("div", {
              className: "space-y-1.5",
              children: [
                e.jsx(f, { className: "text-xs font-bold", children: "Account Holder / Beneficiary Name *" }),
                e.jsx(C, {
                  required: true,
                  value: holderName,
                  onChange: (ev) => setHolderName(ev.target.value),
                  placeholder: "Name as registered in bank account",
                  className: "h-9 rounded-xl text-xs bg-background"
                })
              ]
            }),

            e.jsxs("div", {
              className: "space-y-1.5",
              children: [
                e.jsx(f, { className: "text-xs font-bold", children: "Bank Name *" }),
                e.jsx(C, {
                  required: true,
                  value: bankName,
                  onChange: (ev) => setBankName(ev.target.value),
                  placeholder: "e.g. State Bank of India, HDFC Bank, ICICI Bank",
                  className: "h-9 rounded-xl text-xs bg-background"
                }),
                e.jsx("div", {
                  className: "flex flex-wrap gap-1 pt-1",
                  children: popularBanks.map(pb => e.jsx("button", {
                    key: pb,
                    type: "button",
                    onClick: () => setBankName(pb),
                    className: "px-2 py-0.5 rounded-lg text-[10px] bg-secondary/50 hover:bg-primary/20 hover:text-primary transition-colors border border-border/40 text-muted-foreground",
                    children: pb
                  }))
                })
              ]
            }),

            e.jsxs("div", {
              className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
              children: [
                e.jsxs("div", {
                  className: "space-y-1.5",
                  children: [
                    e.jsx(f, { className: "text-xs font-bold", children: "Bank Account Number *" }),
                    e.jsx(C, {
                      required: true,
                      type: "text",
                      value: accountNumber,
                      onChange: (ev) => setAccountNumber(ev.target.value.replace(/[^0-9]/g, '')),
                      placeholder: "Enter full account number",
                      className: "h-9 rounded-xl text-xs font-mono bg-background"
                    })
                  ]
                }),
                e.jsxs("div", {
                  className: "space-y-1.5",
                  children: [
                    e.jsx(f, { className: "text-xs font-bold", children: "Confirm Account Number *" }),
                    e.jsx(C, {
                      required: true,
                      type: "text",
                      value: confirmAccNumber,
                      onChange: (ev) => setConfirmAccNumber(ev.target.value.replace(/[^0-9]/g, '')),
                      placeholder: "Re-type account number",
                      className: "h-9 rounded-xl text-xs font-mono bg-background"
                    }),
                    confirmAccNumber && (confirmAccNumber === accountNumber ? e.jsx("span", { className: "text-[10px] text-emerald-400 font-bold block", children: "✓ Numbers match" }) : e.jsx("span", { className: "text-[10px] text-destructive font-bold block", children: "⚠️ Numbers do not match" }))
                  ]
                })
              ]
            }),

            e.jsxs("div", {
              className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
              children: [
                e.jsxs("div", {
                  className: "space-y-1.5",
                  children: [
                    e.jsx(f, { className: "text-xs font-bold", children: "IFSC Code *" }),
                    e.jsx(C, {
                      required: true,
                      value: ifscCode,
                      onChange: (ev) => setIfscCode(ev.target.value.toUpperCase()),
                      placeholder: "e.g. SBIN0020188",
                      maxLength: 11,
                      className: "h-9 rounded-xl text-xs font-mono uppercase bg-background"
                    }),
                    ifscStatus === 'looking_up' && e.jsx("span", { className: "text-[10px] text-blue-400 block", children: "Looking up IFSC..." }),
                    ifscStatus === 'verified' && e.jsx("span", { className: "text-[10px] text-emerald-400 font-bold block", children: "✓ IFSC Verified — Bank & Branch auto-filled" }),
                    ifscStatus === 'not_found' && e.jsx("span", { className: "text-[10px] text-amber-400 block", children: "IFSC not found in directory — please verify manually" })
                  ]
                }),
                e.jsxs("div", {
                  className: "space-y-1.5",
                  children: [
                    e.jsx(f, { className: "text-xs font-bold", children: "Branch Name / City" }),
                    e.jsx(C, {
                      value: branchName,
                      onChange: (ev) => setBranchName(ev.target.value),
                      placeholder: "e.g. Ghatkesar / Vapi Branch",
                      className: "h-9 rounded-xl text-xs bg-background"
                    })
                  ]
                })
              ]
            }),

            e.jsxs("div", {
              className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
              children: [
                e.jsxs("div", {
                  className: "space-y-1.5",
                  children: [
                    e.jsx(f, { className: "text-xs font-bold", children: "Account Type" }),
                    e.jsxs("select", {
                      value: accountType,
                      onChange: (ev) => setAccountType(ev.target.value),
                      className: "h-9 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground",
                      children: [
                        e.jsx("option", { value: "Savings", children: "Savings Account" }),
                        e.jsx("option", { value: "Salary", children: "Salary Account" }),
                        e.jsx("option", { value: "Current", children: "Current Account" })
                      ]
                    })
                  ]
                }),
                e.jsxs("div", {
                  className: "space-y-1.5",
                  children: [
                    e.jsx(f, { className: "text-xs font-bold", children: "UPI ID / VPA (Optional)" }),
                    e.jsx(C, {
                      value: upiId,
                      onChange: (ev) => setUpiId(ev.target.value),
                      placeholder: "e.g. 9876543210@upi",
                      className: "h-9 rounded-xl text-xs font-mono bg-background"
                    })
                  ]
                })
              ]
            }),

            e.jsxs("div", {
              className: "space-y-2 p-3 rounded-2xl bg-slate-950/60 border border-border/60",
              children: [
                e.jsxs("div", {
                  className: "flex items-center justify-between gap-2",
                  children: [
                    e.jsx(f, { className: "text-xs font-bold", children: "Passbook / Cancelled Cheque Image or PDF" }),
                    e.jsxs("div", {
                      className: "flex items-center gap-1.5",
                      children: [
                        e.jsx("input", {
                          ref: docInputRef,
                          type: "file",
                          accept: "image/*,application/pdf",
                          className: "hidden",
                          onChange: handleUploadPassbook
                        }),
                        e.jsx(b, {
                          type: "button",
                          size: "sm",
                          variant: "outline",
                          disabled: uploadingDoc,
                          onClick: () => docInputRef.current?.click(),
                          className: "h-7 px-2.5 text-[11px] font-bold rounded-lg border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300",
                          children: uploadingDoc ? "Uploading..." : (passbookDocUrl ? "Replace Image" : "⬆️ Upload Image / PDF")
                        }),
                        passbookDocUrl && e.jsx(b, {
                          type: "button",
                          size: "sm",
                          variant: "ghost",
                          onClick: () => setPassbookDocUrl(''),
                          className: "h-7 px-2 text-[11px] text-rose-400 hover:text-rose-300",
                          children: "Remove"
                        })
                      ]
                    })
                  ]
                }),
                passbookDocUrl && e.jsxs("div", {
                  className: "flex items-center gap-3 p-2 rounded-xl bg-background/80 border border-border/50",
                  children: [
                    /\.pdf($|\?)/i.test(passbookDocUrl)
                      ? e.jsx("div", { className: "w-12 h-12 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-xs font-bold text-rose-300 shrink-0", children: "PDF" })
                      : e.jsx("img", { src: passbookDocUrl, alt: "Passbook / Cancelled Cheque", className: "w-14 h-14 rounded-lg object-cover border border-border shrink-0" }),
                    e.jsxs("div", {
                      className: "min-w-0 flex-1",
                      children: [
                        e.jsx("div", { className: "text-[11px] font-bold text-emerald-400", children: "✓ Document Attached" }),
                        e.jsx("a", {
                          href: passbookDocUrl,
                          target: "_blank",
                          rel: "noopener noreferrer",
                          className: "text-[11px] text-sky-400 hover:underline font-semibold",
                          children: "View Full Image / PDF ↗"
                        })
                      ]
                    })
                  ]
                }),
                e.jsx(C, {
                  type: "url",
                  value: passbookDocUrl,
                  onChange: (ev) => setPassbookDocUrl(ev.target.value),
                  placeholder: "Or paste direct URL (https://...)",
                  className: "h-8 rounded-xl text-xs font-mono bg-background"
                })
              ]
            }),

            e.jsxs($s, {
              className: "pt-4 border-t border-border/50 flex justify-end gap-2",
              children: [
                e.jsx(b, {
                  type: "button",
                  variant: "outline",
                  onClick: () => {
                    if (initialBank?.account_number) setIsEditing(false);
                    else onClose();
                  },
                  disabled: saving,
                  className: "rounded-xl text-xs",
                  children: "Cancel"
                }),
                e.jsxs(b, {
                  type: "submit",
                  disabled: saving || (confirmAccNumber && confirmAccNumber !== accountNumber),
                  className: "rounded-xl text-xs font-bold bg-primary text-primary-foreground shadow-sm",
                  children: [
                    saving ? "Saving..." : (initialBank?.account_number ? "Update Bank Details" : "Save Bank Details")
                  ]
                })
              ]
            })
          ]
        })
      ]
    })
  });
}

import{r as d,j as e,a9 as Ls,be as as,aG as nt,bU as cs,ag as Ce,R as Is,G as lt,E as ct,a0 as ds,aE as dt,al as it,cs as _e,a2 as we,bd as is,bt as Cs,cG as ot,af as mt,aV as ut,a4 as xt,u as ht,bs as pt,aZ as ke,a5 as As,X as Oe,cp as rs,aD as ze,a6 as Es}from"./vendor-react-Bs5V2qFE.js";import{ar as gt,as as Fs,J as ft,k as re,D as ms,a as us,b as xs,c as hs,L as f,S as H,e as J,g as V,h as Y,i as o,I as C,at as os,j as $s,B as b,a9 as He,t as k,p as _,C as M,O as R,o as xe,q as he,r as Rs,y as Ee,z as Fe,A as B,E as j,F as Me,G as x,ao as yt,w,d as jt,l as oe,au as bt,u as vt,n as Nt,s as _t,v as Be,x as De,N as ns}from"./index-DLxf9dwO.js";import{S as Os}from"./ShareFolderDialog-CNLSm76O.js";import{A as wt,a as St,b as kt}from"./alert-DkiyHHbs.js";import{E as Dt}from"./EmployeeDocWhatsAppShareModal-Dzx-LjHg.js";import{g as Ae}from"./photoUtils-x9j3LFd-.js";import{S as Ms}from"./SalaryCalculationService-DEYTK4nB.js";import{R as Ct,T as At}from"./generateCategoricalChart-BEnIo3F8.js";import{L as Et}from"./LineChart-DmZyY0rc.js";import{C as Ft}from"./CartesianGrid-BCC_9QQg.js";import{X as Mt,Y as Pt}from"./YAxis-C3vl7O1m.js";import{L as Tt}from"./Line-D_9erwcV.js";import{s as Lt,e as It}from"./startOfMonth-CPqsb2_s.js";import{e as $t}from"./eachDayOfInterval-B703Z6PC.js";import{g as Ue,a as ls}from"./employeeCodeUtils-DJSSkJ0f.js";import"./vendor-radix-BQCqNqg0.js";import"./vendor-pdf-DtmgLs_2.js";function Rt(i,p){const l=gt(i,p?.in).getDay();return l===0||l===6}const Ot=i=>d.useMemo(()=>{if(!i)return"Active";const p=Fs(new Date),l=Fs(new Date(i)),O=ft(l,p);return O<0?"Expired":O<=30?"Expiring Soon":"Active"},[i]),zt=({isOpen:i,onClose:p,document:l,employeeId:O,onSuccess:Z})=>{const[W,Q]=d.useState(!1),[ne,ee]=d.useState(!1),z=d.useRef(null),[D,N]=d.useState({document_type:"Aadhar",document_name:"",issue_date:"",expiry_date:""}),[se,U]=d.useState([]),[te,G]=d.useState([]),[g,A]=d.useState([]),X=Ot(D.expiry_date);d.useEffect(()=>{i&&(l?(N({document_type:l.document_type||"Aadhar",document_name:l.document_name||"",issue_date:l.issue_date?re(new Date(l.issue_date),"yyyy-MM-dd"):"",expiry_date:l.expiry_date?re(new Date(l.expiry_date),"yyyy-MM-dd"):""}),U(l.files||[])):(N({document_type:"Aadhar",document_name:"",issue_date:"",expiry_date:""}),U([])),G([]),A([]))},[i,l]);const pe=u=>{u.preventDefault(),ee(!0)},je=u=>{u.preventDefault(),ee(!1)},ce=u=>{if(u.preventDefault(),ee(!1),u.dataTransfer.files&&u.dataTransfer.files.length>0){const c=Array.from(u.dataTransfer.files);le(c)}},ge=u=>{if(u.target.files&&u.target.files.length>0){const c=Array.from(u.target.files);le(c)}},le=u=>{if(se.length+te.length+u.length>10){k.error("Maximum 10 files allowed per document.");return}const m=u.filter(S=>S.size>20*1024*1024?(k.error(`${S.name} exceeds 20MB limit`),!1):!0);G(S=>[...S,...m])},E=(u,c)=>{c?G(m=>m.filter(S=>S!==u)):(U(m=>m.filter(S=>S!==u)),A(m=>[...m,u]))},L=async u=>{u.preventDefault(),Q(!0);const c=(m,S)=>Promise.race([m,new Promise((I,de)=>setTimeout(()=>de(new Error("Upload timed out — please try again")),S))]);try{const m=new FormData;if(m.append("employee_id",O),m.append("document_type",D.document_type),m.append("document_name",D.document_name),m.append("status",X),D.issue_date)try{m.append("issue_date",new Date(D.issue_date).toISOString())}catch{}if(D.expiry_date)try{m.append("expiry_date",new Date(D.expiry_date).toISOString())}catch{}else{const I=new Date;I.setFullYear(I.getFullYear()+10),m.append("expiry_date",I.toISOString())}te.forEach(I=>{m.append("files",I)}),l&&g.length>0&&g.forEach(I=>{m.append(`files.${I}`,"")});let S=!1;try{const I=l?`/driver/employee-documents/${l.id}`:"/driver/employee-documents",de=await c(He.fetch(I,{method:"POST",body:m}),25e3);de.ok&&(await de.json()).success&&(S=!0,k.success(l?"Document updated successfully":"Document added successfully"))}catch(I){console.warn("Backend API document upload warning, trying SDK direct:",I.message)}S||(l?(await c(_.collection("employee_documents").update(l.id,m,{$autoCancel:!1}),25e3),k.success("Document updated successfully")):(await c(_.collection("employee_documents").create(m,{$autoCancel:!1}),25e3),k.success("Document added successfully"))),Z(),p()}catch(m){console.error("Document save error:",m);const S=m?.data?.message||m?.message||"Unknown error";k.error(`Failed to save document: ${S}`)}finally{Q(!1)}};return e.jsx(ms,{open:i,onOpenChange:p,children:e.jsxs(us,{className:"sm:max-w-[600px] max-h-[90vh] flex flex-col bg-card text-card-foreground",children:[e.jsx(xs,{children:e.jsx(hs,{children:l?"Edit Document":"Add Document"})}),e.jsxs("form",{id:"document-form",onSubmit:L,className:"flex-1 overflow-y-auto pr-2 py-4 space-y-5",children:[e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"Document Type *"}),e.jsxs(H,{value:D.document_type,onValueChange:u=>N({...D,document_type:u}),children:[e.jsx(J,{className:"bg-input text-foreground",children:e.jsx(V,{})}),e.jsxs(Y,{children:[e.jsx(o,{value:"Aadhar",children:"Aadhar"}),e.jsx(o,{value:"PAN",children:"PAN"}),e.jsx(o,{value:"Driving License",children:"Driving License"}),e.jsx(o,{value:"Passport",children:"Passport"}),e.jsx(o,{value:"Bank Details",children:"Bank Details"}),e.jsx(o,{value:"Employment Contract",children:"Employment Contract"}),e.jsx(o,{value:"Medical Certificate",children:"Medical Certificate"}),e.jsx(o,{value:"Insurance",children:"Insurance"}),e.jsx(o,{value:"Other",children:"Other"})]})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"Document Name (Optional)"}),e.jsx(C,{type:"text",value:D.document_name,onChange:u=>N({...D,document_name:u.target.value}),placeholder:"e.g. Renewed License",className:"bg-input text-foreground"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"Issue Date (Optional)"}),e.jsx(C,{type:"date",value:D.issue_date,onChange:u=>N({...D,issue_date:u.target.value}),className:"bg-input text-foreground"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"Expiry Date (Optional)"}),e.jsx(C,{type:"date",value:D.expiry_date,onChange:u=>N({...D,expiry_date:u.target.value}),className:"bg-input text-foreground"}),D.expiry_date&&e.jsxs("p",{className:"text-xs text-muted-foreground mt-1",children:["Status will be: ",e.jsx("span",{className:"font-semibold",children:X})]})]})]}),e.jsxs("div",{className:"space-y-3",children:[e.jsx(f,{children:"Files (Max 10)"}),e.jsxs("div",{className:`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${ne?"border-primary bg-primary/5":"border-border bg-muted/20 hover:bg-muted/50"}`,onDragOver:pe,onDragLeave:je,onDrop:ce,onClick:()=>z.current?.click(),children:[e.jsx("input",{type:"file",ref:z,onChange:ge,multiple:!0,className:"hidden",accept:"application/pdf,image/jpeg,image/png,image/gif,image/webp"}),e.jsx(Ls,{className:`mx-auto h-10 w-10 mb-3 ${ne?"text-primary":"text-muted-foreground"}`}),e.jsx("p",{className:"text-sm font-medium",children:"Click to upload or drag & drop files"}),e.jsx("p",{className:"text-xs text-muted-foreground mt-1",children:"PDF, JPEG, PNG, GIF up to 20MB"})]}),e.jsxs("div",{className:"space-y-2 mt-4",children:[se.map((u,c)=>e.jsx(os,{file:u,docRecord:l,isNew:!1,onDelete:E},`existing-${c}`)),te.map((u,c)=>e.jsx(os,{file:u,isNew:!0,onDelete:E},`new-${c}`))]})]})]}),e.jsxs($s,{className:"pt-4 border-t border-border mt-2",children:[e.jsx(b,{type:"button",variant:"outline",onClick:p,disabled:W,children:"Cancel"}),e.jsx(b,{type:"submit",form:"document-form",disabled:W,children:W?"Saving...":"Save Document"})]})]})})},Ps=(i,p="dd MMM yyyy")=>{if(!i)return"-";try{const l=new Date(i);return isNaN(l.getTime())?"-":re(l,p)}catch(l){return console.error("Failed to format date:",i,l),"-"}},Bt=({employee:i})=>{const[p,l]=d.useState([]),[O,Z]=d.useState(!0),[W,Q]=d.useState(!1),[ne,ee]=d.useState(null),[z,D]=d.useState([]),[N,se]=d.useState(null),[U,te]=d.useState(!1),[G,g]=d.useState(null);d.useEffect(()=>{i&&A()},[i]);const A=async()=>{Z(!0);try{const c=await _.collection("employee_documents").getFullList({filter:`employee_id="${i.id}"`,sort:"-updated",$autoCancel:!1});l(c)}catch(c){console.error(c),k.error("Failed to load employee documents")}finally{Z(!1)}},X=async c=>{if(window.confirm("Are you sure you want to delete this document and all its files?"))try{await _.collection("employee_documents").delete(c,{$autoCancel:!1}),k.success("Document deleted"),A()}catch{k.error("Failed to delete document")}},pe=c=>{ee(c),Q(!0)},je=()=>{ee(null),Q(!0)},ce=c=>{D(m=>m.includes(c)?m.filter(S=>S!==c):[...m,c])},ge=c=>{switch(c){case"Active":return e.jsx(w,{className:"bg-success/10 text-success border-success/20 hover:bg-success/20",children:"Active"});case"Expiring Soon":return e.jsx(w,{className:"bg-alert/10 text-alert border-alert/20 hover:bg-alert/20",children:"Expiring Soon"});case"Expired":return e.jsx(w,{className:"bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20",children:"Expired"});default:return e.jsx(w,{variant:"outline",children:c})}},le=p.length,E=p.filter(c=>c.status==="Expired").length,L=p.filter(c=>c.status==="Expiring Soon").length,u=E>0||L>0;return i?e.jsxs("div",{className:"mt-8 space-y-6",children:[u&&e.jsxs(wt,{variant:E>0?"destructive":"default",className:E>0?"bg-destructive/10 border-destructive/20 text-destructive":"bg-alert/10 border-alert/20 text-alert",children:[e.jsx(as,{className:"h-4 w-4"}),e.jsx(St,{children:"Attention Required"}),e.jsxs(kt,{children:[E>0&&e.jsxs("span",{children:[E," document(s) expired. "]}),L>0&&e.jsxs("span",{children:[L," document(s) expiring within 30 days."]})]})]}),e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-3 gap-4",children:[e.jsx(M,{className:"bg-card",children:e.jsxs(R,{className:"p-4 flex items-center gap-4",children:[e.jsx("div",{className:"w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary",children:e.jsx(nt,{className:"w-6 h-6"})}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground",children:"Total Documents"}),e.jsx("h3",{className:"text-2xl font-bold",children:le})]})]})}),e.jsx(M,{className:"bg-card",children:e.jsxs(R,{className:"p-4 flex items-center gap-4",children:[e.jsx("div",{className:"w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive",children:e.jsx(as,{className:"w-6 h-6"})}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground",children:"Expired"}),e.jsx("h3",{className:"text-2xl font-bold",children:E})]})]})}),e.jsx(M,{className:"bg-card",children:e.jsxs(R,{className:"p-4 flex items-center gap-4",children:[e.jsx("div",{className:"w-12 h-12 rounded-full bg-alert/10 flex items-center justify-center text-alert",children:e.jsx(as,{className:"w-6 h-6"})}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground",children:"Expiring Soon"}),e.jsx("h3",{className:"text-2xl font-bold",children:L})]})]})})]}),e.jsxs(M,{children:[e.jsxs(xe,{className:"flex flex-row items-center justify-between pb-4",children:[e.jsxs("div",{children:[e.jsxs(he,{className:"text-xl",children:["Documents for ",i.name]}),e.jsx(Rs,{children:"Manage IDs, contracts, and certifications."})]}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsxs(b,{variant:"outline",size:"sm",onClick:()=>te(!0),className:"gap-1.5 border-primary/30 text-primary hover:bg-primary/10 font-bold",children:[e.jsx(cs,{className:"w-4 h-4"})," Share Folder"]}),e.jsxs(b,{onClick:je,size:"sm",className:"gap-2",children:[e.jsx(Ce,{className:"w-4 h-4"})," Add Document"]})]})]}),e.jsx(R,{className:"p-0",children:e.jsx("div",{className:"overflow-x-auto",children:e.jsxs(Ee,{children:[e.jsx(Fe,{className:"bg-muted/50",children:e.jsxs(B,{children:[e.jsx(j,{className:"w-[40px]"}),e.jsx(j,{children:"Type"}),e.jsx(j,{children:"Name"}),e.jsx(j,{children:"Issue Date"}),e.jsx(j,{children:"Expiry Date"}),e.jsx(j,{children:"Status"}),e.jsx(j,{children:"Files"}),e.jsx(j,{className:"text-right pr-4",children:"Actions"})]})}),e.jsx(Me,{children:O?e.jsx(B,{children:e.jsx(x,{colSpan:8,className:"text-center py-8 text-muted-foreground",children:"Loading documents..."})}):p.length===0?e.jsx(B,{children:e.jsx(x,{colSpan:8,className:"text-center py-8 text-muted-foreground",children:"No documents found. Click 'Add Document' to begin."})}):p.map(c=>e.jsxs(Is.Fragment,{children:[e.jsxs(B,{className:"group cursor-pointer hover:bg-muted/30",onClick:()=>ce(c.id),children:[e.jsx(x,{children:c.files&&c.files.length>0?z.includes(c.id)?e.jsx(lt,{className:"w-4 h-4 text-muted-foreground"}):e.jsx(ct,{className:"w-4 h-4 text-muted-foreground"}):null}),e.jsx(x,{className:"font-medium",children:c.document_type}),e.jsx(x,{children:c.document_name||"-"}),e.jsx(x,{children:Ps(c.issue_date)}),e.jsx(x,{children:Ps(c.expiry_date)}),e.jsx(x,{children:ge(c.status)}),e.jsx(x,{children:c.files&&c.files.length>0?e.jsxs("div",{className:"flex items-center gap-1.5",children:[e.jsxs("span",{className:"text-[10px] font-semibold px-2 py-0.5 rounded bg-muted border border-border",children:[c.files.length," file",c.files.length!==1?"s":""]}),e.jsx("div",{className:"flex gap-1",children:c.files.slice(0,3).map((m,S)=>{const I=/\.(jpg|jpeg|png|gif|webp)$/i.test(m);return e.jsx("div",{className:"w-6 h-6 rounded border border-border overflow-hidden bg-muted/50 flex items-center justify-center shrink-0",children:I?e.jsx("img",{src:_.files.getUrl(c,m,{thumb:"40x40"}),alt:"",className:"w-full h-full object-cover"}):e.jsx(ds,{className:"w-3.5 h-3.5 text-blue-400"})},S)})})]}):e.jsx("span",{className:"text-xs text-muted-foreground/60",children:"—"})}),e.jsx(x,{className:"text-right pr-4",onClick:m=>m.stopPropagation(),children:e.jsxs("div",{className:"flex justify-end gap-1",children:[c.files&&c.files.length>0&&e.jsx(b,{variant:"ghost",size:"icon",onClick:()=>se(c),title:"View Files",children:e.jsx(dt,{className:"w-4 h-4 text-muted-foreground hover:text-foreground"})}),e.jsx(b,{variant:"ghost",size:"icon",className:"text-emerald-400 hover:bg-emerald-500/10",onClick:()=>g(c),title:"Share via WhatsApp API",children:e.jsx(it,{className:"w-4 h-4"})}),e.jsx(b,{variant:"ghost",size:"icon",onClick:()=>pe(c),title:"Edit",children:e.jsx(_e,{className:"w-4 h-4 text-muted-foreground hover:text-foreground"})}),e.jsx(b,{variant:"ghost",size:"icon",onClick:()=>X(c.id),title:"Delete",children:e.jsx(we,{className:"w-4 h-4 text-destructive"})})]})})]}),z.includes(c.id)&&c.files&&c.files.length>0&&e.jsx(B,{className:"bg-muted/10 border-t-0 hover:bg-muted/10",children:e.jsx(x,{colSpan:8,className:"p-0 border-b",children:e.jsx("div",{className:"p-4 px-6 space-y-2 shadow-inner",children:c.files.map((m,S)=>e.jsx(os,{file:m,docRecord:c,isNew:!1,readOnly:!0,onDelete:()=>{}},S))})})})]},c.id))})]})})})]}),e.jsx(zt,{isOpen:W,onClose:()=>Q(!1),document:ne,employeeId:i.id,onSuccess:A}),e.jsx(yt,{isOpen:!!N,onClose:()=>se(null),document:N,collectionName:"employee_documents"}),e.jsx(Os,{isOpen:U,onClose:()=>te(!1),employeeId:i?.id,entityName:i?.name}),e.jsx(Dt,{isOpen:!!G,onClose:()=>g(null),document:G,employee:i})]}):null},Ut=({isOpen:i,onClose:p,employee:l})=>{if(!l)return null;const O=Ae(l,!1),Z=!!l.photo;return e.jsx(ms,{open:i,onOpenChange:W=>!W&&p(),children:e.jsxs(us,{className:"sm:max-w-md",children:[e.jsxs(xs,{children:[e.jsx(hs,{children:"Employee Photo"}),e.jsxs(jt,{className:"sr-only",children:["Full size photo of ",l.name]})]}),e.jsxs("div",{className:"flex flex-col items-center justify-center p-6 space-y-6",children:[e.jsx("div",{className:"relative w-64 h-64 rounded-full overflow-hidden border-4 border-muted shadow-xl bg-muted/30 flex items-center justify-center",children:Z?e.jsx("img",{src:O,alt:`Photo of ${l.name}`,className:"w-full h-full object-cover"}):e.jsx("img",{src:O,alt:"Placeholder avatar",className:"w-32 h-32 opacity-50"})}),e.jsxs("div",{className:"text-center space-y-2",children:[e.jsx("h3",{className:"text-2xl font-bold tracking-tight",children:l.name}),e.jsx(w,{variant:"secondary",className:"capitalize text-sm px-3 py-1",children:l.employee_type||"Employee"}),l.contact&&e.jsx("p",{className:"text-muted-foreground text-sm mt-2",children:l.contact})]})]})]})})},qt=(i,p="MMM dd, yyyy")=>{if(!i)return"-";try{const l=new Date(i);return isNaN(l.getTime())?"-":re(l,p)}catch(l){return console.error("Failed to format date:",i,l),"-"}};function Ht({employeeId:i}){const[p,l]=d.useState(!0),[O,Z]=d.useState(null),[W,Q]=d.useState([]),[ne,ee]=d.useState([]),[z,D]=d.useState([]),N=new Date,se=N.getMonth()+1,U=N.getFullYear();d.useEffect(()=>{if(!i)return;(async()=>{l(!0);try{const A=await Ms.getAttendanceSummary(i,se,U);Z(A);const X=Lt(N),pe=It(N),ce=$t({start:X,end:pe}).map(E=>{const L=re(E,"yyyy-MM-dd"),u=A.records.find(c=>c.date.startsWith(L));return{date:E,isWeekend:Rt(E),status:u?u.status:"Unrecorded"}});D(ce);const ge=await _.collection("attendance").getList(1,10,{filter:`staff_member = "${i}"`,sort:"-date",$autoCancel:!1});ee(ge.items);const le=[];for(let E=5;E>=0;E--){const L=bt(N,E),u=L.getMonth()+1,c=L.getFullYear();try{const m=await Ms.getAttendanceSummary(i,u,c);le.push({name:re(L,"MMM yy"),percentage:m.attendancePercentage||0,present:m.presentDays||0})}catch{le.push({name:re(L,"MMM yy"),percentage:0,present:0})}}Q(le)}catch(A){console.error("Failed to load attendance hub data",A)}finally{l(!1)}})()},[i,se,U]);const te=g=>{switch(g){case"Present":return"bg-success/15 text-success border-success/30";case"Absent":return"bg-destructive/15 text-destructive border-destructive/30";case"Leave":return"bg-warning/15 text-warning border-warning/30";case"Half Day":return"bg-blue-500/15 text-blue-600 border-blue-500/30";default:return"bg-muted text-muted-foreground border-transparent"}},G=(g,A)=>g==="Present"?e.jsx("div",{className:"w-2 h-2 rounded-full bg-success mt-1 mx-auto"}):g==="Absent"?e.jsx("div",{className:"w-2 h-2 rounded-full bg-destructive mt-1 mx-auto"}):g==="Leave"||g==="Half Day"?e.jsx("div",{className:"w-2 h-2 rounded-full bg-warning mt-1 mx-auto"}):A?e.jsx("div",{className:"w-2 h-2 rounded-full bg-muted-foreground/30 mt-1 mx-auto"}):e.jsx("div",{className:"w-2 h-2 rounded-full bg-transparent mt-1 mx-auto"});return i?e.jsxs("div",{className:"space-y-6",children:[e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4",children:[e.jsx(M,{className:"bg-card shadow-sm border-none ring-1 ring-border/50",children:e.jsxs(R,{className:"p-5 flex items-center gap-4",children:[e.jsx("div",{className:"p-3 bg-primary/10 rounded-xl text-primary",children:e.jsx(Cs,{className:"w-6 h-6"})}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground",children:"Attendance %"}),p?e.jsx(oe,{className:"h-7 w-16 mt-1"}):e.jsxs("p",{className:"text-2xl font-bold",children:[O?.attendancePercentage?.toFixed(1)||0,"%"]})]})]})}),e.jsx(M,{className:"bg-card shadow-sm border-none ring-1 ring-border/50",children:e.jsxs(R,{className:"p-5 flex items-center gap-4",children:[e.jsx("div",{className:"p-3 bg-success/10 rounded-xl text-success",children:e.jsx(is,{className:"w-6 h-6"})}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground",children:"Days Present"}),p?e.jsx(oe,{className:"h-7 w-16 mt-1"}):e.jsx("p",{className:"text-2xl font-bold",children:O?.presentDays||0})]})]})}),e.jsx(M,{className:"bg-card shadow-sm border-none ring-1 ring-border/50",children:e.jsxs(R,{className:"p-5 flex items-center gap-4",children:[e.jsx("div",{className:"p-3 bg-destructive/10 rounded-xl text-destructive",children:e.jsx(ot,{className:"w-6 h-6"})}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground",children:"Days Absent"}),p?e.jsx(oe,{className:"h-7 w-16 mt-1"}):e.jsx("p",{className:"text-2xl font-bold",children:O?.absentDays||0})]})]})}),e.jsx(M,{className:"bg-card shadow-sm border-none ring-1 ring-border/50",children:e.jsxs(R,{className:"p-5 flex items-center gap-4",children:[e.jsx("div",{className:"p-3 bg-warning/10 rounded-xl text-warning",children:e.jsx(mt,{className:"w-6 h-6"})}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground",children:"Leaves Taken"}),p?e.jsx(oe,{className:"h-7 w-16 mt-1"}):e.jsx("p",{className:"text-2xl font-bold",children:O?.leaveDays||0})]})]})})]}),e.jsxs("div",{className:"grid grid-cols-1 xl:grid-cols-3 gap-6",children:[e.jsxs("div",{className:"xl:col-span-2 space-y-6",children:[e.jsxs(M,{className:"border-border shadow-sm",children:[e.jsx(xe,{className:"border-b border-border/50 bg-muted/10 pb-4",children:e.jsxs(he,{className:"text-lg font-semibold flex items-center gap-2",children:[e.jsx(ut,{className:"w-5 h-5 text-muted-foreground"}),"Monthly Calendar (",re(N,"MMMM yyyy"),")"]})}),e.jsx(R,{className:"p-6",children:p?e.jsx(oe,{className:"w-full h-64 rounded-xl"}):e.jsxs("div",{className:"grid grid-cols-7 gap-2",children:[["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(g=>e.jsx("div",{className:"text-center text-xs font-semibold text-muted-foreground mb-2",children:g},g)),Array.from({length:z[0]?.date.getDay()||0}).map((g,A)=>e.jsx("div",{className:"p-2 opacity-0"},`empty-${A}`)),z.map((g,A)=>e.jsxs("div",{className:`p-2 border rounded-xl flex flex-col items-center justify-center aspect-square transition-all ${g.status==="Present"?"bg-success/5 border-success/20":g.status==="Absent"?"bg-destructive/5 border-destructive/20":g.status==="Leave"||g.status==="Half Day"?"bg-warning/5 border-warning/20":g.isWeekend?"bg-muted/30 border-transparent text-muted-foreground/60":"bg-card border-border/50"}`,title:`${re(g.date,"MMM dd")}: ${g.status}`,children:[e.jsx("span",{className:"text-sm font-medium",children:re(g.date,"d")}),G(g.status,g.isWeekend)]},A))]})})]}),e.jsxs(M,{className:"border-border shadow-sm",children:[e.jsx(xe,{className:"border-b border-border/50 bg-muted/10 pb-4",children:e.jsxs(he,{className:"text-lg font-semibold flex items-center gap-2",children:[e.jsx(Cs,{className:"w-5 h-5 text-muted-foreground"}),"Attendance Trends (Last 6 Months)"]})}),e.jsx(R,{className:"p-6",children:p?e.jsx(oe,{className:"w-full h-64 rounded-xl"}):e.jsx("div",{className:"h-64 w-full",children:e.jsx(Ct,{width:"100%",height:"100%",children:e.jsxs(Et,{data:W,margin:{top:10,right:10,left:-20,bottom:0},children:[e.jsx(Ft,{strokeDasharray:"3 3",vertical:!1,stroke:"hsl(var(--border))"}),e.jsx(Mt,{dataKey:"name",axisLine:!1,tickLine:!1,tick:{fontSize:12,fill:"hsl(var(--muted-foreground))"},dy:10}),e.jsx(Pt,{axisLine:!1,tickLine:!1,tick:{fontSize:12,fill:"hsl(var(--muted-foreground))"},domain:[0,100]}),e.jsx(At,{contentStyle:{backgroundColor:"hsl(var(--card))",borderRadius:"12px",border:"1px solid hsl(var(--border))"},itemStyle:{color:"hsl(var(--foreground))"}}),e.jsx(Tt,{type:"monotone",dataKey:"percentage",name:"Attendance %",stroke:"hsl(var(--primary))",strokeWidth:3,dot:{r:4,fill:"hsl(var(--primary))",strokeWidth:0},activeDot:{r:6}})]})})})})]})]}),e.jsx("div",{className:"space-y-6",children:e.jsxs(M,{className:"border-border shadow-sm h-full flex flex-col",children:[e.jsxs(xe,{className:"border-b border-border/50 bg-muted/10 pb-4",children:[e.jsxs(he,{className:"text-lg font-semibold flex items-center gap-2",children:[e.jsx(xt,{className:"w-5 h-5 text-muted-foreground"}),"Recent History"]}),e.jsx(Rs,{children:"Last 10 recorded entries"})]}),e.jsx(R,{className:"p-0 flex-1 overflow-auto",children:p?e.jsxs("div",{className:"p-4 space-y-3",children:[e.jsx(oe,{className:"w-full h-12 rounded-lg"}),e.jsx(oe,{className:"w-full h-12 rounded-lg"}),e.jsx(oe,{className:"w-full h-12 rounded-lg"})]}):ne.length===0?e.jsx("div",{className:"p-8 text-center text-muted-foreground",children:e.jsx("p",{children:"No recent history found."})}):e.jsxs(Ee,{children:[e.jsx(Fe,{children:e.jsxs(B,{className:"bg-transparent hover:bg-transparent",children:[e.jsx(j,{children:"Date"}),e.jsx(j,{className:"text-right",children:"Status"})]})}),e.jsx(Me,{children:ne.map(g=>e.jsxs(B,{className:"hover:bg-muted/30",children:[e.jsx(x,{className:"font-medium text-sm",children:qt(g.date)}),e.jsx(x,{className:"text-right",children:e.jsx(w,{variant:"outline",className:te(g.status),children:g.status})})]},g.id))})]})})]})})]})]}):e.jsxs("div",{className:"p-8 text-center bg-muted/20 rounded-xl border border-dashed border-border/60 text-muted-foreground",children:[e.jsx(is,{className:"w-10 h-10 mx-auto mb-3 opacity-20"}),e.jsx("p",{children:"Please select an employee to view their attendance hub."})]})}const qe=(i,p="MMM d, yyyy")=>{if(!i)return"";try{const l=new Date(i);return isNaN(l.getTime())?"":re(l,p)}catch(l){return console.error("Failed to format date:",i,l),""}},Ts=i=>{if(!i)return"";try{const p=new Date(i);return isNaN(p.getTime())?"":p.toISOString().split("T")[0]}catch(p){return console.error("Failed to format date for input:",i,p),""}},Jt=5*1024*1024,Vt=["image/jpeg","image/png","image/webp","image/gif"],xa=()=>{const{currentUser:i}=vt(),p=ht(),[l,O]=d.useState([]),[bankDetailsMap,setBankDetailsMap]=d.useState({}),[selectedBankEmp,setSelectedBankEmp]=d.useState(null),[isBankModalOpen,setIsBankModalOpen]=d.useState(!1),[selectedAccessEmp,setSelectedAccessEmp]=d.useState(null),[isAccessModalOpen,setIsAccessModalOpen]=d.useState(!1),Z=d.useRef(new Set),[W,Q]=d.useState(!0),[ne,ee]=d.useState(null),[z,D]=d.useState(!1),[N,se]=d.useState(null),[U,te]=d.useState(null),[G,g]=d.useState({isOpen:!1,truckId:null,employeeId:null,entityName:""}),[A,X]=d.useState([]),pe=()=>{X(s=>[...s,{id:Math.random().toString(36).substring(7),document_type:"ID Proof",document_number:"",expiry_date:"",files:[]}])},je=s=>{X(t=>t.filter((r,n)=>n!==s))},ce=(s,t,r)=>{X(n=>{const h=[...n];return h[s][t]=r,h})},ge=(s,t)=>{X(r=>{const n=[...r];return n[s].files=Array.from(t),n})},[le,E]=d.useState("directory"),[statusFilter,setStatusFilter]=d.useState("active"),[L,u]=d.useState("all"),[c,m]=d.useState("all"),[S,I]=d.useState(""),[de,ps]=d.useState(""),[Pe,zs]=d.useState("all"),gs=Is.useMemo(()=>l.filter(s=>{const t=(s.employee_type||"").toLowerCase();if(!(t!=="driver")||Pe!=="all"&&t!==Pe.toLowerCase())return!1;if(de){const n=de.toLowerCase();return(s.employee_code?.toLowerCase().includes(n)||(typeof Ue==="function"&&Ue(s,l)?.toLowerCase().includes(n))||s.name?.toLowerCase().includes(n)||s.contact?.toLowerCase().includes(n)||s.emergency_contact?.toLowerCase().includes(n)||s.address?.toLowerCase().includes(n))}return!0}),[l,Pe,de]),[Bs,Te]=d.useState(!1),[Us,Je]=d.useState(null),[Ve,Ye]=d.useState(""),[fs,Ge]=d.useState(null),[ys,We]=d.useState(null),[qs,Xe]=d.useState(!1),[Hs,Ke]=d.useState(!1),fe=d.useRef(null),ye=new Date().toISOString().split("T")[0],[a,v]=d.useState({employee_number:"D001",employee_type:"driver",employment_type:"Permanent",name:"",joining_date:ye,address:"",contact:"",emergency_contact:"",license_number:"",license_class:"",dl_verified:!1,languages:"",known_corridors:[],known_states:[],special_skills:[],aadhaar_number:"",pan_card:"",salary_amount:"",is_pf_opted_in:!1,pf_percentage:"12",active_status:"active",assigned_routes:[],assigned_truck:"",education:"",payroll_cycle_start_day:"1",payroll_cycle_end_day:"30",salary_disbursement_day:"10",approval_limits:{max_expense_approval:"5000",max_repair_approval:"10000",can_approve_rate_changes:!1,designated_approver_id:"usr_munna_superadmin",designated_approver_name:"Vinod kumar Rathod",km_incentive_enabled:!1,km_incentive_kms:"0",km_incentive_rate:"2",km_incentive_threshold:"0"}}),[kmAddInput,setKmAddInput]=d.useState(""),js=s=>{v(t=>{const r=Array.isArray(t.assigned_routes)?t.assigned_routes:t.assigned_routes&&t.assigned_routes!=="none"?[t.assigned_routes]:[];let n;return r.includes(s)?n=r.filter(h=>h!==s):n=[...r,s],{...t,assigned_routes:n}})},[Js,Vs]=d.useState(""),[Yt,Gt]=d.useState(`EMPLOYEE AGREEMENT

This agreement is made and entered into on {{CURRENT_DATE}} by and between Jai Bhavani Cargo and the employee, {{full_name}}.

Employee Details:
- Aadhaar Number: {{AADHAAR}}
- PAN Card: {{PAN}}
- Contact: {{CONTACT}}
- Address: {{ADDRESS}}

Position Details:
- Role: {{ROLE}}
- Employment Type: {{EMPLOYMENT_TYPE}}
- Joining Date: {{JOINING_DATE}}
- Base Salary: ₹{{SALARY}} per month

Terms & Conditions:
1. The Employee agrees to perform their duties diligently and follow all safety and cargo transit protocols.
2. Salary will be paid according to the payroll billing cycle subject to attendance records.
3. Driver is liable to verify vehicle exit checklists and report any accidents immediately.

Signed,
Jai Bhavani Cargo Representative

_______________________
Employee Signature ({{full_name}})`),[Wt,Ys]=d.useState(null);const[corridorStats,setCorridorStats]=d.useState(null),[corridorStatsLoading,setCorridorStatsLoading]=d.useState(!1),[newCorridorInput,setNewCorridorInput]=d.useState(""),[newStateInput,setNewStateInput]=d.useState("");d.useEffect(()=>{if(!N){setCorridorStats(null);return}setCorridorStatsLoading(!0);fetch("/api/driver/corridor-stats/"+encodeURIComponent(N)).then(r=>r.json()).then(res=>{if(res&&res.success)setCorridorStats(res.driver||null)}).catch(()=>{}).finally(()=>setCorridorStatsLoading(!1))},[N]);d.useEffect(()=>{(async()=>{try{const t=await _.collection("company_settings").getOne("companysettings",{$autoCancel:!1});Ys(t)}catch(t){console.error("Failed to load company settings:",t)}})()},[]);const[be,Gs]=d.useState([]),[bs,Ws]=d.useState([]),[Ze,Xs]=d.useState([]),[Ks,Se]=d.useState(!1),[Le,Ie]=d.useState(null),[y,me]=d.useState({employee_id:"",truck_id:"",accident_date:ye,description:"",damage_cost:"",fined_to_employee:!1}),[Zs,$e]=d.useState([]),[vs,Re]=d.useState([]);d.useEffect(()=>{fetch("/api/employee/bank-details").then(r=>r.json()).then(d=>{if(d?.bankDetails)setBankDetailsMap(d.bankDetails)}).catch(()=>{})},[]),d.useEffect(()=>{Ns()},[L,c,S]),d.useEffect(()=>{(async()=>{try{const t=await _.collection("trucks").getFullList({sort:"-created",$autoCancel:!1});Ws(t)}catch(t){console.error("Failed to load trucks:",t)}})()},[]),d.useEffect(()=>{(async()=>{try{const t=await _.collection("routes").getFullList({sort:"route_code",$autoCancel:!1});Xs(t)}catch(t){console.error("Failed to load routes:",t)}})()},[]);const Qe=async()=>{try{const s=await _.collection("driver_accident_reports").getFullList({sort:"-accident_date",expand:"employee_id,truck_id",$autoCancel:!1});Gs(s)}catch(s){console.error("Failed to fetch accidents:",s)}},Ns=async()=>{Q(!0),ee(null);try{const s=[];L!=="all"&&s.push(`employee_type = "${L}"`),c!=="all"&&s.push(`employment_type = "${c}"`),S&&s.push(`(name ~ "${S}" || contact ~ "${S}" || employee_code ~ "${S}")`);const t=s.join(" && "),n=((await _.collection("employees").getList(1,500,{filter:t,sort:"-created",expand:"assigned_truck,assigned_routes",$autoCancel:!1})).items||[]).filter(h=>!Z.current.has(h.id)&&!h.deleted_at&&String(h.active_status||"").toLowerCase()!=="archived"&&!(String(h.employee_code||"").toUpperCase()==="E001"&&String(h.name||"").trim().toLowerCase()==="vinod kumar rathod"));if(O(n),n.length>0){setBankDetailsMap(prev=>{const next={...prev};n.forEach(emp=>{if(emp.account_number&&!next[emp.id]){next[emp.id]={employee_id:emp.id,employee_name:emp.name,account_holder_name:emp.account_holder_name||emp.name,bank_name:emp.bank_name||"",account_number:emp.account_number,ifsc_code:emp.ifsc_code||"",branch_name:emp.branch_name||"",account_type:emp.account_type||"Savings",upi_id:emp.upi_id||"",passbook_doc_url:emp.passbook_doc_url||""}}});return next})}if(O(n),i&&!Ve&&n.length>0){const h=n.find(T=>T.name===i.name||T.contact===i.phone_number);Ye(h?h.id:n[0].id)}n.length>0&&!Js&&Vs(n[0].id),await Qe()}catch(s){console.error("Failed to load employee data:",s),ee("Failed to load employee data. You may not have the required permissions.")}finally{Q(!1)}},_s=s=>{const t=s.target.files?.[0];if(!t)return;if(!Vt.includes(t.type))return k.error("Invalid file type.");if(t.size>Jt)return k.error("File too large.");Ge(t),Xe(!1);const r=new FileReader;r.onloadend=()=>We(r.result),r.readAsDataURL(t)},ws=()=>{Ge(null),We(null),Xe(!0),fe.current&&(fe.current.value="")},Qs=async s=>{if(s.preventDefault(),!a.name||!a.name.trim())return k.error("Employee Name is required");if(!a.joining_date)return k.error("Joining Date is required");D(!0);try{const t=["driver","supervisor","manager"],r=(a.employee_type||"driver").toLowerCase(),n=["Permanent","Market / Leased"],h=["active","leave","abscond","terminated"],T=(a.active_status||"active").toLowerCase();let q;try{q=new Date(a.joining_date).toISOString()}catch{q=new Date().toISOString()}const K=Array.isArray(a.assigned_routes)?a.assigned_routes:a.assigned_routes&&a.assigned_routes!=="none"?[a.assigned_routes]:[],$={name:a.name?.trim()||"",employee_type:t.includes(r)?r:"driver",employment_type:n.includes(a.employment_type)?a.employment_type:"Permanent",contact:a.contact?.trim()||"N/A",emergency_contact:a.emergency_contact||"",address:a.address||"",joining_date:q,license_number:a.license_number||"",license_class:a.license_class||"",dl_verified:Boolean(a.dl_verified),languages:a.languages||"",languages_spoken:(a.languages||"").split(",").map(z=>z.trim()).filter(Boolean),known_corridors:Array.isArray(a.known_corridors)?a.known_corridors:[],known_states:Array.isArray(a.known_states)?a.known_states:[],special_skills:Array.isArray(a.special_skills)?a.special_skills:[],aadhaar_number:a.aadhaar_number||"",pan_card:a.pan_card||"",salary_amount:parseFloat(a.salary_amount)||0,is_pf_opted_in:a.is_pf_opted_in?1:0,pf_percentage:parseInt(a.pf_percentage,10)||12,salary_billing_cycle:"Monthly",active_status:h.includes(T)?T:"active",assigned_routes:K,education:a.education||"",payroll_cycle_start_day:Math.max(1,Math.min(31,parseInt(a.payroll_cycle_start_day,10)||1)),payroll_cycle_end_day:Math.max(1,Math.min(31,parseInt(a.payroll_cycle_end_day,10)||30)),salary_disbursement_day:Math.max(1,Math.min(31,parseInt(a.salary_disbursement_day,10)||10)),approval_limits:JSON.stringify({max_expense_approval:Number(a.approval_limits?.max_expense_approval)||0,max_repair_approval:Number(a.approval_limits?.max_repair_approval)||0,can_approve_rate_changes:Boolean(a.approval_limits?.can_approve_rate_changes),designated_approver_id:a.approval_limits?.designated_approver_id||"usr_munna_superadmin",designated_approver_name:a.approval_limits?.designated_approver_name||"Vinod kumar Rathod",km_incentive_enabled:Boolean(a.approval_limits?.km_incentive_enabled),km_incentive_kms:String(parseFloat(a.approval_limits?.km_incentive_kms)||0),km_incentive_rate:String(parseFloat(a.approval_limits?.km_incentive_rate)||0),km_incentive_threshold:String(parseFloat(a.approval_limits?.km_incentive_threshold)||0)})};if(N)a.employee_number&&($.employee_number=Number(a.employee_number)||0),a.employee_code&&($.employee_code=a.employee_code);else{const F=(t.includes(r)?r:"driver")==="driver",P=l.map(ae=>Number(ae.employee_number)||0).filter(ae=>ae>0),ie=Number(a.employee_number)>0?Number(a.employee_number):P.length>0?Math.max(...P)+1:l.length+1;let ue=String(a.employee_code||a.employee_number||"").trim().toUpperCase();if(!ue||!/^[DE]\d{3,}$/.test(ue)){const ae=l.filter(Ne=>Ne.employee_type==="driver"===F).map(Ne=>{const Ds=String(Ne.employee_code||Ne.employee_number||"").match(/\d+/);return Ds?parseInt(Ds[0],10):0}).filter(Ne=>Ne>0),rt=ae.length>0?Math.max(...ae)+1:1;ue=`${F?"D":"E"}${String(rt).padStart(3,"0")}`}$.employee_number=ie,$.employee_code=ue}a.assigned_truck&&a.assigned_truck!=="none"&&a.assigned_truck!==""?$.assigned_truck=a.assigned_truck:N&&($.assigned_truck="");let ve;if(N){const F=await He.fetch(`/driver/update-employee/${N}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify($)}),P=await F.json();if(!F.ok)throw new Error(P.error||"Failed to update employee");ve=P.record,k.success("Employee updated successfully")}else{const F=await He.fetch("/driver/create-employee",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify($)}),P=await F.json();if(!F.ok)throw new Error(P.error||"Failed to create employee");ve=P.record,k.success("Employee added successfully")};if(a.bank_name||a.account_number||a.ifsc_code){const _bPayload={employee_id:ve?.id||N,employee_name:a.name,account_holder_name:a.account_holder_name||a.name,bank_name:(a.bank_name||"").trim(),account_number:String(a.account_number||"").replace(/[\s-]/g,""),ifsc_code:String(a.ifsc_code||"").trim().toUpperCase(),branch_name:(a.branch_name||"").trim(),account_type:a.account_type||"Savings",upi_id:(a.upi_id||"").trim(),passbook_doc_url:(a.passbook_doc_url||"").trim()};try{const _bRes=await fetch("/api/employee/bank-details",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(_bPayload)});const _bJson=await _bRes.json().catch(()=>({}));if(_bRes.ok&&_bJson.success){setBankDetailsMap(p=>({...p,[ve?.id||N]:_bJson.record||_bPayload}))}else{k.error(_bJson.error||"Failed to save bank details")}}catch(bErr){k.error("Failed to save bank details: "+bErr.message)}}if(fs&&ve?.id)try{const F=new FormData;F.append("photo",fs),await _.collection("employees").update(ve.id,F,{$autoCancel:!1})}catch(F){console.warn("Photo upload failed (non-critical):",F.message)}else if(qs&&N)try{await _.collection("employees").update(N,{photo:null},{$autoCancel:!1})}catch{}if(a.active_status==="terminated"||a.active_status==="abscond")try{const F=(a.name||"").trim().toLowerCase();if(F){const P=JSON.parse(localStorage.getItem("jbc_terminated_driver_names")||"[]");P.includes(F)||(P.push(F),localStorage.setItem("jbc_terminated_driver_names",JSON.stringify(P)))}}catch{}if(A.length>0&&ve?.id){const F=N||ve.id;for(const P of A){if(!P.files||P.files.length===0)continue;const ie=new FormData;ie.append("employee_id",F),ie.append("document_type",P.document_type||"ID Proof"),ie.append("document_number",P.document_number||"");let ue;try{ue=P.expiry_date?new Date(P.expiry_date).toISOString():new Date(Date.now()+5*365*24*60*60*1e3).toISOString()}catch{ue=new Date(Date.now()+5*365*24*60*60*1e3).toISOString()}ie.append("expiry_date",ue),P.files.forEach(ae=>{ie.append("files",ae)}),ie.append("status","Active"),await _.collection("employee_documents").create(ie,{$autoCancel:!1}).catch(ae=>{console.warn("Document attachment notice:",ae)})}}ts(),Ns(),E("directory")}catch(t){console.error("Save employee error:",t),k.error(`Failed to save employee: ${t?.message||String(t)}`)}finally{D(!1)}},es=(s,t=0)=>{se(s.id);const _bk=bankDetailsMap[s.id]||{};const r=Ue(s,l),n=ls(s,l);let h=[];Array.isArray(s.assigned_routes)?h=s.assigned_routes:s.assigned_routes&&s.assigned_routes!=="none"&&(h=[s.assigned_routes]),v({employee_number:n,employee_code:r,employee_type:s.employee_type||"driver",employment_type:s.employment_type||"Permanent",name:s.name||"",joining_date:Ts(s.joining_date)||ye,address:s.address||"",contact:s.contact||"",emergency_contact:s.emergency_contact||"",license_number:s.license_number||"",license_class:s.license_class||"",dl_verified:Boolean(s.dl_verified),languages:Array.isArray(s.languages_spoken)&&s.languages_spoken.length?s.languages_spoken.join(", "):(Array.isArray(s.languages)?s.languages.join(", "):(s.languages||"")),known_corridors:Array.isArray(s.known_corridors)?s.known_corridors:(typeof s.known_corridors==="string"&&s.known_corridors?(()=>{try{return JSON.parse(s.known_corridors)}catch{return s.known_corridors.split(",").map(z=>z.trim()).filter(Boolean)}})():[]),known_states:Array.isArray(s.known_states)?s.known_states:(typeof s.known_states==="string"&&s.known_states?(()=>{try{return JSON.parse(s.known_states)}catch{return s.known_states.split(",").map(z=>z.trim()).filter(Boolean)}})():[]),special_skills:Array.isArray(s.special_skills)?s.special_skills:(typeof s.special_skills==="string"&&s.special_skills?(()=>{try{return JSON.parse(s.special_skills)}catch{return s.special_skills.split(",").map(z=>z.trim()).filter(Boolean)}})():[]),aadhaar_number:s.aadhaar_number||"",pan_card:s.pan_card||"",salary_amount:s.salary_amount||"",is_pf_opted_in:Boolean(s.is_pf_opted_in),pf_percentage:s.pf_percentage||"12",active_status:s.active_status||"active",assigned_routes:h,assigned_truck:s.assigned_truck||"",education:s.education||"",bank_name:_bk.bank_name||"",account_number:_bk.account_number||"",ifsc_code:_bk.ifsc_code||"",account_holder_name:_bk.account_holder_name||s.name||"",branch_name:_bk.branch_name||"",account_type:_bk.account_type||"Savings",upi_id:_bk.upi_id||"",passbook_doc_url:_bk.passbook_doc_url||"",payroll_cycle_start_day:s.payroll_cycle_start_day!=null?String(s.payroll_cycle_start_day):"1",payroll_cycle_end_day:s.payroll_cycle_end_day!=null?String(s.payroll_cycle_end_day):"30",salary_disbursement_day:s.salary_disbursement_day!=null?String(s.salary_disbursement_day):"10",approval_limits:(()=>{let l={max_expense_approval:"5000",max_repair_approval:"10000",can_approve_rate_changes:!1,designated_approver_id:"usr_munna_superadmin",designated_approver_name:"Vinod kumar Rathod"};if(s.approval_limits){try{const r=typeof s.approval_limits==="string"?JSON.parse(s.approval_limits):s.approval_limits;l={...l,...r}}catch(_){}}return{max_expense_approval:String(l.max_expense_approval??"5000"),max_repair_approval:String(l.max_repair_approval??"10000"),can_approve_rate_changes:Boolean(l.can_approve_rate_changes),designated_approver_id:l.designated_approver_id||"usr_munna_superadmin",designated_approver_name:l.designated_approver_name||"Vinod kumar Rathod",km_incentive_enabled:Boolean(l.km_incentive_enabled),km_incentive_kms:String(l.km_incentive_kms??"0"),km_incentive_rate:String(l.km_incentive_rate??"2"),km_incentive_threshold:String(l.km_incentive_threshold??"0")}})()}),Ge(null),Xe(!1),We(s.photo?Ae(s):null),fe.current&&(fe.current.value=""),E("add_employee"),window.scrollTo({top:0,behavior:"smooth"})},ss=async s=>{if(!window.confirm("Are you sure you want to permanently archive/delete this employee?"))return;const t=String(s).trim();try{const r=await He.fetch("/driver/delete-employee-by-id",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:t})}),n=await r.json().catch(()=>({}));if(!r.ok||!n.success)throw new Error(n.error||`Server returned ${r.status}`);Z.current.add(t),O(r=>r.filter(n=>n.id!==s));k.success("Employee archived and removed from Staff Directory")}catch(r){console.error("Failed to delete employee:",r);k.error(`Delete failed: ${r.message||"Unknown error"}`)}},ts=()=>{se(null);const s=l.map(h=>Number(h.employee_number)||0).filter(h=>h>0),t=s.length>0?Math.max(...s)+1:l.length+1,r=l.filter(h=>h.employee_type==="driver").map(h=>{const T=String(h.employee_code||h.employee_number||"").match(/\d+/);return T?parseInt(T[0],10):0}).filter(h=>h>0),n=`D${String(r.length>0?Math.max(...r)+1:1).padStart(3,"0")}`;v({employee_number:t,employee_code:n,employee_type:"driver",employment_type:"Permanent",name:"",joining_date:ye,address:"",contact:"",emergency_contact:"",license_number:"",license_class:"",dl_verified:!1,languages:"",aadhaar_number:"",pan_card:"",salary_amount:"",active_status:"active",assigned_routes:[],assigned_truck:"",education:"",payroll_cycle_start_day:"1",payroll_cycle_end_day:"30",salary_disbursement_day:"10",approval_limits:{max_expense_approval:"5000",max_repair_approval:"10000",can_approve_rate_changes:!1,designated_approver_id:"usr_munna_superadmin",designated_approver_name:"Vinod kumar Rathod",km_incentive_enabled:!1,km_incentive_kms:"0",km_incentive_rate:"2",km_incentive_threshold:"0"}}),setKmAddInput(""),ws(),X([])},et=s=>{const t=Array.from(s.target.files);if(t.length>0){$e(n=>[...n,...t]);const r=t.map(n=>URL.createObjectURL(n));Re(n=>[...n,...r])}},st=s=>{Re(t=>t.filter((r,n)=>n!==s)),$e(t=>t.filter((r,n)=>n!==s))},Ss=s=>{Ie(s.id),me({employee_id:s.employee_id||"",truck_id:s.truck_id||"",accident_date:Ts(s.accident_date)||ye,description:s.description||"",damage_cost:s.damage_cost||"",fined_to_employee:s.fined_to_employee===!0||s.fined_to_employee==="true"}),$e([]),Re([]),Se(!0)},ks=async s=>{if(window.confirm("Are you sure you want to permanently delete this accident report?"))try{let delOk=!1;try{const dr=await He.fetch(`/driver/accident-reports/${s}`,{method:"DELETE"});if(dr.ok&&(await dr.json().catch(()=>({}))).success)delOk=!0}catch(_){}if(!delOk)await _.collection("driver_accident_reports").delete(s,{$autoCancel:!1});k.success("Accident report deleted successfully"),Qe()}catch(t){console.error("Failed to delete accident report:",t),k.error("Failed to delete accident report")}},tt=async s=>{if(s.preventDefault(),!y.employee_id||!y.truck_id){k.error("Driver and Truck are required");return}D(!0);try{const t=Number(y.damage_cost)||0,r=new Date(y.accident_date).toISOString(),n=y.description?y.description.trim():"Vehicle damage",T=l.find(K=>K.id===y.employee_id)?.name||"Driver",q=new FormData;q.append("employee_id",y.employee_id),q.append("truck_id",y.truck_id),q.append("accident_date",r),q.append("description",y.description||""),q.append("damage_cost",t),q.append("fined_to_employee",y.fined_to_employee?"true":"false"),Zs.forEach(K=>{q.append("image_urls",K)});let accOk=!1,accErr="";try{const h={};try{const raw=localStorage.getItem("pocketbase_auth");if(raw){const p=JSON.parse(raw);if(p.token&&p.model)h["Authorization"]="Bearer "+btoa(unescape(encodeURIComponent(JSON.stringify({token:p.token,record:p.model}))));else if(p.token)h["Authorization"]="Bearer "+p.token;}}catch{}const arUrl=Le?`/api/driver/accident-reports/${Le}`:"/api/driver/accident-reports";const arRes=await fetch(arUrl,{method:"POST",headers:h,credentials:"include",body:q});const arJson=await arRes.json().catch(()=>({}));if(arRes.ok&&arJson.success)accOk=!0;else accErr=arJson?.error||("API "+arRes.status);}catch(e){accErr=e?.message||"";}if(!accOk){try{if(Le)await _.collection("driver_accident_reports").update(Le,q,{$autoCancel:!1});else await _.collection("driver_accident_reports").create(q,{$autoCancel:!1});accOk=!0;}catch(pbErr){throw new Error(pbErr?.data?.message||pbErr?.message||accErr||"Could not save accident report");}}if(Le)k.success("Accident report updated successfully");else if(y.fined_to_employee){let K=null;try{K=await _.collection("expenses").create({category:"Employee",subcategory:"Employee Advance",amount:t,date:r,description:`Fine: ${n} (${T})`,employee_id:y.employee_id,truck_id:y.truck_id&&y.truck_id!=="none"?y.truck_id:"",status:"Approved",payment_method:"Cash"},{$autoCancel:!1})}catch($){console.error("Failed to create advance expense:",$)}try{await _.collection("cashbook").create({date:r,description:`Fine: ${n} (${T})`,amount:t,transaction_type:"Expense",category:"Employee - Employee Advance",reference_id:K?.id||"",reference_type:"expense",status:"Completed",added_by:i?.id||""},{$autoCancel:!1})}catch($){console.error("Failed to create cashbook entry:",$)}try{await _.collection("advances").create({employee_id:y.employee_id,amount:t,date:r,advance_date:r,reason:`Fine: ${n}`,status:"Pending",expense_id:K?.id||void 0},{$autoCancel:!1})}catch($){console.error("Failed to create advance entry:",$)}k.success(`Accident logged! ₹${t.toLocaleString()} fine added to Expenses, Advances & Cashbook.`)}else{let K=null;try{K=await _.collection("expenses").create({category:"Regular",subcategory:"Miscellaneous",amount:t,date:r,description:`Accident damage cost: ${n} (${T})`,employee_id:y.employee_id,truck_id:y.truck_id&&y.truck_id!=="none"?y.truck_id:"",status:"Approved",payment_method:"Cash"},{$autoCancel:!1})}catch($){console.error("Failed to create miscellaneous expense:",$)}try{await _.collection("cashbook").create({date:r,description:`Accident damage cost: ${n} (${T})`,amount:t,transaction_type:"Expense",category:"Regular - Miscellaneous",reference_id:K?.id||"",reference_type:"expense",status:"Completed",added_by:i?.id||""},{$autoCancel:!1})}catch($){console.error("Failed to create cashbook entry:",$)}k.success(`Accident logged! ₹${t.toLocaleString()} added to Miscellaneous Expenses & Cashbook.`)}Se(!1),Ie(null),me({employee_id:"",truck_id:"",accident_date:ye,description:"",damage_cost:"",fined_to_employee:!1}),$e([]),Re([]),Qe()}catch(t){console.error(t),k.error("Failed to save accident report: "+(t?.message||"Unknown error"))}finally{D(!1)}},at=be.reduce((s,t)=>s+(t.damage_cost||0),0),statusCounts=d.useMemo(()=>{const act=l.filter(x=>!x.active_status||x.active_status==="active"||x.active_status==="leave").length;const term=l.filter(x=>x.active_status==="terminated").length;const abs=l.filter(x=>x.active_status==="abscond"||x.active_status==="left").length;return{active:act,terminated:term,abscond:abs,all:l.length}},[l]),displayedEmployees=d.useMemo(()=>{if(statusFilter==="all")return l;if(statusFilter==="active")return l.filter(x=>!x.active_status||x.active_status==="active"||x.active_status==="leave");if(statusFilter==="terminated")return l.filter(x=>x.active_status==="terminated");return l.filter(x=>x.active_status==="abscond"||x.active_status==="left")},[l,statusFilter]);return e.jsxs("div",{className:"h-full w-full bg-background flex flex-col",children:[e.jsx(pt,{children:e.jsx("title",{children:"Employee Database | Dashboard"})}),e.jsx("style",{dangerouslySetInnerHTML:{__html:`
        @media print {
          body * {
            visibility: hidden;
          }
          #print-agreement-area, #print-agreement-area * {
            visibility: visible;
          }
          #print-agreement-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 40px;
            font-size: 13pt;
            line-height: 1.6;
            color: #000;
            background: #fff;
            box-shadow: none;
            border: none;
          }
          @page {
            size: A4;
            margin: 20mm;
          }
        }
      `}}),e.jsxs("main",{className:"flex-1 w-full px-3 sm:px-5 lg:px-6 py-5 animate-in fade-in duration-500",children:[e.jsx("div",{className:"mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4",children:e.jsxs("div",{children:[e.jsx("h1",{className:"text-3xl font-bold tracking-tight",children:"Employee Hub"}),e.jsx("p",{className:"text-muted-foreground mt-1",children:"Manage staff records, calculate salaries, track attendance, print agreements, and log accident files."})]})}),e.jsxs(Nt,{value:le,onValueChange:E,className:"w-full",children:[e.jsxs(_t,{className:"mb-6 h-12 p-1 bg-muted/50 rounded-xl w-full sm:w-auto inline-flex overflow-x-auto hide-scrollbar",children:[e.jsxs(Be,{value:"directory",className:"rounded-lg h-full px-6 data-[state=active]:bg-background data-[state=active]:shadow-sm whitespace-nowrap",children:[e.jsx(ke,{className:"w-4 h-4 mr-2"})," Staff Directory"]}),e.jsxs(Be,{value:"add_employee",className:"rounded-lg h-full px-6 data-[state=active]:bg-background data-[state=active]:shadow-sm whitespace-nowrap",children:[e.jsx(Ce,{className:"w-4 h-4 mr-2"})," ",N?"Edit Employee Record":"Add New Employee"]}),e.jsxs(Be,{value:"attendance",className:"rounded-lg h-full px-6 data-[state=active]:bg-background data-[state=active]:shadow-sm whitespace-nowrap",children:[e.jsx(is,{className:"w-4 h-4 mr-2"})," Attendance Hub"]}),e.jsxs(Be,{value:"accidents",className:"rounded-lg h-full px-6 data-[state=active]:bg-background data-[state=active]:shadow-sm whitespace-nowrap",children:[e.jsx(As,{className:"w-4 h-4 mr-2"})," Accident History"]})]}),e.jsx(De,{value:"add_employee",className:"space-y-6 mt-0 outline-none",children:e.jsxs(M,{className:"shadow-sm border-border",children:[e.jsx(xe,{children:e.jsx(he,{children:N?"Edit Employee Record":"Add New Employee"})}),e.jsx(R,{children:e.jsxs("form",{onSubmit:Qs,className:"space-y-8",children:[e.jsxs("div",{className:"flex flex-col md:flex-row gap-6 items-start border-b border-border pb-8",children:[e.jsxs("div",{className:"w-full md:w-1/3 lg:w-1/4 space-y-3",children:[e.jsx(f,{children:"Employee Photo"}),e.jsxs("div",{className:`relative flex flex-col items-center justify-center w-full aspect-square max-w-[240px] rounded-2xl border-2 border-dashed transition-colors overflow-hidden ${Hs?"border-primary bg-primary/5":"border-muted-foreground/25 bg-muted/30 hover:bg-muted/50"}`,onDragOver:s=>{s.preventDefault(),Ke(!0)},onDragLeave:()=>Ke(!1),onDrop:s=>{s.preventDefault(),Ke(!1),_s({target:{files:s.dataTransfer.files}})},children:[ys?e.jsxs(e.Fragment,{children:[e.jsx("img",{src:ys,alt:"Preview",className:"w-full h-full object-cover"}),e.jsxs("div",{className:"absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-2",children:[e.jsx(b,{type:"button",size:"sm",variant:"secondary",onClick:()=>fe.current?.click(),children:"Change"}),e.jsx(b,{type:"button",size:"sm",variant:"destructive",onClick:ws,children:e.jsx(Oe,{className:"w-4 h-4"})})]})]}):e.jsxs("div",{className:"flex flex-col items-center justify-center p-4 text-center cursor-pointer h-full w-full",onClick:()=>fe.current?.click(),children:[e.jsx("div",{className:"w-12 h-12 rounded-full bg-background shadow-sm flex items-center justify-center mb-3",children:e.jsx(Ls,{className:"w-6 h-6 text-muted-foreground"})}),e.jsx("p",{className:"text-sm font-medium",children:"Click or drag photo"}),e.jsx("p",{className:"text-xs text-muted-foreground mt-1",children:"JPG, PNG (Max 5MB)"})]}),e.jsx("input",{type:"file",ref:fe,className:"hidden",accept:"image/jpeg,image/png,image/webp,image/gif",onChange:_s})]})]}),e.jsxs("div",{className:"w-full md:w-2/3 lg:w-3/4 grid grid-cols-1 md:grid-cols-2 gap-6",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsxs(f,{children:["Full Name ",e.jsx("span",{className:"text-destructive",children:"*"})]}),e.jsx(C,{value:a.name,onChange:s=>v({...a,name:s.target.value}),required:!0,className:"bg-background"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsxs(f,{children:["Joining Date ",e.jsx("span",{className:"text-destructive",children:"*"})]}),e.jsx(C,{type:"date",max:ye,value:a.joining_date,onChange:s=>v({...a,joining_date:s.target.value}),required:!0,className:"bg-background"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"Employee Role"}),e.jsxs(H,{value:a.employee_type,onValueChange:s=>v({...a,employee_type:s}),children:[e.jsx(J,{className:"bg-background",children:e.jsx(V,{})}),e.jsxs(Y,{children:[e.jsx(o,{value:"driver",children:"Driver"}),e.jsx(o,{value:"supervisor",children:"Supervisor"}),e.jsx(o,{value:"manager",children:"Manager"})]})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsxs(f,{children:["Employment Type ",e.jsx("span",{className:"text-destructive",children:"*"})]}),e.jsxs(H,{value:a.employment_type,onValueChange:s=>v({...a,employment_type:s}),required:!0,children:[e.jsx(J,{className:"bg-background",children:e.jsx(V,{})}),e.jsxs(Y,{children:[e.jsx(o,{value:"Permanent",children:"Permanent"}),e.jsx(o,{value:"Market / Leased",children:"Market / Leased"})]})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsxs(f,{children:["Primary Contact ",e.jsx("span",{className:"text-destructive",children:"*"})]}),e.jsx(C,{value:a.contact,onChange:s=>v({...a,contact:s.target.value}),required:!0,className:"bg-background"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"Emergency Contact"}),e.jsx(C,{value:a.emergency_contact,onChange:s=>v({...a,emergency_contact:s.target.value}),className:"bg-background"})]})]})]}),e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6",children:[e.jsxs("div",{className:"space-y-2 lg:col-span-3",children:[e.jsx(f,{children:"Residential Address"}),e.jsx(C,{value:a.address,onChange:s=>v({...a,address:s.target.value}),className:"bg-background"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"License Number"}),e.jsx(C,{value:a.license_number,onChange:s=>v({...a,license_number:s.target.value}),className:"bg-background"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"License Class (HMV / TRANS)"}),e.jsxs("select",{value:a.license_class||"",onChange:s=>v({...a,license_class:s.target.value}),className:"w-full h-9 px-3 rounded-md border border-input bg-background text-sm",children:[e.jsx("option",{value:"",children:"Select Class"}),e.jsx("option",{value:"HMV",children:"HMV (Heavy Motor Vehicle)"}),e.jsx("option",{value:"TRANS",children:"TRANS (Transport)"}),e.jsx("option",{value:"LMV",children:"LMV"})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"Languages Spoken (comma-separated)"}),e.jsx(C,{value:a.languages||"",placeholder:"Telugu, Hindi, Kannada",onChange:s=>v({...a,languages:s.target.value}),className:"bg-background"})]}),e.jsxs("div",{className:"flex items-center gap-2 pt-6",children:[e.jsx("input",{id:"emp-dl-verified",type:"checkbox",checked:Boolean(a.dl_verified),onChange:s=>v({...a,dl_verified:s.target.checked}),className:"h-4 w-4 rounded border-slate-600"}),e.jsx(f,{htmlFor:"emp-dl-verified",className:"cursor-pointer text-emerald-400",children:"✓ Sarathi DL Verified"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"Aadhaar Number"}),e.jsx(C,{value:a.aadhaar_number,onChange:s=>v({...a,aadhaar_number:s.target.value}),className:"bg-background"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"PAN Card"}),e.jsx(C,{value:a.pan_card,onChange:s=>v({...a,pan_card:s.target.value}),className:"bg-background"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"Base Salary (₹)"}),e.jsx(C,{type:"number",step:"0.01",value:a.salary_amount,onChange:s=>v({...a,salary_amount:s.target.value}),className:"bg-background"})]}),e.jsxs("div",{className:"col-span-2 p-3 rounded-xl border border-border bg-muted/20 space-y-2",children:[e.jsxs("div",{className:"flex items-center gap-3",children:[e.jsx("input",{type:"checkbox",id:"emp-pf-optin",checked:Boolean(a.is_pf_opted_in),onChange:s=>v({...a,is_pf_opted_in:s.target.checked}),className:"h-4 w-4 rounded cursor-pointer accent-primary"}),e.jsxs("label",{htmlFor:"emp-pf-optin",className:"cursor-pointer select-none text-xs font-semibold",children:["Employee Opts for Provident Fund (PF - ",a.pf_percentage||12,"%)"]})]}),a.is_pf_opted_in?e.jsxs("div",{className:"flex items-center gap-2 pt-1",children:[e.jsx(f,{className:"text-xs",children:"PF Rate (%):"}),e.jsx(C,{type:"number",min:"1",max:"30",value:a.pf_percentage||"12",onChange:s=>v({...a,pf_percentage:s.target.value}),className:"w-24 h-8 text-xs bg-background"})]}):null]}),e.jsxs("div",{className:"sm:col-span-2 p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-2.5",children:[e.jsxs("div",{className:"flex items-center justify-between gap-3",children:[e.jsxs("div",{className:"flex items-center gap-3",children:[e.jsx("input",{type:"checkbox",id:"emp-km-incentive",checked:Boolean(a.approval_limits?.km_incentive_enabled),onChange:s=>v({...a,approval_limits:{...(a.approval_limits||{}),km_incentive_enabled:s.target.checked}}),className:"h-4 w-4 rounded cursor-pointer accent-emerald-500"}),e.jsx("label",{htmlFor:"emp-km-incentive",className:"cursor-pointer select-none text-xs font-semibold text-foreground",children:"Enable KM-Based Incentive System"})]}),a.approval_limits?.km_incentive_enabled?e.jsx("span",{className:"text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",children:`Est. ₹${Math.round(Math.max(0,(parseFloat(a.approval_limits?.km_incentive_kms)||0)-(parseFloat(a.approval_limits?.km_incentive_threshold)||0))*(parseFloat(a.approval_limits?.km_incentive_rate)||0)).toLocaleString("en-IN")}`}):null]}),a.approval_limits?.km_incentive_enabled?e.jsxs("div",{className:"space-y-2.5 pt-2 border-t border-emerald-500/20",children:[e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-3 gap-2.5",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsx(f,{className:"text-[11px]",children:"Total KMs Logged"}),e.jsx(C,{type:"number",min:"0",step:"1",value:a.approval_limits?.km_incentive_kms??"0",onChange:s=>v({...a,approval_limits:{...(a.approval_limits||{}),km_incentive_kms:s.target.value}}),className:"h-8 text-xs font-mono bg-background"})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(f,{className:"text-[11px]",children:"Rate per KM (₹)"}),e.jsx(C,{type:"number",min:"0",step:"0.1",value:a.approval_limits?.km_incentive_rate??"2",onChange:s=>v({...a,approval_limits:{...(a.approval_limits||{}),km_incentive_rate:s.target.value}}),className:"h-8 text-xs font-mono bg-background"})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(f,{className:"text-[11px]",children:"Free Threshold (KM)"}),e.jsx(C,{type:"number",min:"0",step:"1",value:a.approval_limits?.km_incentive_threshold??"0",onChange:s=>v({...a,approval_limits:{...(a.approval_limits||{}),km_incentive_threshold:s.target.value}}),className:"h-8 text-xs font-mono bg-background"})]})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2 pt-1",children:[e.jsx(C,{type:"number",min:"0",step:"1",placeholder:"Enter KMs to add (e.g. 450)",value:kmAddInput,onChange:s=>setKmAddInput(s.target.value),className:"w-44 h-8 text-xs font-mono bg-background"}),e.jsx("button",{type:"button",onClick:()=>{const addVal=parseFloat(kmAddInput)||0;if(addVal<=0)return;const cur=parseFloat(a.approval_limits?.km_incentive_kms)||0;v({...a,approval_limits:{...(a.approval_limits||{}),km_incentive_kms:String(cur+addVal)}});setKmAddInput("");},className:"h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer",children:"+ Add KMs"}),[100,500,1000].map(q=>e.jsx("button",{type:"button",onClick:()=>{const cur=parseFloat(a.approval_limits?.km_incentive_kms)||0;v({...a,approval_limits:{...(a.approval_limits||{}),km_incentive_kms:String(cur+q)}});},className:"h-8 px-2.5 rounded-lg bg-muted/60 hover:bg-muted text-foreground text-[11px] font-semibold border border-border cursor-pointer",children:`+${q}`},q))]})]}):null]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"Status"}),e.jsxs(H,{value:a.active_status,onValueChange:s=>v({...a,active_status:s}),children:[e.jsx(J,{className:"bg-background",children:e.jsx(V,{})}),e.jsxs(Y,{children:[e.jsx(o,{value:"active",children:"Active"}),e.jsx(o,{value:"leave",children:"On Leave"}),e.jsx(o,{value:"abscond",children:"Absconded"}),e.jsx(o,{value:"terminated",children:"Terminated"})]})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"Education / Qualification"}),e.jsx(C,{value:a.education,onChange:s=>v({...a,education:s.target.value}),placeholder:"e.g. High School, B.A.",className:"bg-background"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"Assigned Truck"}),e.jsxs(H,{value:a.assigned_truck||"none",onValueChange:s=>v({...a,assigned_truck:s}),children:[e.jsx(J,{className:"bg-background",children:e.jsx(V,{placeholder:"Select a Truck"})}),e.jsxs(Y,{children:[e.jsx(o,{value:"none",children:"None"}),bs.map(s=>e.jsxs(o,{value:s.id,children:[s.truck_number," ",s.truck_name?`(${s.truck_name})`:""]},s.id))]})]})]}),e.jsxs("div",{className:"space-y-2 col-span-1 md:col-span-2 lg:col-span-3",children:[e.jsxs(f,{className:"flex items-center justify-between text-xs font-medium",children:[e.jsx("span",{children:"Assigned Routes (Select Multiple Routes)"}),e.jsxs("span",{className:"text-[11px] text-muted-foreground font-normal",children:[(Array.isArray(a.assigned_routes)?a.assigned_routes:a.assigned_routes&&a.assigned_routes!=="none"?[a.assigned_routes]:[]).length," route(s) selected"]})]}),e.jsx("div",{className:"flex flex-wrap gap-1.5 p-2.5 bg-muted/20 rounded-xl border border-border min-h-[42px] items-center",children:(()=>{const s=Array.isArray(a.assigned_routes)?a.assigned_routes:a.assigned_routes&&a.assigned_routes!=="none"?[a.assigned_routes]:[];return s.length===0?e.jsx("span",{className:"text-xs text-muted-foreground px-1",children:"No routes assigned yet. Click routes below to assign:"}):s.map(t=>{const r=Ze.find(n=>n.id===t);return r?e.jsxs(w,{variant:"secondary",className:"bg-primary/10 text-primary border-primary/20 flex items-center gap-1.5 text-xs py-1 px-2.5 rounded-lg",children:[e.jsx(rs,{className:"w-3.5 h-3.5"}),e.jsxs("span",{className:"font-semibold",children:[r.route_code," (",r.start_location," → ",r.end_location,")"]}),e.jsx(Oe,{className:"w-3.5 h-3.5 ml-1 cursor-pointer hover:text-destructive transition-colors",onClick:n=>{n.stopPropagation(),js(t)}})]},t):null})})()}),e.jsx("div",{className:"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-2 max-h-48 overflow-y-auto p-2 bg-background border border-border/60 rounded-xl",children:Ze.length===0?e.jsx("div",{className:"text-xs text-muted-foreground p-2 col-span-full",children:"No routes found in database."}):Ze.map(s=>{const r=(Array.isArray(a.assigned_routes)?a.assigned_routes:a.assigned_routes&&a.assigned_routes!=="none"?[a.assigned_routes]:[]).includes(s.id);return e.jsx("div",{onClick:()=>js(s.id),className:`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${r?"border-primary bg-primary/10 font-semibold text-primary shadow-sm":"border-border/60 hover:bg-muted/40 text-foreground"}`,children:e.jsxs("div",{className:"flex items-center gap-2 truncate",children:[e.jsx("input",{type:"checkbox",checked:r,readOnly:!0,className:"rounded text-primary focus:ring-primary h-3.5 w-3.5 pointer-events-none"}),e.jsxs("span",{className:"truncate font-medium",children:[s.route_code," (",s.start_location," → ",s.end_location,")"]})]})},s.id)})})]})]}),e.jsxs("div",{className:"p-5 rounded-2xl bg-slate-900/50 border border-cyan-500/30 space-y-4",children:[
  e.jsxs("div",{className:"flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border/50",children:[
    e.jsxs("div",{children:[
      e.jsxs("h4",{className:"text-sm font-bold text-foreground flex items-center gap-2",children:[e.jsx(rs,{className:"w-4 h-4 text-cyan-400"})," Known Routes & Corridor Expertise (Driver Route Passport)"]}),
      e.jsx("p",{className:"text-xs text-muted-foreground mt-0.5",children:"Track manual route qualifications, states, languages, special skills & auto-computed corridor mastery."})
    ]}),
    N&&e.jsx("span",{className:"text-[11px] font-mono px-2.5 py-1 rounded-lg bg-cyan-500/10 text-cyan-300 border border-cyan-500/30",children:corridorStatsLoading?"Syncing trip stats...":((corridorStats?.corridors?.length||0)+" Corridor(s) Tracked")})
  ]}),
  e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-4",children:[
    e.jsxs("div",{className:"space-y-2",children:[
      e.jsx(f,{className:"text-xs font-semibold",children:"Known Corridors (Manual Tags)"}),
      e.jsxs("div",{className:"flex gap-2",children:[
        e.jsx(C,{value:newCorridorInput,onChange:s=>setNewCorridorInput(s.target.value),placeholder:"e.g. Hyderabad -> Hubli",className:"bg-background h-9 text-xs flex-1",onKeyDown:s=>{if(s.key==="Enter"){s.preventDefault();const val=newCorridorInput.trim();if(val){const cur=Array.isArray(a.known_corridors)?a.known_corridors:[];if(!cur.includes(val))v({...a,known_corridors:[...cur,val]});setNewCorridorInput("")}}}}),
        e.jsx(b,{type:"button",size:"sm",variant:"secondary",className:"h-9 px-3 text-xs",onClick:()=>{const val=newCorridorInput.trim();if(val){const cur=Array.isArray(a.known_corridors)?a.known_corridors:[];if(!cur.includes(val))v({...a,known_corridors:[...cur,val]});setNewCorridorInput("")}},children:"Add"})
      ]}),
      Ze.length>0&&e.jsxs("select",{value:"",onChange:s=>{const val=s.target.value;if(!val)return;const cur=Array.isArray(a.known_corridors)?a.known_corridors:[];if(!cur.includes(val))v({...a,known_corridors:[...cur,val]})},className:"w-full h-8 px-2.5 rounded-lg border border-border bg-background text-xs text-muted-foreground",children:[
        e.jsx("option",{value:"",children:"+ Quick-add from Route Master..."}),
        Ze.map(r=>{const lbl=(r.start_location&&r.end_location)?(r.start_location+" -> "+r.end_location):(r.route_name||r.route_code);return e.jsx("option",{value:lbl,children:lbl+" ("+(r.route_code||"Route")+")"},r.id)})
      ]}),
      e.jsx("div",{className:"flex flex-wrap gap-1.5 pt-1",children:(a.known_corridors||[]).map(c=>e.jsxs(w,{variant:"secondary",className:"bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[11px] flex items-center gap-1 py-0.5 px-2",children:[c,e.jsx(Oe,{className:"w-3 h-3 cursor-pointer hover:text-destructive",onClick:()=>v({...a,known_corridors:(a.known_corridors||[]).filter(x=>x!==c)})})]},c))})
    ]}),
    e.jsxs("div",{className:"space-y-2",children:[
      e.jsx(f,{className:"text-xs font-semibold",children:"States Covered"}),
      e.jsxs("div",{className:"flex gap-2",children:[
        e.jsx(C,{value:newStateInput,onChange:s=>setNewStateInput(s.target.value),placeholder:"Add state (e.g. Telangana)",className:"bg-background h-9 text-xs flex-1",onKeyDown:s=>{if(s.key==="Enter"){s.preventDefault();const val=newStateInput.trim();if(val){const cur=Array.isArray(a.known_states)?a.known_states:[];if(!cur.includes(val))v({...a,known_states:[...cur,val]});setNewStateInput("")}}}}),
        e.jsx(b,{type:"button",size:"sm",variant:"secondary",className:"h-9 px-3 text-xs",onClick:()=>{const val=newStateInput.trim();if(val){const cur=Array.isArray(a.known_states)?a.known_states:[];if(!cur.includes(val))v({...a,known_states:[...cur,val]});setNewStateInput("")}},children:"Add"})
      ]}),
      e.jsx("div",{className:"flex flex-wrap gap-1.5",children:["Telangana","Karnataka","Maharashtra","Andhra Pradesh","Tamil Nadu","Gujarat","Delhi NCR","Rajasthan"].map(st=>{const active=(a.known_states||[]).includes(st);return e.jsx("button",{type:"button",onClick:()=>{const cur=Array.isArray(a.known_states)?a.known_states:[];v({...a,known_states:active?cur.filter(x=>x!==st):[...cur,st]})},className:"px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer "+(active?"bg-emerald-500/20 text-emerald-300 border-emerald-500/40":"bg-background text-muted-foreground border-border hover:text-foreground"),children:(active?"✓ ":"+ ")+st},st)})}),
      e.jsx("div",{className:"flex flex-wrap gap-1.5 pt-1",children:(a.known_states||[]).filter(st=>!["Telangana","Karnataka","Maharashtra","Andhra Pradesh","Tamil Nadu","Gujarat","Delhi NCR","Rajasthan"].includes(st)).map(st=>e.jsxs(w,{variant:"secondary",className:"bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] flex items-center gap-1 py-0.5 px-2",children:[st,e.jsx(Oe,{className:"w-3 h-3 cursor-pointer hover:text-destructive",onClick:()=>v({...a,known_states:(a.known_states||[]).filter(x=>x!==st)})})]},st))})
    ]})
  ]}),
  e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-4",children:[
    e.jsxs("div",{className:"space-y-2",children:[
      e.jsx(f,{className:"text-xs font-semibold",children:"Special Terrain & Hub Skills"}),
      e.jsx("div",{className:"flex flex-wrap gap-2",children:["Ghat Driving","E-Commerce Hub Gate-In","Night Linehaul","Long-Haul Interstate"].map(sk=>{const active=(a.special_skills||[]).includes(sk);return e.jsx("button",{type:"button",onClick:()=>{const cur=Array.isArray(a.special_skills)?a.special_skills:[];v({...a,special_skills:active?cur.filter(x=>x!==sk):[...cur,sk]})},className:"px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer "+(active?"bg-amber-500/20 text-amber-300 border-amber-500/40":"bg-background text-muted-foreground border-border hover:text-foreground"),children:(active?"✓ ":"")+sk},sk)})})
    ]}),
    e.jsxs("div",{className:"space-y-2",children:[
      e.jsx(f,{className:"text-xs font-semibold",children:"Languages Spoken (Synced Tags)"}),
      e.jsx("div",{className:"flex flex-wrap gap-1.5",children:["Telugu","Hindi","Kannada","Marathi","Tamil","English"].map(lg=>{const list=(a.languages||"").split(",").map(z=>z.trim()).filter(Boolean);const active=list.some(z=>z.toLowerCase()===lg.toLowerCase());return e.jsx("button",{type:"button",onClick:()=>{const next=active?list.filter(z=>z.toLowerCase()!==lg.toLowerCase()):[...list,lg];v({...a,languages:next.join(", ")})},className:"px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer "+(active?"bg-blue-500/20 text-blue-300 border-blue-500/40":"bg-background text-muted-foreground border-border hover:text-foreground"),children:(active?"✓ ":"+ ")+lg},lg)})})
    ]})
  ]}),
  N&&e.jsxs("div",{className:"space-y-2 pt-2 border-t border-border/40",children:[
    e.jsx("h5",{className:"text-xs font-bold text-foreground uppercase tracking-wider",children:"Driven Corridors & Historical Performance"}),
    corridorStats?.corridors?.length>0?e.jsx("div",{className:"overflow-x-auto rounded-xl border border-border/60 bg-background/60",children:e.jsxs("table",{className:"w-full text-left text-xs",children:[
      e.jsx("thead",{className:"bg-muted/40 text-[10px] uppercase text-muted-foreground border-b border-border/50",children:e.jsxs("tr",{children:[
        e.jsx("th",{className:"py-2 px-3",children:"Route"}),
        e.jsx("th",{className:"py-2 px-3",children:"Familiarity"}),
        e.jsx("th",{className:"py-2 px-3 text-right",children:"Trips"}),
        e.jsx("th",{className:"py-2 px-3 text-right",children:"On-Time %"}),
        e.jsx("th",{className:"py-2 px-3 text-right",children:"Avg Mileage"}),
        e.jsx("th",{className:"py-2 px-3 text-right",children:"Last Driven"})
      ]})}),
      e.jsx("tbody",{className:"divide-y divide-border/40",children:corridorStats.corridors.map((c,i)=>e.jsxs("tr",{className:"hover:bg-muted/20",children:[
        e.jsx("td",{className:"py-2 px-3 font-semibold text-foreground",children:c.route}),
        e.jsx("td",{className:"py-2 px-3",children:e.jsx("span",{className:"px-2 py-0.5 rounded-full text-[10px] font-bold border "+(c.tier==="Corridor Master"?"bg-amber-500/20 text-amber-300 border-amber-500/40":c.tier==="Experienced"?"bg-emerald-500/15 text-emerald-300 border-emerald-500/30":c.tier==="Familiar"?"bg-cyan-500/15 text-cyan-300 border-cyan-500/30":"bg-slate-500/15 text-slate-300 border-slate-500/30"),children:(c.tier==="Corridor Master"?"★ ":"")+c.tier})}),
        e.jsx("td",{className:"py-2 px-3 text-right font-mono font-bold",children:c.trip_count}),
        e.jsx("td",{className:"py-2 px-3 text-right font-mono",children:c.on_time_percentage!==null?(c.on_time_percentage+"%"):"—"}),
        e.jsx("td",{className:"py-2 px-3 text-right font-mono",children:c.avg_kmpl!==null?(c.avg_kmpl+" km/l"):"—"}),
        e.jsx("td",{className:"py-2 px-3 text-right text-muted-foreground font-mono",children:c.last_driven_at?new Date(c.last_driven_at).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"—"})
      ]},c.corridor_key||i))})
    ]})})
    :e.jsx("p",{className:"text-xs text-muted-foreground italic py-2",children:corridorStatsLoading?"Loading driven corridors...":"No completed trips or tagged corridors recorded yet for this driver."})
  ]})
]}),e.jsxs("div",{className:"p-5 rounded-2xl bg-muted/20 border border-border/50 space-y-4",children:[e.jsxs("div",{children:[e.jsxs("h4",{className:"text-sm font-bold text-foreground flex items-center gap-2",children:[e.jsx(ke,{className:"w-4 h-4 text-primary"})," Payroll Cycle & Salary Processing Rules"]}),e.jsx("p",{className:"text-xs text-muted-foreground mt-0.5",children:"Define employee billing cycle start/end dates and salary processing window (e.g., 10 days post-month). Select or type any custom day (1-31)."})]}),e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-3 gap-6",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(f,{className:"text-xs font-semibold",children:"1st Date of Cycle (Start Day)"}),e.jsxs("div",{className:"flex gap-2",children:[e.jsxs(H,{value:String(a.payroll_cycle_start_day||"1"),onValueChange:s=>v({...a,payroll_cycle_start_day:s}),children:[e.jsx(J,{className:"bg-background h-10 rounded-xl text-xs font-medium flex-1",children:e.jsx(V,{placeholder:"Select Start Day"})}),e.jsx(Y,{className:"rounded-xl max-h-56",children:Array.from({length:31},(s,t)=>t+1).map(s=>e.jsxs(o,{value:String(s),children:[s,s===1?"st":s===2?"nd":s===3?"rd":"th"," of Month ",s===1?"(Default)":""]},s))})]}),e.jsx(C,{type:"number",min:"1",max:"31",value:a.payroll_cycle_start_day??"",onChange:s=>{const t=s.target.value;if(t==="")v(r=>({...r,payroll_cycle_start_day:""}));else{const r=parseInt(t,10);v(n=>({...n,payroll_cycle_start_day:isNaN(r)?"":String(r)}))}},onBlur:s=>{const t=parseInt(s.target.value,10),r=isNaN(t)?1:Math.max(1,Math.min(31,t));v(n=>({...n,payroll_cycle_start_day:String(r)}))},placeholder:"Custom",className:"w-20 bg-background h-10 rounded-xl text-xs font-mono text-center",title:"Type custom start day of month (1-31)"})]})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(f,{className:"text-xs font-semibold",children:"Last Date of Cycle (End Day)"}),e.jsxs("div",{className:"flex gap-2",children:[e.jsxs(H,{value:String(a.payroll_cycle_end_day||"30"),onValueChange:s=>v({...a,payroll_cycle_end_day:s}),children:[e.jsx(J,{className:"bg-background h-10 rounded-xl text-xs font-medium flex-1",children:e.jsx(V,{placeholder:"Select End Day"})}),e.jsx(Y,{className:"rounded-xl max-h-56",children:Array.from({length:31},(s,t)=>t+1).map(s=>e.jsxs(o,{value:String(s),children:[s,s===1?"st":s===2?"nd":s===3?"rd":"th"," of Month ",s===30?"(Default End)":""]},s))})]}),e.jsx(C,{type:"number",min:"1",max:"31",value:a.payroll_cycle_end_day??"",onChange:s=>{const t=s.target.value;if(t==="")v(r=>({...r,payroll_cycle_end_day:""}));else{const r=parseInt(t,10);v(n=>({...n,payroll_cycle_end_day:isNaN(r)?"":String(r)}))}},onBlur:s=>{const t=parseInt(s.target.value,10),r=isNaN(t)?30:Math.max(1,Math.min(31,t));v(n=>({...n,payroll_cycle_end_day:String(r)}))},placeholder:"Custom",className:"w-20 bg-background h-10 rounded-xl text-xs font-mono text-center",title:"Type custom end day of month (1-31)"})]})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(f,{className:"text-xs font-semibold",children:"Salary Processing Date (Post-Month)"}),e.jsxs("div",{className:"flex gap-2",children:[e.jsxs(H,{value:String(a.salary_disbursement_day||"10"),onValueChange:s=>v({...a,salary_disbursement_day:s}),children:[e.jsx(J,{className:"bg-background h-10 rounded-xl text-xs font-medium flex-1",children:e.jsx(V,{placeholder:"Select Processing Date"})}),e.jsx(Y,{className:"rounded-xl max-h-56",children:Array.from({length:31},(s,t)=>t+1).map(s=>e.jsxs(o,{value:String(s),children:[s,s===1?"st":s===2?"nd":s===3?"rd":"th"," of Month (",s," Days Post-Cycle)"]},s))})]}),e.jsx(C,{type:"number",min:"1",max:"31",value:a.salary_disbursement_day??"",onChange:s=>{const t=s.target.value;if(t==="")v(r=>({...r,salary_disbursement_day:""}));else{const r=parseInt(t,10);v(n=>({...n,salary_disbursement_day:isNaN(r)?"":String(r)}))}},onBlur:s=>{const t=parseInt(s.target.value,10),r=isNaN(t)?10:Math.max(1,Math.min(31,t));v(n=>({...n,salary_disbursement_day:String(r)}))},placeholder:"Custom",className:"w-20 bg-background h-10 rounded-xl text-xs font-mono text-center",title:"Type custom processing day of month (1-31)"})]})]})]})]}),e.jsxs("div",{className:"pt-6 border-t border-border space-y-4",children:[e.jsx("div",{className:"flex items-center justify-between",children:e.jsxs("div",{children:[e.jsx("h4",{className:"text-base font-bold text-foreground",children:"🛡️ Operational Authorization & Approval Limits"}),e.jsx("p",{className:"text-xs text-muted-foreground mt-0.5",children:"Configure custom authorization limits for expenses, maintenance work orders, and rate amendments."})]})}),e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-3 gap-4 bg-muted/20 border border-border/50 p-4 rounded-2xl",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(f,{className:"text-xs font-semibold text-foreground",children:"Max Expense Approval (₹)"}),e.jsx(C,{type:"number",min:"0",step:"500",value:a.approval_limits?.max_expense_approval??"5000",onChange:s=>v(t=>({...t,approval_limits:{...t.approval_limits,max_expense_approval:s.target.value}})),placeholder:"5000",className:"bg-background h-10 rounded-xl text-xs font-mono"}),e.jsx("p",{className:"text-[10px] text-muted-foreground",children:"Expenses exceeding this limit require supervisor approval."})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(f,{className:"text-xs font-semibold text-foreground",children:"Max Repair / Workshop Limit (₹)"}),e.jsx(C,{type:"number",min:"0",step:"1000",value:a.approval_limits?.max_repair_approval??"10000",onChange:s=>v(t=>({...t,approval_limits:{...t.approval_limits,max_repair_approval:s.target.value}})),placeholder:"10000",className:"bg-background h-10 rounded-xl text-xs font-mono"}),e.jsx("p",{className:"text-[10px] text-muted-foreground",children:"Repairs above this amount require designated supervisor sign-off."})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(f,{className:"text-xs font-semibold text-foreground",children:"Freight Rate Amendments"}),e.jsxs("div",{className:"flex items-center justify-between h-10 px-3 rounded-xl bg-background border border-border",children:[e.jsx("span",{className:"text-xs font-medium text-foreground",children:"Can authorize rate changes"}),e.jsx("input",{type:"checkbox",checked:Boolean(a.approval_limits?.can_approve_rate_changes),onChange:s=>v(t=>({...t,approval_limits:{...t.approval_limits,can_approve_rate_changes:s.target.checked}})),className:"w-4 h-4 rounded text-primary focus:ring-primary accent-primary cursor-pointer"})]}),e.jsx("p",{className:"text-[10px] text-muted-foreground",children:"Unchecked employees cannot modify trip billing rates without approval."})]})]})]}),e.jsxs("div",{className:"pt-6 border-t border-border space-y-4",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("h4",{className:"text-base font-bold text-foreground",children:"Attach Employee Documents"}),e.jsx("p",{className:"text-xs text-muted-foreground mt-0.5",children:"Aadhaar, License, Bank Details, or contract files linked directly to this profile."})]}),e.jsxs(b,{type:"button",variant:"outline",size:"sm",onClick:pe,className:"rounded-xl flex items-center gap-1.5 border-primary/20 bg-primary/5 text-primary hover:bg-primary/10",children:[e.jsx(Ce,{className:"w-4 h-4"})," Add Document"]})]}),A.length>0&&e.jsx("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-4",children:A.map((s,t)=>e.jsxs("div",{className:"relative p-5 rounded-2xl bg-muted/20 border border-border/50 space-y-4 animate-in fade-in-50 zoom-in-95 duration-200",children:[e.jsx("button",{type:"button",onClick:()=>je(t),className:"absolute top-4 right-4 bg-muted/60 hover:bg-destructive/15 text-muted-foreground hover:text-destructive rounded-full p-1 transition-colors",children:e.jsx(Oe,{className:"w-4 h-4"})}),e.jsxs("div",{className:"grid grid-cols-2 gap-3",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsx(f,{className:"text-xs font-semibold text-muted-foreground",children:"Document Type"}),e.jsxs(H,{value:s.document_type,onValueChange:r=>ce(t,"document_type",r),children:[e.jsx(J,{className:"bg-background h-10 rounded-lg text-xs",children:e.jsx(V,{})}),e.jsxs(Y,{className:"rounded-lg",children:[e.jsx(o,{value:"ID Proof",children:"ID Proof (Aadhaar / Passport)"}),e.jsx(o,{value:"License",children:"Driving License"}),e.jsx(o,{value:"Bank Details",children:"Bank Account Details"}),e.jsx(o,{value:"Employment Contract",children:"Employment Contract"}),e.jsx(o,{value:"Medical Certificate",children:"Medical Certificate"}),e.jsx(o,{value:"Insurance",children:"Insurance Policy"}),e.jsx(o,{value:"Certification",children:"Certification / Training"}),e.jsx(o,{value:"Other",children:"Other Document"})]})]})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(f,{className:"text-xs font-semibold text-muted-foreground",children:"Document Number"}),e.jsx(C,{value:s.document_number,onChange:r=>ce(t,"document_number",r.target.value),placeholder:"e.g. DL-12345",className:"bg-background h-10 rounded-lg text-xs"})]})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-3",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsxs(f,{className:"text-xs font-semibold text-muted-foreground",children:["Expiry Date ",e.jsx("span",{className:"text-destructive",children:"*"})]}),e.jsx(C,{type:"date",value:s.expiry_date,onChange:r=>ce(t,"expiry_date",r.target.value),required:!0,className:"bg-background h-10 rounded-lg text-xs"})]}),e.jsxs("div",{className:"space-y-1 flex flex-col justify-end",children:[e.jsx(f,{className:"text-xs font-semibold text-muted-foreground mb-1",children:"Select Files"}),e.jsx(C,{type:"file",multiple:!0,onChange:r=>ge(t,r.target.files),required:s.files.length===0,accept:".pdf,.png,.jpg,.jpeg",className:"bg-background h-10 rounded-lg text-xs px-2 pt-2.5 file:bg-primary/10 file:text-primary file:border-0 file:rounded file:px-2 file:py-0.5 file:mr-2 file:font-semibold cursor-pointer"})]})]}),s.files.length>0&&e.jsxs("div",{className:"bg-background/50 rounded-xl p-2.5 border border-border/30 text-[10px] text-muted-foreground flex flex-wrap gap-1.5 items-center",children:[e.jsx("span",{className:"font-bold uppercase tracking-wider text-[9px] text-primary mr-1",children:"Selected:"}),s.files.map((r,n)=>e.jsx("span",{className:"bg-muted px-2 py-0.5 rounded border border-border/40 truncate max-w-[120px]",children:r.name},n))]})]},s.id))})]}),e.jsxs("div",{className:"flex items-center gap-3 pt-4 border-t border-border",children:[e.jsx(b,{type:"submit",disabled:z,className:"rounded-xl",children:z?"Saving...":N?"Update Employee":"Add Employee"}),N&&e.jsx(b,{type:"button",variant:"outline",className:"rounded-xl",onClick:ts,disabled:z,children:"Cancel Edit"})]})]})})]})}),e.jsxs(De,{value:"directory",className:"space-y-6 mt-0 outline-none",children:[e.jsx(M,{className:"shadow-sm border-border overflow-hidden bg-card",children:e.jsxs(R,{className:"p-4 space-y-3",children:[e.jsxs("div",{className:"flex flex-col md:flex-row gap-4 justify-between items-center",children:[e.jsx("div",{className:"flex-1 w-full max-w-sm",children:e.jsx(C,{placeholder:"Search by name or contact...",value:S,onChange:s=>I(s.target.value),className:"bg-background"})}),e.jsxs("div",{className:"flex gap-4 w-full md:w-auto",children:[e.jsxs(H,{value:L,onValueChange:u,children:[e.jsx(J,{className:"w-[150px] bg-background",children:e.jsx(V,{placeholder:"Role"})}),e.jsxs(Y,{children:[e.jsx(o,{value:"all",children:"All Roles"}),e.jsx(o,{value:"driver",children:"Driver"}),e.jsx(o,{value:"supervisor",children:"Supervisor"}),e.jsx(o,{value:"manager",children:"Manager"})]})]}),e.jsxs(H,{value:c,onValueChange:m,children:[e.jsx(J,{className:"w-[180px] bg-background",children:e.jsx(V,{placeholder:"Employment Type"})}),e.jsxs(Y,{children:[e.jsx(o,{value:"all",children:"All Types"}),e.jsx(o,{value:"Permanent",children:"Permanent"}),e.jsx(o,{value:"Market / Leased",children:"Market / Leased"})]})]})]})]}),e.jsx("div",{className:"flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/40",children:[{id:"active",label:`Active (${statusCounts.active})`,cls:"bg-emerald-600 text-white border-emerald-500"},{id:"terminated",label:`Terminated (${statusCounts.terminated})`,cls:"bg-rose-600 text-white border-rose-500"},{id:"abscond",label:`Abscond / Left (${statusCounts.abscond})`,cls:"bg-amber-600 text-white border-amber-500"},{id:"all",label:`All Employees (${statusCounts.all})`,cls:"bg-primary text-primary-foreground border-primary"}].map(pill=>e.jsx("button",{type:"button",onClick:()=>setStatusFilter(pill.id),className:`px-3 py-1 rounded-full text-xs font-bold border transition cursor-pointer ${statusFilter===pill.id?pill.cls:"bg-background text-muted-foreground border-border/60 hover:text-foreground"}`,children:pill.label},pill.id))})]})}),e.jsxs(M,{className:"shadow-sm border-border overflow-hidden",children:[e.jsxs(xe,{className:"bg-muted/30 pb-4 flex flex-row items-center justify-between",children:[e.jsxs(he,{className:"flex items-center gap-2",children:[e.jsx(ke,{className:"w-5 h-5 text-primary"})," Staff Directory"]}),e.jsxs(b,{size:"sm",className:"rounded-xl shadow-sm",onClick:()=>{ts(),E("add_employee")},children:[e.jsx(Ce,{className:"w-4 h-4 mr-1.5"})," Add New Employee"]})]}),e.jsx(R,{className:"p-0",children:W?e.jsx("div",{className:"py-24 flex justify-center",children:e.jsx(ns,{text:"Loading employee database..."})}):ne?e.jsxs("div",{className:"py-24 text-center",children:[e.jsx(As,{className:"w-12 h-12 text-destructive mx-auto mb-4 opacity-50"}),e.jsx("p",{className:"text-lg font-medium text-destructive",children:ne})]}):e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"hidden md:block overflow-x-auto",children:e.jsxs(Ee,{children:[e.jsx(Fe,{className:"bg-muted/40",children:e.jsxs(B,{className:"border-b border-border/60",children:[e.jsx(j,{className:"w-[60px] pl-4",children:"Photo"}),e.jsx(j,{className:"min-w-[180px]",children:"Employee Profile"}),e.jsx(j,{className:"min-w-[220px]",children:"Assigned Truck & Routes"}),e.jsx(j,{className:"min-w-[160px]",children:"Salary & Cycle"}),e.jsx(j,{className:"whitespace-nowrap",children:"Joining Date"}),e.jsx(j,{children:"Contact Info"}),e.jsx(j,{children:"Status"}),e.jsx(j,{children:"Attendance"}),e.jsx(j,{className:"text-right pr-4",children:"Actions"})]})}),e.jsx(Me,{children:displayedEmployees.length===0?e.jsx(B,{children:e.jsx(x,{colSpan:9,className:"h-48 text-center text-muted-foreground",children:"No employees found."})}):displayedEmployees.map(s=>{const t=Ue(s,l),r=ls(s,l);return e.jsxs(B,{className:"hover:bg-muted/30 transition-colors border-b border-border/40",children:[e.jsx(x,{className:"pl-4 py-3",children:e.jsx("div",{className:"w-10 h-10 rounded-xl overflow-hidden border border-border/60 shadow-sm bg-muted/50 flex items-center justify-center cursor-pointer hover:border-primary transition-colors",onClick:()=>{Je(s),Te(!0)},children:s.photo?e.jsx("img",{src:Ae(s,!0),alt:s.name,className:"w-full h-full object-cover"}):e.jsx(ze,{className:"w-4 h-4 text-muted-foreground/50"})})}),e.jsx(x,{className:"py-3",children:e.jsxs("div",{className:"flex flex-col gap-1",children:[e.jsxs("div",{className:"flex items-center gap-1.5",children:[e.jsxs(w,{variant:"secondary",className:"bg-primary/10 text-primary border-primary/30 font-mono font-black text-[11px] px-1.5 py-0 rounded-md",children:["#",r]}),e.jsx("span",{className:"font-bold text-foreground text-sm tracking-tight",children:s.name}),e.jsx(w,{variant:"outline",className:"bg-blue-500/10 text-blue-400 border-blue-500/20 font-mono font-extrabold text-[10px] px-1.5 py-0 rounded-md",children:t})]}),e.jsxs("div",{className:"flex gap-1.5 flex-wrap items-center",children:[e.jsx(w,{variant:"secondary",className:"font-semibold text-[9px] uppercase tracking-wider px-1.5 py-0 bg-muted/80",children:s.employee_type||"Staff"}),e.jsx(w,{variant:"outline",className:"font-normal text-[9px] uppercase tracking-wider px-1.5 py-0 border-border/60",children:s.employment_type||"Permanent"}),s.education&&e.jsxs(w,{variant:"outline",className:"font-normal text-[9px] text-amber-400 border-amber-500/30 bg-amber-500/5 px-1.5 py-0",children:["🎓 ",s.education]})]})]})}),e.jsx(x,{className:"py-3",children:e.jsxs("div",{className:"flex flex-wrap gap-1.5 items-center max-w-[280px]",children:[s.expand?.assigned_truck&&e.jsxs(w,{variant:"outline",className:"font-semibold text-[10px] text-primary border-primary/30 bg-primary/10 flex items-center gap-1 py-0.5 px-2 rounded-lg",children:[e.jsx(Es,{className:"w-3 h-3"})," ",s.expand.assigned_truck.truck_number]}),(()=>{const n=s.expand?.assigned_routes,h=Array.isArray(n)?n:n?[n]:[];return!s.expand?.assigned_truck&&h.length===0?e.jsx("span",{className:"text-xs text-muted-foreground italic",children:"None"}):h.map((T,q)=>e.jsxs(w,{variant:"outline",className:"font-medium text-[10px] text-emerald-400 border-emerald-500/30 bg-emerald-500/10 flex items-center gap-1 py-0.5 px-2 rounded-lg truncate max-w-[170px]",title:`${T.route_code} (${T.start_location} → ${T.end_location})`,children:[e.jsx(rs,{className:"w-3 h-3 flex-shrink-0 text-emerald-400"}),e.jsx("span",{className:"truncate",children:T.route_code})]},T.id||q))})()]})}),e.jsx(x,{className:"py-3",children:e.jsxs("div",{className:"flex flex-col gap-0.5",children:[e.jsx("span",{className:"font-bold text-foreground text-sm",children:s.salary_amount?`₹${s.salary_amount.toLocaleString("en-IN")}`:"-"}),e.jsxs("span",{className:"text-[10px] text-muted-foreground font-medium flex items-center gap-1",children:[e.jsx("span",{children:"🗓️ Cycle:"})," Day ",s.payroll_cycle_start_day||1,"-",s.payroll_cycle_end_day||30," (Pay on ",s.salary_disbursement_day||10,"th)"]}),(()=>{let al=null;try{if(s.approval_limits)al=typeof s.approval_limits==="string"?JSON.parse(s.approval_limits):s.approval_limits}catch{}if(!al?.km_incentive_enabled)return null;const kms=parseFloat(al.km_incentive_kms)||0,thr=parseFloat(al.km_incentive_threshold)||0,rate=parseFloat(al.km_incentive_rate)||0,inc=Math.round(Math.max(0,kms-thr)*rate);return e.jsx("span",{className:"text-[10px] text-emerald-400 font-semibold",children:`🛣️ KM Incentive: ${kms.toLocaleString("en-IN")} km × ₹${rate} = ₹${inc.toLocaleString("en-IN")}`});})(),(()=>{let l=null;try{if(s.approval_limits)l=typeof s.approval_limits==="string"?JSON.parse(s.approval_limits):s.approval_limits}catch(_){}if(!l)return null;return e.jsx("div",{className:"flex items-center gap-1 mt-1",children:e.jsxs("span",{className:"text-[9px] font-mono text-cyan-400 border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 rounded flex items-center gap-1",children:[e.jsx("span",{children:"🛡️"}),e.jsxs("span",{children:["Exp: ₹",(Number(l.max_expense_approval)||0).toLocaleString("en-IN")]}),e.jsx("span",{className:"text-muted-foreground/40",children:"|"}),e.jsxs("span",{children:["Rep: ₹",(Number(l.max_repair_approval)||0).toLocaleString("en-IN")]})]})})})(),bankDetailsMap[s.id]?e.jsxs("div",{className:"flex items-center gap-1 text-[10px] text-emerald-400 font-mono font-bold cursor-pointer hover:underline pt-0.5",onClick:()=>{setSelectedBankEmp(s),setIsBankModalOpen(!0)},title:`${bankDetailsMap[s.id].bank_name} - ${bankDetailsMap[s.id].account_number} (${bankDetailsMap[s.id].ifsc_code})`,children:[e.jsx("span",{},"🏦"),bankDetailsMap[s.id].bank_name.split(" ")[0]," ••••",String(bankDetailsMap[s.id].account_number).slice(-4)]}):e.jsxs("div",{className:"flex items-center gap-1 text-[10px] text-amber-400/90 font-medium cursor-pointer hover:underline pt-0.5",onClick:()=>{setSelectedBankEmp(s),setIsBankModalOpen(!0)},children:[e.jsx("span",{},"⚠️"),"+ Add Bank"]})]})}),e.jsx(x,{className:"py-3 text-xs text-muted-foreground whitespace-nowrap",children:qe(s.joining_date)||"-"}),e.jsxs(x,{className:"py-3 text-xs",children:[e.jsx("div",{className:"font-medium text-foreground",children:s.contact||"-"}),s.emergency_contact&&e.jsxs("div",{className:"text-[10px] text-muted-foreground",children:["Alt: ",s.emergency_contact]})]}),e.jsx(x,{className:"py-3",children:e.jsx(w,{variant:"outline",className:`capitalize text-[10px] px-2 py-0.5 rounded-md font-semibold ${s.active_status==="terminated"?"bg-rose-500/15 text-rose-400 border-rose-500/30":(s.active_status==="abscond"||s.active_status==="left")?"bg-amber-500/15 text-amber-400 border-amber-500/30":"bg-emerald-500/15 text-emerald-400 border-emerald-500/30"}`,children:s.active_status||"active"})}),e.jsx(x,{className:"py-3",children:e.jsx(b,{size:"sm",variant:"ghost",className:"h-7 text-xs text-primary font-semibold px-2 hover:bg-primary/10 rounded-lg",onClick:()=>p(`/dashboard/attendance?employeeId=${s.id}`),children:"View Logs"})}),e.jsx(x,{className:"py-3 text-right pr-4",children:e.jsxs("div",{className:"flex items-center justify-end gap-1.5",children:[e.jsxs(b,{size:"sm",variant:bankDetailsMap[s.id]?"outline":"secondary",className:`h-8 text-xs font-semibold rounded-lg px-2.5 ${bankDetailsMap[s.id]?"border-emerald-500/40 text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20":"border-amber-500/40 text-amber-400 bg-amber-500/10 hover:bg-amber-500/20"}`,onClick:()=>{setSelectedBankEmp(s),setIsBankModalOpen(!0)},title:bankDetailsMap[s.id]?`${bankDetailsMap[s.id].bank_name} - ${bankDetailsMap[s.id].account_number}`:"Add Bank Account",children:[e.jsx("span",{className:"mr-1"},"🏦"),bankDetailsMap[s.id]?"Bank":"+ Bank"]}),(s.employee_type==="driver"||(s.employee_code&&s.employee_code.startsWith("D"))||(s.role&&s.role.toLowerCase().includes("driver")))&&e.jsxs(b,{size:"sm",variant:"outline",className:"h-8 text-xs font-semibold rounded-lg px-2.5 border-blue-500/40 text-blue-400 bg-blue-500/10 hover:bg-blue-500/20",onClick:()=>{setSelectedAccessEmp(s),setIsAccessModalOpen(!0)},title:"Driver App Access & Credentials",children:[e.jsx("span",{className:"mr-1"},"📱"),"App Access"]}),e.jsxs(b,{size:"sm",variant:U?.id===s.id?"secondary":"outline",className:"h-8 text-xs font-semibold rounded-lg px-2.5",onClick:()=>te(U?.id===s.id?null:s),children:[e.jsx(ds,{className:"w-3.5 h-3.5 mr-1"})," Docs"]}),e.jsxs(b,{size:"sm",variant:"outline",className:"h-8 text-xs font-semibold rounded-lg px-2.5",onClick:()=>g({isOpen:!0,truckId:null,employeeId:s.id,entityName:s.name}),children:[e.jsx(cs,{className:"w-3.5 h-3.5 mr-1"})," Share"]}),e.jsx(b,{size:"icon",variant:"outline",className:"h-8 w-8 rounded-lg hover:border-primary hover:text-primary",onClick:()=>es(s),children:e.jsx(_e,{className:"w-3.5 h-3.5"})}),e.jsx(b,{size:"icon",variant:"outline",className:"h-8 w-8 rounded-lg text-destructive border-destructive/20 hover:bg-destructive/10",onClick:()=>ss(s.id),children:e.jsx(we,{className:"w-3.5 h-3.5"})})]})})]},s.id)})})]})}),e.jsx("div",{className:"block md:hidden divide-y divide-border/40",children:displayedEmployees.length===0?e.jsxs("div",{className:"text-center py-12 text-sm text-muted-foreground p-6",children:[e.jsx(ke,{className:"w-10 h-10 mb-3 opacity-20 mx-auto"}),e.jsx("p",{children:"No employees found."})]}):displayedEmployees.map(s=>e.jsxs("div",{className:"p-4 space-y-3 hover:bg-muted/5 transition-colors",children:[e.jsxs("div",{className:"flex items-center gap-3",children:[e.jsx("div",{className:"w-12 h-12 rounded-xl overflow-hidden border border-border shadow-sm bg-muted/50 flex items-center justify-center shrink-0",onClick:()=>{Je(s),Te(!0)},children:s.photo?e.jsx("img",{src:Ae(s,!0),alt:s.name,className:"w-full h-full object-cover"}):e.jsx(ze,{className:"w-5 h-5 text-muted-foreground/50"})}),e.jsxs("div",{className:"min-w-0 flex-1",children:[e.jsxs("div",{className:"flex items-center gap-1.5 flex-wrap",children:[e.jsxs(w,{variant:"secondary",className:"bg-primary/10 text-primary border-primary/30 font-mono font-black text-[10px] px-1.5 py-0 rounded",children:["#",ls(s,l)]}),e.jsx("p",{className:"font-bold text-sm text-foreground truncate",children:s.name}),e.jsx(w,{variant:"outline",className:"bg-blue-500/10 text-blue-400 border-blue-500/20 font-mono font-extrabold text-[10px] px-1.5 py-0 rounded",children:Ue(s,l)})]}),e.jsxs("div",{className:"flex gap-1.5 flex-wrap items-center mt-1",children:[e.jsx(w,{variant:"secondary",className:"font-normal text-[9px] uppercase tracking-wider px-1 py-0",children:s.employee_type||"Staff"}),e.jsx(w,{variant:"secondary",className:"font-normal text-[9px] uppercase tracking-wider px-1 py-0",children:s.employment_type||"Permanent"}),e.jsx("span",{className:`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${s.active_status==="active"?"bg-success/10 text-success border-success/20":"bg-destructive/10 text-destructive border-destructive/20"}`,children:s.active_status})]})]})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-2 pt-2 border-t border-border/20 text-xs",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-[10px] text-muted-foreground uppercase font-medium",children:"Contact & Joined"}),e.jsx("p",{className:"font-semibold text-foreground mt-0.5",children:s.contact}),e.jsx("p",{className:"text-muted-foreground mt-0.5",children:qe(s.joining_date)||"-"})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-[10px] text-muted-foreground uppercase font-medium",children:"Salary & Assets"}),e.jsx("p",{className:"font-bold text-foreground mt-0.5",children:s.salary_amount?`₹${s.salary_amount.toLocaleString()}`:"-"}),e.jsxs("div",{className:"flex flex-wrap gap-1 mt-1",children:[s.expand?.assigned_truck&&e.jsxs("span",{className:"text-[9px] text-primary font-bold bg-primary/5 px-1 py-0.5 rounded border border-primary/10 flex items-center gap-0.5",children:[e.jsx(Es,{className:"w-2.5 h-2.5"})," ",s.expand.assigned_truck.truck_number]}),(()=>{const t=s.expand?.assigned_routes;return(Array.isArray(t)?t:t?[t]:[]).map((n,h)=>e.jsxs("span",{className:"text-[9px] text-success font-bold bg-success/5 px-1 py-0.5 rounded border border-success/10 flex items-center gap-0.5",children:[e.jsx(rs,{className:"w-2.5 h-2.5"})," ",n.route_code]},n.id||h))})()]})]})]}),e.jsxs("div",{className:"flex justify-between items-center gap-2 pt-2 border-t border-border/20",children:[e.jsxs("div",{className:"flex gap-1.5",children:[e.jsxs(b,{size:"sm",variant:bankDetailsMap[s.id]?"outline":"secondary",className:`h-8 text-xs font-semibold rounded-lg ${bankDetailsMap[s.id]?"border-emerald-500/40 text-emerald-400 bg-emerald-500/10":"border-amber-500/40 text-amber-400 bg-amber-500/10"}`,onClick:()=>{setSelectedBankEmp(s),setIsBankModalOpen(!0)},children:[e.jsx("span",{className:"mr-1"},"🏦"),bankDetailsMap[s.id]?"Bank":"+ Bank"]}),e.jsxs(b,{size:"sm",variant:bankDetailsMap[s.id]?"outline":"secondary",className:`h-8 text-xs font-semibold rounded-lg ${bankDetailsMap[s.id]?"border-emerald-500/40 text-emerald-400 bg-emerald-500/10":"border-amber-500/40 text-amber-400 bg-amber-500/10"}`,onClick:()=>{setSelectedBankEmp(s),setIsBankModalOpen(!0)},children:[e.jsx("span",{className:"mr-1"},"🏦"),bankDetailsMap[s.id]?"Bank":"+ Bank"]}),(s.employee_type==="driver"||(s.employee_code&&s.employee_code.startsWith("D"))||(s.role&&s.role.toLowerCase().includes("driver")))&&e.jsxs(b,{size:"sm",variant:"outline",className:"h-8 text-xs font-semibold rounded-lg px-2 border-blue-500/40 text-blue-400 bg-blue-500/10 hover:bg-blue-500/20",onClick:()=>{setSelectedAccessEmp(s),setIsAccessModalOpen(!0)},children:[e.jsx("span",{className:"mr-1"},"📱"),"App"]}),e.jsxs(b,{size:"sm",variant:U?.id===s.id?"secondary":"outline",className:"h-8 text-xs font-semibold rounded-lg",onClick:()=>te(U?.id===s.id?null:s),children:[e.jsx(ds,{className:"w-3.5 h-3.5 mr-1"})," Docs"]}),e.jsxs(b,{size:"sm",variant:"outline",className:"h-8 text-xs font-semibold rounded-lg",onClick:()=>g({isOpen:!0,truckId:null,employeeId:s.id,entityName:s.name}),children:[e.jsx(cs,{className:"w-3.5 h-3.5 mr-1"})," Share"]})]}),e.jsxs("div",{className:"flex items-center gap-1.5",children:[e.jsx(b,{size:"sm",variant:"outline",className:"h-8 text-xs",onClick:()=>p(`/dashboard/attendance?employeeId=${s.id}`),children:"Attendance"}),e.jsx(b,{size:"icon",variant:"outline",className:"h-8 w-8",onClick:()=>es(s),children:e.jsx(_e,{className:"w-3.5 h-3.5"})}),e.jsx(b,{size:"icon",variant:"outline",className:"h-8 w-8 text-destructive border-destructive/20 hover:bg-destructive/10",onClick:()=>ss(s.id),children:e.jsx(we,{className:"w-3.5 h-3.5"})})]})]})]},s.id))})]})})]}),U&&e.jsx("div",{className:"animate-in slide-in-from-bottom-4",children:e.jsx(Bt,{employee:U})})]}),e.jsxs(De,{value:"staff",className:"space-y-6 mt-0 outline-none",children:[e.jsx(M,{className:"shadow-sm border-border overflow-hidden bg-card",children:e.jsx(R,{className:"p-4",children:e.jsxs("div",{className:"flex flex-col md:flex-row gap-4 justify-between items-center",children:[e.jsx("div",{className:"flex-1 w-full max-w-sm",children:e.jsx(C,{placeholder:"Search office staff by name or contact...",value:de,onChange:s=>ps(s.target.value),className:"bg-background"})}),e.jsx("div",{className:"flex gap-4 w-full md:w-auto",children:e.jsxs(H,{value:Pe,onValueChange:zs,children:[e.jsx(J,{className:"w-[180px] bg-background",children:e.jsx(V,{placeholder:"Staff Role"})}),e.jsxs(Y,{children:[e.jsx(o,{value:"all",children:"All Office & Ops Staff"}),e.jsx(o,{value:"supervisor",children:"Supervisor"}),e.jsx(o,{value:"manager",children:"Manager"}),e.jsx(o,{value:"staff",children:"Office Staff"})]})]})})]})})}),e.jsxs(M,{className:"shadow-sm border-border overflow-hidden",children:[e.jsx(xe,{className:"bg-muted/30 pb-4",children:e.jsxs(he,{className:"flex items-center gap-2",children:[e.jsx(ke,{className:"w-5 h-5 text-primary"})," Staff Directory (Office & Operations)"]})}),e.jsx(R,{className:"p-0",children:W?e.jsx("div",{className:"py-24 flex justify-center",children:e.jsx(ns,{text:"Loading staff records..."})}):e.jsx("div",{className:"overflow-x-auto",children:e.jsxs(Ee,{children:[e.jsx(Fe,{className:"bg-muted/30",children:e.jsxs(B,{children:[e.jsx(j,{className:"w-[80px]",children:"Photo"}),e.jsx(j,{className:"w-[100px]",children:"EMP ID"}),e.jsx(j,{children:"Staff Name & Role"}),e.jsx(j,{children:"Joining Date"}),e.jsx(j,{children:"Contact"}),e.jsx(j,{children:"Status"}),e.jsx(j,{children:"Salary"}),e.jsx(j,{className:"text-right",children:"Actions"})]})}),e.jsx(Me,{children:gs.length===0?e.jsx(B,{children:e.jsx(x,{colSpan:8,className:"h-48 text-center text-muted-foreground",children:"No staff records found."})}):gs.map(s=>{const t=Ue(s,l);return e.jsxs(B,{className:"hover:bg-muted/30",children:[e.jsx(x,{children:e.jsx("div",{className:"w-10 h-10 rounded-xl overflow-hidden border border-border bg-muted/50 flex items-center justify-center cursor-pointer",onClick:()=>{Je(s),Te(!0)},children:s.photo?e.jsx("img",{src:Ae(s,!0),alt:s.name,className:"w-full h-full object-cover"}):e.jsx(ze,{className:"w-4 h-4 text-muted-foreground/50"})})}),e.jsx(x,{children:e.jsx(w,{variant:"outline",className:"bg-purple-500/10 text-purple-600 border-purple-500/20 font-mono font-bold text-xs px-2 py-0.5 rounded-lg",children:t})}),e.jsxs(x,{className:"font-medium",children:[e.jsx("span",{className:"font-semibold block text-foreground",children:s.name}),e.jsx(w,{variant:"secondary",className:"font-normal text-[10px] uppercase tracking-wider mt-1",children:s.employee_type||"Office Staff"})]}),e.jsx(x,{className:"text-xs text-muted-foreground",children:s.joining_date?new Date(s.joining_date).toLocaleDateString("en-IN"):"N/A"}),e.jsxs(x,{className:"text-xs",children:[e.jsx("div",{children:s.contact||"N/A"}),s.emergency_contact&&e.jsxs("div",{className:"text-[10px] text-muted-foreground",children:["Alt: ",s.emergency_contact]})]}),e.jsx(x,{children:e.jsx(w,{variant:s.active_status==="active"?"success":"secondary",className:"capitalize text-[10px]",children:s.active_status||"active"})}),e.jsxs(x,{className:"font-medium text-xs",children:["₹",(s.salary_amount||0).toLocaleString("en-IN")]}),e.jsx(x,{className:"text-right",children:e.jsxs("div",{className:"flex items-center justify-end gap-1.5",children:[e.jsx(b,{size:"icon",variant:"outline",className:"h-8 w-8",onClick:()=>es(s),children:e.jsx(_e,{className:"w-3.5 h-3.5"})}),e.jsx(b,{size:"icon",variant:"outline",className:"h-8 w-8 text-destructive border-destructive/20 hover:bg-destructive/10",onClick:()=>ss(s.id),children:e.jsx(we,{className:"w-3.5 h-3.5"})})]})})]},s.id)})})]})})})]})]}),e.jsxs(De,{value:"attendance",className:"mt-0 outline-none space-y-6",children:[e.jsx(M,{className:"shadow-sm border-border bg-card",children:e.jsx(R,{className:"p-4 flex flex-col md:flex-row gap-4 items-center",children:e.jsxs("div",{className:"flex-1 w-full flex items-center gap-3",children:[e.jsx(f,{className:"whitespace-nowrap font-medium text-muted-foreground",children:"Viewing Attendance For:"}),e.jsxs(H,{value:Ve,onValueChange:Ye,children:[e.jsx(J,{className:"w-full md:max-w-xs bg-background rounded-xl",children:e.jsx(V,{placeholder:"Select an employee"})}),e.jsx(Y,{children:l.map(s=>e.jsxs(o,{value:s.id,children:[s.name," (",s.employee_type,")"]},s.id))})]})]})})}),e.jsx(Ht,{employeeId:Ve})]}),e.jsxs(De,{value:"accidents",className:"mt-0 outline-none space-y-6",children:[e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-3 gap-6",children:[e.jsxs(M,{className:"p-6 border border-border/50 rounded-3xl bg-card",children:[e.jsx("span",{className:"text-[10px] uppercase font-bold text-muted-foreground tracking-wider block",children:"Total Recorded Accidents"}),e.jsx("span",{className:"text-3xl font-bold text-foreground mt-1 block",children:be.length})]}),e.jsxs(M,{className:"p-6 border border-border/50 rounded-3xl bg-card",children:[e.jsx("span",{className:"text-[10px] uppercase font-bold text-muted-foreground tracking-wider block",children:"Total Damage Cost"}),e.jsxs("span",{className:"text-3xl font-bold text-destructive mt-1 block",children:["₹",at.toLocaleString()]})]}),e.jsx(M,{className:"p-6 border border-border/50 rounded-3xl bg-card flex flex-col justify-center",children:e.jsxs(b,{onClick:()=>Se(!0),className:"rounded-xl flex items-center justify-center gap-2 h-12 shadow-sm",children:[e.jsx(Ce,{className:"w-4 h-4"})," Log Accident Report"]})})]}),e.jsxs(M,{className:"shadow-sm border-border overflow-hidden",children:[e.jsx(xe,{className:"bg-muted/30 pb-4",children:e.jsx(he,{children:"Accident & Damage Logs"})}),e.jsx(R,{className:"p-0",children:e.jsx("div",{className:"overflow-x-auto",children:e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"hidden md:block",children:e.jsxs(Ee,{children:[e.jsx(Fe,{className:"bg-muted/30",children:e.jsxs(B,{children:[e.jsx(j,{children:"Date"}),e.jsx(j,{children:"Driver Profile"}),e.jsx(j,{children:"Vehicle Number"}),e.jsx(j,{children:"Description"}),e.jsx(j,{children:"Damage Cost"}),e.jsx(j,{children:"Snapshots"}),e.jsx(j,{className:"text-right pr-6",children:"Actions"})]})}),e.jsx(Me,{children:be.length===0?e.jsx(B,{children:e.jsx(x,{colSpan:7,className:"h-48 text-center text-muted-foreground",children:"No accident reports logged yet."})}):be.map(s=>{const t=s.expand?.employee_id,r=s.expand?.truck_id;return e.jsxs(B,{className:"hover:bg-muted/30",children:[e.jsx(x,{className:"font-semibold text-muted-foreground",children:qe(s.accident_date)||"-"}),e.jsxs(x,{className:"font-medium text-foreground",children:[t?.name||"Unknown Driver",e.jsx("span",{className:"block text-[10px] text-muted-foreground",children:t?.contact})]}),e.jsx(x,{children:e.jsxs("div",{className:"flex flex-col gap-1 items-start",children:[e.jsx(w,{variant:"outline",className:"font-bold font-mono",children:r?.truck_number||"N/A"}),s.fined_to_employee?e.jsx(w,{variant:"outline",className:"text-[9px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 font-semibold",children:"Fined (Advance)"}):e.jsx(w,{variant:"outline",className:"text-[9px] bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30 font-semibold",children:"Company Expense"})]})}),e.jsx(x,{className:"max-w-xs truncate text-muted-foreground text-xs",title:s.description,children:s.description}),e.jsxs(x,{className:"font-bold text-destructive tabular-nums",children:["₹",s.damage_cost?s.damage_cost.toLocaleString():"0"]}),e.jsx(x,{children:e.jsxs("div",{className:"flex gap-1.5 overflow-x-auto max-w-[120px]",children:[s.image_urls&&(Array.isArray(s.image_urls)?s.image_urls:[s.image_urls]).slice(0,3).map((n,h)=>e.jsx("a",{href:_.files.getUrl(s,n),target:"_blank",rel:"noreferrer",className:"w-8 h-8 rounded-lg overflow-hidden border border-border flex-shrink-0 bg-muted flex items-center justify-center shadow-inner hover:scale-105 transition-transform",children:e.jsx("img",{src:_.files.getUrl(s,n,{thumb:"50x50"}),alt:"damage",className:"w-full h-full object-cover"})},h)),(!s.image_urls||s.image_urls.length===0)&&e.jsx("span",{className:"text-[10px] text-muted-foreground",children:"No Photos"})]})}),e.jsx(x,{className:"text-right pr-6",children:e.jsxs("div",{className:"flex items-center justify-end gap-1.5",children:[e.jsx(b,{variant:"outline",size:"icon",className:"h-8 w-8 rounded-lg text-muted-foreground hover:text-primary hover:border-primary/50 bg-background",onClick:()=>Ss(s),title:"Edit accident report",children:e.jsx(_e,{className:"w-4 h-4"})}),e.jsx(b,{variant:"outline",size:"icon",className:"h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive hover:border-destructive/50 bg-background",onClick:()=>ks(s.id),title:"Delete accident report",children:e.jsx(we,{className:"w-4 h-4"})})]})})]},s.id)})})]})}),e.jsx("div",{className:"block md:hidden divide-y divide-border/40",children:be.length===0?e.jsx("div",{className:"text-center py-12 text-sm text-muted-foreground p-6",children:"No accident reports logged yet."}):be.map(s=>{const t=s.expand?.employee_id,r=s.expand?.truck_id;return e.jsxs("div",{className:"p-4 space-y-2 hover:bg-muted/5 transition-colors",children:[e.jsxs("div",{className:"flex justify-between items-start gap-3",children:[e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-sm text-foreground",children:t?.name||"Unknown Driver"}),e.jsx("p",{className:"text-[11px] text-muted-foreground",children:t?.contact})]}),e.jsxs("div",{className:"text-right",children:[e.jsxs("p",{className:"font-extrabold text-sm text-destructive",children:["₹",s.damage_cost?s.damage_cost.toLocaleString():"0"]}),e.jsx("p",{className:"text-xs text-muted-foreground mt-0.5",children:qe(s.accident_date)||"-"})]})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-2 pt-2 border-t border-border/20 text-xs",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-[10px] text-muted-foreground uppercase font-medium",children:"Vehicle / Photos"}),e.jsxs("div",{className:"flex flex-wrap gap-1 items-center mt-1",children:[e.jsx(w,{variant:"outline",className:"font-bold font-mono",children:r?.truck_number||"N/A"}),s.fined_to_employee?e.jsx(w,{variant:"outline",className:"text-[9px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",children:"Fined"}):e.jsx(w,{variant:"outline",className:"text-[9px] bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30",children:"Misc Expense"})]}),e.jsxs("div",{className:"flex gap-1.5 mt-2 overflow-x-auto",children:[s.image_urls&&(Array.isArray(s.image_urls)?s.image_urls:[s.image_urls]).slice(0,3).map((n,h)=>e.jsx("a",{href:_.files.getUrl(s,n),target:"_blank",rel:"noreferrer",className:"w-7 h-7 rounded-lg overflow-hidden border border-border flex-shrink-0 bg-muted flex items-center justify-center shadow-inner hover:scale-105 transition-transform",children:e.jsx("img",{src:_.files.getUrl(s,n,{thumb:"50x50"}),alt:"damage",className:"w-full h-full object-cover"})},h)),(!s.image_urls||s.image_urls.length===0)&&e.jsx("span",{className:"text-[10px] text-muted-foreground",children:"No Photos"})]})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-[10px] text-muted-foreground uppercase font-medium",children:"Accident Details"}),e.jsx("p",{className:"text-xs text-muted-foreground mt-1 leading-normal line-clamp-3",title:s.description,children:s.description})]})]}),e.jsxs("div",{className:"flex items-center justify-end gap-2 pt-2 border-t border-border/20",children:[e.jsxs(b,{variant:"outline",size:"sm",className:"h-8 px-3 rounded-lg text-xs font-semibold",onClick:()=>Ss(s),children:[e.jsx(_e,{className:"w-3.5 h-3.5 mr-1.5"})," Edit"]}),e.jsxs(b,{variant:"outline",size:"sm",className:"h-8 px-3 rounded-lg text-xs font-semibold text-destructive border-destructive/20 hover:bg-destructive/10",onClick:()=>ks(s.id),children:[e.jsx(we,{className:"w-3.5 h-3.5 mr-1.5"})," Delete"]})]})]},s.id)})})]})})})]})]})]})]}),e.jsx(ms,{open:Ks,onOpenChange:s=>{!s&&!z&&(Se(!1),Ie(null))},children:e.jsxs(us,{className:"sm:max-w-[480px] max-h-[90vh] overflow-y-auto rounded-3xl border-border/50 shadow-lg",children:[e.jsx(xs,{children:e.jsx(hs,{className:"text-xl font-heading font-bold",children:Le?"Edit Accident Report":"Log Driver Accident Report"})}),e.jsxs("form",{onSubmit:tt,className:"space-y-4 py-2",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsxs(f,{children:["Select Driver ",e.jsx("span",{className:"text-destructive",children:"*"})]}),e.jsxs(H,{required:!0,value:y.employee_id,onValueChange:s=>me({...y,employee_id:s}),children:[e.jsx(J,{className:"rounded-xl bg-background",children:e.jsx(V,{placeholder:"Select driver"})}),e.jsx(Y,{children:l.filter(s=>s.employee_type==="driver").map(s=>e.jsx(o,{value:s.id,children:s.name},s.id))})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsxs(f,{children:["Select Truck ",e.jsx("span",{className:"text-destructive",children:"*"})]}),e.jsxs(H,{required:!0,value:y.truck_id,onValueChange:s=>me({...y,truck_id:s}),children:[e.jsx(J,{className:"rounded-xl bg-background",children:e.jsx(V,{placeholder:"Select truck"})}),e.jsx(Y,{children:bs.map(s=>e.jsxs(o,{value:s.id,children:[s.truck_number," (",s.truck_name,")"]},s.id))})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsxs(f,{children:["Accident Date ",e.jsx("span",{className:"text-destructive",children:"*"})]}),e.jsx(C,{type:"date",required:!0,className:"rounded-xl",value:y.accident_date,onChange:s=>me({...y,accident_date:s.target.value})})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsxs(f,{children:["Damage Cost (₹) ",e.jsx("span",{className:"text-destructive",children:"*"})]}),e.jsx(C,{type:"number",required:!0,min:"0",className:"rounded-xl",value:y.damage_cost,onChange:s=>me({...y,damage_cost:s.target.value}),placeholder:"e.g. 15000"})]}),e.jsxs("div",{className:"flex items-start space-x-3 p-3.5 bg-amber-500/10 dark:bg-amber-500/15 rounded-2xl border border-amber-500/30 transition-all",children:[e.jsx("input",{type:"checkbox",id:"fined_to_employee",checked:y.fined_to_employee,onChange:s=>me({...y,fined_to_employee:s.target.checked}),className:"w-4 h-4 mt-0.5 rounded text-amber-600 focus:ring-amber-500 cursor-pointer shrink-0"}),e.jsxs("div",{className:"space-y-0.5",children:[e.jsx(f,{htmlFor:"fined_to_employee",className:"text-xs font-bold text-amber-800 dark:text-amber-300 cursor-pointer select-none block",children:"Fined to Employee"}),e.jsx("p",{className:"text-[11px] text-amber-700/80 dark:text-amber-400/80 font-medium leading-tight",children:y.fined_to_employee?'⚠️ Cost will be added to Employee Advance (deducted from salary) and logged under Expenses as "Employee Advance".':'ℹ️ Cost will be logged directly under Expenses as "Miscellaneous" (no employee salary deduction).'})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"Accident / Damage Description"}),e.jsx("textarea",{className:"w-full min-h-[80px] p-3 text-xs bg-background border border-border/50 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary",value:y.description,onChange:s=>me({...y,description:s.target.value}),placeholder:"Briefly describe the accident and damages..."})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(f,{children:"Upload Accident Photos"}),e.jsxs("div",{className:"border border-border/50 bg-muted/10 rounded-2xl p-4 text-center relative cursor-pointer hover:bg-muted/20 transition-all flex flex-col items-center justify-center min-h-[100px]",children:[e.jsxs("div",{className:"py-2",children:[e.jsx(ze,{className:"w-8 h-8 text-muted-foreground mx-auto mb-2"}),e.jsx("span",{className:"text-xs text-muted-foreground",children:"Select multiple images"})]}),e.jsx("input",{type:"file",multiple:!0,accept:"image/*",className:"absolute inset-0 opacity-0 cursor-pointer w-full h-full",onChange:et})]}),vs.length>0&&e.jsx("div",{className:"grid grid-cols-4 gap-2 mt-3",children:vs.map((s,t)=>e.jsxs("div",{className:"relative aspect-square border rounded-lg overflow-hidden bg-background",children:[e.jsx("img",{src:s,alt:"accident preview",className:"w-full h-full object-cover"}),e.jsx("button",{type:"button",className:"absolute top-1 right-1 bg-destructive/90 text-white rounded-full p-0.5",onClick:()=>st(t),children:e.jsx(Oe,{className:"w-3 h-3"})})]},t))})]}),e.jsxs($s,{className:"pt-4",children:[e.jsx(b,{type:"button",variant:"ghost",onClick:()=>{Se(!1),Ie(null)},disabled:z,className:"rounded-xl",children:"Cancel"}),e.jsxs(b,{type:"submit",disabled:z,className:"rounded-xl shadow-sm",children:[z&&e.jsx(ns,{className:"w-4 h-4 mr-2 animate-spin"}),Le?"Update Report":"Log Report"]})]})]})]})}),e.jsx(Ut,{isOpen:Bs,onClose:()=>Te(!1),employee:Us}),e.jsx(BankDetailsModal,{isOpen:isBankModalOpen,onClose:()=>setIsBankModalOpen(!1),employee:selectedBankEmp,initialBank:selectedBankEmp?bankDetailsMap[selectedBankEmp.id]:null,onSaved:rec=>setBankDetailsMap(prev=>({...prev,[rec.employee_id]:rec}))}),e.jsx(DriverAppAccessModal,{isOpen:isAccessModalOpen,onClose:()=>setIsAccessModalOpen(!1),employee:selectedAccessEmp}),G.isOpen&&e.jsx(Os,{isOpen:G.isOpen,onClose:()=>g({isOpen:!1,truckId:null,employeeId:null,entityName:""}),truckId:G.truckId,employeeId:G.employeeId,entityName:G.entityName})]})};export{xa as default};
