// apps/web/src/pages/EmployeeDocsUnifiedPage.jsx
import { r as React } from "./vendor-react-Bs5V2qFE.js";
import { a9 as apiClient, t as toast } from "./index-F7L3R9.js";
var { useState, useEffect, useMemo, useCallback, lazy, Suspense } = React;
var LegacyEmployeeDocsVault = lazy(() => import("./EmployeeDocsLegacy-v1.js"));
var SEVERITY_STYLES = {
  expired: { label: "EXPIRED", badge: "bg-rose-500/20 text-rose-300 border-rose-500/40" },
  critical_7d: { label: "<= 7 DAYS", badge: "bg-rose-500/15 text-rose-300 border-rose-500/30" },
  warning_15d: { label: "<= 15 DAYS", badge: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
  upcoming_30d: { label: "<= 30 DAYS", badge: "bg-amber-500/15 text-amber-200 border-amber-500/30" },
  upcoming_60d: { label: "<= 60 DAYS", badge: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
  missing_doc: { label: "MISSING DOC", badge: "bg-purple-500/15 text-purple-300 border-purple-500/30" }
};
async function complianceFetch(path, opts = {}) {
  const headers = { ...opts.headers || {} };
  if (opts.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  const res = await apiClient.fetch(`/hr-compliance${path}`, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}
function EmployeeDocsUnifiedPage() {
  const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const initialTab = params?.get("tab") === "alerts" ? "alerts" : "vault";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [alerts, setAlerts] = useState([]);
  const [loadingAlerts, setLoadingAlerts] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [sevFilter, setSevFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("open");
  const loadAlerts = useCallback(async () => {
    setLoadingAlerts(true);
    try {
      const res = await complianceFetch(`/alerts?status=${encodeURIComponent(statusFilter)}&severity=${encodeURIComponent(sevFilter)}`);
      setAlerts(res.alerts || []);
    } catch (err) {
      console.warn("Compliance alerts load error:", err.message);
    } finally {
      setLoadingAlerts(false);
    }
  }, [sevFilter, statusFilter]);
  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);
  const handleScanNow = async () => {
    setScanning(true);
    try {
      const res = await complianceFetch("/scan-now", { method: "POST" });
      toast.success(`Compliance scan complete: ${res.totalAlerts || 0} active alert(s), ${res.newNotifications || 0} Notification Centre reminder(s) pushed.`);
      await loadAlerts();
    } catch (err) {
      toast.error(err.message || "Scan failed");
    } finally {
      setScanning(false);
    }
  };
  const handleAlertAction = async (al, action, snoozeDays = 7) => {
    try {
      const key = al.id || al.alert_key;
      await complianceFetch(`/alerts/${encodeURIComponent(key)}/action`, {
        method: "POST",
        body: JSON.stringify({ action, snoozeDays })
      });
      toast.success(action === "snooze" ? `Alert snoozed for ${snoozeDays} days` : "Alert marked renewed");
      await loadAlerts();
    } catch (err) {
      toast.error(err.message || "Could not update alert (run HR migration if pending)");
    }
  };
  const counts = useMemo(() => ({
    total: alerts.length,
    expired: alerts.filter((a) => a.severity === "expired").length,
    critical: alerts.filter((a) => ["critical_7d", "warning_15d"].includes(a.severity)).length,
    missing: alerts.filter((a) => a.severity === "missing_doc").length
  }), [alerts]);
  return /* @__PURE__ */ React.createElement("div", { className: "space-y-4" }, /* @__PURE__ */ React.createElement("div", { className: "w-full px-3 sm:px-5 lg:px-6 pt-4 flex flex-wrap items-center justify-between gap-3" }, /* @__PURE__ */ React.createElement("div", { className: "flex gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => setActiveTab("vault"),
      className: `px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${activeTab === "vault" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`
    },
    "Employee Document Vault"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => setActiveTab("alerts"),
      className: `px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-2 ${activeTab === "alerts" ? "bg-rose-600 text-white" : "text-slate-400 hover:text-white"}`
    },
    /* @__PURE__ */ React.createElement("span", null, "Expiry & Missing Alerts"),
    counts.total > 0 && /* @__PURE__ */ React.createElement("span", { className: "px-1.5 py-0.5 rounded-full text-[10px] bg-black/30 font-black" }, counts.total)
  )), counts.expired + counts.critical > 0 && activeTab === "vault" && /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => setActiveTab("alerts"),
      className: "text-xs px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-semibold hover:bg-rose-500/25"
    },
    "\u26A0\uFE0F ",
    counts.expired,
    " Expired / ",
    counts.critical,
    " Urgent Docs \u2014 Review Alerts"
  )), activeTab === "alerts" ? /* @__PURE__ */ React.createElement("div", { className: "w-full px-3 sm:px-5 lg:px-6 pb-6 space-y-4 text-slate-100" }, /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", { className: "text-lg font-bold text-white" }, "Automated Employee Document Expiry Alerts"), /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-400 mt-1" }, "Monitors Driving Licenses, Aadhaar/PAN IDs, Employment Contracts, Medical & Police Verification and notifies Notification Centre automatically.")), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: handleScanNow,
      disabled: scanning,
      className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
    },
    scanning ? "Scanning..." : "Run Compliance Scan Now"
  )), /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap items-center justify-between gap-2" }, /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap items-center gap-2" }, [
    { id: "all", label: `All (${alerts.length})` },
    { id: "expired", label: "Expired (< 0d)" },
    { id: "critical_7d", label: "<= 7 Days" },
    { id: "warning_15d", label: "<= 15 Days" },
    { id: "upcoming_30d", label: "<= 30 Days" },
    { id: "upcoming_60d", label: "<= 60 Days" },
    { id: "missing_doc", label: "Missing Docs" }
  ].map((f) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: f.id,
      onClick: () => setSevFilter(f.id),
      className: `px-3 py-1.5 rounded-xl text-xs font-semibold border ${sevFilter === f.id ? "bg-slate-800 border-blue-500 text-white" : "bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white"}`
    },
    f.label
  ))), /* @__PURE__ */ React.createElement(
    "select",
    {
      value: statusFilter,
      onChange: (e) => setStatusFilter(e.target.value),
      className: "bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 font-semibold"
    },
    /* @__PURE__ */ React.createElement("option", { value: "open" }, "Open Alerts"),
    /* @__PURE__ */ React.createElement("option", { value: "snoozed" }, "Snoozed"),
    /* @__PURE__ */ React.createElement("option", { value: "renewed" }, "Renewed History"),
    /* @__PURE__ */ React.createElement("option", { value: "all" }, "All Statuses")
  )), loadingAlerts ? /* @__PURE__ */ React.createElement("div", { className: "p-10 text-center text-sm text-slate-400" }, "Scanning employee compliance records...") : alerts.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-2xl p-10 text-center text-sm text-emerald-400" }, "All active employee documents are compliant! Zero expired or expiring documents in this filter.") : /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-2xl overflow-x-auto" }, /* @__PURE__ */ React.createElement("table", { className: "w-full text-left text-xs" }, /* @__PURE__ */ React.createElement("thead", { className: "bg-slate-950/60 text-slate-400 uppercase text-[10px]" }, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Employee"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Document"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Expiry / Timeline"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Severity"), /* @__PURE__ */ React.createElement("th", { className: "p-3 text-right" }, "HR Actions"))), /* @__PURE__ */ React.createElement("tbody", { className: "divide-y divide-slate-800/80" }, alerts.map((al) => {
    const st = SEVERITY_STYLES[al.severity] || SEVERITY_STYLES.upcoming_60d;
    return /* @__PURE__ */ React.createElement("tr", { key: al.alert_key || al.id, className: "hover:bg-slate-800/30" }, /* @__PURE__ */ React.createElement("td", { className: "p-3" }, /* @__PURE__ */ React.createElement("div", { className: "font-bold text-white" }, al.employee_name), /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-slate-400 uppercase" }, al.employee_type || "Staff")), /* @__PURE__ */ React.createElement("td", { className: "p-3" }, /* @__PURE__ */ React.createElement("div", { className: "font-semibold text-slate-200" }, al.doc_type), al.doc_number && /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-slate-400 font-mono" }, al.doc_number)), /* @__PURE__ */ React.createElement("td", { className: "p-3" }, al.severity === "missing_doc" ? /* @__PURE__ */ React.createElement("span", { className: "text-purple-300 font-semibold" }, "Not Uploaded") : /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: Number(al.days_remaining) < 0 ? "text-rose-400 font-bold" : "text-amber-300 font-semibold" }, al.days_remaining < 0 ? `Expired ${Math.abs(al.days_remaining)}d ago` : al.days_remaining === 0 ? "Expires Today" : `${al.days_remaining} day(s) left`), /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-slate-400" }, al.expiry_date || "\u2014"))), /* @__PURE__ */ React.createElement("td", { className: "p-3" }, /* @__PURE__ */ React.createElement("span", { className: `px-2 py-0.5 rounded-full text-[10px] font-bold border ${st.badge}` }, st.label)), /* @__PURE__ */ React.createElement("td", { className: "p-3 text-right space-x-1.5 whitespace-nowrap" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => setActiveTab("vault"),
        className: "px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 font-semibold"
      },
      "Upload Renewal"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => handleAlertAction(al, "snooze", 7),
        className: "px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
      },
      "Snooze 7d"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => handleAlertAction(al, "mark_renewed"),
        className: "px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30"
      },
      "Renewed"
    )));
  }))))) : /* @__PURE__ */ React.createElement(Suspense, { fallback: /* @__PURE__ */ React.createElement("div", { className: "p-10 text-center text-sm text-slate-400" }, "Loading Employee Document Vault...") }, /* @__PURE__ */ React.createElement(LegacyEmployeeDocsVault, null)));
}
export {
  EmployeeDocsUnifiedPage as default
};
