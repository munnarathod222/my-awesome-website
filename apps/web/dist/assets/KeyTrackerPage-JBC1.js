import { r as React } from "./vendor-react-Bs5V2qFE.js";

const { useState, useEffect, useMemo } = React;
const h = React.createElement;

function formatElapsed(iso) {
  if (!iso) return "";
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return "";
  const mins = Math.floor(ms / 60000);
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  if (days > 0) return `Held ${days}d ${hrs % 24}h`;
  if (hrs > 0) return `Held ${hrs}h ${mins % 60}m`;
  return `Held ${mins}m`;
}

function getAuthHeaders() {
  try {
    const raw = localStorage.getItem("pocketbase_auth");
    if (raw) {
      const t = JSON.parse(raw)?.token;
      if (t) return { Authorization: "Bearer " + t };
    }
  } catch (_) {}
  return {};
}

function shortCatLabel(cat) {
  if (cat === "PRIMARY_IGNITION") return "Primary";
  if (cat === "SPARE_IGNITION") return "Spare";
  if (cat === "DIESEL_TANK") return "Diesel Tank";
  if (cat === "CONTAINER_LOCK") return "Container";
  if (cat === "WAREHOUSE_LOCK") return "Warehouse";
  if (cat === "OFFICE_VAULT") return "Office Vault";
  return cat;
}

function statusPillClass(st) {
  if (st === "IN_KEY_BOX" || st === "IN_COMPANY_VAULT") return "bg-emerald-500/15 text-emerald-300 border-emerald-500/40";
  if (st === "WITH_STAFF") return "bg-amber-500/15 text-amber-300 border-amber-500/40";
  return "bg-rose-500/20 text-rose-300 border-rose-500/40";
}

function KeyTrackerPage() {
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState({ totalActiveKeys: 0, inBoxOrVault: 0, withStaff: 0, missingOrNoSpare: 0 });
  const [keys, setKeys] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [truckSummaries, setTruckSummaries] = useState({});
  const [activeStaff, setActiveStaff] = useState([]);

  const [search, setSearch] = useState(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      return q.get("truck") || "";
    } catch (_) {
      return "";
    }
  });
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [draggingKey, setDraggingKey] = useState(null);
  const [dragOverStaffId, setDragOverStaffId] = useState(null);

  const [handoverModal, setHandoverModal] = useState(null); // { key, to_holder_id, to_holder_name, purpose, notes, isVendor }
  const [historyModal, setHistoryModal] = useState(null); // { key, logs }
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  const [cfgForm, setCfgForm] = useState({
    mode: "truck", // 'truck' | 'facility'
    truck_id: "",
    truck_number: "",
    facility_name: "",
    primaryEnabled: true,
    primaryTag: "KEY-01A",
    primaryCustody: "IN_KEY_BOX",
    spareEnabled: true,
    spareTag: "KEY-01B",
    spareCustody: "IN_COMPANY_VAULT",
    dieselEnabled: true,
    dieselTag: "KEY-01D",
    containerEnabled: false,
    containerTag: "KEY-01C",
    extraCopies: 0
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3200);
  };

  const loadBoard = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/keys", { headers: getAuthHeaders() });
      const json = await res.json();
      if (res.ok && json.success) {
        setKpis(json.kpis || { totalActiveKeys: 0, inBoxOrVault: 0, withStaff: 0, missingOrNoSpare: 0 });
        setKeys(Array.isArray(json.keys) ? json.keys : []);
        setTrucks(Array.isArray(json.trucks) ? json.trucks : []);
        setTruckSummaries(json.truckSummaries || {});
        setActiveStaff(Array.isArray(json.activeStaff) ? json.activeStaff : []);
      }
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => {
    loadBoard();
  }, []);

  // Group keys by Truck or Facility
  const groupedCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    const groups = new Map();

    for (const k of keys) {
      if (statusFilter !== "ALL") {
        if (statusFilter === "BOX_VAULT" && !["IN_KEY_BOX", "IN_COMPANY_VAULT"].includes(k.custody_status)) continue;
        if (statusFilter === "WITH_STAFF" && k.custody_status !== "WITH_STAFF") continue;
        if (statusFilter === "MISSING" && k.custody_status !== "MISSING") continue;
      }
      if (q) {
        const hay = `${k.truck_number || ""} ${k.facility_name || ""} ${k.key_tag_code || ""} ${k.label || ""} ${k.current_holder_name || ""}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      const gKey = k.truck_id ? `truck_${k.truck_id}` : `fac_${k.facility_name || k.truck_number || "Other"}`;
      if (!groups.has(gKey)) {
        groups.set(gKey, {
          gKey,
          isTruck: Boolean(k.truck_id || k.truck_number),
          truck_id: k.truck_id,
          title: k.truck_number || k.facility_name || "Facility Lock",
          summary: k.truck_id ? truckSummaries[k.truck_id] : null,
          items: []
        });
      }
      groups.get(gKey).items.push(k);
    }

    return Array.from(groups.values());
  }, [keys, truckSummaries, search, statusFilter]);

  const openHandoverModal = (key, staff = null) => {
    setHandoverModal({
      key,
      to_holder_id: staff?.id || "",
      to_holder_name: staff?.name || "",
      isVendor: staff?.id === "OUTSIDE_VENDOR",
      purpose: "Trip Dispatch",
      notes: ""
    });
  };

  const submitHandover = async (ev) => {
    ev.preventDefault();
    if (!handoverModal?.key) return;
    if (!handoverModal.to_holder_name.trim()) {
      return showToast("Please enter or select a recipient.");
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/keys/${encodeURIComponent(handoverModal.key.id)}/handover`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          to_holder_id: handoverModal.isVendor ? null : handoverModal.to_holder_id,
          to_holder_name: handoverModal.to_holder_name.trim(),
          purpose: handoverModal.purpose,
          notes: handoverModal.notes
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Handover failed");
      setHandoverModal(null);
      await loadBoard();
      showToast(`Key ${handoverModal.key.key_tag_code} handed over to ${handoverModal.to_holder_name}!`);
    } catch (err) {
      showToast("Error: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReturnKey = async (key, targetBox = "IN_KEY_BOX") => {
    try {
      const res = await fetch(`/api/keys/${encodeURIComponent(key.id)}/return`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ custody_status: targetBox, notes: "Returned via Key Tracker" })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Return failed");
      await loadBoard();
      showToast(`Returned ${key.key_tag_code} to ${targetBox === "IN_COMPANY_VAULT" ? "Company Vault" : "Office Key Box"}.`);
    } catch (err) {
      showToast("Error: " + err.message);
    }
  };

  const openHistory = async (key) => {
    try {
      const res = await fetch(`/api/keys/${encodeURIComponent(key.id)}/history`, { headers: getAuthHeaders() });
      const json = await res.json();
      setHistoryModal({ key, logs: Array.isArray(json.logs) ? json.logs : [] });
    } catch (_) {
      setHistoryModal({ key, logs: [] });
    }
  };

  const handleConfigureSave = async (ev) => {
    ev.preventDefault();
    setSaving(true);
    try {
      const tr = trucks.find((t) => t.id === cfgForm.truck_id);
      const tNo = tr?.truck_number || cfgForm.truck_number || "";
      const items = [];

      if (cfgForm.mode === "truck") {
        if (cfgForm.primaryEnabled) {
          items.push({ key_category: "PRIMARY_IGNITION", label: "Primary Ignition Key", key_tag_code: cfgForm.primaryTag, custody_status: cfgForm.primaryCustody, is_available: true });
        }
        items.push({
          key_category: "SPARE_IGNITION",
          label: "Spare Ignition Key",
          key_tag_code: cfgForm.spareTag,
          custody_status: cfgForm.spareEnabled ? cfgForm.spareCustody : "MISSING",
          is_available: cfgForm.spareEnabled
        });
        if (cfgForm.dieselEnabled) {
          items.push({ key_category: "DIESEL_TANK", label: "Diesel Tank / DEF Cap Key", key_tag_code: cfgForm.dieselTag, custody_status: "IN_KEY_BOX", is_available: true });
        }
        if (cfgForm.containerEnabled) {
          items.push({ key_category: "CONTAINER_LOCK", label: "Container / Rear Door Padlock Key", key_tag_code: cfgForm.containerTag, custody_status: "IN_KEY_BOX", is_available: true });
        }
        const extras = Math.min(5, Math.max(0, Number(cfgForm.extraCopies) || 0));
        for (let i = 1; i <= extras; i++) {
          items.push({
            key_category: "SPARE_IGNITION",
            label: `Extra Duplicate Copy #${i}`,
            key_tag_code: `${cfgForm.primaryTag}-DUP${i}`,
            custody_status: "IN_COMPANY_VAULT",
            is_available: true
          });
        }
      } else {
        items.push({
          key_category: "WAREHOUSE_LOCK",
          label: `${cfgForm.facility_name || "Warehouse"} Main Lock Key`,
          key_tag_code: cfgForm.primaryTag,
          custody_status: cfgForm.primaryCustody,
          is_available: true
        });
      }

      const res = await fetch("/api/keys/configure", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          truck_id: cfgForm.mode === "truck" ? cfgForm.truck_id : null,
          truck_number: cfgForm.mode === "truck" ? tNo : "",
          facility_name: cfgForm.mode === "facility" ? cfgForm.facility_name : null,
          items
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Configuration failed");
      setConfigModalOpen(false);
      await loadBoard();
      showToast("Key configuration saved!");
    } catch (err) {
      showToast("Error: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return h(
    "div",
    { className: "p-4 md:p-6 max-w-7xl mx-auto space-y-5 text-slate-100" },

    // Header
    h("div", { className: "flex flex-col md:flex-row md:items-center justify-between gap-3" },
      h("div", null,
        h("h1", { className: "text-2xl font-extrabold tracking-tight text-white" }, "🔑 Key Tracker (Digital Key Custody Board)"),
        h("p", { className: "text-xs text-slate-400 mt-0.5" }, "Drag any key onto a driver/staff card or click Hand Over to log live custody & audit trail")
      ),
      h("div", { className: "flex items-center gap-2" },
        h("button", { type: "button", onClick: loadBoard, className: "px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer" }, loading ? "Refreshing..." : "↻ Refresh"),
        h("button", { type: "button", onClick: () => setConfigModalOpen(true), className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white shadow-lg cursor-pointer" }, "+ Configure Truck / Facility Keys")
      )
    ),

    // 4 KPI Cards
    h("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-3" },
      [
        { label: "TOTAL ACTIVE KEYS", val: kpis.totalActiveKeys, sub: "Configured across fleet & facilities", tone: "text-white" },
        { label: "IN OFFICE KEY BOX / VAULT", val: kpis.inBoxOrVault, sub: "Secured in office custody", tone: "text-emerald-400" },
        { label: "CHECKED OUT / WITH STAFF", val: kpis.withStaff, sub: "Currently held by drivers/mechanics", tone: "text-amber-400" },
        { label: "MISSING SPARE KEY / LOST", val: kpis.missingOrNoSpare, sub: "Requires immediate spare duplication", tone: "text-rose-400" }
      ].map((k) =>
        h("div", { key: k.label, className: "rounded-2xl bg-slate-900/90 border border-slate-800 p-4" },
          h("div", { className: "text-[10px] font-bold uppercase tracking-wider text-slate-400" }, k.label),
          h("div", { className: `text-2xl font-black mt-1 ${k.tone}` }, k.val),
          h("div", { className: "text-[11px] text-slate-500 mt-0.5" }, k.sub)
        )
      )
    ),

    // Filter Bar
    h("div", { className: "rounded-2xl bg-slate-900/80 border border-slate-800 p-3 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between" },
      h("input", {
        type: "text",
        value: search,
        onChange: (e) => setSearch(e.target.value),
        placeholder: "Search by Truck # (TG08 W 5497), Key Tag (KEY-01A), or Holder...",
        className: "flex-1 h-9 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none"
      }),
      h("div", { className: "flex flex-wrap gap-1.5" },
        [
          { id: "ALL", label: "All Keys" },
          { id: "BOX_VAULT", label: "Box / Vault" },
          { id: "WITH_STAFF", label: "With Staff" },
          { id: "MISSING", label: "Missing / No Spare" }
        ].map((f) =>
          h("button", {
            key: f.id,
            type: "button",
            onClick: () => setStatusFilter(f.id),
            className: `px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${statusFilter === f.id ? "bg-blue-600 text-white border-blue-500" : "bg-slate-950 text-slate-300 border-slate-800"}`
          }, f.label)
        )
      )
    ),

    // Split Workspace: Left Vehicle/Facility Cards | Right Staff Drop Zones
    h("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-4 items-start" },

      // Left Column (7 cols): Grouped Vehicle & Facility Key Cards
      h("div", { className: "lg:col-span-7 space-y-3" },
        groupedCards.length === 0
          ? h("div", { className: "rounded-2xl bg-slate-900/90 border border-slate-800 p-8 text-center text-xs text-slate-400 space-y-2" },
              h("div", null, "No keys configured yet."),
              h("button", { type: "button", onClick: () => setConfigModalOpen(true), className: "px-3.5 py-1.5 rounded-xl bg-blue-600 text-white font-bold cursor-pointer" }, "+ Configure First Truck Keys")
            )
          : groupedCards.map((grp) => {
              const hasSpare = grp.items.some((k) => k.key_category === "SPARE_IGNITION" && k.is_available !== false && k.custody_status !== "MISSING");
              return h("div", { key: grp.gKey, className: "rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3" },
                h("div", { className: "flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5" },
                  h("div", { className: "flex items-center gap-2" },
                    h("span", { className: "text-base" }, grp.isTruck ? "🚛" : "🏭"),
                    h("h3", { className: "text-sm font-extrabold text-white font-mono" }, grp.title)
                  ),
                  grp.isTruck &&
                    h("span", {
                      className: `px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${hasSpare ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40" : "bg-rose-500/20 text-rose-300 border-rose-500/40"}`
                    }, hasSpare ? "✓ Full Set" : "⚠ No Spare Key")
                ),
                h("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5" },
                  grp.items.map((k) => {
                    const elapsed = k.custody_status === "WITH_STAFF" ? formatElapsed(k.handed_over_at) : "";
                    return h("div", {
                      key: k.id,
                      draggable: true,
                      onDragStart: () => setDraggingKey(k),
                      onDragEnd: () => { setDraggingKey(null); setDragOverStaffId(null); },
                      className: "rounded-xl bg-slate-950/80 border border-slate-800 hover:border-blue-500/50 p-3 space-y-2 cursor-grab active:cursor-grabbing transition"
                    },
                      h("div", { className: "flex items-center justify-between gap-2" },
                        h("span", { className: "text-xs font-bold text-white" }, shortCatLabel(k.key_category)),
                        h("span", { className: "px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono text-[10px] font-bold" }, k.key_tag_code)
                      ),
                      h("div", { className: "flex items-center justify-between gap-2 flex-wrap" },
                        h("span", { className: `px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusPillClass(k.custody_status)}` }, k.current_holder_name || k.custody_status),
                        elapsed && h("span", { className: "text-[10px] text-amber-300 font-semibold" }, elapsed)
                      ),
                      k.purpose && h("div", { className: "text-[10px] text-slate-400 truncate" }, `Purpose: ${k.purpose}`),
                      h("div", { className: "flex items-center gap-1.5 pt-1" },
                        h("button", { type: "button", onClick: () => openHandoverModal(k), className: "flex-1 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/35 border border-blue-500/40 text-blue-300 text-[10px] font-bold cursor-pointer" }, "Hand Over"),
                        k.custody_status === "WITH_STAFF" &&
                          h("button", { type: "button", onClick: () => handleReturnKey(k, "IN_KEY_BOX"), className: "px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold cursor-pointer" }, "Return"),
                        h("button", { type: "button", onClick: () => openHistory(k), className: "px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-semibold cursor-pointer" }, "History")
                      )
                    );
                  })
                )
              );
            })
      ),

      // Right Column (5 cols): Active Drivers & Staff Drop Zones
      h("div", { className: "lg:col-span-5 rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3" },
        h("div", null,
          h("h3", { className: "text-sm font-bold text-white" }, "Active Drivers & Staff Drop Zones"),
          h("p", { className: "text-[11px] text-slate-400" }, "Drop any key chip onto a staff card below to assign custody")
        ),
        // Outside Mechanic / Vendor Drop Zone
        h("div", {
          onDragOver: (e) => { e.preventDefault(); setDragOverStaffId("OUTSIDE_VENDOR"); },
          onDragLeave: () => setDragOverStaffId(null),
          onDrop: (e) => {
            e.preventDefault();
            setDragOverStaffId(null);
            if (draggingKey) openHandoverModal(draggingKey, { id: "OUTSIDE_VENDOR", name: "Outside Mechanic / Vendor" });
          },
          className: `p-3 rounded-xl border-2 border-dashed transition ${dragOverStaffId === "OUTSIDE_VENDOR" ? "border-amber-400 bg-amber-500/15" : "border-slate-700 bg-slate-950/60"}`
        },
          h("div", { className: "text-xs font-bold text-amber-300" }, "🔧 Outside Mechanic / Vendor"),
          h("div", { className: "text-[10px] text-slate-400" }, "Drop key here when handing over to external workshop")
        ),
        h("div", { className: "space-y-2 max-h-[540px] overflow-y-auto" },
          activeStaff.map((st) => {
            const heldCount = keys.filter((k) => k.custody_status === "WITH_STAFF" && (k.current_holder_id === st.id || k.current_holder_name === st.name)).length;
            const isOver = dragOverStaffId === st.id;
            return h("div", {
              key: st.id,
              onDragOver: (e) => { e.preventDefault(); setDragOverStaffId(st.id); },
              onDragLeave: () => setDragOverStaffId(null),
              onDrop: (e) => {
                e.preventDefault();
                setDragOverStaffId(null);
                if (draggingKey) openHandoverModal(draggingKey, st);
              },
              className: `p-3 rounded-xl border transition flex items-center justify-between gap-2 ${isOver ? "border-blue-400 bg-blue-500/20" : "border-slate-800 bg-slate-950/70"}`
            },
              h("div", { className: "min-w-0" },
                h("div", { className: "text-xs font-bold text-white truncate" }, st.name),
                h("div", { className: "text-[10px] text-slate-400" }, `${st.role}${st.phone ? ` · ${st.phone}` : ""}`)
              ),
              heldCount > 0 && h("span", { className: "px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold shrink-0" }, `🔑 ${heldCount} held`)
            );
          })
        )
      )
    ),

    toastMsg && h("div", { className: "fixed bottom-5 right-5 z-[9999] px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-2xl" }, toastMsg),

    // Handover Confirmation Modal
    handoverModal &&
      h("div", { className: "fixed inset-0 z-[9990] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" },
        h("form", { onSubmit: submitHandover, className: "bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-3 text-xs shadow-2xl" },
          h("div", { className: "flex items-center justify-between border-b border-slate-800 pb-2.5" },
            h("h3", { className: "text-base font-bold text-white" }, `Hand Over ${handoverModal.key.key_tag_code}`),
            h("button", { type: "button", onClick: () => setHandoverModal(null), className: "text-slate-400 hover:text-white cursor-pointer" }, "✕")
          ),
          h("div", null,
            h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Recipient (Staff / Driver / Vendor)*"),
            !handoverModal.isVendor
              ? h("select", {
                  value: handoverModal.to_holder_id,
                  onChange: (e) => {
                    const val = e.target.value;
                    if (val === "OUTSIDE_VENDOR") {
                      setHandoverModal({ ...handoverModal, isVendor: true, to_holder_id: "", to_holder_name: "" });
                    } else {
                      const st = activeStaff.find((x) => x.id === val);
                      setHandoverModal({ ...handoverModal, to_holder_id: val, to_holder_name: st?.name || "" });
                    }
                  },
                  className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                },
                  h("option", { value: "" }, "Select Staff / Driver..."),
                  activeStaff.map((st) => h("option", { key: st.id, value: st.id }, `${st.name} (${st.role})`)),
                  h("option", { value: "OUTSIDE_VENDOR" }, "🔧 Outside Mechanic / Vendor")
                )
              : h("input", {
                  required: true,
                  value: handoverModal.to_holder_name,
                  onChange: (e) => setHandoverModal({ ...handoverModal, to_holder_name: e.target.value }),
                  placeholder: "Enter Workshop / Vendor Name",
                  className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-800 text-white"
                })
          ),
          h("div", null,
            h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Purpose"),
            h("select", { value: handoverModal.purpose, onChange: (e) => setHandoverModal({ ...handoverModal, purpose: e.target.value }), className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white" },
              ["Trip Dispatch", "Workshop Repair", "Fueling", "Spare Storage", "Inspection"].map((p) => h("option", { key: p, value: p }, p))
            )
          ),
          h("div", null,
            h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Notes (optional)"),
            h("textarea", { rows: 2, value: handoverModal.notes, onChange: (e) => setHandoverModal({ ...handoverModal, notes: e.target.value }), className: "w-full p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white" })
          ),
          h("div", { className: "flex justify-end gap-2 pt-2 border-t border-slate-800" },
            h("button", { type: "button", onClick: () => setHandoverModal(null), className: "px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold cursor-pointer" }, "Cancel"),
            h("button", { type: "submit", disabled: saving, className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer" }, saving ? "Saving..." : "Confirm Handover")
          )
        )
      ),

    // Key History Modal
    historyModal &&
      h("div", { className: "fixed inset-0 z-[9990] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" },
        h("div", { className: "bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full max-h-[80vh] flex flex-col p-5 space-y-3 text-xs shadow-2xl" },
          h("div", { className: "flex items-center justify-between border-b border-slate-800 pb-2.5" },
            h("h3", { className: "text-base font-bold text-white" }, `Custody Audit Trail — ${historyModal.key.key_tag_code}`),
            h("button", { type: "button", onClick: () => setHistoryModal(null), className: "text-slate-400 hover:text-white cursor-pointer" }, "✕")
          ),
          h("div", { className: "flex-1 overflow-y-auto space-y-2" },
            historyModal.logs.length === 0
              ? h("div", { className: "py-6 text-center text-slate-400" }, "No handover logs yet.")
              : historyModal.logs.map((lg) =>
                  h("div", { key: lg.id, className: "p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1" },
                    h("div", { className: "flex justify-between text-[11px]" },
                      h("span", { className: "font-bold text-white" }, `${lg.from_holder} → ${lg.to_holder}`),
                      h("span", { className: "text-slate-500" }, lg.created_at ? new Date(lg.created_at).toLocaleString() : "")
                    ),
                    h("div", { className: "text-cyan-300" }, `Purpose: ${lg.purpose}`),
                    lg.notes && h("div", { className: "text-slate-400" }, lg.notes)
                  )
                )
          )
        )
      ),

    // Configure Truck / Facility Keys Modal
    configModalOpen &&
      h("div", { className: "fixed inset-0 z-[9995] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" },
        h("form", { onSubmit: handleConfigureSave, className: "bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-3 text-xs shadow-2xl" },
          h("div", { className: "flex items-center justify-between border-b border-slate-800 pb-2.5" },
            h("h3", { className: "text-base font-bold text-white" }, "Configure Truck / Facility Key Set"),
            h("button", { type: "button", onClick: () => setConfigModalOpen(false), className: "text-slate-400 hover:text-white cursor-pointer" }, "✕")
          ),
          h("div", { className: "flex gap-2" },
            [{ id: "truck", label: "🚛 Truck Key Set" }, { id: "facility", label: "🏭 Facility / Office Vault Lock" }].map((m) =>
              h("button", {
                key: m.id,
                type: "button",
                onClick: () => setCfgForm({ ...cfgForm, mode: m.id }),
                className: `flex-1 py-2 rounded-xl font-bold border cursor-pointer ${cfgForm.mode === m.id ? "bg-blue-600 text-white border-blue-500" : "bg-slate-950 text-slate-300 border-slate-800"}`
              }, m.label)
            )
          ),
          cfgForm.mode === "truck"
            ? h("div", { className: "space-y-3" },
                h("div", null,
                  h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Select Truck*"),
                  h("select", {
                    required: true,
                    value: cfgForm.truck_id,
                    onChange: (e) => {
                      const tr = trucks.find((x) => x.id === e.target.value);
                      const suf = (tr?.truck_number || "01").replace(/[^A-Z0-9]/gi, "").slice(-4);
                      setCfgForm({
                        ...cfgForm,
                        truck_id: e.target.value,
                        truck_number: tr?.truck_number || "",
                        primaryTag: `KEY-${suf}-P`,
                        spareTag: `KEY-${suf}-S`,
                        dieselTag: `KEY-${suf}-D`,
                        containerTag: `KEY-${suf}-C`
                      });
                    },
                    className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                  },
                    h("option", { value: "" }, "Select Vehicle..."),
                    trucks.map((tr) => h("option", { key: tr.id, value: tr.id }, tr.truck_number))
                  )
                ),
                h("div", { className: "p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2" },
                  h("div", { className: "flex items-center justify-between" },
                    h("label", { className: "flex items-center gap-2 font-bold text-white" },
                      h("input", { type: "checkbox", checked: cfgForm.primaryEnabled, onChange: (e) => setCfgForm({ ...cfgForm, primaryEnabled: e.target.checked }) }),
                      "1. Primary Ignition Key"
                    ),
                    h("input", { value: cfgForm.primaryTag, onChange: (e) => setCfgForm({ ...cfgForm, primaryTag: e.target.value.toUpperCase() }), className: "w-28 h-7 px-2 rounded bg-slate-900 border border-slate-700 font-mono text-cyan-300" })
                  ),
                  h("select", { value: cfgForm.primaryCustody, onChange: (e) => setCfgForm({ ...cfgForm, primaryCustody: e.target.value }), className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-white" },
                    h("option", { value: "IN_KEY_BOX" }, "In Office Key Box"),
                    h("option", { value: "WITH_STAFF" }, "With Assigned Driver")
                  )
                ),
                h("div", { className: "p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2" },
                  h("div", { className: "flex items-center justify-between" },
                    h("label", { className: "flex items-center gap-2 font-bold text-white" },
                      h("input", { type: "checkbox", checked: cfgForm.spareEnabled, onChange: (e) => setCfgForm({ ...cfgForm, spareEnabled: e.target.checked }) }),
                      "2. Spare Ignition Key Available"
                    ),
                    h("input", { value: cfgForm.spareTag, onChange: (e) => setCfgForm({ ...cfgForm, spareTag: e.target.value.toUpperCase() }), className: "w-28 h-7 px-2 rounded bg-slate-900 border border-slate-700 font-mono text-cyan-300" })
                  ),
                  cfgForm.spareEnabled
                    ? h("select", { value: cfgForm.spareCustody, onChange: (e) => setCfgForm({ ...cfgForm, spareCustody: e.target.value }), className: "w-full h-8 px-2 rounded bg-slate-900 border border-slate-700 text-white" },
                        h("option", { value: "IN_COMPANY_VAULT" }, "In Company Vault"),
                        h("option", { value: "IN_KEY_BOX" }, "In Office Key Box")
                      )
                    : h("div", { className: "text-[11px] text-rose-400 font-bold" }, "⚠ No Spare Key — Vehicle will be flagged on Key Tracker & Truck Manager")
                ),
                h("div", { className: "grid grid-cols-2 gap-2" },
                  h("div", { className: "p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5" },
                    h("label", { className: "flex items-center gap-2 font-semibold text-white" },
                      h("input", { type: "checkbox", checked: cfgForm.dieselEnabled, onChange: (e) => setCfgForm({ ...cfgForm, dieselEnabled: e.target.checked }) }),
                      "3. Diesel Tank / DEF Key"
                    ),
                    h("input", { value: cfgForm.dieselTag, onChange: (e) => setCfgForm({ ...cfgForm, dieselTag: e.target.value.toUpperCase() }), className: "w-full h-7 px-2 rounded bg-slate-900 border border-slate-700 font-mono text-cyan-300" })
                  ),
                  h("div", { className: "p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5" },
                    h("label", { className: "flex items-center gap-2 font-semibold text-white" },
                      h("input", { type: "checkbox", checked: cfgForm.containerEnabled, onChange: (e) => setCfgForm({ ...cfgForm, containerEnabled: e.target.checked }) }),
                      "4. Container Padlock Key"
                    ),
                    h("input", { value: cfgForm.containerTag, onChange: (e) => setCfgForm({ ...cfgForm, containerTag: e.target.value.toUpperCase() }), className: "w-full h-7 px-2 rounded bg-slate-900 border border-slate-700 font-mono text-cyan-300" })
                  )
                ),
                h("div", null,
                  h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "5. Extra Duplicate Copies (0–5)"),
                  h("input", { type: "number", min: 0, max: 5, value: cfgForm.extraCopies, onChange: (e) => setCfgForm({ ...cfgForm, extraCopies: Number(e.target.value) }), className: "w-28 h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white" })
                )
              )
            : h("div", { className: "space-y-3" },
                h("div", null,
                  h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Facility / Warehouse / Office Vault Name*"),
                  h("input", { required: true, value: cfgForm.facility_name, onChange: (e) => setCfgForm({ ...cfgForm, facility_name: e.target.value }), placeholder: "e.g. Jeedipally Main Warehouse", className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-800 text-white" })
                ),
                h("div", null,
                  h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Key Tag Code*"),
                  h("input", { required: true, value: cfgForm.primaryTag, onChange: (e) => setCfgForm({ ...cfgForm, primaryTag: e.target.value.toUpperCase() }), className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-800 text-white font-mono" })
                )
              ),
          h("div", { className: "flex justify-end gap-2 pt-2 border-t border-slate-800" },
            h("button", { type: "button", onClick: () => setConfigModalOpen(false), className: "px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold cursor-pointer" }, "Cancel"),
            h("button", { type: "submit", disabled: saving, className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer" }, saving ? "Saving..." : "Save Key Configuration")
          )
        )
      )
  );
}

export { KeyTrackerPage as default };
