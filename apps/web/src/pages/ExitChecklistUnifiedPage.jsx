import React from "react";
import apiClient from "@/lib/apiServerClient.js";
import { useAuth } from "@/contexts/AuthContext.jsx";
import { toast } from "sonner";
import pbClient from "@/lib/pocketbaseClient.js";
import { generatePDF as generatePdf } from "@/lib/downloadUtils.js";

const { useState, useEffect, useMemo, useCallback } = React;

function fmtInr(n) {
  return `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

async function exitFetch(path, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (opts.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  const res = await apiClient.fetch(`/hr-compliance${path}`, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

export default function ExitChecklistUnifiedPage() {
  const { currentUser } = useAuth();
  const [topTab, setTopTab] = useState("employee-exit");
  const [employees, setEmployees] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [pastChecklists, setPastChecklists] = useState([]);
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [prefill, setPrefill] = useState(null);
  const [loadingPrefill, setLoadingPrefill] = useState(false);

  // Editable Exit Form State
  const [exitMeta, setExitMeta] = useState({
    checklistId: null,
    exitType: "Relieved",
    exitReason: "Resignation",
    exitDate: new Date().toISOString().slice(0, 10),
    unassign_vehicle: true,
    remarks: "All company assets accounted for, access revoked, advances adjusted, and final F&F calculated.",
  });

  const [assetItems, setAssetItems] = useState([]);
  const [accessState, setAccessState] = useState({
    revoke_portal: true,
    deactivate_biometric: true,
    unlink_whatsapp: true,
    vehicle_keys_tools_verified: true,
  });
  const [financials, setFinancials] = useState({
    proRataSalary: 0,
    bonusOrLeaveEncashment: 0,
    pendingAdvances: 0,
    deductions: 0,
    paymentMode: "Bank Transfer (NEFT)",
    disbursementStatus: "paid",
  });
  const [reassignedDriverId, setReassignedDriverId] = useState("");
  const [saving, setSaving] = useState(false);

  // Tab 2: Vehicle Dispatch Inspection (preserved cleanly)
  const [inspectionData, setInspectionData] = useState({
    truck_id: "",
    odometer: "",
    fuelLevel: "100% Full",
    tyreCondition: "Good - Road Ready",
    notes: "",
  });
  const [submittingInspection, setSubmittingInspection] = useState(false);

  const loadBaseline = useCallback(async () => {
    try {
      const [emps, trks, chkRes] = await Promise.all([
        pbClient.collection("employees").getFullList({ sort: "name", $autoCancel: false }).catch(() => []),
        pbClient.collection("trucks").getFullList({ sort: "truck_number", $autoCancel: false }).catch(() => []),
        exitFetch("/exit-checklists").catch(() => ({ checklists: [] })),
      ]);
      setEmployees(Array.isArray(emps) ? emps : []);
      setTrucks(Array.isArray(trks) ? trks : []);
      setPastChecklists(chkRes.checklists || []);
    } catch (err) {
      toast.error(err.message || "Failed to load exit checklist workspace");
    }
  }, []);

  useEffect(() => {
    loadBaseline();
  }, [loadBaseline]);

  const activeEmployees = useMemo(
    () =>
      employees.filter(
        (e) => !["relieved", "terminated", "inactive", "exited"].includes(String(e.active_status || "active").toLowerCase())
      ),
    [employees]
  );

  const handleSelectEmployee = async (empId) => {
    setSelectedEmpId(empId);
    setPrefill(null);
    if (!empId) return;
    setLoadingPrefill(true);
    try {
      const data = await exitFetch(`/exit-checklists/prefill/${empId}`);
      setPrefill(data);
      const ex = data.existingChecklist;
      if (ex) {
        setExitMeta({
          checklistId: ex.id,
          exitType: ex.exit_type || "Relieved",
          exitReason: ex.separation_reason || "Resignation",
          exitDate: ex.exit_date || new Date().toISOString().slice(0, 10),
          unassign_vehicle: true,
          remarks: ex.remarks || "",
        });
        setAssetItems(Array.isArray(ex.asset_recovery_items) && ex.asset_recovery_items.length > 0 ? ex.asset_recovery_items : data.assignedAssets || []);
        const fp = ex.final_payroll_state || {};
        setFinancials({
          proRataSalary: Number(fp.proRataSalary ?? data.payrollPrefill?.proRataSalary ?? 0),
          bonusOrLeaveEncashment: Number(fp.bonusOrLeaveEncashment ?? 0),
          pendingAdvances: Number(ex.pending_advances_total ?? data.payrollPrefill?.pendingAdvancesTotal ?? 0),
          deductions: Number(fp.otherDeductions ?? 0),
          paymentMode: fp.paymentMode || "Bank Transfer (NEFT)",
          disbursementStatus: fp.disbursementStatus || "paid",
        });
      } else {
        setExitMeta({
          checklistId: null,
          exitType: "Relieved",
          exitReason: "Resignation",
          exitDate: new Date().toISOString().slice(0, 10),
          unassign_vehicle: true,
          remarks: "All company assets accounted for, access revoked, advances adjusted, and final F&F calculated.",
        });
        setAssetItems(data.assignedAssets || []);
        setFinancials({
          proRataSalary: Number(data.payrollPrefill?.proRataSalary || 0),
          bonusOrLeaveEncashment: 0,
          pendingAdvances: Number(data.payrollPrefill?.pendingAdvancesTotal || 0),
          deductions: 0,
          paymentMode: "Bank Transfer (NEFT)",
          disbursementStatus: "paid",
        });
      }
    } catch (err) {
      toast.error(err.message || "Could not prefill employee exit details");
    } finally {
      setLoadingPrefill(false);
    }
  };

  const setAssetResolution = (assetId, resolution) => {
    setAssetItems((prev) =>
      prev.map((it) => {
        if (it.asset_id !== assetId) return it;
        return {
          ...it,
          resolution,
          deduction_amount: resolution === "deduct_cost" ? Number(it.deduction_amount || it.asset_value || 0) : 0,
        };
      })
    );
  };

  const setAssetDeductionAmount = (assetId, val) => {
    setAssetItems((prev) =>
      prev.map((it) => (it.asset_id === assetId ? { ...it, deduction_amount: Math.max(0, Number(val || 0)) } : it))
    );
  };

  const assetTotals = useMemo(() => {
    const pendingCount = assetItems.filter((a) => a.resolution === "pending").length;
    const deductTotal = assetItems.reduce(
      (s, a) => s + (a.resolution === "deduct_cost" ? Number(a.deduction_amount ?? a.asset_value ?? 0) : 0),
      0
    );
    const returnedCount = assetItems.filter((a) => a.resolution === "returned").length;
    const deductCount = assetItems.filter((a) => a.resolution === "deduct_cost").length;
    return { pendingCount, deductTotal, returnedCount, deductCount };
  }, [assetItems]);

  const netSettlement = useMemo(() => {
    return (
      Number(financials.proRataSalary || 0) +
      Number(financials.bonusOrLeaveEncashment || 0) -
      Number(financials.pendingAdvances || 0) -
      Number(assetTotals.deductTotal || 0) -
      Number(financials.deductions || 0)
    );
  }, [financials, assetTotals.deductTotal]);

  const handleSaveDraft = async () => {
    if (!selectedEmpId) return toast.error("Select an employee first.");
    setSaving(true);
    try {
      const res = await exitFetch("/exit-checklists/draft", {
        method: "POST",
        body: JSON.stringify({
          checklistId: exitMeta.checklistId,
          employeeId: selectedEmpId,
          supabaseEmployeeId: prefill?.employee?.supabase_id || null,
          exitType: exitMeta.exitType,
          exitReason: exitMeta.exitReason,
          exitDate: exitMeta.exitDate,
          assetRecoveryItems: assetItems,
          accessRevocation: { ...accessState, portalUserId: prefill?.portalAccess?.userId || null },
          financialSettlement: { ...financials, netSettlementAmount: netSettlement },
          remarks: exitMeta.remarks,
        }),
      });
      setExitMeta((prev) => ({ ...prev, checklistId: res.checklist?.id || prev.checklistId }));
      toast.success("Exit checklist progress saved!");
      await loadBaseline();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleFinalizeExit = async (e) => {
    e.preventDefault();
    if (!selectedEmpId || !prefill?.employee) return toast.error("Select an employee to offboard.");
    if (assetTotals.pendingCount > 0) {
      return toast.error(`${assetTotals.pendingCount} assigned asset(s) are still Pending. Mark each item Returned or Deduct Value from Salary.`);
    }
    setSaving(true);
    try {
      const repDriver = employees.find((x) => x.id === reassignedDriverId);
      const res = await exitFetch("/exit-checklists/finalize", {
        method: "POST",
        body: JSON.stringify({
          checklistId: exitMeta.checklistId,
          employeeId: selectedEmpId,
          exitType: exitMeta.exitType,
          exitReason: exitMeta.exitReason,
          exitDate: exitMeta.exitDate,
          unassign_vehicle: exitMeta.unassign_vehicle,
          assetRecoveryItems: assetItems,
          accessRevocation: { ...accessState, portalUserId: prefill?.portalAccess?.userId || null },
          operationalHandover: reassignedDriverId ? { reassignedDriverId, reassignedDriverName: repDriver?.name || "" } : {},
          financialSettlement: {
            proRataSalary: Number(financials.proRataSalary || 0),
            bonusOrLeaveEncashment: Number(financials.bonusOrLeaveEncashment || 0),
            pendingAdvances: Number(financials.pendingAdvances || 0),
            deductions: Number(financials.deductions || 0),
            paymentMode: financials.paymentMode,
            disbursementStatus: financials.disbursementStatus,
          },
          remarks: exitMeta.remarks,
        }),
      });
      toast.success(res.message || "Employee exit clearance completed!");

      // Generate official No-Dues Clearance PDF
      generatePdf({
        title: `Official Employee Exit & No-Dues Certificate`,
        subtitle: `${prefill.employee.name} (${prefill.employee.employee_code}) | Cleared By ${currentUser?.name || "HR"} | ${exitMeta.exitDate}`,
        columns: ["Clearance Head", "Details / Status", "Amount / Recovery (₹)"],
        rows: [
          ["Separation Type & Reason", `${exitMeta.exitType} — ${exitMeta.exitReason}`, "CLEARED"],
          ["Assigned Company Assets", `${assetItems.length} item(s) checked (${assetTotals.returnedCount} Returned, ${assetTotals.deductCount} Deducted)`, assetTotals.deductTotal > 0 ? `-${fmtInr(assetTotals.deductTotal)}` : "₹0"],
          ["Access & Biometric Revocation", res.portalRevokeNote || "Portal, Biometric & App Access Disabled", "REVOKED"],
          ["Pro-Rata Salary + Encashment", `Earned F&F Gross`, fmtInr(Number(financials.proRataSalary || 0) + Number(financials.bonusOrLeaveEncashment || 0))],
          ["Outstanding Advances Adjusted", `${prefill.openAdvances?.length || 0} open advance(s)`, `-${fmtInr(financials.pendingAdvances)}`],
          ["Unreturned Asset Salary Recovery", `${assetTotals.deductCount} unreturned/damaged asset(s)`, `-${fmtInr(assetTotals.deductTotal)}`],
          ["Other Penalties / Deductions", exitMeta.remarks || "Other adjustments", `-${fmtInr(financials.deductions)}`],
          ["FINAL NET F&F SETTLEMENT", `Mode: ${financials.paymentMode}`, fmtInr(res.financialSummary?.netSettlementAmount ?? netSettlement)],
        ],
        filename: `Exit_NoDues_${(prefill.employee.name || "Employee").replace(/\s+/g, "_")}_${exitMeta.exitDate}.pdf`,
      });

      setSelectedEmpId("");
      setPrefill(null);
      await loadBaseline();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleVehicleAuditSubmit = async (e) => {
    e.preventDefault();
    if (!inspectionData.truck_id) return toast.error("Select a vehicle");
    setSubmittingInspection(true);
    try {
      await pbClient.collection("exit_audits").create({
        truck_id: inspectionData.truck_id,
        audit_date: new Date().toISOString(),
        body_damages_notes: `Dispatch Inspection | Odometer: ${inspectionData.odometer || "N/A"} | Fuel: ${inspectionData.fuelLevel} | Tyres: ${inspectionData.tyreCondition}. ${inspectionData.notes || ""}`,
        status: "Cleared",
      }, { $autoCancel: false });
      toast.success("Vehicle dispatch inspection logged cleanly!");
      setInspectionData({ truck_id: "", odometer: "", fuelLevel: "100% Full", tyreCondition: "Good - Road Ready", notes: "" });
    } catch (err) {
      toast.error(err.message || "Failed to save inspection");
    } finally {
      setSubmittingInspection(false);
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-5 text-slate-100 max-w-7xl mx-auto">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-white">Employee Exit Checklist &amp; Audit</h1>
          <p className="text-xs text-slate-400 mt-1">
            Recover company assets (with automatic salary deduction for unreturned items), revoke portal/biometric access, settle advances &amp; complete final payroll.
          </p>
        </div>
        <div className="flex gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button onClick={() => setTopTab("employee-exit")} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${topTab === "employee-exit" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}>
            Employee Exit Checklist
          </button>
          <button onClick={() => setTopTab("ledger")} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${topTab === "ledger" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}>
            Exit History ({pastChecklists.length})
          </button>
          <button onClick={() => setTopTab("vehicle-audit")} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${topTab === "vehicle-audit" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}>
            Vehicle Dispatch Audit
          </button>
        </div>
      </div>

      {topTab === "employee-exit" && (
        <div className="space-y-5">
          {/* Select Employee */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div className="md:col-span-2">
              <label className="block text-slate-400 mb-1 font-semibold">Select Employee Leaving Company *</label>
              <select
                value={selectedEmpId}
                onChange={(e) => handleSelectEmployee(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
              >
                <option value="">-- Choose Active Employee --</option>
                {activeEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.employee_type || "staff"}) {emp.employee_code ? `• ${emp.employee_code}` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Exit Type</label>
              <select value={exitMeta.exitType} onChange={(e) => setExitMeta({ ...exitMeta, exitType: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white">
                <option value="Relieved">Relieved (Resignation)</option>
                <option value="Terminated">Terminated</option>
                <option value="Absconding">Absconding</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Last Working Date</label>
              <input type="date" value={exitMeta.exitDate} onChange={(e) => setExitMeta({ ...exitMeta, exitDate: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white" />
            </div>
          </div>

          {loadingPrefill && <div className="p-8 text-center text-sm text-slate-400">Pulling assigned assets, portal access, advances &amp; attendance payable days...</div>}

          {prefill && !loadingPrefill && (
            <form onSubmit={handleFinalizeExit} className="space-y-5">
              {/* Step 1: Company Assets Recovery */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-white">1. Recover Company Assets (Unreturned Items Auto-Deducted from Salary)</h2>
                    <p className="text-[11px] text-slate-400">Pulled live from Company Asset Register for {prefill.employee.name}.</p>
                  </div>
                  {assetTotals.deductTotal > 0 && (
                    <span className="px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold">
                      Unreturned Asset Salary Deduction: {fmtInr(assetTotals.deductTotal)}
                    </span>
                  )}
                </div>

                {assetItems.length === 0 ? (
                  <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 text-xs text-emerald-400">
                    Zero company assets from Asset Register are pending against {prefill.employee.name}.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {assetItems.map((it) => (
                      <div key={it.asset_id} className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs">
                        <div>
                          <div className="font-bold text-white">{it.name} <span className="text-slate-400 font-normal">({it.asset_code})</span></div>
                          <div className="text-[11px] text-slate-400">
                            Category: {it.category} {it.serial_or_imei ? `• Ref: ${it.serial_or_imei}` : ""} • Declared Value: <strong className="text-amber-300">{fmtInr(it.asset_value)}</strong>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {[
                            { id: "returned", label: "Returned OK", cls: "bg-emerald-600 text-white" },
                            { id: "deduct_cost", label: "Not Returned (Deduct ₹)", cls: "bg-rose-600 text-white" },
                            { id: "waived", label: "Waive", cls: "bg-slate-700 text-white" },
                          ].map((btn) => (
                            <button
                              type="button"
                              key={btn.id}
                              onClick={() => setAssetResolution(it.asset_id, btn.id)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                                it.resolution === btn.id ? btn.cls + " border-transparent" : "bg-slate-900 border-slate-700 text-slate-300 hover:text-white"
                              }`}
                            >
                              {btn.label}
                            </button>
                          ))}
                          {it.resolution === "deduct_cost" && (
                            <input
                              type="number"
                              min="0"
                              value={it.deduction_amount}
                              onChange={(e) => setAssetDeductionAmount(it.asset_id, e.target.value)}
                              className="w-24 bg-rose-950/40 border border-rose-500/40 rounded-lg px-2 py-1 text-rose-200 font-bold text-right"
                              title="Salary deduction amount (₹)"
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {prefill.assignedTruck && (
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2 text-xs">
                    <div>
                      <strong>Assigned Vehicle:</strong> {prefill.assignedTruck.truck_number} ({prefill.assignedTruck.vehicle_name}) • Will be unassigned automatically.
                    </div>
                    {prefill.activeTrips?.length > 0 && (
                      <select value={reassignedDriverId} onChange={(e) => setReassignedDriverId(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white">
                        <option value="">-- Handover {prefill.activeTrips.length} Active Trip(s) To Driver --</option>
                        {activeEmployees.filter((x) => x.id !== selectedEmpId && (x.employee_type || "").toLowerCase() === "driver").map((d) => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
              </div>

              {/* Step 2 & 3: Access Revocation + Advances */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
                  <h2 className="text-sm font-bold text-white">2. Revoke System &amp; Device Access</h2>
                  <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                    {prefill.portalAccess?.hasPortalAccount ? (
                      <div className="text-amber-300 font-semibold">
                        Portal Account Found: {prefill.portalAccess.email} ({prefill.portalAccess.roleName}) — will be REVOKED automatically on Final Clear.
                      </div>
                    ) : (
                      <div className="text-slate-400">No active portal login linked; PocketBase &amp; Biometric ID will still be deactivated.</div>
                    )}
                  </div>
                  {[
                    { k: "revoke_portal", l: "Revoke Portal Login & PocketBase Session (orgService)" },
                    { k: "deactivate_biometric", l: "Disable Biometric Attendance Terminal Enrollment" },
                    { k: "unlink_whatsapp", l: "Remove from Dispatch & WhatsApp Workgroups" },
                    { k: "vehicle_keys_tools_verified", l: "Vehicle Ignition Keys, Tools & Stepney Inspected" },
                  ].map((item) => (
                    <label key={item.k} className="flex items-center gap-2 text-slate-300 cursor-pointer">
                      <input type="checkbox" checked={!!accessState[item.k]} onChange={(e) => setAccessState({ ...accessState, [item.k]: e.target.checked })} />
                      <span>{item.l}</span>
                    </label>
                  ))}
                </div>

                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
                  <h2 className="text-sm font-bold text-white">3. Open Advances Ledger ({prefill.openAdvances?.length || 0})</h2>
                  {prefill.openAdvances?.length === 0 ? (
                    <div className="text-emerald-400 bg-slate-950/60 border border-slate-800 rounded-xl p-3">Zero unsettled advances found for {prefill.employee.name}.</div>
                  ) : (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto">
                      {prefill.openAdvances.map((adv) => (
                        <div key={adv.id} className="flex justify-between bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2">
                          <div>
                            <div className="font-semibold text-white">{adv.description || "Driver/Staff Advance"}</div>
                            <div className="text-[10px] text-slate-400">{String(adv.date || "").slice(0, 10)} • Status: {adv.status}</div>
                          </div>
                          <div className="font-bold text-rose-300">{fmtInr(adv.remaining_balance)}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Step 4: Final Payroll F&F */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-white">4. Final Payroll (F&amp;F Settlement)</h2>
                    <p className="text-[11px] text-slate-400">Monthly Base Salary: {fmtInr(prefill.payrollPrefill?.monthlySalary)} • Payable Days MTD: {prefill.payrollPrefill?.payableDays}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 uppercase">Net F&amp;F Settlement</div>
                    <div className={`text-2xl font-black ${netSettlement < 0 ? "text-rose-400" : "text-emerald-400"}`}>{fmtInr(netSettlement)}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Pro-Rata Salary (+₹)</label>
                    <input type="number" value={financials.proRataSalary} onChange={(e) => setFinancials({ ...financials, proRataSalary: Number(e.target.value || 0) })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-emerald-300 font-bold" />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Bonus / Leave Encash (+₹)</label>
                    <input type="number" value={financials.bonusOrLeaveEncashment} onChange={(e) => setFinancials({ ...financials, bonusOrLeaveEncashment: Number(e.target.value || 0) })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-emerald-300 font-bold" />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Pending Advances (-₹)</label>
                    <input type="number" value={financials.pendingAdvances} onChange={(e) => setFinancials({ ...financials, pendingAdvances: Number(e.target.value || 0) })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-rose-300 font-bold" />
                  </div>
                  <div>
                    <label className="block text-rose-300 mb-1 font-semibold">Unreturned Assets (-₹)</label>
                    <input type="number" readOnly value={assetTotals.deductTotal} className="w-full bg-rose-950/30 border border-rose-500/40 rounded-lg px-3 py-2 text-rose-300 font-black" />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Other Fines / Deductions (-₹)</label>
                    <input type="number" value={financials.deductions} onChange={(e) => setFinancials({ ...financials, deductions: Number(e.target.value || 0) })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-rose-300 font-bold" />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <input value={exitMeta.remarks} onChange={(e) => setExitMeta({ ...exitMeta, remarks: e.target.value })} placeholder="Final clearance notes..." className="flex-1 min-w-[240px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
                  <div className="flex gap-2">
                    <button type="button" onClick={handleSaveDraft} disabled={saving} className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold">
                      Save Progress (Draft)
                    </button>
                    <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg">
                      {saving ? "Finalizing..." : "Complete Exit, Revoke Access & Download No-Dues PDF"}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      {topTab === "ledger" && (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-slate-400 uppercase text-[10px]">
              <tr>
                <th className="p-3">Checklist Code</th>
                <th className="p-3">Employee</th>
                <th className="p-3">Exit Date &amp; Type</th>
                    <th className="p-3">Unreturned Assets Deducted</th>
                    <th className="p-3">Net F&amp;F Pay</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {pastChecklists.length === 0 ? (
                    <tr><td colSpan={7} className="p-8 text-center text-slate-500">No saved exit checklists yet.</td></tr>
                  ) : (
                    pastChecklists.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-800/30">
                        <td className="p-3 font-mono font-bold text-white">{c.checklist_code}</td>
                        <td className="p-3 font-semibold text-white">{c.employee_name} <span className="text-slate-400">({c.employee_type})</span></td>
                        <td className="p-3 text-slate-300">{c.exit_date} • {c.exit_type}</td>
                        <td className="p-3 text-rose-300 font-bold">{fmtInr(c.unreturned_asset_deduction)} ({c.unreturned_assets_count} item)</td>
                        <td className="p-3 text-emerald-300 font-bold">{fmtInr(c.net_settlement_amount)}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${c.status === "cleared" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}`}>
                            {c.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          {c.status === "in_progress" ? (
                            <button
                              type="button"
                              onClick={() => {
                                setTopTab("employee-exit");
                                handleSelectEmployee(c.pb_employee_id);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30 font-bold"
                            >
                              Resume Draft
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-500">{c.cleared_by_name || "Completed"}</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
            </tbody>
          </table>
        </div>
      )}

      {topTab === "vehicle-audit" && (
        <form onSubmit={handleVehicleAuditSubmit} className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs">
          <h2 className="text-sm font-bold text-white">Pre-Trip / Return Vehicle Dispatch Audit</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-slate-400 mb-1">Vehicle *</label>
              <select value={inspectionData.truck_id} onChange={(e) => setInspectionData({ ...inspectionData, truck_id: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white">
                <option value="">-- Select Vehicle --</option>
                {trucks.map((t) => <option key={t.id} value={t.id}>{t.truck_number} ({t.truck_size || "32 FT"})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Current Odometer (KM)</label>
              <input type="number" value={inspectionData.odometer} onChange={(e) => setInspectionData({ ...inspectionData, odometer: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Fuel Level</label>
              <select value={inspectionData.fuelLevel} onChange={(e) => setInspectionData({ ...inspectionData, fuelLevel: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white">
                <option>100% Full</option><option>75%</option><option>50%</option><option>25%</option><option>Reserve</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Tyres Condition</label>
              <select value={inspectionData.tyreCondition} onChange={(e) => setInspectionData({ ...inspectionData, tyreCondition: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white">
                <option>Good - Road Ready</option><option>Moderate</option><option>Needs Inspection</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={submittingInspection} className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold">
              {submittingInspection ? "Logging..." : "Log Dispatch Inspection & Approve Vehicle"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
