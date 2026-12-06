import { r as d } from "./vendor-react-Bs5V2qFE.js";

const h = d.createElement;

const formatPaise = (paise) => {
  const num = (Number(paise) || 0) / 100;
  const abs = Math.abs(num);
  const fmt = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(abs);
  return num < 0 ? "-" + fmt : fmt;
};

function getAuthHeaders() {
  try {
    const raw = localStorage.getItem("pocketbase_auth");
    if (raw) {
      const t = JSON.parse(raw)?.token;
      if (t) return { Authorization: "Bearer " + t };
    }
    const appRaw = localStorage.getItem("app_auth_user");
    if (appRaw) {
      const appObj = JSON.parse(appRaw);
      const t2 = appObj?.token || appObj?.staff_token;
      if (t2) return { Authorization: "Bearer " + t2 };
    }
  } catch (_) {}
  return {};
}

const REF_TYPES = [
  { id: "MANUAL", label: "Manual Voucher" },
  { id: "TRIP_ADVANCE", label: "Trip Advance" },
  { id: "DRIVER_BATA", label: "Driver Bata" },
  { id: "CLIENT_RECEIPT", label: "Client Receipt" },
  { id: "EXPENSE", label: "Expense" }
];

const DENOMS = [500, 200, 100, 50, 20, 10];

function CashbookPage() {
  const [accountId, setAccountId] = d.useState("all");
  const [dateFrom, setDateFrom] = d.useState("");
  const [dateTo, setDateTo] = d.useState("");
  const [entryType, setEntryType] = d.useState("all");
  const [statusFilter, setStatusFilter] = d.useState("POSTED");
  const [search, setSearch] = d.useState("");

  const [loading, setLoading] = d.useState(true);
  const [error, setError] = d.useState("");
  const [notice, setNotice] = d.useState("");
  const [ledger, setLedger] = d.useState({
    accounts: [],
    summary: {
      openingBalancePaise: 0,
      totalCreditsPaise: 0,
      totalDebitsPaise: 0,
      netCashFlowPaise: 0,
      closingBalancePaise: 0
    },
    entries: [],
    reconciliations: []
  });

  // Record Entry / Contra Modal
  const [modalOpen, setModalOpen] = d.useState(false);
  const [mode, setMode] = d.useState("DEBIT"); // 'CREDIT' | 'DEBIT' | 'CONTRA'
  const [submitting, setSubmitting] = d.useState(false);
  const [form, setForm] = d.useState({
    account_id: "office_petty_cash",
    from_account_id: "bank_account",
    to_account_id: "office_petty_cash",
    txn_date: new Date().toISOString().slice(0, 10),
    amount: "",
    category: "Manual",
    description: "",
    notes: "",
    reference_type: "MANUAL",
    reference_id: ""
  });

  // Void Modal
  const [voidTarget, setVoidTarget] = d.useState(null);
  const [voidReason, setVoidReason] = d.useState("");
  const [voiding, setVoiding] = d.useState(false);

  // Daily Reconciliation Panel
  const [reconOpen, setReconOpen] = d.useState(false);
  const [reconAcct, setReconAcct] = d.useState("office_petty_cash");
  const [reconDate, setReconDate] = d.useState(new Date().toISOString().slice(0, 10));
  const [denoms, setDenoms] = d.useState({ 500: 0, 200: 0, 100: 0, 50: 0, 20: 0, 10: 0 });
  const [reconNotes, setReconNotes] = d.useState("");
  const [savingRecon, setSavingRecon] = d.useState(false);

  const showToast = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const fetchLedger = async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({
        account_id: accountId,
        dateFrom,
        dateTo,
        entry_type: entryType,
        status: statusFilter,
        search
      });
      const res = await fetch(`/api/cashbook/ledger?${qs.toString()}`, {
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to load cashbook ledger");
      setLedger({
        accounts: json.accounts || [],
        summary: json.summary || {},
        entries: json.entries || [],
        reconciliations: json.reconciliations || []
      });
    } catch (err) {
      setError(err.message || "Failed to load ledger");
    } finally {
      setLoading(false);
    }
  };

  d.useEffect(() => {
    fetchLedger();
  }, [accountId, dateFrom, dateTo, entryType, statusFilter]);

  const handleSubmitEntry = async (ev) => {
    ev.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const isContra = mode === "CONTRA";
      const url = isContra ? "/api/cashbook/contra" : "/api/cashbook/entries";
      const body = isContra
        ? {
            from_account_id: form.from_account_id,
            to_account_id: form.to_account_id,
            txn_date: form.txn_date,
            amount: Number(form.amount),
            description: form.description,
            notes: form.notes
          }
        : {
            account_id: form.account_id,
            txn_date: form.txn_date,
            entry_type: mode,
            amount: Number(form.amount),
            category: form.category,
            description: form.description,
            notes: form.notes,
            reference_type: form.reference_type,
            reference_id: form.reference_id
          };
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify(body)
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to save entry");
      setModalOpen(false);
      setForm((p) => ({ ...p, amount: "", description: "", notes: "", reference_id: "" }));
      showToast(isContra ? "Contra Transfer posted atomically!" : `${mode} entry posted!`);
      await fetchLedger();
    } catch (err) {
      setError(err.message || "Failed to save entry");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmVoid = async (ev) => {
    ev.preventDefault();
    if (!voidTarget || !voidReason.trim()) return;
    setVoiding(true);
    try {
      const res = await fetch(`/api/cashbook/entries/${encodeURIComponent(voidTarget.id)}/void`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ void_reason: voidReason.trim() })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Void failed");
      setVoidTarget(null);
      setVoidReason("");
      showToast(`Voided ${voidTarget.voucher_no} & updated balances!`);
      await fetchLedger();
    } catch (err) {
      setError(err.message || "Failed to void entry");
    } finally {
      setVoiding(false);
    }
  };

  const physicalCashPaise = d.useMemo(() => {
    let rupees = 0;
    DENOMS.forEach((den) => {
      rupees += (Number(denoms[den] || 0) || 0) * den;
    });
    return Math.round(rupees * 100);
  }, [denoms]);

  const expectedReconAcctPaise = d.useMemo(() => {
    const found = (ledger.accounts || []).find((a) => a.id === reconAcct);
    return found ? Number(found.current_balance_paise || 0) : 0;
  }, [ledger.accounts, reconAcct]);

  const handleSaveRecon = async () => {
    setSavingRecon(true);
    try {
      const res = await fetch("/api/cashbook/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          account_id: reconAcct,
          reconcile_date: reconDate,
          physical_cash_paise: physicalCashPaise,
          denominations_json: denoms,
          notes: reconNotes
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Reconciliation failed");
      showToast("Daily cash reconciliation saved!");
      await fetchLedger();
    } catch (err) {
      setError(err.message || "Reconciliation failed");
    } finally {
      setSavingRecon(false);
    }
  };

  const s = ledger.summary || {};

  return h(
    "div",
    { className: "min-h-screen bg-[#070b14] text-slate-100 p-4 md:p-6 space-y-5" },

    // Header
    h(
      "div",
      { className: "flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-[#0d1424] border border-slate-800/80 rounded-2xl p-5" },
      h("div", null,
        h("h1", { className: "text-xl md:text-2xl font-bold text-white" }, "Cashbook & Multi-Account Ledger"),
        h("p", { className: "text-xs text-slate-400 mt-0.5" }, "Exact integer-paise arithmetic · Atomic Contra Transfers · Audit-logged Voiding · Daily Cash Reconciliation")
      ),
      h("div", { className: "flex flex-wrap gap-2" },
        h("button", {
          type: "button",
          onClick: () => setReconOpen((v) => !v),
          className: "px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 text-xs font-bold cursor-pointer"
        }, reconOpen ? "Hide Cash Closing" : "🧮 Daily Cash Closing"),
        h("button", {
          type: "button",
          onClick: () => { setMode("CONTRA"); setModalOpen(true); },
          className: "px-3.5 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-bold cursor-pointer"
        }, "⇄ Contra Transfer"),
        h("button", {
          type: "button",
          onClick: () => { setMode("DEBIT"); setModalOpen(true); },
          className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/20 cursor-pointer"
        }, "+ Record Entry")
      )
    ),

    // Multi-Account Balance Strip
    h(
      "div",
      { className: "grid grid-cols-2 lg:grid-cols-5 gap-3" },
      h("button", {
        type: "button",
        onClick: () => setAccountId("all"),
        className: `text-left rounded-2xl p-3.5 border transition cursor-pointer ${accountId === "all" ? "bg-blue-600/15 border-blue-500" : "bg-[#0d1424] border-slate-800 hover:border-slate-700"}`
      },
        h("div", { className: "text-[11px] text-slate-400 font-semibold" }, "All Accounts Combined"),
        h("div", { className: "text-lg font-bold text-white mt-1 tabular-nums" },
          formatPaise((ledger.accounts || []).reduce((sum, a) => sum + Number(a.current_balance_paise || 0), 0))
        )
      ),
      (ledger.accounts || []).map((acct) =>
        h("button", {
          key: acct.id,
          type: "button",
          onClick: () => setAccountId(acct.id),
          className: `text-left rounded-2xl p-3.5 border transition cursor-pointer ${accountId === acct.id ? "bg-blue-600/15 border-blue-500" : "bg-[#0d1424] border-slate-800 hover:border-slate-700"}`
        },
          h("div", { className: "text-[11px] text-slate-400 font-semibold truncate" }, acct.name),
          h("div", { className: `text-lg font-bold mt-1 tabular-nums ${Number(acct.current_balance_paise || 0) < 0 ? "text-rose-400" : "text-emerald-400"}` },
            formatPaise(acct.current_balance_paise)
          )
        )
      )
    ),

    // Summary Cards (100% synced with active filters & SQL window math)
    h(
      "div",
      { className: "grid grid-cols-2 md:grid-cols-5 gap-3" },
      [
        { label: "Opening Balance", val: s.openingBalancePaise, cls: "text-slate-200" },
        { label: "Total Credits (+)", val: s.totalCreditsPaise, cls: "text-emerald-400" },
        { label: "Total Debits (-)", val: s.totalDebitsPaise, cls: "text-rose-400" },
        { label: "Net Cash Flow", val: s.netCashFlowPaise, cls: Number(s.netCashFlowPaise || 0) >= 0 ? "text-cyan-400" : "text-rose-400" },
        { label: "Expected Closing", val: s.closingBalancePaise, cls: "text-amber-400" }
      ].map((card) =>
        h("div", { key: card.label, className: "bg-[#0d1424] border border-slate-800/80 rounded-2xl p-4" },
          h("div", { className: "text-[11px] text-slate-400 uppercase tracking-wider" }, card.label),
          h("div", { className: `text-lg md:text-xl font-bold mt-1 tabular-nums ${card.cls}` }, formatPaise(card.val))
        )
      )
    ),

    notice && h("div", { className: "bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 rounded-xl px-4 py-2.5 text-xs font-semibold" }, notice),
    error && h("div", { className: "bg-rose-500/15 border border-rose-500/40 text-rose-300 rounded-xl px-4 py-2.5 text-xs font-semibold" }, error),

    // Daily Cash Reconciliation Panel
    reconOpen &&
      h(
        "div",
        { className: "bg-[#0d1424] border border-amber-500/40 rounded-2xl p-5 space-y-4" },
        h("div", { className: "flex flex-wrap items-center justify-between gap-3" },
          h("div", null,
            h("h3", { className: "text-base font-bold text-white" }, "Daily Cash Reconciliation & Denomination Counter"),
            h("p", { className: "text-xs text-slate-400" }, "Verify physical cash on hand against Opening + Credits - Debits")
          ),
          h("div", { className: "flex gap-2" },
            h("select", { value: reconAcct, onChange: (e) => setReconAcct(e.target.value), className: "bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white" },
              (ledger.accounts || []).map((a) => h("option", { key: a.id, value: a.id }, a.name))
            ),
            h("input", { type: "date", value: reconDate, onChange: (e) => setReconDate(e.target.value), className: "bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white" })
          )
        ),
        h("div", { className: "grid grid-cols-3 md:grid-cols-6 gap-2.5" },
          DENOMS.map((den) =>
            h("div", { key: den, className: "bg-slate-950 border border-slate-800 rounded-xl p-2.5" },
              h("label", { className: "block text-[11px] font-bold text-amber-300 mb-1" }, `₹${den} ×`),
              h("input", {
                type: "number",
                min: 0,
                value: denoms[den] || 0,
                onChange: (e) => setDenoms((p) => ({ ...p, [den]: Math.max(0, parseInt(e.target.value || "0", 10) || 0) })),
                className: "w-full h-8 px-2 rounded-lg bg-[#0d1424] border border-slate-700 text-xs text-white"
              })
            )
          )
        ),
        h("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3 text-xs" },
          h("div", { className: "bg-slate-950 border border-slate-800 rounded-xl p-3" },
            h("div", { className: "text-slate-400" }, "Expected Ledger Balance"),
            h("div", { className: "text-base font-bold text-white mt-0.5 tabular-nums" }, formatPaise(expectedReconAcctPaise))
          ),
          h("div", { className: "bg-slate-950 border border-slate-800 rounded-xl p-3" },
            h("div", { className: "text-slate-400" }, "Physical Cash Counted"),
            h("div", { className: "text-base font-bold text-emerald-400 mt-0.5 tabular-nums" }, formatPaise(physicalCashPaise))
          ),
          h("div", { className: "bg-slate-950 border border-slate-800 rounded-xl p-3" },
            h("div", { className: "text-slate-400" }, "Cash Variance"),
            h("div", { className: `text-base font-bold mt-0.5 tabular-nums ${physicalCashPaise - expectedReconAcctPaise === 0 ? "text-emerald-400" : "text-amber-400"}` },
              formatPaise(physicalCashPaise - expectedReconAcctPaise)
            )
          )
        ),
        h("div", { className: "flex gap-2" },
          h("input", { type: "text", placeholder: "Closing remarks / shift handoff notes...", value: reconNotes, onChange: (e) => setReconNotes(e.target.value), className: "flex-1 h-9 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white" }),
          h("button", { type: "button", disabled: savingRecon, onClick: handleSaveRecon, className: "px-4 h-9 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer" }, savingRecon ? "Saving..." : "Save Daily Closing")
        )
      ),

    // Filters Bar
    h(
      "div",
      { className: "bg-[#0d1424] border border-slate-800/80 rounded-2xl p-3.5 flex flex-wrap items-center gap-2.5 text-xs" },
      h("input", {
        type: "text",
        value: search,
        onChange: (e) => setSearch(e.target.value),
        onKeyDown: (e) => { if (e.key === "Enter") fetchLedger(); },
        placeholder: "Search voucher #, description, reference...",
        className: "flex-1 min-w-[200px] h-9 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white"
      }),
      h("input", { type: "date", value: dateFrom, onChange: (e) => setDateFrom(e.target.value), className: "h-9 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white" }),
      h("input", { type: "date", value: dateTo, onChange: (e) => setDateTo(e.target.value), className: "h-9 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white" }),
      h("select", { value: entryType, onChange: (e) => setEntryType(e.target.value), className: "h-9 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white" },
        h("option", { value: "all" }, "All Types"),
        h("option", { value: "CREDIT" }, "Credits (+)"),
        h("option", { value: "DEBIT" }, "Debits (-)")
      ),
      h("select", { value: statusFilter, onChange: (e) => setStatusFilter(e.target.value), className: "h-9 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white" },
        h("option", { value: "POSTED" }, "Posted Only"),
        h("option", { value: "VOIDED" }, "Voided Audit"),
        h("option", { value: "ALL" }, "All Statuses")
      ),
      h("button", { type: "button", onClick: fetchLedger, className: "h-9 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-slate-700 cursor-pointer" }, loading ? "Loading..." : "Apply")
    ),

    // Ledger Table
    h(
      "div",
      { className: "bg-[#0d1424] border border-slate-800/80 rounded-2xl overflow-x-auto" },
      h("table", { className: "w-full text-left text-xs" },
        h("thead", { className: "bg-[#090e1a] text-slate-400 uppercase border-b border-slate-800" },
          h("tr", null,
            h("th", { className: "px-4 py-3" }, "Voucher #"),
            h("th", { className: "px-4 py-3" }, "Date"),
            h("th", { className: "px-4 py-3" }, "Account"),
            h("th", { className: "px-4 py-3" }, "Description & Reference"),
            h("th", { className: "px-4 py-3" }, "Type"),
            h("th", { className: "px-4 py-3 text-right" }, "Amount"),
            h("th", { className: "px-4 py-3 text-right" }, "Running Balance"),
            h("th", { className: "px-4 py-3 text-center" }, "Action")
          )
        ),
        h("tbody", { className: "divide-y divide-slate-800/70" },
          (ledger.entries || []).map((row) => {
            const isVoid = row.status === "VOIDED";
            const isCredit = row.entry_type === "CREDIT";
            return h("tr", { key: row.id, className: isVoid ? "opacity-55 bg-rose-950/10" : "hover:bg-slate-800/25" },
              h("td", { className: "px-4 py-3 font-mono font-bold text-slate-300 whitespace-nowrap" }, row.voucher_no),
              h("td", { className: "px-4 py-3 whitespace-nowrap text-slate-300" }, row.txn_date),
              h("td", { className: "px-4 py-3 whitespace-nowrap text-slate-200 font-semibold" }, row.account_name),
              h("td", { className: "px-4 py-3" },
                h("div", { className: `font-semibold ${isVoid ? "line-through text-slate-400" : "text-white"}` }, row.description),
                h("div", { className: "text-[11px] text-slate-400 mt-0.5 flex flex-wrap gap-2" },
                  h("span", null, row.category),
                  row.reference_id && h("span", { className: "text-cyan-400 font-mono" }, `${row.reference_type}: #${row.reference_id}`),
                  isVoid && h("span", { className: "text-rose-400 font-semibold" }, `VOIDED (${row.void_reason})`)
                )
              ),
              h("td", { className: "px-4 py-3 whitespace-nowrap" },
                h("span", { className: `px-2 py-0.5 rounded-md text-[10px] font-bold border ${isCredit ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300" : "bg-rose-500/15 border-rose-500/30 text-rose-300"}` },
                  row.contra_group_id ? `${row.entry_type} · CONTRA` : row.entry_type
                )
              ),
              h("td", { className: `px-4 py-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${isCredit ? "text-emerald-400" : "text-rose-400"}` },
                `${isCredit ? "+" : "-"}${formatPaise(row.amount_paise)}`
              ),
              h("td", { className: "px-4 py-3 text-right font-mono font-bold tabular-nums whitespace-nowrap text-white" },
                isVoid ? "—" : formatPaise(row.running_balance_paise)
              ),
              h("td", { className: "px-4 py-3 text-center whitespace-nowrap" },
                isVoid
                  ? h("span", { className: "text-[10px] font-bold text-rose-400 uppercase" }, "Voided")
                  : h("button", {
                      type: "button",
                      onClick: () => { setVoidTarget(row); setVoidReason(""); },
                      className: "px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-[11px] font-semibold cursor-pointer"
                    }, "Void / Reverse")
              )
            );
          }),
          (ledger.entries || []).length === 0 &&
            h("tr", null, h("td", { colSpan: 8, className: "px-4 py-10 text-center text-slate-400" }, "No cashbook entries match your active filters."))
        )
      )
    ),

    // Record Entry / Contra Modal
    modalOpen &&
      h(
        "div",
        { className: "fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" },
        h(
          "form",
          { onSubmit: handleSubmitEntry, className: "bg-[#0d1424] border border-slate-700 rounded-2xl max-w-lg w-full p-5 space-y-3.5 text-xs text-slate-200 shadow-2xl" },
          h("div", { className: "flex items-center justify-between border-b border-slate-800 pb-2.5" },
            h("h3", { className: "text-base font-bold text-white" }, mode === "CONTRA" ? "Atomic Contra Transfer" : "Record Cashbook Entry"),
            h("button", { type: "button", onClick: () => setModalOpen(false), className: "text-slate-400 hover:text-white cursor-pointer" }, "✕")
          ),
          h("div", { className: "grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800" },
            [
              { id: "CREDIT", label: "+ Credit (In)" },
              { id: "DEBIT", label: "- Debit (Out)" },
              { id: "CONTRA", label: "⇄ Contra Transfer" }
            ].map((m) =>
              h("button", {
                key: m.id,
                type: "button",
                onClick: () => setMode(m.id),
                className: `py-1.5 rounded-lg font-bold cursor-pointer ${mode === m.id ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`
              }, m.label)
            )
          ),
          mode === "CONTRA"
            ? h("div", { className: "grid grid-cols-2 gap-3" },
                h("div", null,
                  h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "From Account (Debit)*"),
                  h("select", { value: form.from_account_id, onChange: (e) => setForm({ ...form, from_account_id: e.target.value }), className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white" },
                    (ledger.accounts || []).map((a) => h("option", { key: a.id, value: a.id }, a.name))
                  )
                ),
                h("div", null,
                  h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "To Account (Credit)*"),
                  h("select", { value: form.to_account_id, onChange: (e) => setForm({ ...form, to_account_id: e.target.value }), className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white" },
                    (ledger.accounts || []).map((a) => h("option", { key: a.id, value: a.id }, a.name))
                  )
                )
              )
            : h("div", { className: "grid grid-cols-2 gap-3" },
                h("div", null,
                  h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Account*"),
                  h("select", { value: form.account_id, onChange: (e) => setForm({ ...form, account_id: e.target.value }), className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white" },
                    (ledger.accounts || []).map((a) => h("option", { key: a.id, value: a.id }, a.name))
                  )
                ),
                h("div", null,
                  h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Reference Module"),
                  h("select", { value: form.reference_type, onChange: (e) => setForm({ ...form, reference_type: e.target.value }), className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white" },
                    REF_TYPES.map((r) => h("option", { key: r.id, value: r.id }, r.label))
                  )
                )
              ),
          h("div", { className: "grid grid-cols-2 gap-3" },
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Amount (₹)*"),
              h("input", { type: "number", step: "0.01", min: "0.01", required: true, value: form.amount, onChange: (e) => setForm({ ...form, amount: e.target.value }), className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-white" })
            ),
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Transaction Date*"),
              h("input", { type: "date", required: true, value: form.txn_date, onChange: (e) => setForm({ ...form, txn_date: e.target.value }), className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-white" })
            )
          ),
          mode !== "CONTRA" &&
            h("div", { className: "grid grid-cols-2 gap-3" },
              h("div", null,
                h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Category"),
                h("input", { value: form.category, onChange: (e) => setForm({ ...form, category: e.target.value }), className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-white" })
              ),
              h("div", null,
                h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Reference ID (Duplicate Guard)"),
                h("input", { placeholder: "e.g. TRIP-370", value: form.reference_id, onChange: (e) => setForm({ ...form, reference_id: e.target.value }), className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-white" })
              )
            ),
          h("div", null,
            h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Description*"),
            h("input", { required: true, placeholder: "e.g. Driver advance for TRIP-370 / Office petty cash", value: form.description, onChange: (e) => setForm({ ...form, description: e.target.value }), className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-white" })
          ),
          h("div", { className: "flex justify-end gap-2 pt-2 border-t border-slate-800" },
            h("button", { type: "button", onClick: () => setModalOpen(false), className: "px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold cursor-pointer" }, "Cancel"),
            h("button", { type: "submit", disabled: submitting, className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer disabled:opacity-50" }, submitting ? "Posting..." : "Post Entry")
          )
        )
      ),

    // Reverse / Void Confirmation Modal
    voidTarget &&
      h(
        "div",
        { className: "fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" },
        h(
          "form",
          { onSubmit: handleConfirmVoid, className: "bg-[#0d1424] border border-rose-500/40 rounded-2xl max-w-md w-full p-5 space-y-3 text-xs text-slate-200 shadow-2xl" },
          h("h3", { className: "text-base font-bold text-white" }, `Void / Reverse ${voidTarget.voucher_no}`),
          h("p", { className: "text-slate-400" }, `This will mark "${voidTarget.description}" (${formatPaise(voidTarget.amount_paise)}) as VOIDED and immediately recalculate all running balances.`),
          h("input", {
            required: true,
            placeholder: "Enter mandatory void reason (e.g., Duplicate entry / Wrong account)...",
            value: voidReason,
            onChange: (e) => setVoidReason(e.target.value),
            className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-white"
          }),
          h("div", { className: "flex justify-end gap-2 pt-2" },
            h("button", { type: "button", onClick: () => setVoidTarget(null), className: "px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold cursor-pointer" }, "Cancel"),
            h("button", { type: "submit", disabled: voiding, className: "px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer disabled:opacity-50" }, voiding ? "Voiding..." : "Confirm Void")
          )
        )
      )
  );
}

export { CashbookPage as default };
