import { r as T, j as e, ak as oe } from "./vendor-react-Bs5V2qFE.js";
import { GoogleMapsPinPickerModal } from "./locationUtils-CJF9iFYv.js";
import {
  CORRIDOR_VEHICLE_TIERS,
  parseRouteMeta,
  serializeRouteMeta,
  calculateSlabPrice
} from "./RoutePricingBrain.js?v=20261216_brain1";
import {
  D as ie,
  a as re,
  b as le,
  c as de,
  d as ce,
  L as r,
  B as N,
  I as l,
  T as pe,
  j as _e,
  p as h,
  t as w
} from "./index-F7L3R9.js";

const makeShortCode = (name) => {
  const clean = String(name || "").trim().toUpperCase().replace(/[^A-Z0-9\s]/g, " ");
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) return words[0].slice(0, 4);
  if (words[0].length <= 4 && words.length >= 2) {
    return `${words[0].slice(0, 3)}${words[words.length - 1].slice(0, 3)}`.slice(0, 5);
  }
  return words.slice(0, 3).map((x) => x[0]).join("");
};

const reverseCode = (code) => {
  if (!code) return "";
  for (const sep of ["->", "➔", "-", ">"]) {
    if (code.includes(sep)) {
      return code.split(sep).map((s) => s.trim()).filter(Boolean).reverse().join(sep);
    }
  }
  return code;
};

const buildLocPinUrl = (loc) => {
  if (!loc) return "";
  const la = Number(loc.lat), lo = Number(loc.lng);
  if (!Number.isFinite(la) || !Number.isFinite(lo)) return "";
  const base = `https://www.google.com/maps/search/?api=1&query=${la.toFixed(6)},${lo.toFixed(6)}`;
  return loc.google_place_id ? `${base}&query_place_id=${encodeURIComponent(loc.google_place_id)}` : base;
};

function LocationPicker({ label, value, phone, mapLink, dirLocations, onSelectLoc, onChangeName, onChangePhone, onOpenPin, accent = "sky", required = false }) {
  const [open, setOpen] = T.useState(false);
  const [q, setQ] = T.useState("");
  const filtered = T.useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = !s
      ? dirLocations
      : dirLocations.filter((x) =>
          `${x.name || ""} ${x.city || ""} ${x.sub_category || x.category || ""}`.toLowerCase().includes(s)
        );
    return list.slice(0, 40);
  }, [dirLocations, q]);

  const borderCls = accent === "amber" ? "border-amber-500/30 bg-amber-500/5" : "border-slate-800 bg-slate-900/60";

  return e.jsxs("div", {
    className: `p-3.5 rounded-2xl border ${borderCls} space-y-2.5`,
    children: [
      e.jsxs("div", {
        className: "flex flex-wrap items-center justify-between gap-2",
        children: [
          e.jsxs(r, {
            className: "text-xs font-bold text-slate-200 flex items-center gap-1.5",
            children: [label, required && e.jsx("span", { className: "text-rose-400", children: "*" })]
          }),
          e.jsxs("div", {
            className: "flex items-center gap-1.5",
            children: [
              mapLink ? e.jsx("a", {
                href: mapLink,
                target: "_blank",
                rel: "noopener noreferrer",
                className: "px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold hover:bg-emerald-500/25",
                children: "📍 GPS Linked"
              }) : null,
              e.jsx("button", {
                type: "button",
                onClick: onOpenPin,
                className: "px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer",
                children: mapLink ? "Change Pin" : "📍 Pin Map"
              }),
              e.jsx("button", {
                type: "button",
                onClick: () => { setOpen((v) => !v); setQ(""); },
                className: "px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-[10px] font-bold cursor-pointer",
                children: open ? "Close Directory" : `📍 Pick from Directory (${dirLocations.length})`
              })
            ]
          })
        ]
      }),
      open && e.jsxs("div", {
        className: "rounded-xl border border-cyan-500/30 bg-slate-950 p-2.5 space-y-2",
        children: [
          e.jsx(l, {
            value: q,
            onChange: (ev) => setQ(ev.target.value),
            placeholder: "Search warehouse, factory, city...",
            className: "h-8 text-xs bg-slate-900 border-slate-800"
          }),
          e.jsx("div", {
            className: "max-h-40 overflow-y-auto space-y-1 pr-1",
            children: filtered.length === 0
              ? e.jsx("p", { className: "text-[11px] text-slate-500 text-center py-3", children: "No Freight Sites matched." })
              : filtered.map((loc) =>
                  e.jsxs("button", {
                    type: "button",
                    onClick: () => { onSelectLoc(loc); setOpen(false); },
                    className: "w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-cyan-500/15 border border-transparent hover:border-cyan-500/30 flex items-center justify-between gap-2 text-xs cursor-pointer",
                    children: [
                      e.jsxs("div", {
                        className: "min-w-0",
                        children: [
                          e.jsx("div", { className: "font-bold text-white truncate", children: loc.name }),
                          e.jsx("div", { className: "text-[10px] text-slate-400 truncate", children: [loc.city, loc.sub_category || loc.category].filter(Boolean).join(" • ") })
                        ]
                      }),
                      e.jsx("span", { className: "text-[10px] font-mono text-cyan-400 shrink-0", children: loc.contact_phone || loc.supervisor_phone || "Select" })
                    ]
                  }, loc.id)
                )
          })
        ]
      }),
      e.jsxs("div", {
        className: "grid grid-cols-1 sm:grid-cols-3 gap-2",
        children: [
          e.jsx("div", {
            className: "sm:col-span-2",
            children: e.jsx(l, {
              value: value || "",
              onChange: (ev) => onChangeName(ev.target.value),
              placeholder: "Place / Warehouse name (or pick above)",
              required,
              className: "h-9 text-xs bg-slate-950 border-slate-800 font-semibold text-white"
            })
          }),
          e.jsx(l, {
            value: phone || "",
            onChange: (ev) => onChangePhone(ev.target.value),
            placeholder: "Gate / Supervisor Phone",
            className: "h-9 text-xs bg-slate-950 border-slate-800 font-mono text-slate-200"
          })
        ]
      })
    ]
  });
}

function ge({ isOpen: j, onClose: y, route: a, onSuccess: D }) {
  const isEdit = Boolean(a && !a.isNew && (a.id || a.up_route?.id));
  const [saving, setSaving] = T.useState(false);
  const [estimating, setEstimating] = T.useState(false);
  const [pinTarget, setPinTarget] = T.useState(null);
  const [dirLocations, setDirLocations] = T.useState([]);
  const [rateSlabs, setRateSlabs] = T.useState(() => {
    try {
      const s = localStorage.getItem("jbc_quotation_rate_slabs");
      return s ? JSON.parse(s) : null;
    } catch { return null; }
  });
  const [mirrorReturn, setMirrorReturn] = T.useState(true);

  const [form, setForm] = T.useState({
    isRoundTrip: false,
    route_kind: "custom_frequent",
    is_frequent: true,
    is_public_corridor: false,
    vehicle_rates: {},
    route_name: "",
    route_code: "",
    originName: "",
    originPhone: "",
    originMapLink: "",
    destName: "",
    destPhone: "",
    destMapLink: "",
    viaStops: [],
    rate: "",
    toll: "",
    distance: "",
    description: "",
    down_code: "",
    down_rate: "",
    down_toll: "",
    down_distance: "",
    downOriginName: "",
    downOriginPhone: "",
    downOriginMapLink: "",
    downDestName: "",
    downDestPhone: "",
    downDestMapLink: ""
  });

  T.useEffect(() => {
    if (!j) return;
    fetch("/api/quotation/rates?t=" + Date.now())
      .then((res) => res.json())
      .then((d) => {
        const pl = d?.rates || d;
        if (pl && Array.isArray(pl.vehicles)) setRateSlabs(pl);
      })
      .catch(() => {});
    fetch("/api/locations?parent_category=FREIGHT_SITE")
      .then((res) => res.json())
      .then((d) => {
        if (d && d.success && Array.isArray(d.data)) {
          setDirLocations(
            d.data.filter((loc) => {
              const p = String(loc.parent_category || "").toUpperCase();
              const c = String(loc.category || "").toUpperCase();
              return p === "FREIGHT_SITE" || (!p && ["WAREHOUSE", "INDUSTRY", "HUB", "CLIENT_SITE"].includes(c));
            })
          );
        }
      })
      .catch(() => {});
  }, [j]);

  T.useEffect(() => {
    if (!j) return;
    const parseArr = (u) => {
      if (Array.isArray(u)) return u;
      if (typeof u === "string") {
        try {
          const p = JSON.parse(u);
          return Array.isArray(p) ? p : [];
        } catch { return []; }
      }
      return [];
    };

    if (isEdit) {
      const isRT = Boolean(a.is_combined_round_trip || (a.up_route && a.down_route));
      const p = a.up_route || a;
      const dn = a.down_route || {};
      const meta = parseRouteMeta(p);
      const orig = p.origin_village || p.start_location || a.start_location || (a.route_name ? a.route_name.split(/->|→|-/)[0]?.trim() : "") || "";
      const dest = p.destination_village || p.end_location || a.end_location || (a.route_name ? a.route_name.split(/->|→|-/).slice(-1)[0]?.trim() : "") || "";
      const rawStops = parseArr(p.up_stops).length > 0 ? parseArr(p.up_stops) : parseArr(p.stops);
      const via = rawStops.filter((s) => s.type !== "loading_dock" && s.type !== "delivery_dock");

      setMirrorReturn(false);
      setForm({
        isRoundTrip: isRT,
        route_kind: meta.route_kind || "custom_frequent",
        is_frequent: Boolean(meta.is_frequent),
        is_public_corridor: Boolean(meta.is_public_corridor),
        vehicle_rates: meta.vehicle_rates || {},
        route_name: a.route_name || `${orig} - ${dest}`,
        route_code: p.route_code || a.route_code || "",
        originName: orig,
        originPhone: p.loading_supervisor_phone || "",
        originMapLink: p.start_location_map_link || p.google_map_link || "",
        destName: dest,
        destPhone: p.unloading_supervisor_phone || "",
        destMapLink: p.end_location_map_link || "",
        viaStops: via,
        rate: String(p.amount_per_trip ?? a.amount_per_trip ?? ""),
        toll: String(p.fastag_charge ?? a.fastag_charge ?? ""),
        distance: String(p.distance_km ?? a.distance_km ?? ""),
        description: meta.notes || "",
        down_code: dn.route_code || a.down_route_code || reverseCode(p.route_code || a.route_code || ""),
        down_rate: String(dn.amount_per_trip ?? a.amount_per_trip ?? ""),
        down_toll: String(dn.fastag_charge ?? a.fastag_charge ?? ""),
        down_distance: String(dn.distance_km ?? a.distance_km ?? ""),
        downOriginName: dn.origin_village || dn.start_location || dest,
        downOriginPhone: dn.loading_supervisor_phone || "",
        downOriginMapLink: dn.start_location_map_link || "",
        downDestName: dn.destination_village || dn.end_location || orig,
        downDestPhone: dn.unloading_supervisor_phone || "",
        downDestMapLink: dn.end_location_map_link || ""
      });
    } else {
      setMirrorReturn(true);
      setForm({
        isRoundTrip: false,
        route_kind: "custom_frequent",
        is_frequent: true,
        is_public_corridor: false,
        vehicle_rates: {},
        route_name: "",
        route_code: "",
        originName: "",
        originPhone: "",
        originMapLink: "",
        destName: "",
        destPhone: "",
        destMapLink: "",
        viaStops: [],
        rate: "",
        toll: "",
        distance: "",
        description: "",
        down_code: "",
        down_rate: "",
        down_toll: "",
        down_distance: "",
        downOriginName: "",
        downOriginPhone: "",
        downOriginMapLink: "",
        downDestName: "",
        downDestPhone: "",
        downDestMapLink: ""
      });
    }
  }, [j, a, isEdit]);

  // Auto-sync route name & short code for new routes
  const syncCodeAndName = (next) => {
    const o = (next.originName || "").trim();
    const d = (next.destName || "").trim();
    if (!o && !d) return next;
    const viaNames = (next.viaStops || []).map((s) => s.village_name || s.stop_name).filter(Boolean);
    const parts = [o, ...viaNames, d].filter(Boolean);
    const autoName = parts.join(" → ");
    const autoCode = parts.map(makeShortCode).filter(Boolean).join("-");
    return {
      ...next,
      route_name: (!isEdit || !next.route_name) ? autoName : next.route_name,
      route_code: (!isEdit || !next.route_code) ? autoCode : next.route_code,
      down_code: (!isEdit || !next.down_code) ? reverseCode(autoCode) : next.down_code,
      ...(mirrorReturn ? {
        downOriginName: d,
        downOriginPhone: next.destPhone,
        downOriginMapLink: next.destMapLink,
        downDestName: o,
        downDestPhone: next.originPhone,
        downDestMapLink: next.originMapLink
      } : {})
    };
  };

  const updateForm = (patchFn) => {
    setForm((prev) => {
      const next = typeof patchFn === "function" ? patchFn(prev) : { ...prev, ...patchFn };
      return syncCodeAndName(next);
    });
  };

  const handleAutoKmToll = async () => {
    if (!form.originName.trim() || !form.destName.trim()) {
      w.error("Select Origin and Destination first.");
      return;
    }
    setEstimating(true);
    try {
      const intermediates = (form.viaStops || []).map((s) => s.village_name || s.stop_name).filter(Boolean);
      const res = await fetch("/hcgi/api/maps/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin: form.originName.trim(),
          destination: form.destName.trim(),
          intermediates
        })
      });
      const d = await res.json();
      if (!res.ok || !d.success) {
        w.error(d.error || "Could not estimate route KM/Toll.");
        return;
      }
      const km = Math.round(Number(d.distanceKm) || 0);
      const toll = Math.round(Number(d.estimatedTollInr) || 0);
      setForm((prev) => ({
        ...prev,
        distance: km > 0 ? String(km) : prev.distance,
        toll: toll > 0 ? String(toll) : prev.toll,
        down_distance: prev.down_distance || (km > 0 ? String(km) : ""),
        down_toll: prev.down_toll || (toll > 0 ? String(toll) : "")
      }));
      w.success(`Auto-filled ${km} km • Est. Toll ₹${toll}`);
    } catch {
      w.error("Google Maps lookup failed.");
    } finally {
      setEstimating(false);
    }
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!form.originName.trim() || !form.destName.trim()) {
      w.error("Origin and Destination are required.");
      return;
    }
    setSaving(true);
    try {
      const o = form.originName.trim();
      const d = form.destName.trim();
      const upStopsClean = (form.viaStops || []).map((s, idx) => ({
        type: "delivery_dock",
        stop_name: s.stop_name || s.village_name || `Stop ${idx + 1}`,
        village_name: s.village_name || s.stop_name || "",
        contact_phone: s.contact_phone || "",
        map_link: s.map_link || "",
        sequence: idx + 2
      }));
      const fullUpStops = [
        { type: "loading_dock", stop_name: o, village_name: o, map_link: form.originMapLink || "", contact_phone: form.originPhone || "", sequence: 1 },
        ...upStopsClean,
        { type: "delivery_dock", stop_name: d, village_name: d, map_link: form.destMapLink || "", contact_phone: form.destPhone || "", sequence: upStopsClean.length + 2 }
      ];

      const cleanVR = {};
      Object.entries(form.vehicle_rates || {}).forEach(([k, val]) => {
        const num = parseFloat(val);
        if (num > 0) cleanVR[k] = num;
      });
      const primaryRate = parseFloat(form.rate) || cleanVR["32FTSXL"] || Object.values(cleanVR)[0] || 0;
      const serializedDesc = serializeRouteMeta({
        route_kind: form.route_kind || "custom_frequent",
        is_frequent: Boolean(form.is_frequent),
        is_public_corridor: form.route_kind === "market_corridor",
        vehicle_rates: cleanVR,
        notes: form.description || (form.isRoundTrip ? "Up Leg of Round-Trip" : ""),
      }, a?.up_route?.description || a?.description || "");

      const upPayload = {
        route_name: form.route_name.trim() || `${o} → ${d}`,
        route_code: (form.route_code || `${makeShortCode(o)}-${makeShortCode(d)}`).toUpperCase(),
        amount_per_trip: primaryRate,
        fastag_charge: parseFloat(form.toll) || 0,
        distance_km: parseFloat(form.distance) || 0,
        distance: parseFloat(form.distance) || 0,
        description: serializedDesc,
        is_round_trip: Boolean(form.isRoundTrip),
        is_round_trip_rate: false,
        start_location: o,
        end_location: d,
        origin_village: o,
        destination_village: d,
        start_location_map_link: form.originMapLink || "",
        end_location_map_link: form.destMapLink || "",
        google_map_link: form.destMapLink || form.originMapLink || "",
        loading_supervisor_phone: form.originPhone || "",
        unloading_supervisor_phone: form.destPhone || "",
        up_stops: upStopsClean,
        stops: fullUpStops
      };

      if (form.isRoundTrip) {
        const doName = (mirrorReturn ? d : form.downOriginName || d).trim();
        const ddName = (mirrorReturn ? o : form.downDestName || o).trim();
        const doPhone = mirrorReturn ? form.destPhone : form.downOriginPhone;
        const ddPhone = mirrorReturn ? form.originPhone : form.downDestPhone;
        const doMap = mirrorReturn ? form.destMapLink : form.downOriginMapLink;
        const ddMap = mirrorReturn ? form.originMapLink : form.downDestMapLink;
        const dnStops = [...upStopsClean].reverse().map((s, idx) => ({ ...s, sequence: idx + 2 }));
        const fullDnStops = [
          { type: "loading_dock", stop_name: doName, village_name: doName, map_link: doMap || "", contact_phone: doPhone || "", sequence: 1 },
          ...dnStops,
          { type: "delivery_dock", stop_name: ddName, village_name: ddName, map_link: ddMap || "", contact_phone: ddPhone || "", sequence: dnStops.length + 2 }
        ];

        const dnPayload = {
          route_name: `${doName} → ${ddName}`,
          route_code: (form.down_code || reverseCode(upPayload.route_code)).toUpperCase(),
          amount_per_trip: parseFloat(form.down_rate) || parseFloat(form.rate) || 0,
          fastag_charge: parseFloat(form.down_toll) || parseFloat(form.toll) || 0,
          distance_km: parseFloat(form.down_distance) || parseFloat(form.distance) || 0,
          distance: parseFloat(form.down_distance) || parseFloat(form.distance) || 0,
          description: form.description ? `${form.description} (Down Leg)` : "Down Leg of Round-Trip",
          is_round_trip: false,
          is_round_trip_rate: false,
          start_location: doName,
          end_location: ddName,
          origin_village: doName,
          destination_village: ddName,
          start_location_map_link: doMap || "",
          end_location_map_link: ddMap || "",
          google_map_link: ddMap || doMap || "",
          loading_supervisor_phone: doPhone || "",
          unloading_supervisor_phone: ddPhone || "",
          down_stops: dnStops,
          stops: fullDnStops
        };

        if (isEdit) {
          const isComb = String(a.id).startsWith("combined-");
          const upId = a.up_route?.id || (isComb ? null : a.id);
          const dnId = a.down_route?.id;
          if (upId) await h.collection("routes").update(upId, upPayload, { $autoCancel: false });
          else await h.collection("routes").create(upPayload, { $autoCancel: false });
          if (dnId) await h.collection("routes").update(dnId, dnPayload, { $autoCancel: false });
          else await h.collection("routes").create(dnPayload, { $autoCancel: false });
          w.success("Round-trip route updated!");
        } else {
          await h.collection("routes").create(upPayload, { $autoCancel: false });
          await h.collection("routes").create(dnPayload, { $autoCancel: false });
          w.success("Round-trip route created!");
        }
      } else {
        if (isEdit) {
          await h.collection("routes").update(a.id, upPayload, { $autoCancel: false });
          w.success("Route updated!");
        } else {
          await h.collection("routes").create(upPayload, { $autoCancel: false });
          w.success("Route created!");
        }
      }
      D && D();
      y && y();
    } catch (err) {
      console.error("[RouteModal] Error:", err);
      w.error(err?.message || "Failed to save route. Check if Route Code is unique.");
    } finally {
      setSaving(false);
    }
  };

  return e.jsx(ie, {
    open: j,
    onOpenChange: (open) => !open && y(),
    children: e.jsxs(re, {
      className: "w-[95vw] sm:max-w-[780px] bg-slate-950 border border-slate-800 text-slate-100 rounded-3xl p-5 sm:p-6 shadow-2xl",
      children: [
        e.jsxs(le, {
          className: "pb-3 border-b border-slate-800",
          children: [
            e.jsx(de, { className: "text-xl font-extrabold text-white", children: isEdit ? "Edit Route" : "Route Maker" }),
            e.jsx(ce, { className: "text-xs text-slate-400", children: "Pick Freight Sites from Locations Directory to auto-fill pins, phones, and route codes." })
          ]
        }),
        e.jsxs("form", {
          onSubmit: handleSubmit,
          className: "space-y-4 pt-3 max-h-[78vh] overflow-y-auto pr-1",
          children: [
            // Route Kind Switch: Custom Frequent Route vs Public Market Corridor
            e.jsxs("div", {
              className: "p-3 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2.5",
              children: [
                e.jsxs("div", {
                  className: "flex flex-wrap items-center justify-between gap-2",
                  children: [
                    e.jsxs("div", {
                      className: "inline-flex p-1 rounded-xl bg-slate-950 border border-slate-800",
                      children: [
                        e.jsx("button", {
                          type: "button",
                          onClick: () => setForm((f) => ({ ...f, route_kind: "custom_frequent", is_public_corridor: false })),
                          className: `px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${form.route_kind !== "market_corridor" ? "bg-indigo-500 text-white shadow" : "text-slate-400 hover:text-white"}`,
                          children: "🏢 Custom Frequent Route (Trip Template)"
                        }),
                        e.jsx("button", {
                          type: "button",
                          onClick: () => setForm((f) => ({ ...f, route_kind: "market_corridor", is_public_corridor: true })),
                          className: `px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${form.route_kind === "market_corridor" ? "bg-emerald-500 text-slate-950 shadow" : "text-slate-400 hover:text-white"}`,
                          children: "🌐 Market Corridor (Client & Walk-In Rates)"
                        })
                      ]
                    }),
                    form.route_kind !== "market_corridor" && e.jsxs("label", {
                      className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold cursor-pointer",
                      children: [
                        e.jsx("input", {
                          type: "checkbox",
                          checked: Boolean(form.is_frequent),
                          onChange: (ev) => setForm((f) => ({ ...f, is_frequent: ev.target.checked })),
                          className: "rounded accent-amber-500"
                        }),
                        "⭐ Pin in Trip Logs"
                      ]
                    })
                  ]
                }),
                e.jsx("p", {
                  className: "text-[11px] text-slate-400",
                  children: form.route_kind === "market_corridor"
                    ? "Public city-to-city corridor with per-vehicle rates shown on your Front-Page Walk-In Calculator & Trip Logs."
                    : "Internal warehouse-to-warehouse template (like BTA-BD, ITCJE-ITCHU) for 1-click Trip Logs entry."
                })
              ]
            }),

            // Mode Switch: One-Way vs Round-Trip
            e.jsxs("div", {
              className: "flex flex-wrap items-center justify-between gap-3",
              children: [
                e.jsxs("div", {
                  className: "inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800",
                  children: [
                    e.jsx("button", {
                      type: "button",
                      onClick: () => updateForm({ isRoundTrip: false }),
                      className: `px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${!form.isRoundTrip ? "bg-sky-500 text-slate-950 shadow" : "text-slate-400 hover:text-white"}`,
                      children: "🚚 One-Way Route"
                    }),
                    e.jsx("button", {
                      type: "button",
                      onClick: () => updateForm({ isRoundTrip: true }),
                      className: `px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${form.isRoundTrip ? "bg-amber-500 text-slate-950 shadow" : "text-slate-400 hover:text-white"}`,
                      children: "🔄 Round-Trip Contract (Up + Return)"
                    })
                  ]
                }),
                e.jsx(N, {
                  type: "button",
                  size: "sm",
                  variant: "outline",
                  disabled: estimating,
                  onClick: handleAutoKmToll,
                  className: "h-8 rounded-xl border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-bold cursor-pointer",
                  children: estimating ? "Calculating..." : "✨ Auto-Fill KM & Toll"
                })
              ]
            }),



            // Origin Picker
            e.jsx(LocationPicker, {
              label: "🏭 Origin (Loading Point)",
              required: true,
              value: form.originName,
              phone: form.originPhone,
              mapLink: form.originMapLink,
              dirLocations,
              onSelectLoc: (loc) =>
                updateForm({
                  originName: loc.name,
                  originPhone: loc.contact_phone || loc.supervisor_phone || "",
                  originMapLink: buildLocPinUrl(loc)
                }),
              onChangeName: (v) => updateForm({ originName: v }),
              onChangePhone: (v) => updateForm({ originPhone: v }),
              onOpenPin: () => setPinTarget({ target: "origin", label: "Pin Origin on Google Maps" })
            }),

            // Via Stops (Optional)
            e.jsxs("div", {
              className: "space-y-2",
              children: [
                e.jsxs("div", {
                  className: "flex items-center justify-between",
                  children: [
                    e.jsx("span", { className: "text-[11px] font-bold uppercase tracking-wider text-slate-400", children: `Via / Intermediate Stops (${form.viaStops.length})` }),
                    e.jsx("button", {
                      type: "button",
                      onClick: () =>
                        updateForm((prev) => ({
                          ...prev,
                          viaStops: [...prev.viaStops, { stop_name: "", village_name: "", contact_phone: "", map_link: "" }]
                        })),
                      className: "px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-indigo-300 cursor-pointer",
                      children: "+ Add Via Stop"
                    })
                  ]
                }),
                form.viaStops.map((st, idx) =>
                  e.jsxs("div", {
                    className: "p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2",
                    children: [
                      e.jsxs("div", {
                        className: "flex items-center justify-between gap-2",
                        children: [
                          e.jsx("span", { className: "text-[10px] font-bold text-indigo-300", children: `Stop #${idx + 1}` }),
                          e.jsxs("div", {
                            className: "flex items-center gap-1.5",
                            children: [
                              e.jsxs("select", {
                                value: "",
                                onChange: (ev) => {
                                  const loc = dirLocations.find((x) => x.id === ev.target.value);
                                  if (!loc) return;
                                  updateForm((prev) => {
                                    const arr = [...prev.viaStops];
                                    arr[idx] = { ...arr[idx], stop_name: loc.name, village_name: loc.name, contact_phone: loc.contact_phone || loc.supervisor_phone || "", map_link: buildLocPinUrl(loc) };
                                    return { ...prev, viaStops: arr };
                                  });
                                },
                                className: "h-7 px-2 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-slate-200 max-w-[180px]",
                                children: [
                                  e.jsx("option", { value: "", children: "Pick from Directory..." }),
                                  dirLocations.map((loc) => e.jsx("option", { value: loc.id, children: loc.name }, loc.id))
                                ]
                              }),
                              e.jsx("button", {
                                type: "button",
                                onClick: () => setPinTarget({ target: `via:${idx}`, label: `Pin Stop #${idx + 1}` }),
                                className: `px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${st.map_link ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800 text-slate-300"}`,
                                children: st.map_link ? "📍 Pinned" : "📍 Pin"
                              }),
                              e.jsx("button", {
                                type: "button",
                                onClick: () => updateForm((prev) => ({ ...prev, viaStops: prev.viaStops.filter((_, i) => i !== idx) })),
                                className: "px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 text-xs font-bold cursor-pointer",
                                children: "✕"
                              })
                            ]
                          })
                        ]
                      }),
                      e.jsxs("div", {
                        className: "grid grid-cols-1 sm:grid-cols-3 gap-2",
                        children: [
                          e.jsx("div", {
                            className: "sm:col-span-2",
                            children: e.jsx(l, {
                              value: st.village_name || st.stop_name || "",
                              onChange: (ev) =>
                                updateForm((prev) => {
                                  const arr = [...prev.viaStops];
                                  arr[idx] = { ...arr[idx], village_name: ev.target.value, stop_name: ev.target.value };
                                  return { ...prev, viaStops: arr };
                                }),
                              placeholder: "Stop / Warehouse name",
                              className: "h-8 text-xs bg-slate-950 border-slate-800"
                            })
                          }),
                          e.jsx(l, {
                            value: st.contact_phone || "",
                            onChange: (ev) =>
                              updateForm((prev) => {
                                const arr = [...prev.viaStops];
                                arr[idx] = { ...arr[idx], contact_phone: ev.target.value };
                                return { ...prev, viaStops: arr };
                              }),
                            placeholder: "Phone (optional)",
                            className: "h-8 text-xs bg-slate-950 border-slate-800 font-mono"
                          })
                        ]
                      })
                    ]
                  }, idx)
                )
              ]
            }),

            // Destination Picker
            e.jsx(LocationPicker, {
              label: "📦 Destination (Unloading Point)",
              required: true,
              value: form.destName,
              phone: form.destPhone,
              mapLink: form.destMapLink,
              dirLocations,
              onSelectLoc: (loc) =>
                updateForm({
                  destName: loc.name,
                  destPhone: loc.contact_phone || loc.supervisor_phone || "",
                  destMapLink: buildLocPinUrl(loc)
                }),
              onChangeName: (v) => updateForm({ destName: v }),
              onChangePhone: (v) => updateForm({ destPhone: v }),
              onOpenPin: () => setPinTarget({ target: "dest", label: "Pin Destination on Google Maps" })
            }),

            // Auto-Generated Route Name & Code + Pricing Row
            e.jsxs("div", {
              className: "p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3",
              children: [
                e.jsxs("div", {
                  className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
                  children: [
                    e.jsxs("div", {
                      className: "sm:col-span-2 space-y-1",
                      children: [
                        e.jsx(r, { className: "text-[11px] font-bold text-slate-300", children: "Route Name (Auto-filled)" }),
                        e.jsx(l, {
                          value: form.route_name,
                          onChange: (ev) => setForm({ ...form, route_name: ev.target.value }),
                          placeholder: "e.g. PARLE - Gulbarga → ITC - Medchal",
                          required: true,
                          className: "h-9 text-xs bg-slate-950 border-slate-800 font-semibold"
                        })
                      ]
                    }),
                    e.jsxs("div", {
                      className: "space-y-1",
                      children: [
                        e.jsx(r, { className: "text-[11px] font-bold text-sky-300", children: "Route Code *" }),
                        e.jsx(l, {
                          value: form.route_code,
                          onChange: (ev) => setForm({ ...form, route_code: ev.target.value.toUpperCase() }),
                          placeholder: "e.g. GBR-MED",
                          required: true,
                          className: "h-9 text-xs bg-slate-950 border-slate-800 font-mono font-bold uppercase text-sky-300"
                        })
                      ]
                    })
                  ]
                }),
                e.jsxs("div", {
                  className: "grid grid-cols-3 gap-3",
                  children: [
                    e.jsxs("div", {
                      className: "space-y-1",
                      children: [
                        e.jsxs("div", {
                          className: "flex items-center justify-between gap-1",
                          children: [
                            e.jsxs(r, { className: "text-[11px] font-bold text-emerald-300", children: [form.isRoundTrip ? "Up Freight Rate (₹) " : "Default Rate (₹) ", e.jsx("span", { className: "text-rose-400", children: "*" })] }),
                            e.jsx("button", {
                              type: "button",
                              onClick: () => {
                                const km = parseFloat(form.distance) || 0;
                                if (!km) { w.error("Enter distance (KM) or click Auto-Fill KM first"); return; }
                                const nextVR = {};
                                CORRIDOR_VEHICLE_TIERS.forEach((t) => {
                                  nextVR[t.id] = calculateSlabPrice({ distanceKm: km, vehicleId: t.id, rateSlabs });
                                });
                                setForm((prev) => ({
                                  ...prev,
                                  rate: String(nextVR["32FTSXL"] || prev.rate || 0),
                                  vehicle_rates: nextVR,
                                }));
                                w.success("Auto-filled rates from Distance & Rate Slabs!");
                              },
                              className: "text-[10px] font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer",
                              children: "⚡ From Slabs"
                            })
                          ]
                        }),
                        e.jsx(l, {
                          type: "number",
                          min: "0",
                          step: "1",
                          value: form.rate,
                          onChange: (ev) => setForm({ ...form, rate: ev.target.value }),
                          placeholder: "e.g. 18000",
                          required: form.route_kind !== "market_corridor",
                          className: "h-9 text-xs bg-slate-950 border-slate-800 font-mono font-bold text-emerald-300"
                        })
                      ]
                    }),
                    e.jsxs("div", {
                      className: "space-y-1",
                      children: [
                        e.jsx(r, { className: "text-[11px] font-bold text-slate-300", children: "FASTag Toll (₹)" }),
                        e.jsx(l, {
                          type: "number",
                          min: "0",
                          step: "1",
                          value: form.toll,
                          onChange: (ev) => setForm({ ...form, toll: ev.target.value }),
                          placeholder: "e.g. 930",
                          className: "h-9 text-xs bg-slate-950 border-slate-800 font-mono"
                        })
                      ]
                    }),
                    e.jsxs("div", {
                      className: "space-y-1",
                      children: [
                        e.jsxs(r, { className: "text-[11px] font-bold text-slate-300", children: ["Distance (KM) ", e.jsx("span", { className: "text-rose-400", children: "*" })] }),
                        e.jsx(l, {
                          type: "number",
                          min: "0",
                          step: "0.1",
                          value: form.distance,
                          onChange: (ev) => setForm({ ...form, distance: ev.target.value }),
                          placeholder: "e.g. 240",
                          required: true,
                          className: "h-9 text-xs bg-slate-950 border-slate-800 font-mono"
                        })
                      ]
                    })
                  ]
                })
              ]
            }),

            // Per-Vehicle Corridor Rate Matrix (FR8-style)
            e.jsxs("div", {
              className: `p-3.5 rounded-2xl border space-y-2.5 ${form.route_kind === "market_corridor" ? "bg-emerald-500/5 border-emerald-500/30" : "bg-slate-900/40 border-slate-800/80"}`,
              children: [
                e.jsxs("div", {
                  className: "flex flex-wrap items-center justify-between gap-2",
                  children: [
                    e.jsxs("div", {
                      children: [
                        e.jsx("span", { className: "text-xs font-bold text-emerald-300", children: "🚛 Per-Vehicle Corridor Rates (₹)" }),
                        e.jsx("span", { className: "text-[10px] text-slate-400 ml-2", children: form.route_kind === "market_corridor" ? "Shown directly to Walk-In Customers & Clients" : "Optional truck-specific rates for Trip Logs" })
                      ]
                    }),
                    e.jsx("button", {
                      type: "button",
                      onClick: () => {
                        const km = parseFloat(form.distance) || 0;
                        if (!km) { w.error("Enter Distance (KM) first"); return; }
                        const nextVR = {};
                        CORRIDOR_VEHICLE_TIERS.forEach((t) => {
                          nextVR[t.id] = calculateSlabPrice({ distanceKm: km, vehicleId: t.id, rateSlabs });
                        });
                        setForm((prev) => ({
                          ...prev,
                          rate: prev.rate || String(nextVR["32FTSXL"] || ""),
                          vehicle_rates: nextVR,
                        }));
                        w.success("Populated all truck types from Distance Slabs!");
                      },
                      className: "px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-[10px] font-bold text-amber-300 cursor-pointer",
                      children: "⚡ Auto-Fill All from Slabs"
                    })
                  ]
                }),
                e.jsx("div", {
                  className: "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2",
                  children: CORRIDOR_VEHICLE_TIERS.map((tier) =>
                    e.jsxs("div", {
                      className: "p-2 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1",
                      children: [
                        e.jsx("div", { className: "text-[11px] font-bold text-slate-200 truncate", children: tier.label }),
                        e.jsx("div", { className: "text-[9px] text-slate-500", children: tier.sub }),
                        e.jsx(l, {
                          type: "number",
                          min: "0",
                          step: "50",
                          value: form.vehicle_rates?.[tier.id] ?? "",
                          onChange: (ev) => {
                            const val = ev.target.value;
                            setForm((prev) => ({
                              ...prev,
                              vehicle_rates: { ...(prev.vehicle_rates || {}), [tier.id]: val }
                            }));
                          },
                          placeholder: form.distance ? `Est. ₹${calculateSlabPrice({ distanceKm: parseFloat(form.distance), vehicleId: tier.id, rateSlabs }).toLocaleString("en-IN")}` : "₹ Rate",
                          className: "h-8 text-xs bg-slate-900 border-slate-700 font-mono font-bold text-emerald-300"
                        })
                      ]
                    }, tier.id)
                  )
                })
              ]
            }),

            // Round-Trip Return Leg (Simple Mirror)
            form.isRoundTrip && e.jsxs("div", {
              className: "p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-3",
              children: [
                e.jsxs("div", {
                  className: "flex flex-wrap items-center justify-between gap-2",
                  children: [
                    e.jsx("span", { className: "text-xs font-bold uppercase tracking-wider text-amber-300", children: "🛬 Return Leg (Down)" }),
                    e.jsxs("label", {
                      className: "flex items-center gap-2 text-xs text-amber-200 cursor-pointer",
                      children: [
                        e.jsx("input", {
                          type: "checkbox",
                          checked: mirrorReturn,
                          onChange: (ev) => setMirrorReturn(ev.target.checked),
                          className: "rounded border-amber-500/40"
                        }),
                        "Auto-mirror reverse route (Destination → Origin)"
                      ]
                    })
                  ]
                }),
                e.jsxs("div", {
                  className: "grid grid-cols-2 sm:grid-cols-4 gap-3",
                  children: [
                    e.jsxs("div", {
                      className: "space-y-1",
                      children: [
                        e.jsx(r, { className: "text-[11px] font-bold text-amber-200", children: "Return Code *" }),
                        e.jsx(l, {
                          value: form.down_code,
                          onChange: (ev) => setForm({ ...form, down_code: ev.target.value.toUpperCase() }),
                          placeholder: "e.g. MED-GBR",
                          required: form.isRoundTrip,
                          className: "h-9 text-xs bg-slate-950 border-amber-500/30 font-mono font-bold uppercase text-amber-300"
                        })
                      ]
                    }),
                    e.jsxs("div", {
                      className: "space-y-1",
                      children: [
                        e.jsx(r, { className: "text-[11px] font-bold text-amber-200", children: "Return Rate (₹) *" }),
                        e.jsx(l, {
                          type: "number",
                          value: form.down_rate,
                          onChange: (ev) => setForm({ ...form, down_rate: ev.target.value }),
                          placeholder: form.rate || "e.g. 16000",
                          className: "h-9 text-xs bg-slate-950 border-amber-500/30 font-mono font-bold text-amber-300"
                        })
                      ]
                    }),
                    e.jsxs("div", {
                      className: "space-y-1",
                      children: [
                        e.jsx(r, { className: "text-[11px] font-bold text-amber-200", children: "Return Toll (₹)" }),
                        e.jsx(l, {
                          type: "number",
                          value: form.down_toll,
                          onChange: (ev) => setForm({ ...form, down_toll: ev.target.value }),
                          placeholder: form.toll || "930",
                          className: "h-9 text-xs bg-slate-950 border-amber-500/30 font-mono"
                        })
                      ]
                    }),
                    e.jsxs("div", {
                      className: "space-y-1",
                      children: [
                        e.jsx(r, { className: "text-[11px] font-bold text-amber-200", children: "Return KM" }),
                        e.jsx(l, {
                          type: "number",
                          value: form.down_distance,
                          onChange: (ev) => setForm({ ...form, down_distance: ev.target.value }),
                          placeholder: form.distance || "240",
                          className: "h-9 text-xs bg-slate-950 border-amber-500/30 font-mono"
                        })
                      ]
                    })
                  ]
                })
              ]
            }),
            e.jsxs("div", {
              className: "space-y-1",
              children: [
                e.jsx(r, { className: "text-[11px] font-bold text-slate-300", children: "Notes / Contract Terms (Optional)" }),
                e.jsx(pe, {
                  value: form.description,
                  onChange: (ev) => setForm({ ...form, description: ev.target.value }),
                  placeholder: "e.g. Gate timings, unloading detention terms, or return load instructions...",
                  className: "min-h-[64px] text-xs bg-slate-950 border-slate-800"
                })
              ]
            }),
            e.jsxs(_e, {
              className: "pt-3 border-t border-slate-800 flex flex-col sm:flex-row gap-2 justify-end",
              children: [
                e.jsx(N, { type: "button", variant: "outline", onClick: y, disabled: saving, className: "rounded-xl text-xs border-slate-700 text-slate-300", children: "Cancel" }),
                e.jsx(N, { type: "submit", disabled: saving, className: "rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white px-5", children: saving ? "Saving..." : (isEdit ? "Save Route Changes" : "Create Route") })
              ]
            })
          ]
        }),
        pinTarget && e.jsx(GoogleMapsPinPickerModal, {
          isOpen: Boolean(pinTarget),
          onClose: () => setPinTarget(null),
          title: pinTarget.label,
          onSelectPin: (pin) => {
            const url = pin?.google_maps_url || (pin?.lat && pin?.lng ? `https://www.google.com/maps?q=${pin.lat},${pin.lng}` : "");
            if (!url) return;
            if (pinTarget.target === "origin") updateForm({ originMapLink: url });
            else if (pinTarget.target === "dest") updateForm({ destMapLink: url });
            else if (String(pinTarget.target).startsWith("via:")) {
              const idx = Number(pinTarget.target.split(":")[1]);
              updateForm((prev) => {
                const arr = [...prev.viaStops];
                if (arr[idx]) arr[idx] = { ...arr[idx], map_link: url };
                return { ...prev, viaStops: arr };
              });
            }
            setPinTarget(null);
          }
        })
      ]
    })
  });
}

export { ge as R };