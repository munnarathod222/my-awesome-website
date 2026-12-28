// apps/web/src/pages/CompanyAssetsPage.jsx
import { r as React } from "./vendor-react-Bs5V2qFE.js";
import { a9 as apiClient, u as useAuth, t as toast, p as pbClient } from "./index-F7L3R9.js";
import { g as generatePdf } from "./downloadUtils-2aSgxB0V.js";
var { useState, useEffect, useMemo, useCallback } = React;
var CATEGORIES = [
  { id: "laptop", label: "Laptop / Computer" },
  { id: "phone", label: "Mobile Phone / Tablet" },
  { id: "sim_card", label: "Company SIM Card" },
  { id: "uniform", label: "Uniform & Safety Gear" },
  { id: "keys", label: "Vehicle / Cabin / Warehouse Keys" },
  { id: "fastag_device", label: "FASTag Device / Card" },
  { id: "equipment", label: "Equipment / Tools / Stepney" },
  { id: "id_card", label: "ID Card / Access Badge" },
  { id: "other", label: "Other Asset" }
];
var CAT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));
var STATUS_BADGE = {
  assigned: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  available: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  under_repair: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  lost: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  retired: "bg-slate-700/40 text-slate-400 border-slate-600/40"
};
function fmtInr(n) {
  return `\u20B9${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}
function fmtDate(iso) {
  if (!iso) return "\u2014";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric"
    }).format(new Date(iso));
  } catch {
    return String(iso).slice(0, 10);
  }
}
async function assetFetch(path, opts = {}) {
  const headers = { ...opts.headers || {} };
  if (opts.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  const res = await apiClient.fetch(`/assets${path}`, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    const err = new Error(data.error || data.message || `HTTP ${res.status}`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}
function CompanyAssetsPage() {
  const { currentUser } = useAuth();
  const [tab, setTab] = useState("register");
  const [assets, setAssets] = useState([]);
  const [history, setHistory] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [summary, setSummary] = useState({ total: 0, assigned: 0, available: 0, damagedOrLost: 0, assignedValue: 0, totalValue: 0 });
  const [health, setHealth] = useState({ configured: true, schemaReady: true });
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [savingAdd, setSavingAdd] = useState(false);
  const [addForm, setAddForm] = useState({
    category: "laptop",
    name: "",
    brand_model: "",
    serial_or_imei: "",
    sim_number: "",
    tag_or_key_ref: "",
    replacement_value: "",
    purchase_cost: "",
    purchase_date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    condition: "new",
    assigned_pb_employee_id: "",
    expected_return_date: "",
    notes: ""
  });
  const [assignModal, setAssignModal] = useState(null);
  const [assignForm, setAssignForm] = useState({
    employee_id: "",
    asset_value: "",
    condition: "good",
    expected_return_date: "",
    remarks: ""
  });
  const [savingAssign, setSavingAssign] = useState(false);
  const [returnModal, setReturnModal] = useState(null);
  const [returnForm, setReturnForm] = useState({
    condition: "good",
    recovery_amount: 0,
    send_for_repair: false,
    mark_lost: false,
    remarks: ""
  });
  const [savingReturn, setSavingReturn] = useState(false);
  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [hRes, emps] = await Promise.all([
        assetFetch("/health").catch((e) => ({ configured: true, schemaReady: false, message: e.message })),
        pbClient.collection("employees").getFullList({ sort: "name", $autoCancel: false }).catch(() => [])
      ]);
      setHealth(hRes);
      setEmployees(Array.isArray(emps) ? emps : []);
      if (hRes?.schemaReady) {
        const [aRes, histRes] = await Promise.all([
          assetFetch(`?category=${encodeURIComponent(categoryFilter)}&status=${encodeURIComponent(statusFilter)}&search=${encodeURIComponent(search)}`),
          assetFetch("/history").catch(() => ({ history: [] }))
        ]);
        setAssets(aRes.assets || []);
        setSummary(aRes.summary || {});
        setHistory(histRes.history || []);
      }
    } catch (err) {
      toast.error(err.message || "Failed to load asset register");
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, statusFilter, search]);
  useEffect(() => {
    loadAll();
  }, [loadAll]);
  const activeEmployees = useMemo(
    () => employees.filter(
      (e) => !["relieved", "terminated", "inactive", "exited"].includes(String(e.active_status || "active").toLowerCase())
    ),
    [employees]
  );
  const assignedByEmployee = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    for (const a of assets) {
      if (a.status !== "assigned" || !a.assigned_pb_employee_id) continue;
      if (!map.has(a.assigned_pb_employee_id)) {
        map.set(a.assigned_pb_employee_id, {
          pbEmployeeId: a.assigned_pb_employee_id,
          name: a.assigned_employee_name || "Employee",
          department: a.assigned_department || "",
          items: [],
          totalValue: 0
        });
      }
      const g = map.get(a.assigned_pb_employee_id);
      g.items.push(a);
      g.totalValue += Number(a.replacement_value || a.purchase_cost || 0);
    }
    return Array.from(map.values());
  }, [assets]);
  const handleCreateAsset = async (e) => {
    e.preventDefault();
    const val = Number(addForm.replacement_value || 0);
    if (!addForm.name.trim()) return toast.error("Asset name is required.");
    if (!Number.isFinite(val) || val <= 0) {
      return toast.error("Asset value (\u20B9) is required and must be greater than 0 so unreturned value can be recovered if needed.");
    }
    setSavingAdd(true);
    try {
      await assetFetch("/", {
        method: "POST",
        body: JSON.stringify({
          ...addForm,
          replacement_value: val,
          purchase_cost: Number(addForm.purchase_cost || val) || val
        })
      });
      toast.success("Company asset saved successfully!");
      setShowAdd(false);
      setAddForm({
        category: "laptop",
        name: "",
        brand_model: "",
        serial_or_imei: "",
        sim_number: "",
        tag_or_key_ref: "",
        replacement_value: "",
        purchase_cost: "",
        purchase_date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
        condition: "new",
        assigned_pb_employee_id: "",
        expected_return_date: "",
        notes: ""
      });
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingAdd(false);
    }
  };
  const openAssign = (asset) => {
    setAssignModal(asset);
    setAssignForm({
      employee_id: asset.assigned_pb_employee_id || "",
      asset_value: String(asset.replacement_value || asset.purchase_cost || ""),
      condition: asset.condition || "good",
      expected_return_date: asset.expected_return_date ? String(asset.expected_return_date).slice(0, 10) : "",
      remarks: ""
    });
  };
  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignForm.employee_id) return toast.error("Select an employee.");
    const val = Number(assignForm.asset_value || 0);
    if (!Number.isFinite(val) || val <= 0) {
      return toast.error("Asset value (\u20B9) must be present (> 0) while giving/issuing an asset.");
    }
    setSavingAssign(true);
    try {
      await assetFetch(`/${assignModal.id}/assign`, {
        method: "POST",
        body: JSON.stringify({ ...assignForm, asset_value: val })
      });
      toast.success(`Asset ${assignModal.asset_code} issued cleanly!`);
      setAssignModal(null);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingAssign(false);
    }
  };
  const openReturn = (asset) => {
    setReturnModal(asset);
    setReturnForm({
      condition: "good",
      recovery_amount: 0,
      send_for_repair: false,
      mark_lost: false,
      remarks: ""
    });
  };
  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    setSavingReturn(true);
    try {
      await assetFetch(`/${returnModal.id}/return`, {
        method: "POST",
        body: JSON.stringify(returnForm)
      });
      toast.success(`Asset ${returnModal.asset_code} return processed.`);
      setReturnModal(null);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingReturn(false);
    }
  };
  const downloadCustodySlip = (asset) => {
    try {
      generatePdf({
        title: `Company Asset Custody Receipt \u2014 ${asset.asset_code}`,
        subtitle: `Issued By: ${currentUser?.name || "HR & Operations"} | Jai Bhavani Cargo`,
        columns: ["Field", "Details"],
        rows: [
          ["Asset Code", asset.asset_code],
          ["Category", CAT_MAP[asset.category] || asset.category],
          ["Asset Name / Model", `${asset.name}${asset.brand_model ? ` (${asset.brand_model})` : ""}`],
          ["Serial / IMEI / SIM / Tag Ref", asset.serial_or_imei || asset.sim_number || asset.tag_or_key_ref || "N/A"],
          ["Asset Recovery Value", fmtInr(asset.replacement_value || asset.purchase_cost)],
          ["Issued To Employee", asset.assigned_employee_name || "Available in Stock"],
          ["Issue Date", fmtDate(asset.assigned_at)],
          ["Condition At Issue", String(asset.condition || "good").toUpperCase()],
          ["Policy Note", "Unreturned or damaged company assets at exit are recoverable from Final Payroll F&F."]
        ],
        filename: `Asset_Custody_${asset.asset_code}.pdf`
      });
    } catch (err) {
      toast.error("Failed to generate PDF receipt");
    }
  };
  return /* @__PURE__ */ React.createElement("div", { className: "p-4 md:p-6 space-y-5 text-slate-100 max-w-7xl mx-auto" }, /* @__PURE__ */ React.createElement("div", { className: "flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-slate-900/70 border border-slate-800 rounded-2xl p-5" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", { className: "text-xl md:text-2xl font-bold text-white tracking-tight" }, "Company Asset Register"), /* @__PURE__ */ React.createElement("p", { className: "text-xs md:text-sm text-slate-400 mt-1" }, "Track laptops, phones, SIM cards, uniforms, keys, FASTag devices & equipment with mandatory recovery value for exit payroll deduction.")), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: loadAll,
      className: "px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
    },
    "Refresh"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => setShowAdd(true),
      className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg"
    },
    "+ Add / Issue Asset"
  ))), !health?.schemaReady && /* @__PURE__ */ React.createElement("div", { className: "bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-xs text-amber-200" }, /* @__PURE__ */ React.createElement("strong", null, "Database Migration Pending:"), " Run ", /* @__PURE__ */ React.createElement("code", { className: "px-1.5 py-0.5 bg-slate-900 rounded" }, "supabase/migrations/20261203_hr_assets_compliance_exit.sql"), " in Supabase SQL Editor to activate persistent Asset Register storage."), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 md:grid-cols-5 gap-3" }, /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-xl p-3.5" }, /* @__PURE__ */ React.createElement("div", { className: "text-[11px] text-slate-400 uppercase font-semibold" }, "Total Assets"), /* @__PURE__ */ React.createElement("div", { className: "text-2xl font-black text-white mt-1" }, summary.total || 0)), /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-xl p-3.5" }, /* @__PURE__ */ React.createElement("div", { className: "text-[11px] text-slate-400 uppercase font-semibold" }, "Issued to Staff"), /* @__PURE__ */ React.createElement("div", { className: "text-2xl font-black text-sky-400 mt-1" }, summary.assigned || 0)), /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-xl p-3.5" }, /* @__PURE__ */ React.createElement("div", { className: "text-[11px] text-slate-400 uppercase font-semibold" }, "In Stock"), /* @__PURE__ */ React.createElement("div", { className: "text-2xl font-black text-emerald-400 mt-1" }, summary.available || 0)), /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-xl p-3.5" }, /* @__PURE__ */ React.createElement("div", { className: "text-[11px] text-slate-400 uppercase font-semibold" }, "Issued Liability Value"), /* @__PURE__ */ React.createElement("div", { className: "text-2xl font-black text-amber-300 mt-1" }, fmtInr(summary.assignedValue))), /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-xl p-3.5" }, /* @__PURE__ */ React.createElement("div", { className: "text-[11px] text-slate-400 uppercase font-semibold" }, "Lost / Damaged"), /* @__PURE__ */ React.createElement("div", { className: "text-2xl font-black text-rose-400 mt-1" }, summary.damagedOrLost || 0))), /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap items-center justify-between gap-3" }, /* @__PURE__ */ React.createElement("div", { className: "flex gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800" }, [
    { id: "register", label: "All Assets" },
    { id: "by_employee", label: `Held by Staff (${assignedByEmployee.length})` },
    { id: "history", label: "Custody History" }
  ].map((t) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: t.id,
      onClick: () => setTab(t.id),
      className: `px-3 py-1.5 rounded-lg text-xs font-bold transition ${tab === t.id ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`
    },
    t.label
  ))), tab === "register" && /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap items-center gap-2" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: search,
      onChange: (e) => setSearch(e.target.value),
      placeholder: "Search code, IMEI, SIM, employee...",
      className: "bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white w-56"
    }
  ), /* @__PURE__ */ React.createElement(
    "select",
    {
      value: categoryFilter,
      onChange: (e) => setCategoryFilter(e.target.value),
      className: "bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-200"
    },
    /* @__PURE__ */ React.createElement("option", { value: "all" }, "All Categories"),
    CATEGORIES.map((c) => /* @__PURE__ */ React.createElement("option", { key: c.id, value: c.id }, c.label))
  ), /* @__PURE__ */ React.createElement(
    "select",
    {
      value: statusFilter,
      onChange: (e) => setStatusFilter(e.target.value),
      className: "bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-200"
    },
    /* @__PURE__ */ React.createElement("option", { value: "all" }, "All Status"),
    /* @__PURE__ */ React.createElement("option", { value: "assigned" }, "Assigned"),
    /* @__PURE__ */ React.createElement("option", { value: "available" }, "Available Stock"),
    /* @__PURE__ */ React.createElement("option", { value: "under_repair" }, "Under Repair"),
    /* @__PURE__ */ React.createElement("option", { value: "lost" }, "Lost")
  ))), loading ? /* @__PURE__ */ React.createElement("div", { className: "p-10 text-center text-sm text-slate-400" }, "Loading company assets...") : tab === "register" ? /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-2xl overflow-x-auto" }, /* @__PURE__ */ React.createElement("table", { className: "w-full text-left text-xs" }, /* @__PURE__ */ React.createElement("thead", { className: "bg-slate-950/60 text-slate-400 uppercase text-[10px]" }, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Code & Asset"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Category"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Serial / SIM / Key Ref"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Value (\u20B9)"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Custody / Assigned To"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Status"), /* @__PURE__ */ React.createElement("th", { className: "p-3 text-right" }, "Actions"))), /* @__PURE__ */ React.createElement("tbody", { className: "divide-y divide-slate-800/80" }, assets.length === 0 ? /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: 7, className: "p-8 text-center text-slate-500" }, "No company assets registered yet. Click ", /* @__PURE__ */ React.createElement("strong", null, "+ Add / Issue Asset"), " to add laptops, phones, SIMs, uniforms, keys, or FASTag devices.")) : assets.map((a) => /* @__PURE__ */ React.createElement("tr", { key: a.id, className: "hover:bg-slate-800/30" }, /* @__PURE__ */ React.createElement("td", { className: "p-3" }, /* @__PURE__ */ React.createElement("div", { className: "font-bold text-white" }, a.name), /* @__PURE__ */ React.createElement("div", { className: "text-[11px] text-slate-400" }, a.asset_code, a.brand_model ? ` \u2022 ${a.brand_model}` : "")), /* @__PURE__ */ React.createElement("td", { className: "p-3 text-slate-300" }, CAT_MAP[a.category] || a.category), /* @__PURE__ */ React.createElement("td", { className: "p-3 font-mono text-[11px] text-slate-300" }, a.serial_or_imei || a.sim_number || a.tag_or_key_ref || "\u2014"), /* @__PURE__ */ React.createElement("td", { className: "p-3 font-bold text-amber-300" }, fmtInr(a.replacement_value || a.purchase_cost)), /* @__PURE__ */ React.createElement("td", { className: "p-3" }, a.assigned_employee_name ? /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "font-semibold text-white" }, a.assigned_employee_name), /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-slate-400" }, "Issued ", fmtDate(a.assigned_at))) : /* @__PURE__ */ React.createElement("span", { className: "text-slate-500" }, "HQ Stock Room")), /* @__PURE__ */ React.createElement("td", { className: "p-3" }, /* @__PURE__ */ React.createElement("span", { className: `px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${STATUS_BADGE[a.status] || STATUS_BADGE.available}` }, a.status)), /* @__PURE__ */ React.createElement("td", { className: "p-3 text-right space-x-1.5 whitespace-nowrap" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => openAssign(a),
      className: "px-2.5 py-1 rounded-lg bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 font-semibold border border-sky-500/30"
    },
    a.status === "assigned" ? "Transfer" : "Issue"
  ), a.status === "assigned" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => openReturn(a),
      className: "px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 font-semibold border border-emerald-500/30"
    },
    "Return"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => downloadCustodySlip(a),
      className: "px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700",
      title: "Download Custody Slip PDF"
    },
    "PDF"
  )))))))) : tab === "by_employee" ? /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4" }, assignedByEmployee.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "col-span-2 bg-slate-900/70 border border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500" }, "No assets are currently assigned to any employee.") : assignedByEmployee.map((g) => /* @__PURE__ */ React.createElement("div", { key: g.pbEmployeeId, className: "bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "font-bold text-white text-sm" }, g.name), /* @__PURE__ */ React.createElement("div", { className: "text-[11px] text-slate-400" }, g.department || "Staff", " \u2022 ", g.items.length, " item(s)")), /* @__PURE__ */ React.createElement("div", { className: "text-right" }, /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-slate-400 uppercase" }, "Holdings Value"), /* @__PURE__ */ React.createElement("div", { className: "text-sm font-black text-amber-300" }, fmtInr(g.totalValue)))), /* @__PURE__ */ React.createElement("div", { className: "space-y-1.5" }, g.items.map((it) => /* @__PURE__ */ React.createElement("div", { key: it.id, className: "flex items-center justify-between bg-slate-950/60 border border-slate-800/80 rounded-xl px-3 py-2 text-xs" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "font-semibold text-slate-200" }, it.name), /* @__PURE__ */ React.createElement("span", { className: "text-slate-500 ml-2" }, "(", it.asset_code, ")")), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("span", { className: "font-bold text-amber-300" }, fmtInr(it.replacement_value)), /* @__PURE__ */ React.createElement("button", { onClick: () => openReturn(it), className: "text-[11px] text-emerald-400 hover:underline" }, "Return")))))))) : /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-2xl overflow-x-auto" }, /* @__PURE__ */ React.createElement("table", { className: "w-full text-left text-xs" }, /* @__PURE__ */ React.createElement("thead", { className: "bg-slate-950/60 text-slate-400 uppercase text-[10px]" }, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Date"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Asset"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Action"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Employee"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Value / Deduction"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Remarks"))), /* @__PURE__ */ React.createElement("tbody", { className: "divide-y divide-slate-800/80" }, history.map((h) => /* @__PURE__ */ React.createElement("tr", { key: h.id }, /* @__PURE__ */ React.createElement("td", { className: "p-3 text-slate-400" }, fmtDate(h.action_at)), /* @__PURE__ */ React.createElement("td", { className: "p-3 font-semibold text-white" }, h.asset_name, " (", h.asset_code, ")"), /* @__PURE__ */ React.createElement("td", { className: "p-3 uppercase font-bold text-sky-300" }, String(h.action || "").replace(/_/g, " ")), /* @__PURE__ */ React.createElement("td", { className: "p-3 text-slate-300" }, h.employee_name || "HQ Stock"), /* @__PURE__ */ React.createElement("td", { className: "p-3 text-amber-300" }, fmtInr(h.asset_value_at_action), Number(h.recovery_deducted) > 0 && /* @__PURE__ */ React.createElement("span", { className: "ml-2 text-rose-400" }, "(Deducted ", fmtInr(h.recovery_deducted), ")")), /* @__PURE__ */ React.createElement("td", { className: "p-3 text-slate-400" }, h.remarks || "\u2014")))))), showAdd && /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" }, /* @__PURE__ */ React.createElement("form", { onSubmit: handleCreateAsset, className: "bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full p-5 space-y-4 max-h-[90vh] overflow-y-auto" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between" }, /* @__PURE__ */ React.createElement("h2", { className: "text-base font-bold text-white" }, "Add / Register Company Asset"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setShowAdd(false), className: "text-slate-400 hover:text-white text-sm" }, "\u2715")), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3 text-xs" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Category *"), /* @__PURE__ */ React.createElement("select", { value: addForm.category, onChange: (e) => setAddForm({ ...addForm, category: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" }, CATEGORIES.map((c) => /* @__PURE__ */ React.createElement("option", { key: c.id, value: c.id }, c.label)))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Asset Name *"), /* @__PURE__ */ React.createElement("input", { required: true, placeholder: "e.g. Dell Latitude / Airtel SIM / Cabin Key Set", value: addForm.name, onChange: (e) => setAddForm({ ...addForm, name: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Brand / Model"), /* @__PURE__ */ React.createElement("input", { placeholder: "e.g. Lenovo ThinkPad / Samsung A15", value: addForm.brand_model, onChange: (e) => setAddForm({ ...addForm, brand_model: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-amber-300 font-semibold mb-1" }, "Asset Value (\u20B9 Recovery Deduction) *"), /* @__PURE__ */ React.createElement("input", { type: "number", min: "1", required: true, placeholder: "e.g. 45000", value: addForm.replacement_value, onChange: (e) => setAddForm({ ...addForm, replacement_value: e.target.value }), className: "w-full bg-slate-950 border border-amber-500/40 rounded-lg px-3 py-2 text-amber-200 font-bold" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Serial No. / IMEI"), /* @__PURE__ */ React.createElement("input", { placeholder: "Optional serial or IMEI", value: addForm.serial_or_imei, onChange: (e) => setAddForm({ ...addForm, serial_or_imei: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "SIM / FASTag / Key Ref"), /* @__PURE__ */ React.createElement("input", { placeholder: "Phone no., FASTag ID, or Key label", value: addForm.sim_number || addForm.tag_or_key_ref, onChange: (e) => setAddForm({ ...addForm, sim_number: e.target.value, tag_or_key_ref: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Issue Immediately To Employee (Optional)"), /* @__PURE__ */ React.createElement("select", { value: addForm.assigned_pb_employee_id, onChange: (e) => setAddForm({ ...addForm, assigned_pb_employee_id: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" }, /* @__PURE__ */ React.createElement("option", { value: "" }, "-- Keep in Available Stock --"), activeEmployees.map((emp) => /* @__PURE__ */ React.createElement("option", { key: emp.id, value: emp.id }, emp.name, " (", emp.employee_type || "staff", ")")))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Condition"), /* @__PURE__ */ React.createElement("select", { value: addForm.condition, onChange: (e) => setAddForm({ ...addForm, condition: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" }, /* @__PURE__ */ React.createElement("option", { value: "new" }, "New"), /* @__PURE__ */ React.createElement("option", { value: "good" }, "Good"), /* @__PURE__ */ React.createElement("option", { value: "fair" }, "Fair")))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-xs text-slate-400 mb-1" }, "Notes"), /* @__PURE__ */ React.createElement("textarea", { rows: 2, value: addForm.notes, onChange: (e) => setAddForm({ ...addForm, notes: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white" })), /* @__PURE__ */ React.createElement("div", { className: "flex justify-end gap-2" }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setShowAdd(false), className: "px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300" }, "Cancel"), /* @__PURE__ */ React.createElement("button", { type: "submit", disabled: savingAdd, className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white" }, savingAdd ? "Saving..." : "Save Asset")))), assignModal && /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" }, /* @__PURE__ */ React.createElement("form", { onSubmit: handleAssignSubmit, className: "bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between" }, /* @__PURE__ */ React.createElement("h2", { className: "text-base font-bold text-white" }, "Issue Asset \u2014 ", assignModal.asset_code), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setAssignModal(null), className: "text-slate-400 hover:text-white text-sm" }, "\u2715")), /* @__PURE__ */ React.createElement("div", { className: "text-xs text-slate-300 bg-slate-950/60 border border-slate-800 p-3 rounded-xl" }, /* @__PURE__ */ React.createElement("strong", null, assignModal.name), " (", CAT_MAP[assignModal.category] || assignModal.category, ")"), /* @__PURE__ */ React.createElement("div", { className: "space-y-3 text-xs" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Assign To Employee *"), /* @__PURE__ */ React.createElement("select", { required: true, value: assignForm.employee_id, onChange: (e) => setAssignForm({ ...assignForm, employee_id: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" }, /* @__PURE__ */ React.createElement("option", { value: "" }, "-- Select Active Employee --"), activeEmployees.map((emp) => /* @__PURE__ */ React.createElement("option", { key: emp.id, value: emp.id }, emp.name, " (", emp.employee_type || "staff", ")")))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-amber-300 font-semibold mb-1" }, "Declared Asset Value at Issue (\u20B9) *"), /* @__PURE__ */ React.createElement("input", { type: "number", min: "1", required: true, value: assignForm.asset_value, onChange: (e) => setAssignForm({ ...assignForm, asset_value: e.target.value }), className: "w-full bg-slate-950 border border-amber-500/40 rounded-lg px-3 py-2 text-amber-200 font-bold" }), /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-400 mt-1" }, "Mandatory: Unreturned items are deducted at this value during Employee Exit.")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Condition & Remarks"), /* @__PURE__ */ React.createElement("input", { placeholder: "e.g. Charger & bag included", value: assignForm.remarks, onChange: (e) => setAssignForm({ ...assignForm, remarks: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" }))), /* @__PURE__ */ React.createElement("div", { className: "flex justify-end gap-2" }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setAssignModal(null), className: "px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300" }, "Cancel"), /* @__PURE__ */ React.createElement("button", { type: "submit", disabled: savingAssign, className: "px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white" }, savingAssign ? "Issuing..." : "Confirm Issue")))), returnModal && /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" }, /* @__PURE__ */ React.createElement("form", { onSubmit: handleReturnSubmit, className: "bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between" }, /* @__PURE__ */ React.createElement("h2", { className: "text-base font-bold text-white" }, "Return Inspection \u2014 ", returnModal.asset_code), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setReturnModal(null), className: "text-slate-400 hover:text-white text-sm" }, "\u2715")), /* @__PURE__ */ React.createElement("div", { className: "text-xs text-slate-300 bg-slate-950/60 border border-slate-800 p-3 rounded-xl" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, returnModal.name)), /* @__PURE__ */ React.createElement("div", { className: "text-slate-400" }, "Held by: ", returnModal.assigned_employee_name, " \u2022 Value ", fmtInr(returnModal.replacement_value))), /* @__PURE__ */ React.createElement("div", { className: "space-y-3 text-xs" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Return Condition"), /* @__PURE__ */ React.createElement("select", { value: returnForm.condition, onChange: (e) => setReturnForm({ ...returnForm, condition: e.target.value, mark_lost: e.target.value === "lost" }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" }, /* @__PURE__ */ React.createElement("option", { value: "good" }, "Good \u2014 Restock Available"), /* @__PURE__ */ React.createElement("option", { value: "fair" }, "Fair \u2014 Normal Wear"), /* @__PURE__ */ React.createElement("option", { value: "damaged" }, "Damaged"), /* @__PURE__ */ React.createElement("option", { value: "lost" }, "Lost / Missing"))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Damage / Loss Fee Charged (\u20B9)"), /* @__PURE__ */ React.createElement("input", { type: "number", min: "0", value: returnForm.recovery_amount, onChange: (e) => setReturnForm({ ...returnForm, recovery_amount: Number(e.target.value || 0) }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Remarks"), /* @__PURE__ */ React.createElement("input", { value: returnForm.remarks, onChange: (e) => setReturnForm({ ...returnForm, remarks: e.target.value }), placeholder: "Inspection notes...", className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" }))), /* @__PURE__ */ React.createElement("div", { className: "flex justify-end gap-2" }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setReturnModal(null), className: "px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300" }, "Cancel"), /* @__PURE__ */ React.createElement("button", { type: "submit", disabled: savingReturn, className: "px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white" }, savingReturn ? "Saving..." : "Confirm Return")))));
}
export {
  CompanyAssetsPage as default
};
