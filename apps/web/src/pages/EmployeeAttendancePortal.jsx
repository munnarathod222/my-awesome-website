import { r as React } from "./vendor-react-Bs5V2qFE.js";
import { a9 as apiClient, u as useAuth, t as toast } from "./index-DLxf9dwO.js";
import { g as generatePdf, a as generateExcel, d as downloadBlob } from "./downloadUtils-2aSgxB0V.js";

const { useState, useEffect, useMemo, useCallback } = React;

const STATUS_BADGES = {
  PRESENT: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  HALF_DAY: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  ABSENT: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  LEAVE: "bg-sky-500/15 text-sky-400 border-sky-500/30",
  WEEKLY_OFF: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  HOLIDAY: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  MISSING_PUNCH: "bg-red-500/20 text-red-300 border-red-500/40",
  ON_TRIP: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
};

function todayIst() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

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
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

async function meFetch(path, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (opts.body && !(opts.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  const res = await apiClient.fetch(`/workforce/me${path}`, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.code = data.code;
    err.status = res.status;
    throw err;
  }
  return data;
}

export default function EmployeeAttendancePortal() {
  const { currentUser } = useAuth();
  const nowIst = todayIst();
  const [year, setYear] = useState(Number(nowIst.slice(0, 4)));
  const [month, setMonth] = useState(Number(nowIst.slice(5, 7)));
  const [activeTab, setActiveTab] = useState("attendance");
  const [loading, setLoading] = useState(true);
  const [profileErr, setProfileErr] = useState(null);

  const [profile, setProfile] = useState({ employee: null, shift: null, leaveBalances: [], leavePolicies: [] });
  const [attendance, setAttendance] = useState({ daily: [], punches: [], holidays: [] });
  const [leavesData, setLeavesData] = useState({ leaves: [], balances: [], policies: [] });
  const [corrections, setCorrections] = useState([]);

  const [leaveForm, setLeaveForm] = useState({ leave_code: "CL", start_date: nowIst, end_date: nowIst, is_half_day: false, reason: "" });
  const [corrForm, setCorrForm] = useState({
    attendance_date: nowIst,
    adjustment_type: "MISSING_PUNCH",
    requested_in_local: "",
    requested_out_local: "",
    requested_status: "PRESENT",
    reason: "",
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setProfileErr(null);
    try {
      const [prof, att, lv, corr] = await Promise.all([
        meFetch("/profile"),
        meFetch(`/attendance?year=${year}&month=${month}`),
        meFetch(`/leaves?year=${year}`),
        meFetch("/corrections"),
      ]);
      setProfile(prof);
      setAttendance(att);
      setLeavesData(lv);
      setCorrections(corr.corrections || []);
      if (lv.policies?.length && !leaveForm.leave_code) {
        setLeaveForm(prev => ({ ...prev, leave_code: lv.policies[0].leave_code }));
      }
    } catch (err) {
      setProfileErr(err);
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const monthStats = useMemo(() => {
    const daily = attendance.daily || [];
    return daily.reduce(
      (acc, r) => {
        if (r.status === "PRESENT") acc.present += 1;
        else if (r.status === "HALF_DAY") acc.halfDay += 1;
        else if (r.status === "ABSENT") acc.absent += 1;
        else if (r.status === "LEAVE") acc.leave += 1;
        else if (r.status === "MISSING_PUNCH") acc.missing += 1;
        if (r.is_late) acc.late += 1;
        acc.workMins += Number(r.total_work_minutes || 0);
        acc.otMins += Number(r.overtime_minutes || 0);
        return acc;
      },
      { present: 0, halfDay: 0, absent: 0, leave: 0, missing: 0, late: 0, workMins: 0, otMins: 0 }
    );
  }, [attendance.daily]);

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    try {
      await meFetch("/leaves", { method: "POST", body: JSON.stringify(leaveForm) });
      toast.success("Leave application submitted for Manager / Admin approval");
      setLeaveForm(prev => ({ ...prev, reason: "" }));
      loadAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleCancelLeave = async (id) => {
    try {
      await meFetch(`/leaves/${id}/cancel`, { method: "POST" });
      toast.success("Leave request cancelled");
      loadAll();
    } catch (err) { toast.error(err.message); }
  };

  const toIstIsoOrNull = (dateStr, timeStr) => {
    if (!dateStr || !timeStr) return null;
    return `${dateStr}T${timeStr}:00+05:30`;
  };

  const handleRequestCorrection = async (e) => {
    e.preventDefault();
    try {
      await meFetch("/corrections", {
        method: "POST",
        body: JSON.stringify({
          attendance_date: corrForm.attendance_date,
          adjustment_type: corrForm.adjustment_type,
          requested_in_at: toIstIsoOrNull(corrForm.attendance_date, corrForm.requested_in_local),
          requested_out_at: toIstIsoOrNull(corrForm.attendance_date, corrForm.requested_out_local),
          requested_status: corrForm.requested_status,
          reason: corrForm.reason,
        }),
      });
      toast.success("Correction request submitted for Admin review");
      setCorrForm(prev => ({ ...prev, requested_in_local: "", requested_out_local: "", reason: "" }));
      loadAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleDownloadStatement = (format) => {
    const daily = attendance.daily || [];
    if (!daily.length) return toast.error("No attendance records in this month to export");
    const emp = profile.employee;
    const rows = daily.map(r => ({
      date: r.attendance_date,
      status: r.status,
      first_in: fmtIstTime(r.first_in_at),
      last_out: fmtIstTime(r.last_out_at),
      work_hours: fmtMins(r.total_work_minutes),
      overtime: fmtMins(r.overtime_minutes),
      late_minutes: r.late_minutes || 0,
      early_exit_minutes: r.early_exit_minutes || 0,
      remarks: r.remarks || "",
    }));
    const fname = `JBC_Statement_${emp?.employee_code || "EMP"}_${year}_${String(month).padStart(2, "0")}`;
    const cols = Object.keys(rows[0]).map(k => ({ header: k.replace(/_/g, " ").toUpperCase(), key: k }));
    try {
      if (format === "pdf") {
        const blob = generatePdf(rows, fname, {
          type: "generic",
          title: `Attendance Statement — ${emp?.full_name || ""} (${emp?.employee_code || ""}) • ${year}-${String(month).padStart(2, "0")}`,
          columns: cols,
        });
        downloadBlob(blob, `${fname}.pdf`);
      } else {
        const blob = generateExcel(rows, fname, "MyAttendance");
        downloadBlob(blob, `${fname}.xlsx`);
      }
      toast.success(`Downloaded ${format.toUpperCase()} attendance statement`);
    } catch (err) { toast.error(err.message); }
  };

  if (profileErr && !loading) {
    return (
      <div className="p-6 max-w-3xl mx-auto text-slate-100">
        <div className="p-6 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-3">
          <h1 className="text-xl font-black text-amber-300">My Attendance Portal</h1>
          <p className="text-sm text-slate-300">{profileErr.message}</p>
          <p className="text-xs text-slate-400">Logged in as: <strong className="text-white">{currentUser?.email || currentUser?.name || "Staff"}</strong>. Only your own employee profile linked by HR/Admin can be viewed here.</p>
          <button type="button" onClick={loadAll} className="px-4 py-2 rounded-xl bg-primary text-slate-950 text-xs font-bold cursor-pointer">Retry Connection</button>
        </div>
      </div>
    );
  }

  const emp = profile.employee;
  const shift = profile.shift;

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5 text-slate-100">
      {/* Header Card */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-white">My Attendance & Leave Portal</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">IST (Asia/Kolkata)</span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">Private Self-Service</span>
          </div>
          {emp ? (
            <p className="text-xs text-slate-300 mt-1.5">
              <strong className="text-white">{emp.full_name}</strong> ({emp.employee_code}) • {emp.department} • {emp.designation || "Staff"} • Shift: <strong className="text-cyan-300">{shift ? `${shift.name} (${shift.start_time}–${shift.end_time})` : "Standard"}</strong>
            </p>
          ) : <p className="text-xs text-slate-400 mt-1">Loading employee profile...</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={month} onChange={e => setMonth(Number(e.target.value))} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 font-semibold">
            {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>Month {i + 1}</option>)}
          </select>
          <input type="number" value={year} onChange={e => setYear(Number(e.target.value))} className="w-24 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 font-semibold" />
          <button type="button" onClick={() => handleDownloadStatement("pdf")} className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer">📄 PDF Statement</button>
          <button type="button" onClick={() => handleDownloadStatement("excel")} className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer">📊 Excel</button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: "Present Days", val: monthStats.present, tone: "text-emerald-400" },
          { label: "Half Days", val: monthStats.halfDay, tone: "text-amber-300" },
          { label: "Absent", val: monthStats.absent, tone: "text-rose-400" },
          { label: "On Leave", val: monthStats.leave, tone: "text-sky-300" },
          { label: "Missing Punch", val: monthStats.missing, tone: "text-red-400" },
          { label: "Late Arrivals", val: monthStats.late, tone: "text-amber-400" },
          { label: "Total Work / OT", val: `${fmtMins(monthStats.workMins)} (+${fmtMins(monthStats.otMins)})`, tone: "text-cyan-300" },
        ].map(k => (
          <div key={k.label} className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800">
            <div className="text-[11px] text-slate-400 font-semibold">{k.label}</div>
            <div className={`text-lg font-black mt-1 ${k.tone}`}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: "attendance", label: "📋 Monthly Log & Hours" },
          { id: "calendar", label: "📅 Calendar View" },
          { id: "leaves", label: "🌴 Leave & Balances" },
          { id: "corrections", label: "🛠️ Missing-Punch Corrections" },
        ].map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer shrink-0 ${activeTab === t.id ? "bg-primary text-slate-950 border-primary" : "bg-slate-900/70 text-slate-300 border-slate-800 hover:border-slate-700"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Daily Attendance Log + Raw Biometric Punches */}
      {activeTab === "attendance" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px]">
                <tr><th className="p-3">Date</th><th className="p-3">First In</th><th className="p-3">Last Out</th><th className="p-3">Working Hours</th><th className="p-3">Late / Early</th><th className="p-3">Status</th><th className="p-3">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {(attendance.daily || []).length === 0 ? (
                  <tr><td colSpan={7} className="p-8 text-center text-slate-400">{loading ? "Loading attendance..." : "No daily attendance records for this month yet."}</td></tr>
                ) : attendance.daily.map(r => (
                  <tr key={r.id}>
                    <td className="p-3 font-mono font-semibold text-white">{r.attendance_date}</td>
                    <td className="p-3 font-mono">{fmtIstTime(r.first_in_at)}</td>
                    <td className="p-3 font-mono">{fmtIstTime(r.last_out_at)}</td>
                    <td className="p-3 font-mono">{fmtMins(r.total_work_minutes)} {r.overtime_minutes > 0 ? <span className="text-emerald-400">(+{fmtMins(r.overtime_minutes)} OT)</span> : ""}</td>
                    <td className="p-3 text-slate-300">{r.is_late ? `${r.late_minutes}m late` : "On time"}{r.is_early_departure ? ` • ${r.early_exit_minutes}m early` : ""}</td>
                    <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGES[r.status] || ""}`}>{r.status}</span></td>
                    <td className="p-3">
                      {(r.status === "MISSING_PUNCH" || r.status === "ABSENT" || r.is_late) && (
                        <button
                          type="button"
                          onClick={() => { setCorrForm(prev => ({ ...prev, attendance_date: r.attendance_date, adjustment_type: r.status === "MISSING_PUNCH" ? "MISSING_PUNCH" : "TIME_OVERRIDE" })); setActiveTab("corrections"); }}
                          className="text-amber-400 hover:underline font-bold cursor-pointer"
                        >
                          Request Correction
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
            <h3 className="font-bold text-sm text-white">Verified Biometric Punches ({(attendance.punches || []).length})</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto text-xs">
              {(attendance.punches || []).map(p => (
                <div key={p.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
                  <div>
                    <div className="font-mono font-bold text-white">{p.punch_date_ist} • {fmtIstTime(p.punch_time)}</div>
                    <div className="text-[11px] text-slate-400">{p.verify_mode} • {p.punch_type} • SN: {p.device_serial || "Manual"}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Calendar View */}
      {activeTab === "calendar" && (
        <div className="grid grid-cols-7 gap-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => <div key={d} className="text-center text-[11px] font-bold text-slate-400 py-1">{d}</div>)}
          {(() => {
            const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
            const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
            const cells = [];
            for (let i = 0; i < firstWeekday; i++) cells.push(<div key={`empty-${i}`} className="min-h-[82px] rounded-xl bg-slate-950/30" />);
            for (let d = 1; d <= daysInMonth; d++) {
              const ds = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
              const rec = (attendance.daily || []).find(r => r.attendance_date === ds);
              const hol = (attendance.holidays || []).find(h => h.holiday_date === ds);
              cells.push(
                <div key={ds} className="min-h-[82px] p-2 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-col justify-between">
                  <div className="flex justify-between items-center text-xs font-bold"><span>{d}</span>{hol && <span className="text-[9px] text-purple-300 bg-purple-500/20 px-1 rounded">{hol.name}</span>}</div>
                  {rec ? (
                    <div className="space-y-1">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold border ${STATUS_BADGES[rec.status] || ""}`}>{rec.status}</span>
                      <div className="text-[10px] font-mono text-slate-400">{fmtMins(rec.total_work_minutes)}</div>
                    </div>
                  ) : <span className="text-[10px] text-slate-600">—</span>}
                </div>
              );
            }
            return cells;
          })()}
        </div>
      )}

      {/* Tab 3: Leave Balances & Application */}
      {activeTab === "leaves" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(leavesData.policies || []).map(pol => {
              const bal = (leavesData.balances || []).find(b => b.leave_code === pol.leave_code);
              const avail = bal ? Number(bal.allocated_days) + Number(bal.carried_forward_days || 0) - Number(bal.used_days) - Number(bal.pending_days) : pol.annual_quota;
              return (
                <div key={pol.leave_code} className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
                  <div className="text-xs font-bold text-slate-300">{pol.name} ({pol.leave_code})</div>
                  <div className="text-2xl font-black text-sky-300 mt-1">{avail} <span className="text-xs font-normal text-slate-400">days available</span></div>
                  <div className="text-[11px] text-slate-400 mt-1">Used: {bal?.used_days || 0} • Pending: {bal?.pending_days || 0}</div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <form onSubmit={handleApplyLeave} className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3 text-xs">
              <h3 className="font-bold text-sm text-white">Apply for Leave</h3>
              <div>
                <label className="block text-slate-400 mb-1">Leave Category</label>
                <select value={leaveForm.leave_code} onChange={e => setLeaveForm(p => ({ ...p, leave_code: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2">
                  {(leavesData.policies || []).map(p => <option key={p.leave_code} value={p.leave_code}>{p.name} ({p.leave_code})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="block text-slate-400 mb-1">Start Date</label><input type="date" required value={leaveForm.start_date} onChange={e => setLeaveForm(p => ({ ...p, start_date: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" /></div>
                <div><label className="block text-slate-400 mb-1">End Date</label><input type="date" required value={leaveForm.end_date} onChange={e => setLeaveForm(p => ({ ...p, end_date: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" /></div>
              </div>
              <label className="flex items-center gap-2 text-slate-300"><input type="checkbox" checked={leaveForm.is_half_day} onChange={e => setLeaveForm(p => ({ ...p, is_half_day: e.target.checked }))} /> Half-day leave (0.5 day)</label>
              <div><label className="block text-slate-400 mb-1">Reason</label><textarea required rows={3} value={leaveForm.reason} onChange={e => setLeaveForm(p => ({ ...p, reason: e.target.value }))} placeholder="Reason for leave..." className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" /></div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-primary text-slate-950 font-bold cursor-pointer">Submit Leave Application</button>
            </form>

            <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px]">
                  <tr><th className="p-3">Dates</th><th className="p-3">Category</th><th className="p-3">Days</th><th className="p-3">Status</th><th className="p-3 text-right">Action</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {(leavesData.leaves || []).length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-slate-400">No leave requests submitted yet.</td></tr> : leavesData.leaves.map(l => (
                    <tr key={l.id}>
                      <td className="p-3 font-mono">{l.start_date} → {l.end_date}</td>
                      <td className="p-3 font-bold">{l.leave_code}</td>
                      <td className="p-3">{l.total_days}</td>
                      <td className="p-3"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 border border-slate-700">{l.status}</span></td>
                      <td className="p-3 text-right">
                        {(l.status === "PENDING_MANAGER" || l.status === "PENDING_ADMIN") && (
                          <button type="button" onClick={() => handleCancelLeave(l.id)} className="text-rose-400 hover:underline font-bold cursor-pointer">Cancel</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Missing-Punch & Attendance Corrections */}
      {activeTab === "corrections" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleRequestCorrection} className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3 text-xs">
            <h3 className="font-bold text-sm text-white">Request Attendance Correction</h3>
            <div><label className="block text-slate-400 mb-1">Attendance Date</label><input type="date" required value={corrForm.attendance_date} onChange={e => setCorrForm(p => ({ ...p, attendance_date: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" /></div>
            <div>
              <label className="block text-slate-400 mb-1">Correction Type</label>
              <select value={corrForm.adjustment_type} onChange={e => setCorrForm(p => ({ ...p, adjustment_type: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2">
                <option value="MISSING_PUNCH">Missing Punch (In / Out)</option>
                <option value="TIME_OVERRIDE">Punch Time Correction</option>
                <option value="MARK_PRESENT">Mark Full Day Present (On-Duty / Field)</option>
                <option value="HALF_DAY">Mark Half Day</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="block text-slate-400 mb-1">Requested In (IST)</label><input type="time" value={corrForm.requested_in_local} onChange={e => setCorrForm(p => ({ ...p, requested_in_local: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" /></div>
              <div><label className="block text-slate-400 mb-1">Requested Out (IST)</label><input type="time" value={corrForm.requested_out_local} onChange={e => setCorrForm(p => ({ ...p, requested_out_local: e.target.value }))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" /></div>
            </div>
            <div><label className="block text-slate-400 mb-1">Detailed Reason *</label><textarea required rows={3} value={corrForm.reason} onChange={e => setCorrForm(p => ({ ...p, reason: e.target.value }))} placeholder="Explain why biometric punch was missed or needs adjustment..." className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2" /></div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer">Submit Correction Request</button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px]">
                <tr><th className="p-3">Date</th><th className="p-3">Type</th><th className="p-3">Reason</th><th className="p-3">Status</th><th className="p-3">Review Remark</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {corrections.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-slate-400">No correction requests submitted yet.</td></tr> : corrections.map(c => (
                  <tr key={c.id}>
                    <td className="p-3 font-mono">{c.attendance_date}</td>
                    <td className="p-3 font-bold">{c.adjustment_type}</td>
                    <td className="p-3 text-slate-300">{c.reason}</td>
                    <td className="p-3"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 border border-slate-700">{c.status}</span></td>
                    <td className="p-3 text-slate-400">{c.review_remark || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
