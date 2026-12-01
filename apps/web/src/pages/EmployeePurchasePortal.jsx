import { r as React } from "./vendor-react-Bs5V2qFE.js";
import { a9 as apiClient, u as useAuth, t as toast } from "./index-DLxf9dwO.js";
import { g as generatePdf, d as downloadBlob } from "./downloadUtils-2aSgxB0V.js";

const { useState, useEffect, useMemo, useCallback } = React;

const CATEGORY_LABELS = {
  STATIONERY: { label: "Stationery & Supplies", icon: "📎" },
  FUEL_CARD: { label: "Fuel Card / Top-Up", icon: "⛽" },
  REPAIR: { label: "Vehicle Repair & Spares", icon: "🔧" },
  EQUIPMENT: { label: "IT & Equipment", icon: "💻" },
  OTHER: { label: "Other Purchase", icon: "📦" },
};

const STATUS_BADGES = {
  PENDING_MANAGER: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  PENDING_DIRECTOR: "bg-orange-500/15 text-orange-300 border-orange-500/40",
  PENDING_FINANCE: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  APPROVED: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  PO_ISSUED: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  PAID: "bg-emerald-600/20 text-emerald-300 border-emerald-500/40",
  REJECTED: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  CANCELLED: "bg-slate-700/40 text-slate-400 border-slate-600/40",
};

const URGENCY_BADGES = {
  LOW: "bg-slate-800 text-slate-300",
  NORMAL: "bg-sky-500/15 text-sky-300",
  HIGH: "bg-amber-500/20 text-amber-300",
  EMERGENCY: "bg-rose-500/25 text-rose-300 animate-pulse",
};

function fmtInr(n) {
  return `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function fmtDateIst(iso) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  } catch { return String(iso); }
}

async function prFetch(path, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (opts.body && !(opts.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  const res = await apiClient.fetch(`/purchases${path}`, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.code = data.code;
    throw err;
  }
  return data;
}

export default function EmployeePurchasePortal() {
  const { currentUser } = useAuth();
  const [requests, setRequests] = useState([]);
  const [rules, setRules] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const [selectedPr, setSelectedPr] = useState(null);

  const [form, setForm] = useState({
    category: "STATIONERY",
    urgency: "NORMAL",
    title: "",
    department: currentUser?.department || "Operations",
    branch_location: "Hyderabad HQ",
    truck_number: "",
    preferred_vendor_id: "",
    preferred_vendor_name: "",
    needed_by_date: "",
    quote_attachment_url: "",
    justification: "",
  });

  const [items, setItems] = useState([
    { item_name: "", specification: "", quantity: 1, unit: "pcs", estimated_unit_price: "" },
  ]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, ruleRes, vndRes] = await Promise.all([
        prFetch("/me/requests"),
        prFetch("/rules").catch(() => ({ rules: [] })),
        prFetch("/vendors").catch(() => ({ vendors: [] })),
      ]);
      setRequests(reqRes.requests || []);
      setRules(ruleRes.rules || []);
      setVendors(vndRes.vendors || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const grandTotal = useMemo(
    () => items.reduce((s, it) => s + (Number(it.quantity || 0) * Number(it.estimated_unit_price || 0)), 0),
    [items]
  );

  const activeRule = useMemo(
    () => rules.find(r => r.category === form.category) || null,
    [rules, form.category]
  );

  const willNeedDirector = useMemo(() => {
    if (!activeRule) return true;
    return Boolean(activeRule.always_require_director) || form.urgency === "EMERGENCY" || grandTotal > Number(activeRule.director_threshold_inr || 0);
  }, [activeRule, form.urgency, grandTotal]);

  const updateItem = (idx, key, val) => {
    setItems(prev => prev.map((it, i) => (i === idx ? { ...it, [key]: val } : it)));
  };

  const addItemRow = () => {
    setItems(prev => [...prev, { item_name: "", specification: "", quantity: 1, unit: "pcs", estimated_unit_price: "" }]);
  };

  const removeItemRow = (idx) => {
    if (items.length <= 1) return;
    setItems(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payloadItems = items.map(it => ({
        ...it,
        quantity: Number(it.quantity || 1),
        estimated_unit_price: Number(it.estimated_unit_price || 0),
      }));
      await prFetch("/me/requests", {
        method: "POST",
        body: JSON.stringify({ ...form, items: payloadItems }),
      });
      toast.success("Purchase requisition submitted for approval!");
      setForm(p => ({ ...p, title: "", truck_number: "", quote_attachment_url: "", justification: "" }));
      setItems([{ item_name: "", specification: "", quantity: 1, unit: "pcs", estimated_unit_price: "" }]);
      setShowForm(false);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (pr) => {
    try {
      await prFetch(`/me/requests/${pr.id}/cancel`, { method: "POST", body: JSON.stringify({ reason: "Cancelled by employee" }) });
      toast.success(`Cancelled ${pr.request_number}`);
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDownloadSlip = (pr) => {
    const rows = (pr.items || []).map((it, i) => ({
      sno: i + 1,
      item: it.item_name,
      spec: it.specification || "-",
      qty: `${it.quantity} ${it.unit}`,
      unit_price: fmtInr(it.estimated_unit_price),
      line_total: fmtInr(it.estimated_line_total),
    }));
    const cols = [
      { header: "#", key: "sno" },
      { header: "ITEM DESCRIPTION", key: "item" },
      { header: "SPEC", key: "spec" },
      { header: "QTY", key: "qty" },
      { header: "UNIT EST", key: "unit_price" },
      { header: "LINE TOTAL", key: "line_total" },
    ];
    try {
      const blob = generatePdf(rows, pr.request_number, {
        type: "generic",
        title: `Purchase Requisition ${pr.request_number} • ${pr.title} (${pr.status}) • Total ${fmtInr(pr.estimated_total_inr)}`,
        columns: cols,
      });
      downloadBlob(blob, `${pr.request_number}.pdf`);
    } catch (err) { toast.error(err.message); }
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5 text-slate-100">
      {/* Header */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-white">My Purchase Requisitions</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">Self-Service Portal</span>
          </div>
          <p className="text-xs text-slate-400 mt-1">Request stationery, fuel cards, repairs, or equipment and track Manager → Director → Finance approval progress live.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={() => setShowForm(s => !s)} className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-slate-950 cursor-pointer">
            {showForm ? "Hide Form" : "+ New Purchase Request"}
          </button>
          <button type="button" onClick={loadData} className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer">
            Refresh
          </button>
        </div>
      </div>

      {/* Submission Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h2 className="text-sm font-black text-white">New Purchase Requisition Form</h2>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 font-semibold text-slate-300">
                Route: {willNeedDirector ? "Manager → Director/Owner → Finance" : "Manager → Finance"}
              </span>
              <span className="px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 font-black text-emerald-300">
                Est. Total: {fmtInr(grandTotal)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">Category *</label>
              <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 font-bold">
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Urgency</label>
              <select value={form.urgency} onChange={e => setForm(p => ({ ...p, urgency: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2">
                <option value="LOW">Low</option>
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
                <option value="EMERGENCY">Emergency (Escalates to Director)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-slate-400 mb-1">Request Title *</label>
              <input required placeholder="e.g., A4 Paper & Printer Toner / Truck AP29TB1234 Alternator Repair / IOCL Fuel Card Top-up" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Department</label>
              <input value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Truck / Vehicle No (Optional)</label>
              <input placeholder="e.g., TS07UA1234" value={form.truck_number} onChange={e => setForm(p => ({ ...p, truck_number: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Preferred Vendor</label>
              <select
                value={form.preferred_vendor_id}
                onChange={e => {
                  const v = vendors.find(x => x.id === e.target.value);
                  setForm(p => ({ ...p, preferred_vendor_id: e.target.value, preferred_vendor_name: v ? v.name : p.preferred_vendor_name }));
                }}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2"
              >
                <option value="">-- Select or type vendor below --</option>
                {vendors.filter(v => v.is_active !== false).map(v => <option key={v.id} value={v.id}>{v.name} ({v.category})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Vendor / Supplier Name</label>
              <input placeholder="Vendor or Workshop Name" value={form.preferred_vendor_name} onChange={e => setForm(p => ({ ...p, preferred_vendor_name: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-300">Requested Items *</span>
              <button type="button" onClick={addItemRow} className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold cursor-pointer">+ Add Item</button>
            </div>
            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                <input required placeholder="Item description *" value={it.item_name} onChange={e => updateItem(idx, "item_name", e.target.value)} className="col-span-12 sm:col-span-4 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5" />
                <input placeholder="Specs / Part No" value={it.specification} onChange={e => updateItem(idx, "specification", e.target.value)} className="col-span-12 sm:col-span-3 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5" />
                <input type="number" step="0.01" min="0.01" required placeholder="Qty" value={it.quantity} onChange={e => updateItem(idx, "quantity", e.target.value)} className="col-span-4 sm:col-span-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" />
                <input placeholder="Unit" value={it.unit} onChange={e => updateItem(idx, "unit", e.target.value)} className="col-span-4 sm:col-span-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" />
                <input type="number" step="0.01" min="0" required placeholder="Unit ₹ *" value={it.estimated_unit_price} onChange={e => updateItem(idx, "estimated_unit_price", e.target.value)} className="col-span-4 sm:col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" />
                <div className="col-span-12 sm:col-span-1 flex items-center justify-between sm:justify-end gap-2">
                  <span className="font-mono text-emerald-300 font-bold sm:hidden">{fmtInr(Number(it.quantity || 0) * Number(it.estimated_unit_price || 0))}</span>
                  {items.length > 1 && <button type="button" onClick={() => removeItemRow(idx)} className="text-rose-400 font-bold cursor-pointer">✕</button>}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-slate-400 mb-1">Business Justification / Remarks *</label>
              <textarea required rows={2} placeholder="Explain why this purchase is needed..." value={form.justification} onChange={e => setForm(p => ({ ...p, justification: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
            </div>
            <div className="space-y-2">
              <div>
                <label className="block text-slate-400 mb-1">Needed By Date</label>
                <input type="date" value={form.needed_by_date} onChange={e => setForm(p => ({ ...p, needed_by_date: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Vendor Quote Link (Optional)</label>
                <input placeholder="https://..." value={form.quote_attachment_url} onChange={e => setForm(p => ({ ...p, quote_attachment_url: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={submitting} className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer">
              {submitting ? "Submitting..." : `Submit Request (${fmtInr(grandTotal)})`}
            </button>
          </div>
        </form>
      )}

      {/* My Requests List */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-300">My Submitted Requisitions ({requests.length})</h2>
        {loading && requests.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">Loading purchase requisitions...</div>
        ) : requests.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">No purchase requests submitted yet.</div>
        ) : requests.map(pr => (
          <div key={pr.id} className="p-4 sm:p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-cyan-300">{pr.request_number}</span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-800 text-slate-200">{CATEGORY_LABELS[pr.category]?.icon} {CATEGORY_LABELS[pr.category]?.label || pr.category}</span>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${URGENCY_BADGES[pr.urgency] || ""}`}>{pr.urgency}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGES[pr.status] || ""}`}>{pr.status}</span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-white">{pr.title}</h3>
                <p className="text-xs text-slate-400">{fmtDateIst(pr.created_at)}{pr.truck_number ? ` • Truck: ${pr.truck_number}` : ""}{pr.preferred_vendor_name ? ` • Vendor: ${pr.preferred_vendor_name}` : ""}</p>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <div className="text-lg font-black text-emerald-300">{fmtInr(pr.approved_amount_inr || pr.estimated_total_inr)}</div>
                <div className="flex items-center gap-2 sm:justify-end mt-1 text-xs">
                  <button type="button" onClick={() => setSelectedPr(selectedPr?.id === pr.id ? null : pr)} className="text-cyan-400 hover:underline font-bold cursor-pointer">
                    {selectedPr?.id === pr.id ? "Hide Details" : `Details (${(pr.items || []).length} items)`}
                  </button>
                  <button type="button" onClick={() => handleDownloadSlip(pr)} className="text-slate-300 hover:underline font-bold cursor-pointer">PDF</button>
                  {(pr.status === "PENDING_MANAGER" || pr.status === "PENDING_DIRECTOR") && (
                    <button type="button" onClick={() => handleCancel(pr)} className="text-rose-400 hover:underline font-bold cursor-pointer">Cancel</button>
                  )}
                </div>
              </div>
            </div>

            {/* Workflow Stepper */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {(pr.steps || []).map((st, idx) => (
                <div key={st.id} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] border ${
                  st.decision === "APPROVED" ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300" :
                  st.decision === "REJECTED" ? "bg-rose-500/15 border-rose-500/30 text-rose-300" :
                  pr.current_stage === st.stage ? "bg-amber-500/15 border-amber-500/40 text-amber-300 font-bold" :
                  "bg-slate-950 border-slate-800 text-slate-500"
                }`}>
                  <span>{idx + 1}. {st.stage}</span>
                  <span>({st.decision})</span>
                  {st.actor_name && <span>• {st.actor_name}</span>}
                </div>
              ))}
            </div>

            {pr.rejection_reason && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                <strong>Note:</strong> {pr.rejection_reason}
              </div>
            )}

            {pr.purchase_order && (
              <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-200 flex flex-wrap gap-3">
                <span><strong>PO:</strong> {pr.purchase_order.po_number}</span>
                <span><strong>Vendor:</strong> {pr.purchase_order.vendor_name}</span>
                <span><strong>Status:</strong> {pr.purchase_order.status}</span>
                {pr.purchase_order.payment_reference && <span><strong>Ref:</strong> {pr.purchase_order.payment_reference}</span>}
              </div>
            )}

            {selectedPr?.id === pr.id && (
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-2 text-xs">
                <p className="text-slate-300"><strong>Justification:</strong> {pr.justification}</p>
                <table className="w-full text-left">
                  <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-800">
                    <tr><th className="py-1.5">Item</th><th className="py-1.5">Qty</th><th className="py-1.5">Unit Est</th><th className="py-1.5 text-right">Line Total</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {(pr.items || []).map(it => (
                      <tr key={it.id}>
                        <td className="py-1.5 font-semibold text-white">{it.item_name} {it.specification ? <span className="text-slate-400 font-normal">({it.specification})</span> : ""}</td>
                        <td className="py-1.5 font-mono">{it.quantity} {it.unit}</td>
                        <td className="py-1.5 font-mono">{fmtInr(it.estimated_unit_price)}</td>
                        <td className="py-1.5 font-mono text-right">{fmtInr(it.estimated_line_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
