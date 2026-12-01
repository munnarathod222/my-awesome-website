import { r as React, u as useNavigate } from "./vendor-react-Bs5V2qFE.js";
import { a9 as apiClient, u as useAuth, t as toast } from "./index-DLxf9dwO.js";
import { g as generatePdf, a as generateExcel, d as downloadBlob } from "./downloadUtils-2aSgxB0V.js";

const { useState, useEffect, useMemo, useCallback, lazy, Suspense } = React;
const EmbeddedEmployeePurchasePortal = lazy(() => import("./EmployeePurchasePortal-v1.js?v=20261201_purchase_v1"));

const CATEGORY_LABELS = {
  STATIONERY: "Stationery",
  FUEL_CARD: "Fuel Card",
  REPAIR: "Vehicle Repair",
  EQUIPMENT: "Equipment",
  OTHER: "Other",
};

const STATUS_BADGES = {
  PENDING_MANAGER: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  PENDING_DIRECTOR: "bg-orange-500/20 text-orange-300 border-orange-500/40",
  PENDING_FINANCE: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  APPROVED: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  PO_ISSUED: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  PAID: "bg-emerald-600/20 text-emerald-300 border-emerald-500/40",
  REJECTED: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  CANCELLED: "bg-slate-700/40 text-slate-400 border-slate-600/40",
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
    err.status = res.status;
    throw err;
  }
  return data;
}

export default function PurchaseApprovalsHub() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [tab, setTab] = useState("pending_my_action");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState({ configured: true, schemaReady: true, role: "" });

  const [queueData, setQueueData] = useState({ summary: {}, requests: [] });
  const [orders, setOrders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [rules, setRules] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [poModal, setPoModal] = useState(null);
  const [poForm, setPoForm] = useState({
    vendor_name: "",
    vendor_gstin: "",
    po_amount_inr: "",
    invoice_number: "",
    paid_amount_inr: "",
    payment_mode: "NEFT",
    payment_reference: "",
    settle_now: true,
    create_expense_entry: true,
  });
  const [vendorForm, setVendorForm] = useState({ name: "", category: "GENERAL", contact_person: "", phone: "", gstin: "", upi_or_bank_note: "" });

  const loadTab = useCallback(async () => {
    setLoading(true);
    try {
      const h = await prFetch("/health");
      setHealth(h);
      if (!h.configured || !h.schemaReady) {
        setLoading(false);
        return;
      }
      if (tab === "pending_my_action" || tab === "all") {
        const statusParam = tab === "pending_my_action" ? "PENDING_MY_ACTION" : "ALL";
        const q = new URLSearchParams({ status: statusParam, category: categoryFilter, search });
        const res = await prFetch(`/queue?${q.toString()}`);
        setQueueData({ summary: res.summary || {}, requests: res.requests || [] });
      } else if (tab === "orders") {
        const [qRes, oRes] = await Promise.all([
          prFetch("/queue?status=ALL"),
          prFetch("/orders"),
        ]);
        setQueueData({ summary: qRes.summary || {}, requests: qRes.requests || [] });
        setOrders(oRes.orders || []);
      } else if (tab === "vendors") {
        const vRes = await prFetch("/vendors");
        setVendors(vRes.vendors || []);
      } else if (tab === "rules") {
        const rRes = await prFetch("/rules");
        setRules(rRes.rules || []);
      } else if (tab === "audit") {
        const aRes = await prFetch("/audit-logs");
        setAuditLogs(aRes.logs || []);
      }
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        setHealth({ configured: true, schemaReady: true, authError: err.message });
      }
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [tab, categoryFilter, search]);

  useEffect(() => { loadTab(); }, [loadTab]);

  const handleDecide = async (pr, decision, remarks = "") => {
    try {
      const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
      await prFetch(`/requests/${pr.id}/decide`, {
        method: "POST",
        body: JSON.stringify({
          decision,
          remarks: remarks || (decision === "APPROVE" ? "Approved" : ""),
          channel: isMobile ? "MOBILE_INBOX" : "WEB",
        }),
      });
      toast.success(`${pr.request_number} ${decision === "APPROVE" ? "approved" : "rejected"}`);
      setRejectModal(null);
      setRejectReason("");
      loadTab();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        setHealth({ configured: true, schemaReady: true, authError: err.message });
      }
      toast.error(err.message);
    }
  };

  const openPoModal = (pr) => {
    setPoModal(pr);
    setPoForm({
      vendor_name: pr.preferred_vendor_name || "Approved Vendor",
      vendor_gstin: "",
      po_amount_inr: String(pr.approved_amount_inr || pr.estimated_total_inr || ""),
      invoice_number: pr.purchase_order?.invoice_number || "",
      paid_amount_inr: String(pr.approved_amount_inr || pr.estimated_total_inr || ""),
      payment_mode: "NEFT",
      payment_reference: "",
      settle_now: true,
      create_expense_entry: true,
    });
  };

  const handlePoSubmit = async (e) => {
    e.preventDefault();
    if (!poModal) return;
    try {
      await prFetch(`/requests/${poModal.id}/po-settle`, {
        method: "POST",
        body: JSON.stringify({
          ...poForm,
          po_amount_inr: Number(poForm.po_amount_inr),
          paid_amount_inr: Number(poForm.paid_amount_inr || poForm.po_amount_inr),
        }),
      });
      toast.success(`PO & Settlement saved for ${poModal.request_number}`);
      setPoModal(null);
      loadTab();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        setHealth({ configured: true, schemaReady: true, authError: err.message });
      }
      toast.error(err.message);
    }
  };

  const handleSaveRule = async (rule) => {
    try {
      await prFetch(`/rules/${rule.category}`, { method: "PUT", body: JSON.stringify(rule) });
      toast.success(`Updated approval threshold rule for ${rule.category}`);
      loadTab();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        setHealth({ configured: true, schemaReady: true, authError: err.message });
      }
      toast.error(err.message);
    }
  };

  const handleAddVendor = async (e) => {
    e.preventDefault();
    try {
      await prFetch("/vendors", { method: "POST", body: JSON.stringify(vendorForm) });
      toast.success("Vendor added");
      setVendorForm({ name: "", category: "GENERAL", contact_person: "", phone: "", gstin: "", upi_or_bank_note: "" });
      loadTab();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        setHealth({ configured: true, schemaReady: true, authError: err.message });
      }
      toast.error(err.message);
    }
  };

  const handleExport = (fmt) => {
    const reqs = queueData.requests || [];
    if (!reqs.length) return toast.error("No requisitions to export");
    const rows = reqs.map(r => ({
      pr_number: r.request_number,
      date: String(r.created_at || "").slice(0, 10),
      category: r.category,
      title: r.title,
      requester: r.requester_name,
      department: r.department,
      truck: r.truck_number || "-",
      amount_inr: Number(r.approved_amount_inr || r.estimated_total_inr || 0),
      stage: r.current_stage,
      status: r.status,
      po_number: r.purchase_order?.po_number || "-",
    }));
    const cols = Object.keys(rows[0]).map(k => ({ header: k.replace(/_/g, " ").toUpperCase(), key: k }));
    const fname = `JBC_Purchase_Approvals_${new Date().toISOString().slice(0, 10)}`;
    if (fmt === "pdf") {
      downloadBlob(generatePdf(rows, fname, { type: "generic", title: "Jai Bhavani Cargo — Purchase Approvals Report", columns: cols }), `${fname}.pdf`);
    } else {
      downloadBlob(generateExcel(rows, fname, "PurchaseApprovals"), `${fname}.xlsx`);
    }
  };

  const summary = queueData.summary || {};
  const canFinanceSettle = ["superuser", "super_admin", "owner", "admin", "accounts", "accountant"].includes(String(currentUser?.role || "").toLowerCase());

  if (health.authError) {
    return (
      <div className="p-6 max-w-4xl mx-auto text-slate-100">
        <div className="p-6 rounded-2xl bg-slate-900 border border-rose-500/40 space-y-3">
          <h1 className="text-xl font-black text-rose-400">Session Verification Needed</h1>
          <p className="text-xs sm:text-sm text-slate-300">{health.authError}</p>
          <button type="button" onClick={() => navigate("/login")} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer">Sign In Again</button>
        </div>
      </div>
    );
  }

  if (!health.configured || !health.schemaReady) {
    return (
      <div className="p-6 max-w-4xl mx-auto text-slate-100">
        <div className="p-6 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-3">
          <h1 className="text-xl font-black text-amber-300">Purchase Approval System — Database Setup Pending</h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Run <code className="text-cyan-300">supabase/migrations/20261202_purchase_approvals.sql</code> in Supabase SQL Editor and ensure <code className="text-cyan-300">SUPABASE_SERVICE_ROLE_KEY</code> is set on Render.
          </p>
          <button type="button" onClick={loadTab} className="px-4 py-2 rounded-xl bg-primary text-slate-950 text-xs font-bold cursor-pointer">Retry Health Check</button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-5 text-slate-100">
      {/* Header */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-white">Purchase Approval Command Center</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">Mobile Ready</span>
          </div>
          <p className="text-xs text-slate-400 mt-1">Review employee requisitions for stationery, fuel cards, repairs & equipment; approve/reject from desktop or phone & settle POs.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setTab("my_requests")} className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer">
            + Submit Request
          </button>
          <button type="button" onClick={() => navigate("/owner-inbox")} className="px-3 py-2 rounded-xl text-xs font-bold bg-amber-500/15 border border-amber-500/30 text-amber-300 cursor-pointer">
            Owner Inbox
          </button>
          <button type="button" onClick={loadTab} className="px-3 py-2 rounded-xl text-xs font-bold bg-primary text-slate-950 cursor-pointer">
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* KPI Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Pending My Action", val: summary.pending_my_action ?? 0, sub: "Ready for your decision", tone: "text-amber-300 border-amber-500/30" },
          { label: "Director Queue", val: summary.pending_director ?? 0, sub: fmtInr(summary.pending_director_amount), tone: "text-orange-300 border-orange-500/30" },
          { label: "Finance PO / Pay", val: summary.pending_finance ?? 0, sub: "Awaiting PO or settlement", tone: "text-sky-300 border-sky-500/30" },
          { label: "Settled Spend", val: fmtInr(summary.settled_total_inr), sub: `${summary.total ?? 0} total PRs`, tone: "text-emerald-300 border-emerald-500/30" },
        ].map(k => (
          <div key={k.label} className={`p-3.5 rounded-2xl bg-slate-900/70 border ${k.tone.split(" ")[1] || "border-slate-800"}`}>
            <div className="text-[11px] text-slate-400 font-semibold">{k.label}</div>
            <div className={`text-xl font-black mt-0.5 ${k.tone.split(" ")[0]}`}>{k.val}</div>
            <div className="text-[11px] text-slate-400">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 pb-1">
        {[
          { id: "pending_my_action", label: `⚡ Pending My Approval (${summary.pending_my_action ?? 0})` },
          { id: "all", label: "📋 All Requisitions" },
          { id: "my_requests", label: "➕ Submit / My Requests" },
          { id: "orders", label: "🧾 Purchase Orders & Finance" },
          { id: "vendors", label: "🏪 Vendors" },
          { id: "rules", label: "⚙️ Policy Thresholds" },
          { id: "audit", label: "🔒 Audit Trail" },
        ].map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border shrink-0 cursor-pointer ${tab === t.id ? "bg-primary text-slate-950 border-primary" : "bg-slate-900/70 text-slate-300 border-slate-800 hover:border-slate-700"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filter Bar for Queues */}
      {(tab === "pending_my_action" || tab === "all") && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl bg-slate-900/60 border border-slate-800 text-xs">
            <input placeholder="Search PR #, title, requester, truck..." value={search} onChange={e => setSearch(e.target.value)} className="flex-1 min-w-[180px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
            <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2">
              <option value="ALL">All Categories</option>
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <button type="button" onClick={() => handleExport("pdf")} className="px-3 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer">PDF</button>
            <button type="button" onClick={() => handleExport("excel")} className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">Excel</button>
          </div>

          <div className="space-y-3">
            {(queueData.requests || []).length === 0 ? (
              <div className="p-10 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
                No purchase requisitions matching this queue.
              </div>
            ) : queueData.requests.map(pr => (
              <div key={pr.id} className="p-4 sm:p-5 rounded-2xl bg-slate-900/75 border border-slate-800 hover:border-slate-700 space-y-3">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-cyan-300">{pr.request_number}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-bold">{CATEGORY_LABELS[pr.category] || pr.category}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${pr.urgency === "EMERGENCY" ? "bg-rose-500/25 text-rose-300" : "bg-slate-800 text-slate-300"}`}>{pr.urgency}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGES[pr.status] || ""}`}>{pr.status}</span>
                    </div>
                    <h3 className="text-base font-bold text-white">{pr.title}</h3>
                    <p className="text-xs text-slate-300">
                      Requested by <strong className="text-white">{pr.requester_name}</strong> ({pr.department}) • {fmtDateIst(pr.created_at)}
                      {pr.truck_number ? ` • Truck: ${pr.truck_number}` : ""}
                      {pr.preferred_vendor_name ? ` • Vendor: ${pr.preferred_vendor_name}` : ""}
                    </p>
                    <p className="text-xs text-slate-400">{pr.justification}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(pr.items || []).map(it => (
                        <span key={it.id} className="px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-300">
                          {it.item_name} ({it.quantity} {it.unit} × {fmtInr(it.estimated_unit_price)})
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Mobile-First Thumb-Friendly Action Block */}
                  <div className="flex flex-col md:items-end justify-between gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-800 shrink-0">
                    <div className="flex items-center justify-between md:block md:text-right">
                      <span className="text-xs text-slate-400 md:hidden">Estimated Amount</span>
                      <div className="text-2xl font-black text-emerald-300">{fmtInr(pr.approved_amount_inr || pr.estimated_total_inr)}</div>
                      {pr.quote_attachment_url && (
                        <a href={pr.quote_attachment_url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-cyan-400 hover:underline block mt-0.5">
                          View Vendor Quote ↗
                        </a>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full md:w-auto">
                      {pr.can_act_now && ["PENDING_MANAGER", "PENDING_DIRECTOR"].includes(pr.status) && (
                        <>
                          <button type="button" onClick={() => handleDecide(pr, "APPROVE")} className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer active:scale-95">
                            ✓ Approve
                          </button>
                          <button type="button" onClick={() => { setRejectModal(pr); setRejectReason(""); }} className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer active:scale-95">
                            ✕ Reject
                          </button>
                        </>
                      )}
                      {canFinanceSettle && ["PENDING_FINANCE", "APPROVED", "PO_ISSUED"].includes(pr.status) && (
                        <button type="button" onClick={() => openPoModal(pr)} className="col-span-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black cursor-pointer">
                          🧾 {pr.status === "PO_ISSUED" ? "Settle Payment" : "Issue PO & Settle"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Submit / My Requests Tab */}
      {tab === "my_requests" && (
        <Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Loading Purchase Request form...</div>}>
          <EmbeddedEmployeePurchasePortal />
        </Suspense>
      )}

      {/* Orders Tab */}
      {tab === "orders" && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px]">
              <tr><th className="p-3">PO #</th><th className="p-3">Vendor</th><th className="p-3">PO Amount</th><th className="p-3">Paid</th><th className="p-3">Invoice / Ref</th><th className="p-3">Status</th><th className="p-3">Issued</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {orders.length === 0 ? <tr><td colSpan={7} className="p-8 text-center text-slate-400">No purchase orders generated yet.</td></tr> : orders.map(o => (
                <tr key={o.id}>
                  <td className="p-3 font-mono font-bold text-cyan-300">{o.po_number}</td>
                  <td className="p-3 font-semibold text-white">{o.vendor_name} {o.vendor_gstin ? <span className="text-slate-400 font-mono">({o.vendor_gstin})</span> : ""}</td>
                  <td className="p-3 font-mono">{fmtInr(o.po_amount_inr)}</td>
                  <td className="p-3 font-mono text-emerald-300">{fmtInr(o.paid_amount_inr)}</td>
                  <td className="p-3">{o.invoice_number || "-"} {o.payment_reference ? `• ${o.payment_mode} (${o.payment_reference})` : ""}</td>
                  <td className="p-3"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 border border-slate-700">{o.status}</span></td>
                  <td className="p-3 text-slate-400">{fmtDateIst(o.issued_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Vendors Tab */}
      {tab === "vendors" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleAddVendor} className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3 text-xs">
            <h3 className="font-bold text-sm text-white">Add Approved Vendor</h3>
            <input required placeholder="Vendor / Workshop Name *" value={vendorForm.name} onChange={e => setVendorForm(p => ({ ...p, name: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
            <select value={vendorForm.category} onChange={e => setVendorForm(p => ({ ...p, category: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2">
              <option value="GENERAL">General</option>
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <input placeholder="Contact Person" value={vendorForm.contact_person} onChange={e => setVendorForm(p => ({ ...p, contact_person: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
            <input placeholder="Phone" value={vendorForm.phone} onChange={e => setVendorForm(p => ({ ...p, phone: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
            <input placeholder="GSTIN (Optional)" value={vendorForm.gstin} onChange={e => setVendorForm(p => ({ ...p, gstin: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-primary text-slate-950 font-bold cursor-pointer">Save Vendor</button>
          </form>
          <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px]"><tr><th className="p-3">Vendor</th><th className="p-3">Category</th><th className="p-3">Contact</th><th className="p-3">GSTIN</th></tr></thead>
              <tbody className="divide-y divide-slate-800/70">
                {vendors.length === 0 ? <tr><td colSpan={4} className="p-8 text-center text-slate-400">No vendors registered yet.</td></tr> : vendors.map(v => (
                  <tr key={v.id}><td className="p-3 font-semibold text-white">{v.name} <span className="text-slate-400 font-mono">({v.vendor_code})</span></td><td className="p-3">{v.category}</td><td className="p-3">{v.contact_person} {v.phone}</td><td className="p-3 font-mono">{v.gstin || "-"}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Rules Tab */}
      {tab === "rules" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {rules.map((r, i) => (
            <div key={r.category} className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm text-white">{r.display_name || r.category}</h3>
                <span className="font-mono text-cyan-300">{r.category}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Director Limit (₹)</label>
                  <input
                    type="number"
                    value={r.director_threshold_inr}
                    onChange={e => setRules(prev => prev.map((x, idx) => idx === i ? { ...x, director_threshold_inr: Number(e.target.value) } : x))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5"
                  />
                </div>
                <div className="space-y-1.5 pt-4">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(r.manager_required)} onChange={e => setRules(prev => prev.map((x, idx) => idx === i ? { ...x, manager_required: e.target.checked } : x))} /> Manager First</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(r.always_require_director)} onChange={e => setRules(prev => prev.map((x, idx) => idx === i ? { ...x, always_require_director: e.target.checked } : x))} /> Always Require Director</label>
                </div>
              </div>
              <button type="button" onClick={() => handleSaveRule(rules[i])} className="px-4 py-1.5 rounded-xl bg-primary text-slate-950 font-bold cursor-pointer">Save Rule</button>
            </div>
          ))}
        </div>
      )}

      {/* Audit Trail Tab */}
      {tab === "audit" && (
        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2 text-xs">
          {auditLogs.length === 0 ? <div className="p-6 text-center text-slate-400">No purchase audit entries yet.</div> : auditLogs.map(l => (
            <div key={l.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between gap-2">
              <div><strong className="text-cyan-300">{l.action}</strong> by <span className="text-white">{l.actor_name}</span> ({l.actor_role}) — {l.reason}</div>
              <div className="font-mono text-slate-500 shrink-0">{fmtDateIst(l.created_at)}</div>
            </div>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-slate-950 border border-slate-700 rounded-2xl p-5 max-w-md w-full space-y-3 text-xs">
            <h3 className="text-base font-black text-rose-400">Reject {rejectModal.request_number}</h3>
            <p className="text-slate-300">{rejectModal.title} ({fmtInr(rejectModal.estimated_total_inr)})</p>
            <textarea rows={3} placeholder="Mandatory rejection reason *" value={rejectReason} onChange={e => setRejectReason(e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejectModal(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold cursor-pointer">Cancel</button>
              <button type="button" onClick={() => handleDecide(rejectModal, "REJECT", rejectReason)} className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer">Confirm Reject</button>
            </div>
          </div>
        </div>
      )}

      {/* Finance PO & Settlement Modal */}
      {poModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handlePoSubmit} className="bg-slate-950 border border-slate-700 rounded-2xl p-5 max-w-lg w-full space-y-3 text-xs">
            <h3 className="text-base font-black text-sky-300">Issue PO & Settle — {poModal.request_number}</h3>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="block text-slate-400 mb-1">Vendor Name *</label><input required value={poForm.vendor_name} onChange={e => setPoForm(p => ({ ...p, vendor_name: e.target.value }))} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" /></div>
              <div><label className="block text-slate-400 mb-1">Vendor GSTIN</label><input value={poForm.vendor_gstin} onChange={e => setPoForm(p => ({ ...p, vendor_gstin: e.target.value }))} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" /></div>
              <div><label className="block text-slate-400 mb-1">PO Amount (₹) *</label><input type="number" step="0.01" required value={poForm.po_amount_inr} onChange={e => setPoForm(p => ({ ...p, po_amount_inr: e.target.value }))} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" /></div>
              <div><label className="block text-slate-400 mb-1">Invoice Number</label><input value={poForm.invoice_number} onChange={e => setPoForm(p => ({ ...p, invoice_number: e.target.value }))} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" /></div>
              <div>
                <label className="block text-slate-400 mb-1">Payment Mode</label>
                <select value={poForm.payment_mode} onChange={e => setPoForm(p => ({ ...p, payment_mode: e.target.value }))} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2">
                  <option value="NEFT">NEFT / RTGS</option>
                  <option value="UPI">UPI</option>
                  <option value="CARD">Corporate Card</option>
                  <option value="CASH">Petty Cash</option>
                </select>
              </div>
              <div><label className="block text-slate-400 mb-1">UTR / Payment Ref</label><input value={poForm.payment_reference} onChange={e => setPoForm(p => ({ ...p, payment_reference: e.target.value }))} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" /></div>
            </div>
            <label className="flex items-center gap-2 text-slate-300"><input type="checkbox" checked={poForm.settle_now} onChange={e => setPoForm(p => ({ ...p, settle_now: e.target.checked }))} /> Mark as Paid immediately</label>
            <label className="flex items-center gap-2 text-slate-300"><input type="checkbox" checked={poForm.create_expense_entry} onChange={e => setPoForm(p => ({ ...p, create_expense_entry: e.target.checked }))} /> Also record Approved Expense entry in PocketBase Expenses/Cashbook</label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPoModal(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold cursor-pointer">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black cursor-pointer">Confirm PO & Settle</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
