// apps/web/src/pages/ExitChecklistUnifiedPage.jsx
import { r as React } from "./vendor-react-Bs5V2qFE.js";
import { a9 as apiClient, u as useAuth, t as toast, p as pbClient } from "./index-F7L3R9.js";
import { g as generatePdf } from "./downloadUtils-2aSgxB0V.js";
var { useState, useEffect, useMemo, useCallback } = React;
function fmtInr(n) {
  return `\u20B9${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}
async function exitFetch(path, opts = {}) {
  const headers = { ...opts.headers || {} };
  if (opts.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  const res = await apiClient.fetch(`/hr-compliance${path}`, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}
function ExitChecklistUnifiedPage() {
  const { currentUser } = useAuth();
  const [topTab, setTopTab] = useState("employee-exit");
  const [employees, setEmployees] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [pastChecklists, setPastChecklists] = useState([]);
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [prefill, setPrefill] = useState(null);
  const [loadingPrefill, setLoadingPrefill] = useState(false);
  const [exitMeta, setExitMeta] = useState({
    checklistId: null,
    exitType: "Relieved",
    exitReason: "Resignation",
    exitDate: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    unassign_vehicle: true,
    remarks: "All company assets accounted for, access revoked, advances adjusted, and final F&F calculated."
  });
  const [assetItems, setAssetItems] = useState([]);
  const [accessState, setAccessState] = useState({
    revoke_portal: true,
    deactivate_biometric: true,
    unlink_whatsapp: true,
    vehicle_keys_tools_verified: true
  });
  const [financials, setFinancials] = useState({
    proRataSalary: 0,
    bonusOrLeaveEncashment: 0,
    pendingAdvances: 0,
    deductions: 0,
    paymentMode: "Bank Transfer (NEFT)",
    disbursementStatus: "paid"
  });
  const [reassignedDriverId, setReassignedDriverId] = useState("");
  const [saving, setSaving] = useState(false);
  const [inspectionData, setInspectionData] = useState({
    truck_id: "",
    odometer: "",
    fuelLevel: "100% Full",
    tyreCondition: "Good - Road Ready",
    notes: ""
  });
  const [submittingInspection, setSubmittingInspection] = useState(false);
  const loadBaseline = useCallback(async () => {
    try {
      const [emps, trks, chkRes] = await Promise.all([
        pbClient.collection("employees").getFullList({ sort: "name", $autoCancel: false }).catch(() => []),
        pbClient.collection("trucks").getFullList({ sort: "truck_number", $autoCancel: false }).catch(() => []),
        exitFetch("/exit-checklists").catch(() => ({ checklists: [] }))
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
    () => employees.filter(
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
          exitDate: ex.exit_date || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
          unassign_vehicle: true,
          remarks: ex.remarks || ""
        });
        setAssetItems(Array.isArray(ex.asset_recovery_items) && ex.asset_recovery_items.length > 0 ? ex.asset_recovery_items : data.assignedAssets || []);
        const fp = ex.final_payroll_state || {};
        setFinancials({
          proRataSalary: Number(fp.proRataSalary ?? data.payrollPrefill?.proRataSalary ?? 0),
          bonusOrLeaveEncashment: Number(fp.bonusOrLeaveEncashment ?? 0),
          pendingAdvances: Number(ex.pending_advances_total ?? data.payrollPrefill?.pendingAdvancesTotal ?? 0),
          deductions: Number(fp.otherDeductions ?? 0),
          paymentMode: fp.paymentMode || "Bank Transfer (NEFT)",
          disbursementStatus: fp.disbursementStatus || "paid"
        });
      } else {
        setExitMeta({
          checklistId: null,
          exitType: "Relieved",
          exitReason: "Resignation",
          exitDate: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
          unassign_vehicle: true,
          remarks: "All company assets accounted for, access revoked, advances adjusted, and final F&F calculated."
        });
        setAssetItems(data.assignedAssets || []);
        setFinancials({
          proRataSalary: Number(data.payrollPrefill?.proRataSalary || 0),
          bonusOrLeaveEncashment: 0,
          pendingAdvances: Number(data.payrollPrefill?.pendingAdvancesTotal || 0),
          deductions: 0,
          paymentMode: "Bank Transfer (NEFT)",
          disbursementStatus: "paid"
        });
      }
    } catch (err) {
      toast.error(err.message || "Could not prefill employee exit details");
    } finally {
      setLoadingPrefill(false);
    }
  };
  const setAssetResolution = (assetId, resolution) => {
    setAssetItems(
      (prev) => prev.map((it) => {
        if (it.asset_id !== assetId) return it;
        return {
          ...it,
          resolution,
          deduction_amount: resolution === "deduct_cost" ? Number(it.deduction_amount || it.asset_value || 0) : 0
        };
      })
    );
  };
  const setAssetDeductionAmount = (assetId, val) => {
    setAssetItems(
      (prev) => prev.map((it) => it.asset_id === assetId ? { ...it, deduction_amount: Math.max(0, Number(val || 0)) } : it)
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
    return Number(financials.proRataSalary || 0) + Number(financials.bonusOrLeaveEncashment || 0) - Number(financials.pendingAdvances || 0) - Number(assetTotals.deductTotal || 0) - Number(financials.deductions || 0);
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
          remarks: exitMeta.remarks
        })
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
            disbursementStatus: financials.disbursementStatus
          },
          remarks: exitMeta.remarks
        })
      });
      toast.success(res.message || "Employee exit clearance completed!");
      generatePdf({
        title: `Official Employee Exit & No-Dues Certificate`,
        subtitle: `${prefill.employee.name} (${prefill.employee.employee_code}) | Cleared By ${currentUser?.name || "HR"} | ${exitMeta.exitDate}`,
        columns: ["Clearance Head", "Details / Status", "Amount / Recovery (\u20B9)"],
        rows: [
          ["Separation Type & Reason", `${exitMeta.exitType} \u2014 ${exitMeta.exitReason}`, "CLEARED"],
          ["Assigned Company Assets", `${assetItems.length} item(s) checked (${assetTotals.returnedCount} Returned, ${assetTotals.deductCount} Deducted)`, assetTotals.deductTotal > 0 ? `-${fmtInr(assetTotals.deductTotal)}` : "\u20B90"],
          ["Access & Biometric Revocation", res.portalRevokeNote || "Portal, Biometric & App Access Disabled", "REVOKED"],
          ["Pro-Rata Salary + Encashment", `Earned F&F Gross`, fmtInr(Number(financials.proRataSalary || 0) + Number(financials.bonusOrLeaveEncashment || 0))],
          ["Outstanding Advances Adjusted", `${prefill.openAdvances?.length || 0} open advance(s)`, `-${fmtInr(financials.pendingAdvances)}`],
          ["Unreturned Asset Salary Recovery", `${assetTotals.deductCount} unreturned/damaged asset(s)`, `-${fmtInr(assetTotals.deductTotal)}`],
          ["Other Penalties / Deductions", exitMeta.remarks || "Other adjustments", `-${fmtInr(financials.deductions)}`],
          ["FINAL NET F&F SETTLEMENT", `Mode: ${financials.paymentMode}`, fmtInr(res.financialSummary?.netSettlementAmount ?? netSettlement)]
        ],
        filename: `Exit_NoDues_${(prefill.employee.name || "Employee").replace(/\s+/g, "_")}_${exitMeta.exitDate}.pdf`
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
        audit_date: (/* @__PURE__ */ new Date()).toISOString(),
        body_damages_notes: `Dispatch Inspection | Odometer: ${inspectionData.odometer || "N/A"} | Fuel: ${inspectionData.fuelLevel} | Tyres: ${inspectionData.tyreCondition}. ${inspectionData.notes || ""}`,
        status: "Cleared"
      }, { $autoCancel: false });
      toast.success("Vehicle dispatch inspection logged cleanly!");
      setInspectionData({ truck_id: "", odometer: "", fuelLevel: "100% Full", tyreCondition: "Good - Road Ready", notes: "" });
    } catch (err) {
      toast.error(err.message || "Failed to save inspection");
    } finally {
      setSubmittingInspection(false);
    }
  };
  return /* @__PURE__ */ React.createElement("div", { className: "w-full px-3 sm:px-5 lg:px-6 py-4 space-y-5 text-slate-100" }, /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", { className: "text-xl md:text-2xl font-bold text-white" }, "Employee Exit Checklist & Audit"), /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-400 mt-1" }, "Recover company assets (with automatic salary deduction for unreturned items), revoke portal/biometric access, settle advances & complete final payroll.")), /* @__PURE__ */ React.createElement("div", { className: "flex gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800" }, /* @__PURE__ */ React.createElement("button", { onClick: () => setTopTab("employee-exit"), className: `px-3 py-1.5 rounded-lg text-xs font-bold ${topTab === "employee-exit" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}` }, "Employee Exit Checklist"), /* @__PURE__ */ React.createElement("button", { onClick: () => setTopTab("ledger"), className: `px-3 py-1.5 rounded-lg text-xs font-bold ${topTab === "ledger" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}` }, "Exit History (", pastChecklists.length, ")"), /* @__PURE__ */ React.createElement("button", { onClick: () => setTopTab("vehicle-audit"), className: `px-3 py-1.5 rounded-lg text-xs font-bold ${topTab === "vehicle-audit" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}` }, "Vehicle Dispatch Audit"))), topTab === "employee-exit" && /* @__PURE__ */ React.createElement("div", { className: "space-y-5" }, /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs" }, /* @__PURE__ */ React.createElement("div", { className: "md:col-span-2" }, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1 font-semibold" }, "Select Employee Leaving Company *"), /* @__PURE__ */ React.createElement(
    "select",
    {
      value: selectedEmpId,
      onChange: (e) => handleSelectEmployee(e.target.value),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
    },
    /* @__PURE__ */ React.createElement("option", { value: "" }, "-- Choose Active Employee --"),
    activeEmployees.map((emp) => /* @__PURE__ */ React.createElement("option", { key: emp.id, value: emp.id }, emp.name, " (", emp.employee_type || "staff", ") ", emp.employee_code ? `\u2022 ${emp.employee_code}` : ""))
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1 font-semibold" }, "Exit Type"), /* @__PURE__ */ React.createElement("select", { value: exitMeta.exitType, onChange: (e) => setExitMeta({ ...exitMeta, exitType: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white" }, /* @__PURE__ */ React.createElement("option", { value: "Relieved" }, "Relieved (Resignation)"), /* @__PURE__ */ React.createElement("option", { value: "Terminated" }, "Terminated"), /* @__PURE__ */ React.createElement("option", { value: "Absconding" }, "Absconding"))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1 font-semibold" }, "Last Working Date"), /* @__PURE__ */ React.createElement("input", { type: "date", value: exitMeta.exitDate, onChange: (e) => setExitMeta({ ...exitMeta, exitDate: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white" }))), loadingPrefill && /* @__PURE__ */ React.createElement("div", { className: "p-8 text-center text-sm text-slate-400" }, "Pulling assigned assets, portal access, advances & attendance payable days..."), prefill && !loadingPrefill && /* @__PURE__ */ React.createElement("form", { onSubmit: handleFinalizeExit, className: "space-y-5" }, /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-3" }, /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap items-center justify-between gap-2" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", { className: "text-sm font-bold text-white" }, "1. Recover Company Assets (Unreturned Items Auto-Deducted from Salary)"), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-400" }, "Pulled live from Company Asset Register for ", prefill.employee.name, ".")), assetTotals.deductTotal > 0 && /* @__PURE__ */ React.createElement("span", { className: "px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold" }, "Unreturned Asset Salary Deduction: ", fmtInr(assetTotals.deductTotal))), assetItems.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "bg-slate-950/60 border border-slate-800 rounded-xl p-4 text-xs text-emerald-400" }, "Zero company assets from Asset Register are pending against ", prefill.employee.name, ".") : /* @__PURE__ */ React.createElement("div", { className: "space-y-2" }, assetItems.map((it) => /* @__PURE__ */ React.createElement("div", { key: it.asset_id, className: "bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "font-bold text-white" }, it.name, " ", /* @__PURE__ */ React.createElement("span", { className: "text-slate-400 font-normal" }, "(", it.asset_code, ")")), /* @__PURE__ */ React.createElement("div", { className: "text-[11px] text-slate-400" }, "Category: ", it.category, " ", it.serial_or_imei ? `\u2022 Ref: ${it.serial_or_imei}` : "", " \u2022 Declared Value: ", /* @__PURE__ */ React.createElement("strong", { className: "text-amber-300" }, fmtInr(it.asset_value)))), /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap items-center gap-2" }, [
    { id: "returned", label: "Returned OK", cls: "bg-emerald-600 text-white" },
    { id: "deduct_cost", label: "Not Returned (Deduct \u20B9)", cls: "bg-rose-600 text-white" },
    { id: "waived", label: "Waive", cls: "bg-slate-700 text-white" }
  ].map((btn) => /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      key: btn.id,
      onClick: () => setAssetResolution(it.asset_id, btn.id),
      className: `px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${it.resolution === btn.id ? btn.cls + " border-transparent" : "bg-slate-900 border-slate-700 text-slate-300 hover:text-white"}`
    },
    btn.label
  )), it.resolution === "deduct_cost" && /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "number",
      min: "0",
      value: it.deduction_amount,
      onChange: (e) => setAssetDeductionAmount(it.asset_id, e.target.value),
      className: "w-24 bg-rose-950/40 border border-rose-500/40 rounded-lg px-2 py-1 text-rose-200 font-bold text-right",
      title: "Salary deduction amount (\u20B9)"
    }
  ))))), prefill.assignedTruck && /* @__PURE__ */ React.createElement("div", { className: "bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2 text-xs" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, "Assigned Vehicle:"), " ", prefill.assignedTruck.truck_number, " (", prefill.assignedTruck.vehicle_name, ") \u2022 Will be unassigned automatically."), prefill.activeTrips?.length > 0 && /* @__PURE__ */ React.createElement("select", { value: reassignedDriverId, onChange: (e) => setReassignedDriverId(e.target.value), className: "bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white" }, /* @__PURE__ */ React.createElement("option", { value: "" }, "-- Handover ", prefill.activeTrips.length, " Active Trip(s) To Driver --"), activeEmployees.filter((x) => x.id !== selectedEmpId && (x.employee_type || "").toLowerCase() === "driver").map((d) => /* @__PURE__ */ React.createElement("option", { key: d.id, value: d.id }, d.name))))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4" }, /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs" }, /* @__PURE__ */ React.createElement("h2", { className: "text-sm font-bold text-white" }, "2. Revoke System & Device Access"), /* @__PURE__ */ React.createElement("div", { className: "bg-slate-950/60 border border-slate-800 rounded-xl p-3" }, prefill.portalAccess?.hasPortalAccount ? /* @__PURE__ */ React.createElement("div", { className: "text-amber-300 font-semibold" }, "Portal Account Found: ", prefill.portalAccess.email, " (", prefill.portalAccess.roleName, ") \u2014 will be REVOKED automatically on Final Clear.") : /* @__PURE__ */ React.createElement("div", { className: "text-slate-400" }, "No active portal login linked; PocketBase & Biometric ID will still be deactivated.")), [
    { k: "revoke_portal", l: "Revoke Portal Login & PocketBase Session (orgService)" },
    { k: "deactivate_biometric", l: "Disable Biometric Attendance Terminal Enrollment" },
    { k: "unlink_whatsapp", l: "Remove from Dispatch & WhatsApp Workgroups" },
    { k: "vehicle_keys_tools_verified", l: "Vehicle Ignition Keys, Tools & Stepney Inspected" }
  ].map((item) => /* @__PURE__ */ React.createElement("label", { key: item.k, className: "flex items-center gap-2 text-slate-300 cursor-pointer" }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!accessState[item.k], onChange: (e) => setAccessState({ ...accessState, [item.k]: e.target.checked }) }), /* @__PURE__ */ React.createElement("span", null, item.l)))), /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs" }, /* @__PURE__ */ React.createElement("h2", { className: "text-sm font-bold text-white" }, "3. Open Advances Ledger (", prefill.openAdvances?.length || 0, ")"), prefill.openAdvances?.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "text-emerald-400 bg-slate-950/60 border border-slate-800 rounded-xl p-3" }, "Zero unsettled advances found for ", prefill.employee.name, ".") : /* @__PURE__ */ React.createElement("div", { className: "space-y-1.5 max-h-44 overflow-y-auto" }, prefill.openAdvances.map((adv) => /* @__PURE__ */ React.createElement("div", { key: adv.id, className: "flex justify-between bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "font-semibold text-white" }, adv.description || "Driver/Staff Advance"), /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-slate-400" }, String(adv.date || "").slice(0, 10), " \u2022 Status: ", adv.status)), /* @__PURE__ */ React.createElement("div", { className: "font-bold text-rose-300" }, fmtInr(adv.remaining_balance))))))), /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs" }, /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap items-center justify-between gap-2" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", { className: "text-sm font-bold text-white" }, "4. Final Payroll (F&F Settlement)"), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-400" }, "Monthly Base Salary: ", fmtInr(prefill.payrollPrefill?.monthlySalary), " \u2022 Payable Days MTD: ", prefill.payrollPrefill?.payableDays)), /* @__PURE__ */ React.createElement("div", { className: "text-right" }, /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-slate-400 uppercase" }, "Net F&F Settlement"), /* @__PURE__ */ React.createElement("div", { className: `text-2xl font-black ${netSettlement < 0 ? "text-rose-400" : "text-emerald-400"}` }, fmtInr(netSettlement)))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 md:grid-cols-5 gap-3" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Pro-Rata Salary (+\u20B9)"), /* @__PURE__ */ React.createElement("input", { type: "number", value: financials.proRataSalary, onChange: (e) => setFinancials({ ...financials, proRataSalary: Number(e.target.value || 0) }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-emerald-300 font-bold" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Bonus / Leave Encash (+\u20B9)"), /* @__PURE__ */ React.createElement("input", { type: "number", value: financials.bonusOrLeaveEncashment, onChange: (e) => setFinancials({ ...financials, bonusOrLeaveEncashment: Number(e.target.value || 0) }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-emerald-300 font-bold" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Pending Advances (-\u20B9)"), /* @__PURE__ */ React.createElement("input", { type: "number", value: financials.pendingAdvances, onChange: (e) => setFinancials({ ...financials, pendingAdvances: Number(e.target.value || 0) }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-rose-300 font-bold" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-rose-300 mb-1 font-semibold" }, "Unreturned Assets (-\u20B9)"), /* @__PURE__ */ React.createElement("input", { type: "number", readOnly: true, value: assetTotals.deductTotal, className: "w-full bg-rose-950/30 border border-rose-500/40 rounded-lg px-3 py-2 text-rose-300 font-black" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Other Fines / Deductions (-\u20B9)"), /* @__PURE__ */ React.createElement("input", { type: "number", value: financials.deductions, onChange: (e) => setFinancials({ ...financials, deductions: Number(e.target.value || 0) }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-rose-300 font-bold" }))), /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap items-center justify-between gap-3 pt-2" }, /* @__PURE__ */ React.createElement("input", { value: exitMeta.remarks, onChange: (e) => setExitMeta({ ...exitMeta, remarks: e.target.value }), placeholder: "Final clearance notes...", className: "flex-1 min-w-[240px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" }), /* @__PURE__ */ React.createElement("div", { className: "flex gap-2" }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: handleSaveDraft, disabled: saving, className: "px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold" }, "Save Progress (Draft)"), /* @__PURE__ */ React.createElement("button", { type: "submit", disabled: saving, className: "px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg" }, saving ? "Finalizing..." : "Complete Exit, Revoke Access & Download No-Dues PDF")))))), topTab === "ledger" && /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/70 border border-slate-800 rounded-2xl overflow-x-auto" }, /* @__PURE__ */ React.createElement("table", { className: "w-full text-left text-xs" }, /* @__PURE__ */ React.createElement("thead", { className: "bg-slate-950/60 text-slate-400 uppercase text-[10px]" }, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Checklist Code"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Employee"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Exit Date & Type"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Unreturned Assets Deducted"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Net F&F Pay"), /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Status"), /* @__PURE__ */ React.createElement("th", { className: "p-3 text-right" }, "Action"))), /* @__PURE__ */ React.createElement("tbody", { className: "divide-y divide-slate-800/80" }, pastChecklists.length === 0 ? /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: 7, className: "p-8 text-center text-slate-500" }, "No saved exit checklists yet.")) : pastChecklists.map((c) => /* @__PURE__ */ React.createElement("tr", { key: c.id, className: "hover:bg-slate-800/30" }, /* @__PURE__ */ React.createElement("td", { className: "p-3 font-mono font-bold text-white" }, c.checklist_code), /* @__PURE__ */ React.createElement("td", { className: "p-3 font-semibold text-white" }, c.employee_name, " ", /* @__PURE__ */ React.createElement("span", { className: "text-slate-400" }, "(", c.employee_type, ")")), /* @__PURE__ */ React.createElement("td", { className: "p-3 text-slate-300" }, c.exit_date, " \u2022 ", c.exit_type), /* @__PURE__ */ React.createElement("td", { className: "p-3 text-rose-300 font-bold" }, fmtInr(c.unreturned_asset_deduction), " (", c.unreturned_assets_count, " item)"), /* @__PURE__ */ React.createElement("td", { className: "p-3 text-emerald-300 font-bold" }, fmtInr(c.net_settlement_amount)), /* @__PURE__ */ React.createElement("td", { className: "p-3" }, /* @__PURE__ */ React.createElement("span", { className: `px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${c.status === "cleared" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}` }, c.status)), /* @__PURE__ */ React.createElement("td", { className: "p-3 text-right" }, c.status === "in_progress" ? /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => {
        setTopTab("employee-exit");
        handleSelectEmployee(c.pb_employee_id);
      },
      className: "px-2.5 py-1 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30 font-bold"
    },
    "Resume Draft"
  ) : /* @__PURE__ */ React.createElement("span", { className: "text-[10px] text-slate-500" }, c.cleared_by_name || "Completed"))))))), topTab === "vehicle-audit" && /* @__PURE__ */ React.createElement("form", { onSubmit: handleVehicleAuditSubmit, className: "bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs" }, /* @__PURE__ */ React.createElement("h2", { className: "text-sm font-bold text-white" }, "Pre-Trip / Return Vehicle Dispatch Audit"), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-4 gap-4" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Vehicle *"), /* @__PURE__ */ React.createElement("select", { value: inspectionData.truck_id, onChange: (e) => setInspectionData({ ...inspectionData, truck_id: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" }, /* @__PURE__ */ React.createElement("option", { value: "" }, "-- Select Vehicle --"), trucks.map((t) => /* @__PURE__ */ React.createElement("option", { key: t.id, value: t.id }, t.truck_number, " (", t.truck_size || "32 FT", ")")))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Current Odometer (KM)"), /* @__PURE__ */ React.createElement("input", { type: "number", value: inspectionData.odometer, onChange: (e) => setInspectionData({ ...inspectionData, odometer: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Fuel Level"), /* @__PURE__ */ React.createElement("select", { value: inspectionData.fuelLevel, onChange: (e) => setInspectionData({ ...inspectionData, fuelLevel: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" }, /* @__PURE__ */ React.createElement("option", null, "100% Full"), /* @__PURE__ */ React.createElement("option", null, "75%"), /* @__PURE__ */ React.createElement("option", null, "50%"), /* @__PURE__ */ React.createElement("option", null, "25%"), /* @__PURE__ */ React.createElement("option", null, "Reserve"))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-slate-400 mb-1" }, "Tyres Condition"), /* @__PURE__ */ React.createElement("select", { value: inspectionData.tyreCondition, onChange: (e) => setInspectionData({ ...inspectionData, tyreCondition: e.target.value }), className: "w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white" }, /* @__PURE__ */ React.createElement("option", null, "Good - Road Ready"), /* @__PURE__ */ React.createElement("option", null, "Moderate"), /* @__PURE__ */ React.createElement("option", null, "Needs Inspection")))), /* @__PURE__ */ React.createElement("div", { className: "flex justify-end" }, /* @__PURE__ */ React.createElement("button", { type: "submit", disabled: submittingInspection, className: "px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold" }, submittingInspection ? "Logging..." : "Log Dispatch Inspection & Approve Vehicle"))));
}
export {
  ExitChecklistUnifiedPage as default
};
