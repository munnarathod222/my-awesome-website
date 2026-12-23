import { r as React, u as useNavigate, e as useLocation } from "./vendor-react-Bs5V2qFE.js";
import { a9 as apiClient, u as useAuth, t as toast, be as pb } from "./index-F7L3R9.js";
import { g as generatePdf, a as generateExcel, d as downloadBlob } from "./downloadUtils-2aSgxB0V.js";

const { useState, useEffect, useMemo, useCallback } = React;

const TABS = [
  { id: "overview", label: "Attendance Overview", path: "/admin/attendance/overview", icon: "📊" },
  { id: "live", label: "Live Attendance", path: "/admin/attendance/live", icon: "🟢" },
  { id: "employees", label: "Employee Management", path: "/admin/attendance/employees", icon: "👥" },
  { id: "records", label: "Attendance Records", path: "/admin/attendance/records", icon: "📋" },
  { id: "calendar", label: "Monthly Calendar", path: "/admin/attendance/calendar", icon: "📅" },
  { id: "shifts", label: "Shift & Holidays", path: "/admin/attendance/shifts", icon: "⏱️" },
  { id: "leaves", label: "Leave Management", path: "/admin/attendance/leaves", icon: "🌴" },
  { id: "devices", label: "Device Management", path: "/admin/attendance/devices", icon: "🖥️" },
  { id: "corrections", label: "Attendance Corrections", path: "/admin/attendance/corrections", icon: "🛠️" },
  { id: "reports", label: "Attendance Reports", path: "/admin/attendance/reports", icon: "📑" },
  { id: "payroll", label: "Payroll Integration", path: "/admin/attendance/payroll", icon: "💰" },
];

const STATUS_BADGES = {
  PRESENT: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  HALF_DAY: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  ABSENT: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  LEAVE: "bg-sky-500/15 text-sky-400 border-sky-500/30",
  WEEKLY_OFF: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  HOLIDAY: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  MISSING_PUNCH: "bg-red-500/20 text-red-300 border-red-500/40 animate-pulse",
  ON_TRIP: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
};

function fmtIstTime(iso) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true }).format(new Date(iso));
  } catch {
    return String(iso);
  }
}

function fmtMins(mins) {
  const m = Math.max(0, Number(mins || 0));
  const h = Math.floor(m / 60);
  const r = m % 60;
  return `${h}h ${String(r).padStart(2, "0")}m`;
}

function todayIstStr() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

async function wfFetch(path, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (opts.body && !(opts.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  const res = await apiClient.fetch(`/workforce${path}`, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.code = data.code;
    err.status = res.status;
    throw err;
  }
  return data;
}

export default function WorkforceAttendanceHub({ initialTab = "overview", embedded = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAuth();

  const resolvedTab = useMemo(() => {
    const found = TABS.find(t => location.pathname === t.path || location.pathname.startsWith(t.path + "/"));
    return found ? found.id : initialTab;
  }, [location.pathname, initialTab]);

  const [activeTab, setActiveTab] = useState(resolvedTab);
  useEffect(() => { setActiveTab(resolvedTab); }, [resolvedTab]);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    if (embedded && location.pathname.startsWith("/attendance")) return;
    const t = TABS.find(x => x.id === tabId);
    if (t && location.pathname !== t.path) navigate(t.path);
  };

  const [health, setHealth] = useState({ loading: true, configured: true, schemaReady: true, role: "" });
  const [overviewDate, setOverviewDate] = useState(todayIstStr());
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("full_name");
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [overviewData, setOverviewData] = useState({ cards: {}, rows: [], devices: [] });
  const [liveData, setLiveData] = useState({ events: [], devices: [] });
  const [employees, setEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [recordsData, setRecordsData] = useState({ records: [], startDate: "", endDate: "" });
  const [leavePolicies, setLeavePolicies] = useState([]);
  const [leavesData, setLeavesData] = useState({ leaves: [], balances: [] });
  const [devices, setDevices] = useState([]);
  const [unmappedEvents, setUnmappedEvents] = useState([]);
  const [sandboxEvents, setSandboxEvents] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [reportState, setReportState] = useState({ type: "DAILY", date: todayIstStr(), month: Number(todayIstStr().slice(5, 7)), year: Number(todayIstStr().slice(0, 4)), department: "ALL", rows: [] });
  const [payrollState, setPayrollState] = useState({ month: Number(todayIstStr().slice(5, 7)), year: Number(todayIstStr().slice(0, 4)), records: [], unresolvedMissingPunches: 0, finalized: false });
  const [loading, setLoading] = useState(false);

  // Modals & Forms
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [empForm, setEmpForm] = useState({ employee_code: "", full_name: "", department: "Operations", designation: "Staff", phone: "", email: "", joining_date: "", employment_status: "active", default_shift_id: "", biometric_pin: "", base_monthly_salary: "" });

  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [shiftForm, setShiftForm] = useState({ shift_code: "", name: "", start_time: "09:30", end_time: "18:30", is_overnight: false, grace_late_minutes: 15, grace_early_minutes: 10, half_day_threshold_minutes: 240, full_day_threshold_minutes: 480, overtime_threshold_minutes: 540, break_minutes: 0, weekly_off_days: "0" });

  const [holidayForm, setHolidayForm] = useState({ holiday_date: "", name: "", holiday_type: "PUBLIC" });

  const [deviceModalOpen, setDeviceModalOpen] = useState(false);
  const [deviceForm, setDeviceForm] = useState({ device_code: "", serial_number: "", device_name: "", location: "Main Office", vendor: "ZKTeco", model: "", firmware_version: "", integration_mode: "ADMS_PUSH", ip_address: "", port: 4370, heartbeat_interval_sec: 60 });
  const [provisionedSecretBanner, setProvisionedSecretBanner] = useState(null);

  const [simForm, setSimForm] = useState({ device_serial: "SIM-ZK-001", biometric_pin: "", employee_id: "", punch_type: "IN", verify_mode: "FACE" });
  const [overrideModal, setOverrideModal] = useState(null);
  const [overrideForm, setOverrideForm] = useState({ requested_in_at: "", requested_out_at: "", requested_status: "PRESENT", reason: "" });
  const [punchDrawer, setPunchDrawer] = useState(null);
  const [resolvePinForm, setResolvePinForm] = useState({ biometric_pin: "", employee_id: "" });
  const [calMonth, setCalMonth] = useState(Number(todayIstStr().slice(5, 7)));
  const [calYear, setCalYear] = useState(Number(todayIstStr().slice(0, 4)));
  const [calDepartment, setCalDepartment] = useState("ALL");
  const [calEmployeeId, setCalEmployeeId] = useState("ALL");
  const [selectedCalDay, setSelectedCalDay] = useState(null);

  const loadHealth = useCallback(async () => {
    try {
      const h = await wfFetch("/health");
      setHealth({ loading: false, authError: "", ...h });
      return h;
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        try {
          if (pb?.authStore?.token) {
            await pb.collection("users").authRefresh({ $autoCancel: false }).catch(() => pb.collection("_superusers").authRefresh({ $autoCancel: false }));
            const retryH = await wfFetch("/health");
            setHealth({ loading: false, authError: "", ...retryH });
            return retryH;
          }
        } catch (_) {}
        setHealth({ loading: false, configured: true, schemaReady: true, authError: e.message });
      } else {
        setHealth({ loading: false, configured: false, schemaReady: false, error: e.message });
      }
      return null;
    }
  }, []);

  const loadTab = useCallback(async (tab) => {
    setLoading(true);
    try {
      if (tab === "overview") {
        const d = await wfFetch(`/overview?date=${overviewDate}&department=${encodeURIComponent(departmentFilter)}`);
        setOverviewData(d);
      } else if (tab === "live") {
        const d = await wfFetch(`/live?date=${overviewDate}`);
        setLiveData(d);
      } else if (tab === "employees") {
        const [eRes, sRes] = await Promise.all([wfFetch("/employees?limit=200"), wfFetch("/shifts")]);
        setEmployees(eRes.employees || []);
        setShifts(sRes.shifts || []);
      } else if (tab === "records") {
        const start = recordsData.startDate || `${overviewDate.slice(0, 7)}-01`;
        const end = recordsData.endDate || overviewDate;
        const [recRes, empRes] = await Promise.all([
          wfFetch(`/records?startDate=${start}&endDate=${end}&department=${encodeURIComponent(departmentFilter)}&limit=300`),
          wfFetch("/employees?limit=200"),
        ]);
        setRecordsData({ records: recRes.records || [], startDate: recRes.startDate, endDate: recRes.endDate });
        setEmployees(empRes.employees || []);
      } else if (tab === "calendar") {
        const start = `${calYear}-${String(calMonth).padStart(2, "0")}-01`;
        const last = new Date(Date.UTC(calYear, calMonth, 0)).getUTCDate();
        const end = `${calYear}-${String(calMonth).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
        const qs = new URLSearchParams({
          startDate: start,
          endDate: end,
          limit: "2000",
          department: calDepartment,
          employeeId: calEmployeeId
        });
        const [recRes, holRes, empRes] = await Promise.all([
          wfFetch(`/records?${qs.toString()}`),
          wfFetch("/holidays"),
          wfFetch("/employees?limit=200"),
        ]);
        setRecordsData(prev => ({ ...prev, records: recRes.records || [], startDate: start, endDate: end }));
        setHolidays(holRes.holidays || []);
        setEmployees(empRes.employees || []);
        setSelectedCalDay(null);
      } else if (tab === "shifts") {
        const [sRes, hRes] = await Promise.all([wfFetch("/shifts"), wfFetch("/holidays")]);
        setShifts(sRes.shifts || []);
        setHolidays(hRes.holidays || []);
      } else if (tab === "leaves") {
        const [lpRes, lvRes] = await Promise.all([wfFetch("/leave-policies"), wfFetch("/leaves")]);
        setLeavePolicies(lpRes.policies || []);
        setLeavesData({ leaves: lvRes.leaves || [], balances: lvRes.balances || [] });
      } else if (tab === "devices") {
        const [dRes, uRes, eRes, sbRes] = await Promise.all([
          wfFetch("/devices"),
          wfFetch("/unmapped-events"),
          wfFetch("/employees?limit=200"),
          wfFetch("/sandbox/events").catch(() => ({ events: [] })),
        ]);
        setDevices(dRes.devices || []);
        setUnmappedEvents(uRes.events || []);
        setEmployees(eRes.employees || []);
        setSandboxEvents(sbRes.events || []);
      } else if (tab === "corrections") {
        const [cRes, aRes] = await Promise.all([wfFetch("/corrections"), wfFetch("/audit-logs?limit=100")]);
        setCorrections(cRes.corrections || []);
        setAuditLogs(aRes.logs || []);
      } else if (tab === "reports") {
        const r = await wfFetch(`/reports?type=${reportState.type}&date=${reportState.date}&month=${reportState.month}&year=${reportState.year}&department=${encodeURIComponent(reportState.department)}`);
        setReportState(prev => ({ ...prev, rows: r.rows || [] }));
      } else if (tab === "payroll") {
        const p = await wfFetch(`/payroll-summary?month=${payrollState.month}&year=${payrollState.year}`);
        setPayrollState(prev => ({ ...prev, records: p.records || [], unresolvedMissingPunches: (p.records || []).reduce((s, r) => s + Number(r.missing_punch_days || 0), 0), finalized: (p.records || []).some(r => r.is_finalized) }));
      }
    } catch (err) {
      if (err.code !== "SCHEMA_NOT_MIGRATED" && err.code !== "SUPABASE_NOT_CONFIGURED") {
        toast.error(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [overviewDate, departmentFilter, calMonth, calYear, calDepartment, calEmployeeId, recordsData.startDate, recordsData.endDate, reportState.type, reportState.date, reportState.month, reportState.year, reportState.department, payrollState.month, payrollState.year]);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  useEffect(() => {
    if (!health.loading && !health.authError && health.configured && health.schemaReady) {
      loadTab(activeTab);
    }
  }, [activeTab, health.loading, health.authError, health.configured, health.schemaReady, loadTab]);

  // Live auto-refresh every 20s on Live & Overview tabs
  useEffect(() => {
    if (!health.schemaReady || (activeTab !== "live" && activeTab !== "overview")) return;
    const id = setInterval(() => loadTab(activeTab), 20000);
    return () => clearInterval(id);
  }, [activeTab, health.schemaReady, loadTab]);

  const departments = useMemo(() => {
    const s = new Set(["Operations", "Fleet & Drivers", "Accounts & Finance", "Administration & HR", "Maintenance & Workshop"]);
    (overviewData.rows || []).forEach(r => r.department && s.add(r.department));
    (employees || []).forEach(e => e.department && s.add(e.department));
    return ["ALL", ...Array.from(s)];
  }, [overviewData.rows, employees]);

  const filteredOverviewRows = useMemo(() => {
    let list = [...(overviewData.rows || [])];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(r => r.full_name?.toLowerCase().includes(q) || r.employee_code?.toLowerCase().includes(q) || r.department?.toLowerCase().includes(q));
    }
    list.sort((a, b) => {
      const va = String(a[sortBy] ?? "").toLowerCase();
      const vb = String(b[sortBy] ?? "").toLowerCase();
      return sortDir === "asc" ? va.localeCompare(vb) : vb.localeCompare(va);
    });
    return list;
  }, [overviewData.rows, searchQuery, sortBy, sortDir]);

  const paginatedOverviewRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredOverviewRows.slice(start, start + pageSize);
  }, [filteredOverviewRows, page]);

  // Action handlers
  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...empForm, base_monthly_salary: Number(empForm.base_monthly_salary || 0) };
      if (editingEmp) {
        await wfFetch(`/employees/${editingEmp.id}`, { method: "PATCH", body: JSON.stringify(payload) });
        toast.success("Employee updated");
      } else {
        await wfFetch("/employees", { method: "POST", body: JSON.stringify(payload) });
        toast.success("Employee created");
      }
      setEmpModalOpen(false);
      setEditingEmp(null);
      loadTab("employees");
    } catch (err) { toast.error(err.message); }
  };

  const handleSyncPocketBaseEmployees = async () => {
    try {
      const res = await wfFetch("/employees/sync-pocketbase", { method: "POST" });
      toast.success(`Synced ${res.synced} existing PocketBase employees into Workforce directory`);
      loadTab("employees");
    } catch (err) { toast.error(err.message); }
  };

  const handleSaveShift = async (e) => {
    e.preventDefault();
    try {
      const weeklyOffs = String(shiftForm.weekly_off_days || "0").split(",").map(x => Number(x.trim())).filter(n => !isNaN(n) && n >= 0 && n <= 6);
      await wfFetch("/shifts", { method: "POST", body: JSON.stringify({ ...shiftForm, weekly_off_days: weeklyOffs.length ? weeklyOffs : [0] }) });
      toast.success("Shift policy created");
      setShiftModalOpen(false);
      loadTab("shifts");
    } catch (err) { toast.error(err.message); }
  };

  const handleAddHoliday = async (e) => {
    e.preventDefault();
    try {
      await wfFetch("/holidays", { method: "POST", body: JSON.stringify(holidayForm) });
      toast.success("Company holiday added");
      setHolidayForm({ holiday_date: "", name: "", holiday_type: "PUBLIC" });
      loadTab("shifts");
    } catch (err) { toast.error(err.message); }
  };

  const handleRegisterDevice = async (e) => {
    e.preventDefault();
    try {
      const res = await wfFetch("/devices", { method: "POST", body: JSON.stringify(deviceForm) });
      setProvisionedSecretBanner({ serial: res.device.serial_number, code: res.device.device_code, secret: res.provisioned_secret_once });
      toast.success(`Device "${res.device.device_name}" registered`);
      setDeviceModalOpen(false);
      loadTab("devices");
    } catch (err) { toast.error(err.message); }
  };

  const handleSimulateSandbox = async (e) => {
    e.preventDefault();
    try {
      await wfFetch("/sandbox/simulate-punch", { method: "POST", body: JSON.stringify(simForm) });
      toast.success("Simulated test punch logged in Sandbox only (NOT real attendance)");
      loadTab("devices");
    } catch (err) { toast.error(err.message); }
  };

  const handleExportReport = async (format) => {
    const rows = reportState.rows || [];
    if (rows.length === 0) return toast.error("No report rows to export");
    const keys = Object.keys(rows[0]);
    const cols = keys.map(k => ({ header: k.replace(/_/g, " ").toUpperCase(), key: k }));
    const fname = `JBC_Attendance_${reportState.type}_${reportState.date || `${reportState.year}-${reportState.month}`}`;
    try {
      if (format === "pdf") {
        const blob = generatePdf(rows, fname, { type: "generic", title: `Jai Bhavani Cargo — ${reportState.type} Report`, columns: cols });
        downloadBlob(blob, `${fname}.pdf`);
      } else {
        const blob = generateExcel(rows, fname, reportState.type);
        downloadBlob(blob, `${fname}.xlsx`);
      }
      toast.success(`Exported ${format.toUpperCase()} report`);
    } catch (err) { toast.error(err.message); }
  };

  return (
    <div className="w-full px-3 sm:px-5 lg:px-6 py-4 space-y-5 text-slate-100">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">Biometric Attendance & Workforce Management</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">IST (Asia/Kolkata)</span>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${health.schemaReady ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/30" : "bg-amber-500/15 text-amber-300 border-amber-500/30"}`}>
              {health.loading ? "Checking Supabase..." : health.schemaReady ? "Supabase Connected" : "Migration Pending"}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">Hardware-agnostic ZKTeco ADMS / API / LAN punch synchronization, shift policies, leave approvals, corrections & payroll readiness.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!embedded && (
            <button type="button" onClick={() => navigate("/dashboard/attendance")} className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer">
              🚛 Fleet Driver Hub
            </button>
          )}
          <button type="button" onClick={() => loadTab(activeTab)} className="px-3 py-2 rounded-xl text-xs font-bold bg-primary text-slate-950 hover:opacity-90 cursor-pointer">
            {loading ? "Refreshing..." : "🔄 Refresh"}
          </button>
        </div>
      </div>

      {/* Auth or Schema Banner */}
      {!health.loading && health.authError && (
        <div className="p-4 rounded-2xl border border-rose-500/40 bg-rose-950/25 text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="font-bold text-sm">🔒 Session Verification Needed</div>
            <p className="text-xs text-rose-100/90 mt-0.5">{health.authError}</p>
          </div>
          <button type="button" onClick={() => navigate("/jbc-ops-gate")} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold shrink-0 cursor-pointer">Sign In Again</button>
        </div>
      )}
      {!health.loading && !health.authError && (!health.configured || !health.schemaReady) && (
        <div className="p-4 rounded-2xl border border-amber-500/40 bg-amber-950/25 text-amber-200 space-y-2">
          <div className="font-bold text-sm flex items-center gap-2">⚠️ Database Setup Required on Supabase</div>
          <p className="text-xs text-amber-100/90">
            {!health.configured
              ? "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Render backend environment variables."
              : "Run supabase/migrations/20261201_biometric_attendance.sql inside your Supabase SQL Editor to initialize the biometric workforce tables and RLS policies."}
          </p>
        </div>
      )}

      {/* 11 Admin Subsections Tab Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        {TABS.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => switchTab(tab.id)}
            className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 border ${activeTab === tab.id ? "bg-primary text-slate-950 border-primary shadow-md" : "bg-slate-900/70 text-slate-300 border-slate-800 hover:text-white hover:bg-slate-800"}`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* 1. ATTENDANCE OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { label: "Active Employees", val: overviewData.cards?.totalActiveEmployees ?? 0, cls: "text-white" },
              { label: "Present Today", val: overviewData.cards?.presentToday ?? 0, cls: "text-emerald-400" },
              { label: "Absent Today", val: overviewData.cards?.absentToday ?? 0, cls: "text-rose-400" },
              { label: "Late Today", val: overviewData.cards?.lateToday ?? 0, cls: "text-amber-400" },
              { label: "On Leave", val: overviewData.cards?.onLeaveToday ?? 0, cls: "text-sky-400" },
              { label: "In Office Now", val: overviewData.cards?.currentlyInOffice ?? 0, cls: "text-cyan-400" },
              { label: "Devices Online", val: `${overviewData.cards?.onlineDevices ?? 0}/${overviewData.cards?.totalDevices ?? 0}`, cls: (overviewData.cards?.offlineDevices || 0) > 0 ? "text-amber-300" : "text-emerald-400" },
            ].map(c => (
              <div key={c.label} className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{c.label}</div>
                <div className={`text-2xl font-black font-mono mt-1 ${c.cls}`}>{c.val}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800">
            <input type="date" value={overviewDate} onChange={e => { setOverviewDate(e.target.value); setPage(1); }} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white" />
            <select value={departmentFilter} onChange={e => { setDepartmentFilter(e.target.value); setPage(1); }} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white">
              {departments.map(d => <option key={d} value={d}>{d === "ALL" ? "All Departments" : d}</option>)}
            </select>
            <input type="text" placeholder="Search employee name or code..." value={searchQuery} onChange={e => { setSearchQuery(e.target.value); setPage(1); }} className="flex-1 min-w-[200px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white" />
            <button type="button" onClick={async () => { try { await wfFetch("/recalculate", { method: "POST", body: JSON.stringify({ start_date: overviewDate, end_date: overviewDate }) }); toast.success("Recalculated daily attendance"); loadTab("overview"); } catch (e) { toast.error(e.message); } }} className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold cursor-pointer">⚡ Recalculate Day</button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px]">
                <tr>
                  <th className="p-3 cursor-pointer" onClick={() => { setSortBy("employee_code"); setSortDir(d => d === "asc" ? "desc" : "asc"); }}>ID</th>
                  <th className="p-3 cursor-pointer" onClick={() => { setSortBy("full_name"); setSortDir(d => d === "asc" ? "desc" : "asc"); }}>Employee</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Shift</th>
                  <th className="p-3">First In</th>
                  <th className="p-3">Last Out</th>
                  <th className="p-3">Hours</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {paginatedOverviewRows.length === 0 ? (
                  <tr><td colSpan={8} className="p-8 text-center text-slate-400">No employees match current filters.</td></tr>
                ) : paginatedOverviewRows.map(r => (
                  <tr key={r.employee_id} className="hover:bg-slate-800/40">
                    <td className="p-3 font-mono font-bold text-cyan-400">{r.employee_code}</td>
                    <td className="p-3 font-semibold text-white">{r.full_name} {r.in_office_now && <span className="ml-1 text-[10px] text-emerald-400">● IN</span>}</td>
                    <td className="p-3 text-slate-300">{r.department}</td>
                    <td className="p-3 text-slate-400">{r.shift_name}</td>
                    <td className="p-3 font-mono">{fmtIstTime(r.first_in_at)}</td>
                    <td className="p-3 font-mono">{fmtIstTime(r.last_out_at)}</td>
                    <td className="p-3 font-mono">{fmtMins(r.total_work_minutes)}</td>
                    <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGES[r.status] || "bg-slate-800 text-slate-300 border-slate-700"}`}>{r.status}{r.is_late ? ` (+${r.late_minutes}m)` : ""}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredOverviewRows.length > pageSize && (
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredOverviewRows.length)} of {filteredOverviewRows.length}</span>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 rounded-lg bg-slate-800 disabled:opacity-40 cursor-pointer">Prev</button>
                <button type="button" disabled={page * pageSize >= filteredOverviewRows.length} onClick={() => setPage(p => p + 1)} className="px-3 py-1 rounded-lg bg-slate-800 disabled:opacity-40 cursor-pointer">Next</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. LIVE ATTENDANCE */}
      {activeTab === "live" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(liveData.devices || []).map(d => (
              <div key={d.id} className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm text-white">{d.device_name}</div>
                  <div className="text-[11px] font-mono text-slate-400">SN: {d.serial_number} • {d.location}</div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${d.status === "online" ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"}`}>{d.status}</span>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px]">
                <tr><th className="p-3">Time (IST)</th><th className="p-3">Employee</th><th className="p-3">Biometric PIN</th><th className="p-3">Type</th><th className="p-3">Auth Mode</th><th className="p-3">Terminal</th><th className="p-3">Mapping</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {(liveData.events || []).length === 0 ? <tr><td colSpan={7} className="p-8 text-center text-slate-400">No biometric punches recorded for {overviewDate}.</td></tr> : liveData.events.map(ev => (
                  <tr key={ev.id}>
                    <td className="p-3 font-mono text-cyan-300">{fmtIstTime(ev.punch_time)}</td>
                    <td className="p-3 font-bold text-white">{ev.employee_name || "Unmapped User"} {ev.employee_code ? `(${ev.employee_code})` : ""}</td>
                    <td className="p-3 font-mono">{ev.biometric_pin}</td>
                    <td className="p-3 font-bold">{ev.punch_type}</td>
                    <td className="p-3">{ev.verify_mode}</td>
                    <td className="p-3 text-slate-300">{ev.device_name}</td>
                    <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ev.mapping_status === "mapped" ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/20 text-amber-300"}`}>{ev.mapping_status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. EMPLOYEE MANAGEMENT */}
      {activeTab === "employees" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button type="button" onClick={handleSyncPocketBaseEmployees} className="px-3.5 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer">🔄 Sync Existing PocketBase Employees</button>
              <button type="button" onClick={() => { setEditingEmp(null); setEmpForm({ employee_code: "", full_name: "", department: "Operations", designation: "Staff", phone: "", email: "", joining_date: "", employment_status: "active", default_shift_id: shifts[0]?.id || "", biometric_pin: "", base_monthly_salary: "" }); setEmpModalOpen(true); }} className="px-3.5 py-2 rounded-xl text-xs font-bold bg-primary text-slate-950 cursor-pointer">+ Add Employee</button>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px]">
                <tr><th className="p-3">Code</th><th className="p-3">Full Name</th><th className="p-3">Department</th><th className="p-3">Designation</th><th className="p-3">Biometric PIN</th><th className="p-3">Shift</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {employees.length === 0 ? <tr><td colSpan={8} className="p-8 text-center text-slate-400">No employees in Supabase directory yet. Click "Sync Existing PocketBase Employees" or "+ Add Employee".</td></tr> : employees.map(e => (
                  <tr key={e.id} className="hover:bg-slate-800/30">
                    <td className="p-3 font-mono font-bold text-cyan-400">{e.employee_code}</td>
                    <td className="p-3 font-semibold text-white">{e.full_name}<div className="text-[10px] text-slate-400">{e.email || e.phone}</div></td>
                    <td className="p-3">{e.department}</td>
                    <td className="p-3">{e.designation}</td>
                    <td className="p-3 font-mono">{e.biometric_pin || <span className="text-slate-500">Not mapped</span>}</td>
                    <td className="p-3 text-slate-300">{shifts.find(s => s.id === e.default_shift_id)?.name || "Default"}</td>
                    <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${e.employment_status === "active" ? "bg-emerald-500/15 text-emerald-400" : "bg-slate-700 text-slate-300"}`}>{e.employment_status}</span></td>
                    <td className="p-3 text-right space-x-2">
                      <button type="button" onClick={() => { setEditingEmp(e); setEmpForm({ ...e, joining_date: e.joining_date || "", default_shift_id: e.default_shift_id || "", biometric_pin: e.biometric_pin || "", base_monthly_salary: e.base_monthly_salary || "" }); setEmpModalOpen(true); }} className="text-amber-400 hover:underline font-bold cursor-pointer">Edit</button>
                      <button type="button" onClick={async () => { const next = e.employment_status === "active" ? "inactive" : "active"; await wfFetch(`/employees/${e.id}`, { method: "PATCH", body: JSON.stringify({ employment_status: next, reason: `Status changed to ${next}` }) }); toast.success(`Employee marked ${next}`); loadTab("employees"); }} className="text-cyan-400 hover:underline font-bold cursor-pointer">{e.employment_status === "active" ? "Deactivate" : "Activate"}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. ATTENDANCE RECORDS */}
      {activeTab === "records" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800">
            <input type="date" value={recordsData.startDate} onChange={e => setRecordsData(prev => ({ ...prev, startDate: e.target.value }))} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs" />
            <input type="date" value={recordsData.endDate} onChange={e => setRecordsData(prev => ({ ...prev, endDate: e.target.value }))} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs" />
            <select value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs">
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <button type="button" onClick={() => loadTab("records")} className="px-3 py-1.5 rounded-xl bg-primary text-slate-950 text-xs font-bold cursor-pointer">Apply Filter</button>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px]">
                <tr><th className="p-3">Date</th><th className="p-3">Employee</th><th className="p-3">In / Out</th><th className="p-3">Work / OT</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {(recordsData.records || []).length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-slate-400">No attendance records found.</td></tr> : recordsData.records.map(r => (
                  <tr key={r.id}>
                    <td className="p-3 font-mono">{r.attendance_date}</td>
                    <td className="p-3 font-semibold text-white">{r.employee_name} <span className="text-slate-400 font-mono">({r.employee_code})</span></td>
                    <td className="p-3 font-mono">{fmtIstTime(r.first_in_at)} → {fmtIstTime(r.last_out_at)}</td>
                    <td className="p-3 font-mono">{fmtMins(r.total_work_minutes)} {r.overtime_minutes > 0 ? <span className="text-emerald-400">(+{fmtMins(r.overtime_minutes)} OT)</span> : ""}</td>
                    <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGES[r.status] || ""}`}>{r.status}</span></td>
                    <td className="p-3 text-right space-x-2">
                      <button type="button" onClick={async () => { const p = await wfFetch(`/records/${r.employee_id}/${r.attendance_date}/punches`); setPunchDrawer({ row: r, punches: p.punches || [] }); }} className="text-cyan-400 hover:underline font-bold cursor-pointer">Punches</button>
                      <button type="button" onClick={() => { setOverrideModal(r); setOverrideForm({ requested_in_at: "", requested_out_at: "", requested_status: r.status || "PRESENT", reason: "" }); }} className="text-amber-400 hover:underline font-bold cursor-pointer">Correct</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. MONTHLY CALENDAR */}
      {activeTab === "calendar" && (() => {
        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        const monthPrefix = `${calYear}-${String(calMonth).padStart(2, "0")}`;
        const monthRecs = (recordsData.records || []).filter(r => String(r.attendance_date || "").startsWith(monthPrefix));
        const monthHols = (holidays || []).filter(h => String(h.holiday_date || "").startsWith(monthPrefix));
        const todayStr = todayIstStr();

        const summary = {
          present: monthRecs.filter(r => r.status === "PRESENT").length,
          halfDay: monthRecs.filter(r => r.status === "HALF_DAY").length,
          absent: monthRecs.filter(r => r.status === "ABSENT").length,
          leave: monthRecs.filter(r => r.status === "LEAVE").length,
          onTrip: monthRecs.filter(r => r.status === "ON_TRIP").length,
          missing: monthRecs.filter(r => r.status === "MISSING_PUNCH").length,
          holidays: monthHols.length,
        };

        const shiftCalMonth = (delta) => {
          let m = calMonth + delta;
          let y = calYear;
          if (m < 1) { m = 12; y -= 1; }
          if (m > 12) { m = 1; y += 1; }
          setCalMonth(m);
          setCalYear(y);
        };

        return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/70 border border-slate-800 p-4 rounded-2xl">
            <div>
              <h2 className="font-bold text-base text-white">Monthly Attendance Calendar — {monthNames[calMonth - 1]} {calYear}</h2>
              <p className="text-[11px] text-slate-400">Click any day to inspect punches, work hours, or submit an attendance correction.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => shiftCalMonth(-1)} className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer">◀ Prev</button>
              <button type="button" onClick={() => { setCalMonth(Number(todayStr.slice(5, 7))); setCalYear(Number(todayStr.slice(0, 4))); }} className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-cyan-300 cursor-pointer">Today</button>
              <button type="button" onClick={() => shiftCalMonth(1)} className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer">Next ▶</button>
              <select value={calMonth} onChange={e => setCalMonth(Number(e.target.value))} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white">
                {monthNames.map((name, i) => <option key={i + 1} value={i + 1}>{name}</option>)}
              </select>
              <input type="number" value={calYear} onChange={e => setCalYear(Number(e.target.value) || calYear)} className="w-20 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white" />
              <select value={calDepartment} onChange={e => { setCalDepartment(e.target.value); setCalEmployeeId("ALL"); }} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white">
                {departments.map(d => <option key={d} value={d}>{d === "ALL" ? "All Departments" : d}</option>)}
              </select>
              <select value={calEmployeeId} onChange={e => setCalEmployeeId(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white max-w-[180px]">
                <option value="ALL">All Employees</option>
                {(employees || [])
                  .filter(emp => calDepartment === "ALL" || emp.department === calDepartment)
                  .map(emp => <option key={emp.id} value={emp.id}>{emp.full_name} ({emp.employee_code})</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {[
              { label: "Present", val: summary.present, cls: "text-emerald-400" },
              { label: "Half Day", val: summary.halfDay, cls: "text-amber-400" },
              { label: "Absent", val: summary.absent, cls: "text-rose-400" },
              { label: "On Leave", val: summary.leave, cls: "text-sky-400" },
              { label: "On Trip", val: summary.onTrip, cls: "text-cyan-300" },
              { label: "Missing Punch", val: summary.missing, cls: "text-red-400" },
              { label: "Holidays", val: summary.holidays, cls: "text-purple-300" },
            ].map(item => (
              <div key={item.label} className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-slate-400">{item.label}</span>
                <span className={`text-base font-black font-mono ${item.cls}`}>{item.val}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, idx) => (
              <div key={d} className={`text-center text-[11px] font-bold py-1 ${idx === 0 ? "text-indigo-300" : "text-slate-400"}`}>{d}</div>
            ))}
            {(() => {
              const firstWeekday = new Date(Date.UTC(calYear, calMonth - 1, 1)).getUTCDay();
              const daysInMonth = new Date(Date.UTC(calYear, calMonth, 0)).getUTCDate();
              const cells = [];
              for (let i = 0; i < firstWeekday; i++) cells.push(<div key={`e-${i}`} className="min-h-[92px] rounded-xl bg-slate-950/30" />);
              for (let d = 1; d <= daysInMonth; d++) {
                const ds = `${calYear}-${String(calMonth).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                const weekday = new Date(Date.UTC(calYear, calMonth - 1, d)).getUTCDay();
                const isSun = weekday === 0;
                const isToday = ds === todayStr;
                const dayRecs = monthRecs.filter(r => r.attendance_date === ds);
                const hol = monthHols.find(h => h.holiday_date === ds);
                const pres = dayRecs.filter(r => r.status === "PRESENT").length;
                const half = dayRecs.filter(r => r.status === "HALF_DAY").length;
                const leave = dayRecs.filter(r => r.status === "LEAVE").length;
                const onTrip = dayRecs.filter(r => r.status === "ON_TRIP").length;
                const miss = dayRecs.filter(r => r.status === "MISSING_PUNCH").length;
                const abs = dayRecs.filter(r => r.status === "ABSENT").length;
                const wkOff = dayRecs.filter(r => r.status === "WEEKLY_OFF").length;
                const singleRec = calEmployeeId !== "ALL" ? dayRecs[0] : null;

                cells.push(
                  <div
                    key={ds}
                    onClick={() => setSelectedCalDay({ date: ds, recs: dayRecs, hol })}
                    className={`min-h-[92px] p-2 rounded-xl border cursor-pointer flex flex-col justify-between transition ${
                      isToday
                        ? "bg-cyan-950/30 border-cyan-400/70 ring-1 ring-cyan-400/40"
                        : isSun
                        ? "bg-indigo-950/20 border-indigo-900/50 hover:border-primary/50"
                        : "bg-slate-900/70 border-slate-800 hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold gap-1">
                      <span className={isToday ? "text-cyan-300" : isSun ? "text-indigo-300" : "text-white"}>{d}{isToday ? " •" : ""}</span>
                      {hol && <span className="text-[9px] text-purple-300 bg-purple-500/20 px-1 rounded truncate max-w-[85px]" title={hol.name}>{hol.name}</span>}
                    </div>
                    {singleRec ? (
                      <div className="space-y-1">
                        <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold border ${STATUS_BADGES[singleRec.status] || "bg-slate-800 text-slate-300 border-slate-700"}`}>{singleRec.status}</span>
                        {(singleRec.first_in_at || singleRec.last_out_at) && (
                          <div className="text-[9px] font-mono text-slate-300">{fmtIstTime(singleRec.first_in_at)}–{fmtIstTime(singleRec.last_out_at)}</div>
                        )}
                      </div>
                    ) : (
                      <div className="text-[10px] space-y-0.5">
                        {pres > 0 && <div className="text-emerald-400">✓ {pres} Present</div>}
                        {half > 0 && <div className="text-amber-400">◐ {half} Half Day</div>}
                        {leave > 0 && <div className="text-sky-400">🌴 {leave} Leave</div>}
                        {onTrip > 0 && <div className="text-cyan-300">🚛 {onTrip} On Trip</div>}
                        {abs > 0 && <div className="text-rose-400">✕ {abs} Absent</div>}
                        {miss > 0 && <div className="text-red-300">! {miss} Missing</div>}
                        {wkOff > 0 && pres === 0 && abs === 0 && <div className="text-indigo-300">• {wkOff} Weekly Off</div>}
                      </div>
                    )}
                  </div>
                );
              }
              return cells;
            })()}
          </div>
          {selectedCalDay && (
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-700 space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="font-bold text-sm text-white">Day Breakdown: {selectedCalDay.date}{selectedCalDay.hol ? ` — ${selectedCalDay.hol.name}` : ""}</h4>
                  <p className="text-[11px] text-slate-400">{selectedCalDay.recs.length} attendance record(s)</p>
                </div>
                <button type="button" onClick={() => setSelectedCalDay(null)} className="px-3 py-1 rounded-lg bg-slate-800 text-xs text-slate-300 hover:text-white cursor-pointer">Close</button>
              </div>
              {selectedCalDay.recs.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">No daily attendance records generated for this date yet.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {selectedCalDay.recs.map(r => (
                    <div key={r.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-white">{r.employee_name} <span className="text-slate-400 font-mono">({r.employee_code})</span></div>
                          <div className="text-[10px] text-slate-400">{r.department || "Staff"}</div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${STATUS_BADGES[r.status] || "bg-slate-800 text-slate-300 border-slate-700"}`}>{r.status}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 pt-1 border-t border-slate-800/70">
                        <span>{fmtIstTime(r.first_in_at)} → {fmtIstTime(r.last_out_at)}</span>
                        <span>{fmtMins(r.total_work_minutes)}</span>
                      </div>
                      <div className="flex items-center justify-end gap-3 text-[11px]">
                        <button type="button" onClick={async () => { const p = await wfFetch(`/records/${r.employee_id}/${r.attendance_date}/punches`); setPunchDrawer({ row: r, punches: p.punches || [] }); }} className="text-cyan-400 hover:underline font-bold cursor-pointer">Punches</button>
                        <button type="button" onClick={() => { setOverrideModal(r); setOverrideForm({ requested_in_at: "", requested_out_at: "", requested_status: r.status || "PRESENT", reason: "" }); }} className="text-amber-400 hover:underline font-bold cursor-pointer">Correct</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        );
      })()}

      {/* 6. SHIFT MANAGEMENT & HOLIDAYS */}
      {activeTab === "shifts" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-3 p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
            <div className="flex justify-between items-center"><h3 className="font-bold text-sm">Configurable Shifts (Zero Hardcoded Hours)</h3><button type="button" onClick={() => setShiftModalOpen(true)} className="px-3 py-1.5 rounded-xl bg-primary text-slate-950 text-xs font-bold cursor-pointer">+ New Shift</button></div>
            {shifts.map(s => (
              <div key={s.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1 text-xs">
                <div className="flex justify-between font-bold text-white"><span>{s.name} ({s.shift_code})</span><span className="font-mono text-cyan-400">{s.start_time} – {s.end_time} {s.is_overnight ? "(Overnight)" : ""}</span></div>
                <div className="text-slate-400">Grace Late: {s.grace_late_minutes}m | Grace Early: {s.grace_early_minutes}m | Full Day: {s.full_day_threshold_minutes}m | Half Day: {s.half_day_threshold_minutes}m | OT After: {s.overtime_threshold_minutes}m</div>
              </div>
            ))}
          </div>
          <div className="space-y-3 p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
            <h3 className="font-bold text-sm">Company Holidays</h3>
            <form onSubmit={handleAddHoliday} className="flex gap-2">
              <input type="date" required value={holidayForm.holiday_date} onChange={e => setHolidayForm({ ...holidayForm, holiday_date: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs" />
              <input type="text" required placeholder="Holiday name" value={holidayForm.name} onChange={e => setHolidayForm({ ...holidayForm, name: e.target.value })} className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs" />
              <button type="submit" className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">Add</button>
            </form>
            {holidays.map(h => (
              <div key={h.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center text-xs">
                <span><strong className="font-mono text-purple-300">{h.holiday_date}</strong> — {h.name}</span>
                <button type="button" onClick={async () => { await wfFetch(`/holidays/${h.id}`, { method: "DELETE" }); loadTab("shifts"); }} className="text-rose-400 text-[11px] cursor-pointer">Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. LEAVE MANAGEMENT */}
      {activeTab === "leaves" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {leavePolicies.map(p => (
              <div key={p.id} className="p-3 rounded-2xl bg-slate-900/70 border border-slate-800 text-xs">
                <div className="font-bold text-white">{p.name} ({p.leave_code})</div>
                <div className="text-slate-400 mt-1">Quota: {p.annual_quota} days/yr • {p.is_paid ? "Paid" : "Unpaid"}</div>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px]">
                <tr><th className="p-3">Employee</th><th className="p-3">Leave Type</th><th className="p-3">Dates (Days)</th><th className="p-3">Reason</th><th className="p-3">Stage</th><th className="p-3 text-right">Workflow Action</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {(leavesData.leaves || []).length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-slate-400">No leave applications submitted.</td></tr> : leavesData.leaves.map(l => (
                  <tr key={l.id}>
                    <td className="p-3 font-semibold text-white">{l.employee_name} ({l.employee_code})</td>
                    <td className="p-3">{l.leave_type_name}</td>
                    <td className="p-3 font-mono">{l.start_date} → {l.end_date} ({l.total_days}d)</td>
                    <td className="p-3 text-slate-300 max-w-[220px] truncate">{l.reason}</td>
                    <td className="p-3"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-amber-300 border border-slate-700">{l.status}</span></td>
                    <td className="p-3 text-right space-x-2">
                      {(l.status === "PENDING_MANAGER" || l.status === "PENDING_ADMIN") && (
                        <>
                          <button type="button" onClick={async () => { try { await wfFetch(`/leaves/${l.id}/review`, { method: "POST", body: JSON.stringify({ decision: "APPROVE", stage: l.status === "PENDING_MANAGER" ? "MANAGER" : "ADMIN_FINAL" }) }); toast.success("Leave updated"); loadTab("leaves"); } catch (err) { toast.error(err.message); } }} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] cursor-pointer">{l.status === "PENDING_MANAGER" ? "Mgr Approve" : "Admin Final Approve"}</button>
                          <button type="button" onClick={async () => { try { await wfFetch(`/leaves/${l.id}/review`, { method: "POST", body: JSON.stringify({ decision: "REJECT" }) }); toast.success("Leave rejected"); loadTab("leaves"); } catch (err) { toast.error(err.message); } }} className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px] cursor-pointer">Reject</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. DEVICE MANAGEMENT & TEST SANDBOX */}
      {activeTab === "devices" && (
        <div className="space-y-5">
          {provisionedSecretBanner && (
            <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-xs space-y-1">
              <div className="font-bold text-emerald-300">🔑 One-Time Device Secret Provisioned for {provisionedSecretBanner.serial}</div>
              <div className="font-mono text-white select-all">Secret: {provisionedSecretBanner.secret}</div>
              <div className="text-slate-300">Store this secret securely in your webhook/LAN connector. It will not be displayed again.</div>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-300">
              ZKTeco ADMS Cloud Push Base URL: <code className="bg-slate-900 px-2 py-1 rounded text-cyan-300">{typeof window !== "undefined" ? window.location.origin : ""}/iclock/cdata</code>
            </div>
            <button type="button" onClick={() => setDeviceModalOpen(true)} className="px-3.5 py-2 rounded-xl text-xs font-bold bg-primary text-slate-950 cursor-pointer">+ Register Biometric Device</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {devices.map(d => (
              <div key={d.id} className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5 text-xs">
                <div className="flex justify-between items-start">
                  <div><div className="font-bold text-sm text-white">{d.device_name}</div><div className="font-mono text-slate-400">SN: {d.serial_number} • Mode: {d.integration_mode}</div></div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${d.status === "online" ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"}`}>{d.status}</span>
                </div>
                <div className="text-slate-400">Vendor: {d.vendor} {d.model} • Location: {d.location} • Last Seen: {d.last_seen_at ? fmtIstTime(d.last_seen_at) : "Never"}</div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button type="button" onClick={async () => { await wfFetch(`/devices/${d.id}/command`, { method: "POST", body: JSON.stringify({ command: "INFO" }) }); toast.success("Queued INFO ping"); }} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 font-bold cursor-pointer">Ping Device</button>
                  <button type="button" onClick={async () => { const r = await wfFetch(`/devices/${d.id}`, { method: "PATCH", body: JSON.stringify({ rotate_secret: true }) }); setProvisionedSecretBanner({ serial: d.serial_number, secret: r.provisioned_secret_once }); }} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 font-bold cursor-pointer">Rotate Secret</button>
                  <a href={`/api/workforce/biometric/lan-connector-script?serial_number=${encodeURIComponent(d.serial_number)}`} target="_blank" rel="noreferrer" className="px-2.5 py-1 rounded-lg bg-cyan-900/40 border border-cyan-500/30 text-cyan-300 font-bold">⬇️ Download LAN Connector</a>
                </div>
              </div>
            ))}
          </div>

          {unmappedEvents.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/30 space-y-3 text-xs">
              <div className="font-bold text-amber-300">⚠️ Unmapped Biometric PINs Detected ({unmappedEvents.length} events)</div>
              <div className="flex flex-wrap gap-2 items-center">
                <input type="text" placeholder="Biometric PIN" value={resolvePinForm.biometric_pin} onChange={e => setResolvePinForm({ ...resolvePinForm, biometric_pin: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5" />
                <select value={resolvePinForm.employee_id} onChange={e => setResolvePinForm({ ...resolvePinForm, employee_id: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5">
                  <option value="">Select Employee...</option>
                  {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name} ({emp.employee_code})</option>)}
                </select>
                <button type="button" onClick={async () => { try { const r = await wfFetch("/unmapped-events/resolve", { method: "POST", body: JSON.stringify(resolvePinForm) }); toast.success(`Resolved ${r.resolved} events`); loadTab("devices"); } catch (e) { toast.error(e.message); } }} className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold cursor-pointer">Map PIN & Recalculate</button>
              </div>
            </div>
          )}

          {/* CLEARLY LABELLED ISOLATED TEST ENVIRONMENT */}
          <div className="p-4 rounded-2xl border-2 border-dashed border-purple-500/40 bg-purple-950/15 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] font-black uppercase">TEST ENVIRONMENT ONLY — NOT REAL ATTENDANCE</span>
                <h4 className="font-bold text-sm text-white mt-1">Biometric Device Punch Simulator (Isolated Sandbox)</h4>
              </div>
              <button type="button" onClick={async () => { await wfFetch("/sandbox/clear", { method: "DELETE" }); toast.success("Cleared sandbox logs"); loadTab("devices"); }} className="px-3 py-1 rounded-lg bg-slate-800 text-xs font-bold cursor-pointer">Clear Sandbox</button>
            </div>
            <form onSubmit={handleSimulateSandbox} className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              <input placeholder="Biometric PIN (e.g. 101)" required value={simForm.biometric_pin} onChange={e => setSimForm({ ...simForm, biometric_pin: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5" />
              <select value={simForm.punch_type} onChange={e => setSimForm({ ...simForm, punch_type: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5"><option value="IN">IN</option><option value="OUT">OUT</option></select>
              <select value={simForm.verify_mode} onChange={e => setSimForm({ ...simForm, verify_mode: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5"><option value="FACE">FACE</option><option value="FINGERPRINT">FINGERPRINT</option><option value="CARD">CARD</option></select>
              <button type="submit" className="sm:col-span-2 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold cursor-pointer">Simulate Test Punch</button>
            </form>
            {sandboxEvents.length > 0 && (
              <div className="space-y-1 max-h-36 overflow-y-auto text-[11px] font-mono">
                {sandboxEvents.map(ev => <div key={ev.id} className="p-2 rounded bg-slate-950/80 border border-purple-500/20 flex justify-between"><span>[SIMULATED] PIN {ev.biometric_pin} • {ev.punch_type} • {ev.verify_mode}</span><span>{fmtIstTime(ev.punch_time)}</span></div>)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 9. ATTENDANCE CORRECTIONS & AUDIT LOGS */}
      {activeTab === "corrections" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px]">
                <tr><th className="p-3">Employee</th><th className="p-3">Date</th><th className="p-3">Type</th><th className="p-3">Reason</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {corrections.length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-slate-400">No attendance correction requests.</td></tr> : corrections.map(c => (
                  <tr key={c.id}>
                    <td className="p-3 font-semibold text-white">{c.employee_name} ({c.employee_code})</td>
                    <td className="p-3 font-mono">{c.attendance_date}</td>
                    <td className="p-3">{c.adjustment_type} {c.requested_status ? `(${c.requested_status})` : ""}</td>
                    <td className="p-3 text-slate-300">{c.reason}</td>
                    <td className="p-3"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 border border-slate-700">{c.status}</span></td>
                    <td className="p-3 text-right space-x-2">
                      {c.status === "PENDING" && (
                        <>
                          <button type="button" onClick={async () => { await wfFetch(`/corrections/${c.id}/review`, { method: "POST", body: JSON.stringify({ decision: "APPROVE" }) }); toast.success("Correction approved & attendance recalculated"); loadTab("corrections"); }} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] cursor-pointer">Approve</button>
                          <button type="button" onClick={async () => { await wfFetch(`/corrections/${c.id}/review`, { method: "POST", body: JSON.stringify({ decision: "REJECT" }) }); toast.success("Correction rejected"); loadTab("corrections"); }} className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px] cursor-pointer">Reject</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
            <h3 className="font-bold text-sm">Immutable Attendance Audit Trail</h3>
            <div className="max-h-60 overflow-y-auto space-y-1.5 text-xs">
              {auditLogs.map(l => (
                <div key={l.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between gap-2">
                  <div><strong className="text-cyan-300">{l.action}</strong> by <span className="text-white">{l.actor_name}</span> ({l.actor_role}) — {l.reason || l.entity_type}</div>
                  <div className="font-mono text-slate-500 shrink-0">{fmtIstTime(l.created_at)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 10. REPORTS */}
      {activeTab === "reports" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-xs">
            <select value={reportState.type} onChange={e => setReportState(prev => ({ ...prev, type: e.target.value }))} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 font-bold">
              <option value="DAILY">Daily Attendance Report</option>
              <option value="MONTHLY">Monthly Attendance Report</option>
              <option value="LATE_ARRIVAL">Late-Arrival Report</option>
              <option value="ABSENTEE">Absentee & Missing Punch Report</option>
              <option value="WORKING_HOURS">Employee Working-Hour Report</option>
              <option value="DEPARTMENT_SUMMARY">Department-Wise Report</option>
              <option value="PAYROLL_STATEMENT">Payroll Attendance Statement</option>
            </select>
            <input type="date" value={reportState.date} onChange={e => setReportState(prev => ({ ...prev, date: e.target.value }))} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
            <select value={reportState.department} onChange={e => setReportState(prev => ({ ...prev, department: e.target.value }))} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2">{departments.map(d => <option key={d} value={d}>{d}</option>)}</select>
            <button type="button" onClick={() => loadTab("reports")} className="px-3.5 py-2 rounded-xl bg-primary text-slate-950 font-bold cursor-pointer">Generate</button>
            <button type="button" onClick={() => handleExportReport("pdf")} className="px-3.5 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer ml-auto">📄 Export PDF</button>
            <button type="button" onClick={() => handleExportReport("excel")} className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">📊 Export Excel</button>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-x-auto">
            {reportState.rows.length === 0 ? <div className="p-8 text-center text-xs text-slate-400">No rows for selected report filter.</div> : (
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px]"><tr>{Object.keys(reportState.rows[0]).slice(0, 9).map(k => <th key={k} className="p-3">{k.replace(/_/g, " ")}</th>)}</tr></thead>
                <tbody className="divide-y divide-slate-800/70">
                  {reportState.rows.map((r, i) => <tr key={i}>{Object.keys(reportState.rows[0]).slice(0, 9).map(k => <td key={k} className="p-3 font-mono">{String(r[k] ?? "")}</td>)}</tr>)}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* 11. PAYROLL INTEGRATION */}
      {activeTab === "payroll" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900/60 border border-slate-800 text-xs">
            <div className="flex items-center gap-2">
              <select value={payrollState.month} onChange={e => setPayrollState(p => ({ ...p, month: Number(e.target.value) }))} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2">{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>Month {i + 1}</option>)}</select>
              <input type="number" value={payrollState.year} onChange={e => setPayrollState(p => ({ ...p, year: Number(e.target.value) }))} className="w-24 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              <button type="button" onClick={async () => { try { const r = await wfFetch("/payroll-summary/generate", { method: "POST", body: JSON.stringify({ month: payrollState.month, year: payrollState.year, finalize: false }) }); toast.success("Generated monthly attendance summary"); setPayrollState(p => ({ ...p, records: r.records || [], unresolvedMissingPunches: r.unresolvedMissingPunches || 0 })); } catch (err) { toast.error(err.message); } }} className="px-3.5 py-2 rounded-xl bg-primary text-slate-950 font-bold cursor-pointer">Compute Monthly Summary</button>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={async () => { try { const r = await wfFetch("/payroll-summary/generate", { method: "POST", body: JSON.stringify({ month: payrollState.month, year: payrollState.year, finalize: true, sync_to_pocketbase: true }) }); toast.success(`Finalized & synced ${r.records?.length || 0} employees to Payroll`); loadTab("payroll"); } catch (err) { toast.error(err.message); } }} className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">🔒 Finalize & Sync to Payroll</button>
              <button type="button" onClick={() => navigate("/payroll")} className="px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-bold cursor-pointer">Open Payroll Hub ↗</button>
            </div>
          </div>
          {payrollState.unresolvedMissingPunches > 0 && (
            <div className="p-3.5 rounded-2xl bg-rose-950/30 border border-rose-500/40 text-xs text-rose-200">
              🛡️ <strong>Payroll Safeguard Active:</strong> {payrollState.unresolvedMissingPunches} unresolved missing-punch day(s) detected. Unverified missing punches are <strong>never auto-deducted</strong> from salary, and month finalization is blocked until resolved in Attendance Corrections.
            </div>
          )}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px]"><tr><th className="p-3">Employee</th><th className="p-3">Present</th><th className="p-3">Half</th><th className="p-3">Paid Leave</th><th className="p-3">Absent</th><th className="p-3">Missing Punch</th><th className="p-3">Payable Days</th><th className="p-3">OT Hours</th></tr></thead>
              <tbody className="divide-y divide-slate-800/70">
                {payrollState.records.map(r => (
                  <tr key={r.id}>
                    <td className="p-3 font-semibold text-white">{r.employee_name} ({r.employee_code})</td>
                    <td className="p-3 font-mono">{r.present_days}</td>
                    <td className="p-3 font-mono">{r.half_days}</td>
                    <td className="p-3 font-mono">{r.paid_leave_days}</td>
                    <td className="p-3 font-mono text-rose-400">{r.absent_days}</td>
                    <td className="p-3 font-mono text-amber-300">{r.missing_punch_days}</td>
                    <td className="p-3 font-mono font-bold text-emerald-400">{r.payable_days}</td>
                    <td className="p-3 font-mono">{r.overtime_hours}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Employee Modal */}
      {empModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEmployee} className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-3 text-xs">
            <h3 className="text-base font-bold text-white">{editingEmp ? "Edit Employee" : "Create Workforce Employee"}</h3>
            <div className="grid grid-cols-2 gap-3">
              <input required disabled={!!editingEmp} placeholder="Employee ID (e.g. E002) *" value={empForm.employee_code} onChange={e => setEmpForm({ ...empForm, employee_code: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              <input required placeholder="Full Name *" value={empForm.full_name} onChange={e => setEmpForm({ ...empForm, full_name: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              <input placeholder="Department" value={empForm.department} onChange={e => setEmpForm({ ...empForm, department: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              <input placeholder="Designation" value={empForm.designation} onChange={e => setEmpForm({ ...empForm, designation: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              <input placeholder="Phone" value={empForm.phone} onChange={e => setEmpForm({ ...empForm, phone: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              <input type="email" placeholder="Login Email (links Self Portal)" value={empForm.email} onChange={e => setEmpForm({ ...empForm, email: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              <input type="date" value={empForm.joining_date} onChange={e => setEmpForm({ ...empForm, joining_date: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              <input placeholder="Biometric Device PIN" value={empForm.biometric_pin} onChange={e => setEmpForm({ ...empForm, biometric_pin: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 font-mono" />
              <select value={empForm.default_shift_id} onChange={e => setEmpForm({ ...empForm, default_shift_id: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2">
                <option value="">Default Shift...</option>
                {shifts.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <input type="number" placeholder="Base Monthly Salary (₹)" value={empForm.base_monthly_salary} onChange={e => setEmpForm({ ...empForm, base_monthly_salary: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEmpModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-slate-950 font-bold cursor-pointer">Save Employee</button>
            </div>
          </form>
        </div>
      )}

      {/* Shift Modal */}
      {shiftModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleSaveShift} className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-3 text-xs">
            <h3 className="text-base font-bold text-white">Create Shift Policy</h3>
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Code (e.g. GEN_DAY)" value={shiftForm.shift_code} onChange={e => setShiftForm({ ...shiftForm, shift_code: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              <input required placeholder="Shift Name" value={shiftForm.name} onChange={e => setShiftForm({ ...shiftForm, name: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              <div><label className="text-slate-400 block mb-1">Start Time</label><input type="time" required value={shiftForm.start_time} onChange={e => setShiftForm({ ...shiftForm, start_time: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" /></div>
              <div><label className="text-slate-400 block mb-1">End Time</label><input type="time" required value={shiftForm.end_time} onChange={e => setShiftForm({ ...shiftForm, end_time: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" /></div>
              <div><label className="text-slate-400 block mb-1">Grace Late (mins)</label><input type="number" value={shiftForm.grace_late_minutes} onChange={e => setShiftForm({ ...shiftForm, grace_late_minutes: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" /></div>
              <div><label className="text-slate-400 block mb-1">Grace Early (mins)</label><input type="number" value={shiftForm.grace_early_minutes} onChange={e => setShiftForm({ ...shiftForm, grace_early_minutes: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" /></div>
              <div><label className="text-slate-400 block mb-1">Full Day (mins)</label><input type="number" value={shiftForm.full_day_threshold_minutes} onChange={e => setShiftForm({ ...shiftForm, full_day_threshold_minutes: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" /></div>
              <div><label className="text-slate-400 block mb-1">Weekly Offs (0=Sun..6=Sat)</label><input value={shiftForm.weekly_off_days} onChange={e => setShiftForm({ ...shiftForm, weekly_off_days: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" /></div>
            </div>
            <label className="flex items-center gap-2"><input type="checkbox" checked={shiftForm.is_overnight} onChange={e => setShiftForm({ ...shiftForm, is_overnight: e.target.checked })} /> Overnight Shift (spans midnight IST)</label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShiftModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-slate-950 font-bold cursor-pointer">Create Shift</button>
            </div>
          </form>
        </div>
      )}

      {/* Register Device Modal */}
      {deviceModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleRegisterDevice} className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-3 text-xs">
            <h3 className="text-base font-bold text-white">Register Biometric Terminal</h3>
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Device Name (e.g. Gate 1)" value={deviceForm.device_name} onChange={e => setDeviceForm({ ...deviceForm, device_name: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              <input required placeholder="Serial Number (SN) *" value={deviceForm.serial_number} onChange={e => setDeviceForm({ ...deviceForm, serial_number: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 font-mono" />
              <input placeholder="Location" value={deviceForm.location} onChange={e => setDeviceForm({ ...deviceForm, location: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              <select value={deviceForm.integration_mode} onChange={e => setDeviceForm({ ...deviceForm, integration_mode: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2">
                <option value="ADMS_PUSH">ADMS_PUSH (ZKTeco Cloud Push)</option>
                <option value="VENDOR_API">VENDOR_API (REST / Webhook)</option>
                <option value="LAN_CONNECTOR">LAN_CONNECTOR (Offline Relay)</option>
              </select>
              <input placeholder="Vendor (e.g. ZKTeco)" value={deviceForm.vendor} onChange={e => setDeviceForm({ ...deviceForm, vendor: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
              <input placeholder="Model (TBD)" value={deviceForm.model} onChange={e => setDeviceForm({ ...deviceForm, model: e.target.value })} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDeviceModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-slate-950 font-bold cursor-pointer">Register Terminal</button>
            </div>
          </form>
        </div>
      )}

      {/* Override Attendance Modal */}
      {overrideModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={async e => { e.preventDefault(); try { await wfFetch("/attendance/override", { method: "POST", body: JSON.stringify({ employee_id: overrideModal.employee_id, attendance_date: overrideModal.attendance_date, requested_status: overrideForm.requested_status, requested_in_at: overrideForm.requested_in_at || undefined, requested_out_at: overrideForm.requested_out_at || undefined, reason: overrideForm.reason }) }); toast.success("Attendance corrected & audited"); setOverrideModal(null); loadTab("records"); } catch (err) { toast.error(err.message); } }} className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-3 text-xs">
            <h3 className="text-base font-bold text-white">Manual Attendance Override ({overrideModal.employee_name})</h3>
            <div className="text-slate-400">Date: {overrideModal.attendance_date} • All overrides are logged immutably.</div>
            <select value={overrideForm.requested_status} onChange={e => setOverrideForm({ ...overrideForm, requested_status: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2">
              {["PRESENT", "HALF_DAY", "LEAVE", "WEEKLY_OFF", "HOLIDAY", "ABSENT", "ON_TRIP"].map(st => <option key={st} value={st}>{st}</option>)}
            </select>
            <textarea required rows={3} placeholder="Mandatory Audit Reason *" value={overrideForm.reason} onChange={e => setOverrideForm({ ...overrideForm, reason: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOverrideModal(null)} className="px-4 py-2 rounded-xl bg-slate-800 cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold cursor-pointer">Apply Audited Correction</button>
            </div>
          </form>
        </div>
      )}

      {/* Punch Drawer */}
      {punchDrawer && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex justify-between"><h3 className="text-sm font-bold text-white">Biometric Punches — {punchDrawer.row.attendance_date}</h3><button type="button" onClick={() => setPunchDrawer(null)} className="text-slate-400 cursor-pointer">Close</button></div>
            {punchDrawer.punches.length === 0 ? <p className="text-slate-400">No raw biometric punches for this date.</p> : punchDrawer.punches.map(p => (
              <div key={p.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between font-mono"><span>{fmtIstTime(p.punch_time)} ({p.punch_type})</span><span>{p.verify_mode} • {p.device_serial}</span></div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
