import { r as React } from "./vendor-react-Bs5V2qFE.js";
import { u as useAuth } from "./index-DLxf9dwO.js";

const { useState, useMemo, lazy, Suspense } = React;

const WorkforceAttendanceHub = lazy(() => import("./WorkforceAttendanceHub-v1.js?v=20261201_unified_v1"));
const EmployeeAttendancePortal = lazy(() => import("./EmployeeAttendancePortal-v1.js?v=20261201_unified_v1"));
const FleetAttendanceHub = lazy(() => import("./AttendanceManagerPage-BMjvcwkS.js"));

const REVIEWER_ROLES = new Set(["superuser", "super_admin", "owner", "admin", "manager", "fleet_manager", "supervisor"]);
const OWNER_EMAILS = new Set(["munnarathod222@gmail.com", "operations@jaibhavanicargo.com"]);

function SectionLoader() {
  return (
    <div className="p-10 text-center text-xs font-bold text-slate-400">
      Loading Attendance module...
    </div>
  );
}

export default function UnifiedAttendancePage({ defaultMode = "workforce", initialTab = "overview" }) {
  const { currentUser } = useAuth();
  const effectiveRole = useMemo(() => {
    const sim = typeof window !== "undefined" ? localStorage.getItem("jbc_simulated_role") : null;
    return String(sim || currentUser?.role || "user").toLowerCase();
  }, [currentUser]);

  const canManageWorkforce = useMemo(() => {
    const email = String(currentUser?.email || "").trim().toLowerCase();
    return OWNER_EMAILS.has(email) || REVIEWER_ROLES.has(effectiveRole);
  }, [currentUser, effectiveRole]);

  const [mode, setMode] = useState(() => (canManageWorkforce ? defaultMode : "me"));

  // Regular staff / drivers / dispatchers / accountants see strictly their own attendance portal
  if (!canManageWorkforce) {
    return (
      <Suspense fallback={<SectionLoader />}>
        <EmployeeAttendancePortal />
      </Suspense>
    );
  }

  return (
    <div className="space-y-0">
      {/* Top Unified Mode Switcher Bar inside the single "Attendance" page */}
      <div className="px-4 sm:px-6 pt-4 max-w-7xl mx-auto">
        <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-slate-900/90 border border-slate-800">
          <button
            type="button"
            onClick={() => setMode("workforce")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${mode === "workforce" ? "bg-primary text-slate-950 shadow" : "text-slate-300 hover:text-white hover:bg-slate-800"}`}
          >
            🏢 Workforce & Biometric Attendance
          </button>
          <button
            type="button"
            onClick={() => setMode("fleet")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${mode === "fleet" ? "bg-primary text-slate-950 shadow" : "text-slate-300 hover:text-white hover:bg-slate-800"}`}
          >
            🚛 Fleet Driver Attendance Hub
          </button>
          <button
            type="button"
            onClick={() => setMode("me")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${mode === "me" ? "bg-primary text-slate-950 shadow" : "text-slate-300 hover:text-white hover:bg-slate-800"}`}
          >
            👤 My Attendance Portal
          </button>
        </div>
      </div>

      <Suspense fallback={<SectionLoader />}>
        {mode === "workforce" && <WorkforceAttendanceHub initialTab={initialTab} embedded={true} />}
        {mode === "fleet" && <FleetAttendanceHub />}
        {mode === "me" && <EmployeeAttendancePortal />}
      </Suspense>
    </div>
  );
}
