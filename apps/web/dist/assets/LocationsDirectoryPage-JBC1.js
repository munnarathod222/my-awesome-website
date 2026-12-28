import { r as d } from "./vendor-react-Bs5V2qFE.js";
import { JBC_LIGHT_LOGISTICS_STYLE, JBC_DARK_DISPATCH_STYLE, LEAFLET_DISPATCH_THEMES, LEAFLET_TILE_FALLBACKS } from "./mapStyles.js?v=20261222_gmaps9";
import { PrintSummaryHeader, PrintSummaryFooter, PrintMapDeck } from "./PrintSummarySheet.js?v=20261220_printzoom1";

const h = d.createElement;

const PARENT_CATEGORIES = [
  { id: "FREIGHT_SITE", label: "Freight Sites", color: "#2563eb" },
  { id: "FUEL_PARKING", label: "Fuel & Stops", color: "#059669" },
  { id: "REPAIR_SERVICE", label: "Repair & Service", color: "#dc2626" },
  { id: "SPARES_NETWORK", label: "Spares & Network", color: "#312e81" },
  { id: "ALL", label: "All", color: "#1a73e8" }
];

const SUBCATEGORIES = [
  { id: "Warehouse", parent: "FREIGHT_SITE", legacy: "WAREHOUSE", icon: "/map-icons/warehouse.png" },
  { id: "Industry", parent: "FREIGHT_SITE", legacy: "INDUSTRY", icon: "/map-icons/industry.png" },
  { id: "Transport Hub", parent: "FREIGHT_SITE", legacy: "HUB", icon: "/map-icons/transport-hub.png" },
  { id: "Fuel Station", parent: "FUEL_PARKING", legacy: "FUEL_PUMP", icon: "/map-icons/fuel-station.png" },
  { id: "Parking Yard", parent: "FUEL_PARKING", legacy: "FUEL_PUMP", icon: "/map-icons/parking-yard.png" },
  { id: "Weighbridge", parent: "FUEL_PARKING", legacy: "FUEL_PUMP", icon: "/map-icons/weighbridge.png" },
  { id: "Washing Bay", parent: "FUEL_PARKING", legacy: "FUEL_PUMP", icon: "/map-icons/washing-bay.png" },
  { id: "Diesel Mechanic", parent: "REPAIR_SERVICE", legacy: "SERVICE_CENTER", icon: "/map-icons/diesel-mechanic.png" },
  { id: "Auto Electrician", parent: "REPAIR_SERVICE", legacy: "SERVICE_CENTER", icon: "/map-icons/auto-electrician.png" },
  { id: "Tyre Shop", parent: "REPAIR_SERVICE", legacy: "SERVICE_CENTER", icon: "/map-icons/tyre-shop.png" },
  { id: "Puncture Shop", parent: "REPAIR_SERVICE", legacy: "SERVICE_CENTER", icon: "/map-icons/puncture-shop.png" },
  { id: "Truck Body Builder", parent: "REPAIR_SERVICE", legacy: "SERVICE_CENTER", icon: "/map-icons/body-builder.png" },
  { id: "Mechanical Spares", parent: "SPARES_NETWORK", legacy: "SERVICE_CENTER", icon: "/map-icons/mechanical-spares.png" },
  { id: "Battery Shop", parent: "SPARES_NETWORK", legacy: "SERVICE_CENTER", icon: "/map-icons/battery-shop.png" },
  { id: "Lubricants Shop", parent: "SPARES_NETWORK", legacy: "SERVICE_CENTER", icon: "/map-icons/lubricants-shop.png" },
  { id: "Broker / Transport Office", parent: "SPARES_NETWORK", legacy: "HUB", icon: "/map-icons/broker-office.png" }
];

const SUB_META = Object.fromEntries(SUBCATEGORIES.map((s) => [s.id, s]));
const LEGACY_TO_SUB = {
  WAREHOUSE: "Warehouse",
  INDUSTRY: "Industry",
  HUB: "Transport Hub",
  CLIENT_SITE: "Warehouse",
  FUEL_PUMP: "Fuel Station",
  SERVICE_CENTER: "Diesel Mechanic"
};

function resolveLocMeta(loc) {
  const subId = SUB_META[loc?.sub_category] ? loc.sub_category : (LEGACY_TO_SUB[String(loc?.category || "").toUpperCase()] || "Warehouse");
  const sub = SUB_META[subId] || SUBCATEGORIES[0];
  return {
    parent_category: loc?.parent_category || sub.parent,
    sub_category: sub.id,
    icon: sub.icon,
    legacy: sub.legacy
  };
}

const CATEGORIES = [
  { id: "ALL", label: "All Places", color: "#1a73e8" },
  { id: "WAREHOUSE", label: "Warehouses", color: "#4f46e5" },
  { id: "INDUSTRY", label: "Industries", color: "#7c3aed" },
  { id: "HUB", label: "Hubs", color: "#d97706" },
  { id: "FUEL_PUMP", label: "Fuel Pumps", color: "#0891b2" },
  { id: "SERVICE_CENTER", label: "Service Centers", color: "#e11d48" },
  { id: "CLIENT_SITE", label: "Client Sites", color: "#059669" }
];

const CAT_META = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

const CAT_ICON_PATHS = {
  ALL: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  WAREHOUSE: '<path d="M3 10L12 4l9 6v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10z"/><path d="M8 21v-7h8v7M9 11h6"/>',
  INDUSTRY: '<path d="M2 21V9l6 4V9l6 4V6h3v15H2z"/><path d="M17 6l1-3h2l1 3"/><path d="M6 17h2M11 17h2"/>',
  HUB: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  FUEL_PUMP: '<path d="M4 20V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v15M3 20h13M7 7h5v4H7z"/><path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-2-2"/>',
  SERVICE_CENTER: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4l-5.6 5.6a1.5 1.5 0 1 0 2.1 2.1l5.6-5.6a4 4 0 0 0 5.4-5.4l-2.2 2.2-2.1-2.1 2.2-2.2z"/>',
  CLIENT_SITE: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 10h4a1 1 0 0 1 1 1v10M8 7h4M8 11h4M8 15h4M2 21h20"/>'
};

function CategorySvg({ category, size = 14, color = "currentColor" }) {
  const path = CAT_ICON_PATHS[category] || CAT_ICON_PATHS.WAREHOUSE;
  return h("svg", {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    style: { flexShrink: 0 },
    dangerouslySetInnerHTML: { __html: path }
  });
}

const DAYS = [
  { key: "sun", label: "Sun" },
  { key: "mon", label: "Mon" },
  { key: "tue", label: "Tue" },
  { key: "wed", label: "Wed" },
  { key: "thu", label: "Thu" },
  { key: "fri", label: "Fri" },
  { key: "sat", label: "Sat" }
];

const DEFAULT_HOURS = {
  mon: { open: "09:00", close: "19:00", closed: false },
  tue: { open: "09:00", close: "19:00", closed: false },
  wed: { open: "09:00", close: "19:00", closed: false },
  thu: { open: "09:00", close: "19:00", closed: false },
  fri: { open: "09:00", close: "19:00", closed: false },
  sat: { open: "09:00", close: "17:00", closed: false },
  sun: { open: "09:00", close: "17:00", closed: true }
};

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

function formatHaltingMins(mins) {
  const m = Math.max(0, Math.round(Number(mins) || 0));
  if (m === 0) return "0 mins";
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  if (hrs > 0 && rem > 0) return `${hrs} hr${hrs > 1 ? "s" : ""} ${rem} mins`;
  if (hrs > 0) return `${hrs} hr${hrs > 1 ? "s" : ""}`;
  return `${rem} mins`;
}

function formatDurationMins(mins) {
  const m = Math.max(0, Math.round(Number(mins) || 0));
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  if (hrs > 0 && rem > 0) return `${hrs} hr ${rem} min`;
  if (hrs > 0) return `${hrs} hr`;
  return `${rem} min`;
}

function computeOpenStatus(operatingHours, is24x7 = false) {
  if (is24x7) {
    return { isOpen: true, state: "open", label: "Open 24/7", detail: "Open 24 Hours", color: "#10b981", bg: "#ecfdf5", text: "#047857" };
  }
  const hrs = operatingHours || DEFAULT_HOURS;
  const now = new Date();
  const dayIdx = now.getDay();
  const dayKey = DAYS[dayIdx].key;
  const today = hrs[dayKey];
  const curMins = now.getHours() * 60 + now.getMinutes();

  const findNextOpen = () => {
    for (let offset = 1; offset <= 7; offset++) {
      const nextDay = DAYS[(dayIdx + offset) % 7];
      const cfg = hrs[nextDay.key];
      if (cfg && !cfg.closed) {
        return offset === 1 ? `Tomorrow ${cfg.open || "09:00"}` : `${nextDay.label} ${cfg.open || "09:00"}`;
      }
    }
    return "09:00";
  };

  if (!today || today.closed) {
    const nextOpen = findNextOpen();
    return { isOpen: false, state: "closed", label: `Closed · Opens ${nextOpen}`, detail: "Closed on " + DAYS[dayIdx].label, color: "#f43f5e", bg: "#fff1f2", text: "#be123c" };
  }
  const [oh, om] = String(today.open || "09:00").split(":").map(Number);
  const [ch, cm] = String(today.close || "19:00").split(":").map(Number);
  const openMins = (oh || 0) * 60 + (om || 0);
  const closeMins = (ch || 0) * 60 + (cm || 0);
  if (curMins >= openMins && curMins < closeMins) {
    const minsLeft = closeMins - curMins;
    if (minsLeft <= 45) {
      return { isOpen: true, state: "closing_soon", label: `Closes in ${minsLeft} mins`, detail: `Closes ${today.close}`, color: "#f59e0b", bg: "#fffbeb", text: "#b45309" };
    }
    return { isOpen: true, state: "open", label: "Open Now", detail: `Closes ${today.close}`, color: "#10b981", bg: "#ecfdf5", text: "#047857" };
  }
  const nextOpen = curMins < openMins ? (today.open || "09:00") : findNextOpen();
  return { isOpen: false, state: "closed", label: `Closed · Opens ${nextOpen}`, detail: `Opens ${nextOpen}`, color: "#f43f5e", bg: "#fff1f2", text: "#be123c" };
}

function highlightPrefix(text, query) {
  const t = String(text || "");
  const q = String(query || "").trim();
  if (!q) return t;
  const idx = t.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return t;
  return [
    t.slice(0, idx),
    h("strong", { key: "b", style: { fontWeight: 700, color: "#111827" } }, t.slice(idx, idx + q.length)),
    t.slice(idx + q.length)
  ];
}

let leafletPromise = null;
function loadLeaflet() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.L && window.L.map && window.L.markerClusterGroup) return Promise.resolve(window.L);
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise((resolve, reject) => {
    const appendCss = (id, href) => new Promise((res) => {
      const existing = document.getElementById(id);
      if (existing) return res();
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = href;
      const done = () => res();
      link.onload = done;
      link.onerror = done;
      setTimeout(done, 1500);
      document.head.appendChild(link);
    });
    const cssReady = appendCss("jbc-leaflet-css", "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css");
    appendCss("jbc-mc-css", "https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css");
    appendCss("jbc-mc-def-css", "https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.Default.css");
    if (!document.getElementById("jbc-map-2026-css")) {
      const st = document.createElement("style");
      st.id = "jbc-map-2026-css";
      st.textContent = `
        .jbc-pin-wrap{position:relative;width:40px;height:40px;display:flex;align-items:center;justify-content:center;cursor:pointer;}
        .jbc-pin-2026{width:38px;height:38px;border-radius:13px;background:rgba(255,255,255,0.96);backdrop-filter:blur(8px);border:2px solid #fff;box-shadow:0 6px 16px rgba(15,23,42,0.26),0 1px 3px rgba(15,23,42,0.14);display:flex;align-items:center;justify-content:center;transition:transform .18s cubic-bezier(.22,1,.36,1),box-shadow .18s ease;}
        .jbc-pin-wrap:hover .jbc-pin-2026{transform:translateY(-3px) scale(1.12);box-shadow:0 12px 26px rgba(15,23,42,0.36);}
        .jbc-pin-label{position:absolute;top:42px;left:50%;transform:translateX(-50%);padding:2px 8px;border-radius:8px;background:rgba(15,23,42,0.92);color:#fff;font-size:10px;font-weight:700;white-space:nowrap;max-width:150px;overflow:hidden;text-overflow:ellipsis;pointer-events:none;opacity:0;transition:opacity .15s ease;box-shadow:0 4px 12px rgba(0,0,0,0.25);}
        .jbc-pin-wrap:hover .jbc-pin-label{opacity:1;}
        @keyframes jbcStatusPulse{0%{box-shadow:0 0 0 0 rgba(16,185,129,0.65);}70%{box-shadow:0 0 0 7px rgba(16,185,129,0);}100%{box-shadow:0 0 0 0 rgba(16,185,129,0);}}
        @keyframes jbcAmberPulse{0%{box-shadow:0 0 0 0 rgba(245,158,11,0.65);}70%{box-shadow:0 0 0 7px rgba(245,158,11,0);}100%{box-shadow:0 0 0 0 rgba(245,158,11,0);}}
        .jbc-status-dot{position:absolute;top:-2px;right:-2px;width:11px;height:11px;border-radius:9999px;border:2px solid #ffffff;box-shadow:0 1px 3px rgba(0,0,0,0.3);}
        .jbc-status-pulse-open{animation:jbcStatusPulse 2s infinite;}
        .jbc-status-pulse-amber{animation:jbcAmberPulse 1.6s infinite;}
        .jbc-cluster-2026{display:flex;align-items:center;justify-content:center;border-radius:9999px;background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);color:#fff;font-weight:800;font-size:13px;border:2.5px solid #fff;box-shadow:0 8px 22px rgba(15,23,42,0.4);transition:transform .18s cubic-bezier(.22,1,.36,1);}
        .jbc-cluster-2026:hover{transform:scale(1.1);}
        .jbc-loc-modal input:not([type="checkbox"]):not([type="radio"]),.jbc-loc-modal select,.jbc-loc-modal textarea,.jbc-loc-surface input:not([type="checkbox"]):not([type="radio"]),.jbc-loc-surface select,.jbc-loc-surface textarea{background-color:#ffffff !important;color:#0f172a !important;border:1px solid #cbd5e1 !important;color-scheme:light;}
        .jbc-loc-modal input::placeholder,.jbc-loc-modal textarea::placeholder,.jbc-loc-surface input::placeholder,.jbc-loc-surface textarea::placeholder{color:#94a3b8 !important;}
        .jbc-loc-search-input{background-color:#f8fafc !important;color:#0f172a !important;border:1px solid #e2e8f0 !important;color-scheme:light;}
      `;
      document.head.appendChild(st);
    }
    const loadCluster = () => {
      const finish = () => cssReady.then(() => resolve(window.L || null));
      if (window.L?.markerClusterGroup) return finish();
      const mc = document.createElement("script");
      mc.src = "https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js";
      mc.async = true;
      mc.onload = finish;
      mc.onerror = finish;
      document.head.appendChild(mc);
    };
    if (window.L && window.L.map) {
      loadCluster();
      return;
    }
    const sc = document.createElement("script");
    sc.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    sc.async = true;
    sc.onload = loadCluster;
    sc.onerror = () => reject(new Error("Leaflet failed to load"));
    document.head.appendChild(sc);
  }).catch(() => {
    leafletPromise = null;
    return null;
  });
  return leafletPromise;
}

// Smooth Gaussian Canvas Heatmap Overlay (replaces blobby circles)
function createSmoothHeatCanvasLayer(L, points = []) {
  const HeatLayer = L.Layer.extend({
    onAdd(map) {
      this._map = map;
      const canvas = document.createElement("canvas");
      canvas.style.position = "absolute";
      canvas.style.pointerEvents = "none";
      canvas.style.zIndex = "250";
      this._canvas = canvas;
      map.getPanes().overlayPane.appendChild(canvas);
      map.on("moveend zoomend resize", this._draw, this);
      this._draw();
    },
    onRemove(map) {
      map.off("moveend zoomend resize", this._draw, this);
      if (this._canvas && this._canvas.parentNode) {
        this._canvas.parentNode.removeChild(this._canvas);
      }
    },
    _draw() {
      const map = this._map;
      const canvas = this._canvas;
      if (!map || !canvas) return;
      const size = map.getSize();
      const topLeft = map.containerPointToLayerPoint([0, 0]);
      L.DomUtil.setPosition(canvas, topLeft);
      canvas.width = size.x;
      canvas.height = size.y;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, size.x, size.y);
      if (!points.length) return;

      // 1. Draw soft alpha blobs on grayscale
      const radius = 26;
      for (const [lat, lng, weight] of points) {
        const pt = map.latLngToContainerPoint([lat, lng]);
        if (pt.x < -radius || pt.y < -radius || pt.x > size.x + radius || pt.y > size.y + radius) continue;
        const w = Math.max(0.2, Math.min(1, Number(weight) || 0.4));
        const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radius);
        grad.addColorStop(0, `rgba(0,0,0,${0.32 * w})`);
        grad.addColorStop(0.5, `rgba(0,0,0,${0.14 * w})`);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Colorize alpha channel using smooth thermal gradient
      const img = ctx.getImageData(0, 0, size.x, size.y);
      const dta = img.data;
      for (let i = 0; i < dta.length; i += 4) {
        const a = dta[i + 3];
        if (a === 0) continue;
        const t = Math.min(1, a / 150);
        let r = 34, g = 197, b = 94;
        if (t < 0.35) {
          const f = t / 0.35;
          r = Math.round(34 + (234 - 34) * f);
          g = Math.round(197 + (179 - 197) * f);
          b = Math.round(94 * (1 - f));
        } else if (t < 0.7) {
          const f = (t - 0.35) / 0.35;
          r = Math.round(234 + (249 - 234) * f);
          g = Math.round(179 + (115 - 179) * f);
          b = Math.round(22 * f);
        } else {
          const f = (t - 0.7) / 0.3;
          r = Math.round(249 + (220 - 249) * f);
          g = Math.round(115 * (1 - f) + 38 * f);
          b = Math.round(22 + 16 * f);
        }
        dta[i] = r;
        dta[i + 1] = g;
        dta[i + 2] = b;
        dta[i + 3] = Math.min(195, Math.round(a * 1.45));
      }
      ctx.putImageData(img, 0, 0);
    }
  });
  return new HeatLayer();
}

const PARENT_ACCENT = {
  FREIGHT_SITE: "#2563eb",
  FUEL_PARKING: "#059669",
  REPAIR_SERVICE: "#e11d48",
  SPARES_NETWORK: "#4338ca"
};

function makeDivPin(L, locOrCat, label = "") {
  const locObj = typeof locOrCat === "object" && locOrCat ? locOrCat : { category: locOrCat };
  const meta = resolveLocMeta(locObj);
  const accent = PARENT_ACCENT[meta.parent_category] || "#2563eb";
  const safeName = String(label || locObj.name || meta.sub_category || "").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const st = computeOpenStatus(locObj.operating_hours, Boolean(locObj.is_24x7));
  const pulseCls = st.state === "open" ? "jbc-status-pulse-open" : st.state === "closing_soon" ? "jbc-status-pulse-amber" : "";
  const statusDot = `<span class="jbc-status-dot ${pulseCls}" style="background:${st.color};" title="${st.label}"></span>`;
  const html =
    `<div class="jbc-pin-wrap">` +
      `<div class="jbc-pin-2026" style="border-color:${accent}33;background:linear-gradient(145deg,#ffffff 0%,${accent}14 100%);">` +
        `<img src="${meta.icon}" alt="${meta.sub_category}" style="width:24px;height:24px;object-fit:contain;filter:drop-shadow(0 1px 2px rgba(15,23,42,0.18));" />` +
      `</div>` +
      statusDot +
      (safeName ? `<span class="jbc-pin-label">${safeName}</span>` : "") +
    `</div>`;
  return L.divIcon({
    className: "",
    html,
    iconSize: [40, 40],
    iconAnchor: [20, 20]
  });
}

function makeRouteStopPin(L, letter, color = "#1a73e8") {
  const html =
    `<div style="transform:translate(-50%,-50%);width:26px;height:26px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);color:#ffffff;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;cursor:grab;">${letter}</div>`;
  return L.divIcon({ className: "jbc-stop-pin", html, iconSize: [0, 0], iconAnchor: [0, 0] });
}

function makeViaPin(L) {
  const html =
    `<div style="transform:translate(-50%,-50%);width:15px;height:15px;border-radius:9999px;background:#ffffff;border:3.5px solid #1a73e8;box-shadow:0 2px 6px rgba(0,0,0,0.45);cursor:grab;"></div>`;
  return L.divIcon({ className: "jbc-via-pin", html, iconSize: [0, 0], iconAnchor: [0, 0] });
}

function makeDragHandleIcon(L) {
  const html =
    `<div style="transform:translate(-50%,-50%);width:14px;height:14px;border-radius:9999px;background:#ffffff;border:3px solid #1a73e8;box-shadow:0 2px 8px rgba(0,0,0,0.45);cursor:grab;pointer-events:auto;"></div>`;
  return L.divIcon({ className: "jbc-drag-handle", html, iconSize: [0, 0], iconAnchor: [0, 0] });
}

function findClosestPointOnPolyline(latlng, coords) {
  if (!Array.isArray(coords) || coords.length === 0) return null;
  let bestDist = Infinity;
  let bestIdx = 0;
  let bestPt = coords[0];
  const px = latlng.lat;
  const py = latlng.lng;
  for (let i = 0; i < coords.length - 1; i++) {
    const ax = coords[i][0], ay = coords[i][1];
    const bx = coords[i + 1][0], by = coords[i + 1][1];
    const dx = bx - ax, dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    let t = lenSq > 0 ? ((px - ax) * dx + (py - ay) * dy) / lenSq : 0;
    t = Math.max(0, Math.min(1, t));
    const cx = ax + t * dx, cy = ay + t * dy;
    const dist = (px - cx) * (px - cx) + (py - cy) * (py - cy);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
      bestPt = [cx, cy];
    }
  }
  return { index: bestIdx, point: bestPt, distSq: bestDist };
}

function findLegIndexForGeometryIndex(geomIdx, coords, validWps) {
  if (!Array.isArray(validWps) || validWps.length <= 2) return 0;
  // Find geometry index closest to each intermediate/endpoint waypoint in monotonic order
  const wpGeomIndices = [];
  let searchFrom = 0;
  for (let w = 0; w < validWps.length; w++) {
    const wp = validWps[w];
    let bestI = searchFrom;
    let bestD = Infinity;
    for (let i = searchFrom; i < coords.length; i++) {
      const d = (coords[i][0] - wp.lat) ** 2 + (coords[i][1] - wp.lng) ** 2;
      if (d < bestD) {
        bestD = d;
        bestI = i;
      }
    }
    wpGeomIndices.push(bestI);
    searchFrom = bestI;
  }
  for (let leg = 0; leg < wpGeomIndices.length - 1; leg++) {
    if (geomIdx >= wpGeomIndices[leg] && geomIdx <= wpGeomIndices[leg + 1]) {
      return leg;
    }
  }
  return Math.max(0, validWps.length - 2);
}

function LocationsDirectoryPage({ embedded = false, onUseInRoute = null }) {
  const mapContainerRef = d.useRef(null);
  const mapInstanceRef = d.useRef(null);
  const tileLayerRef = d.useRef(null);
  const markersRef = d.useRef([]);
  const heatmapLayersRef = d.useRef([]);
  const routeLayersRef = d.useRef([]);
  const zoneLayersRef = d.useRef([]);
  const tempMarkerRef = d.useRef(null);
  const debounceRef = d.useRef(null);
  const wpDebounceRef = d.useRef(null);
  const skipFitBoundsRef = d.useRef(false);
  const waypointsRef = d.useRef([]);

  const [isMobile, setIsMobile] = d.useState(() => typeof window !== "undefined" ? window.innerWidth < 768 : false);
  d.useEffect(() => {
    const onR = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onR);
    return () => window.removeEventListener("resize", onR);
  }, []);
  const locateMe = () => {
    if (!navigator.geolocation) { showNotice("GPS not supported on this device"); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude, lng = pos.coords.longitude;
        if (mapInstanceRef.current) mapInstanceRef.current.setView([lat, lng], 15, { animate: true });
        showNotice("Centered on your live GPS");
      },
      () => showNotice("Unable to read GPS location. Check browser permission."),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };
  const [mapReady, setMapReady] = d.useState(false);
  const [mapStyle, setMapStyle] = d.useState("google");
  const [isDarkDispatch, setIsDarkDispatch] = d.useState(() => {
    try { if (typeof window !== "undefined") window.localStorage.removeItem("jbc_locations_dark_dispatch"); } catch {}
    return false;
  });
  const toggleDarkDispatch = () => {
    setIsDarkDispatch((prev) => {
      const next = !prev;
      try { window.localStorage.setItem("jbc_locations_dark_dispatch", String(next)); } catch (_) {}
      return next;
    });
  };
  const [layersMenuOpen, setLayersMenuOpen] = d.useState(false);
  const [sidebarOpen, setSidebarOpen] = d.useState(() => typeof window !== "undefined" ? window.innerWidth >= 768 : true);

  const [locations, setLocations] = d.useState([]);
  const [categoryFilter, setCategoryFilter] = d.useState("FREIGHT_SITE");
  const [subCategoryFilter, setSubCategoryFilter] = d.useState("ALL");
  const [openNowOnly, setOpenNowOnly] = d.useState(false);
  const [liveTick, setLiveTick] = d.useState(0);
  const [floatingLoc, setFloatingLoc] = d.useState(null);
  const [loadContactMenuOpen, setLoadContactMenuOpen] = d.useState(false);
  const [selectedLoc, setSelectedLoc] = d.useState(null);
  const [vendorHistory, setVendorHistory] = d.useState(null);
  const [vendorLoading, setVendorLoading] = d.useState(false);
  const [editingNotes, setEditingNotes] = d.useState("");
  const [savingNotes, setSavingNotes] = d.useState(false);
  const [missingGpsOpen, setMissingGpsOpen] = d.useState(false);
  const [pendingContactForPin, setPendingContactForPin] = d.useState(null);
  const [tempPlace, setTempPlace] = d.useState(null);
  const [dropPinMode, setDropPinMode] = d.useState(false);

  const [heatmapEnabled, setHeatmapEnabled] = d.useState(false);
  const [heatmapDays, setHeatmapDays] = d.useState(90);
  const [heatmapData, setHeatmapData] = d.useState({ corridors: [], heatPoints: [], summary: null });
  const [driversList, setDriversList] = d.useState([]);
  const [sendDriverLoc, setSendDriverLoc] = d.useState(null);
  const [selectedDriverId, setSelectedDriverId] = d.useState("");

  // Search Box State
  const [searchQuery, setSearchQuery] = d.useState("");
  const [searchResults, setSearchResults] = d.useState({ saved: [], places: [] });
  const [searchOpen, setSearchOpen] = d.useState(false);
  const [searchLoading, setSearchLoading] = d.useState(false);

  // Multi-Stop Directions Planner State (Origin + Intermediate Stops + Destination)
  const [directionsMode, setDirectionsMode] = d.useState(false);
  const [waypoints, setWaypoints] = d.useState([
    { id: "orig", label: "Origin", text: "", lat: null, lng: null },
    { id: "dest", label: "Destination", text: "", lat: null, lng: null }
  ]);
  const [activeWpIdx, setActiveWpIdx] = d.useState(null);
  const [wpSuggestions, setWpSuggestions] = d.useState([]);
  const [routeResult, setRouteResult] = d.useState(null);
  const [routeLoading, setRouteLoading] = d.useState(false);
  waypointsRef.current = waypoints;
  const VEHICLE_OPTIONS = ["32ft SXL", "24ft SXL", "20ft SXL", "14ft"];
  const [routeVehicleType, setRouteVehicleType] = d.useState("32ft SXL");
  const [noEntryZones, setNoEntryZones] = d.useState([]);
  const [manageZonesOpen, setManageZonesOpen] = d.useState(false);
  const [zoneDrawMode, setZoneDrawMode] = d.useState("NONE");
  const [zoneDraftVerts, setZoneDraftVerts] = d.useState([]);
  const [zoneDraftPin, setZoneDraftPin] = d.useState(null);
  const [editingZoneId, setEditingZoneId] = d.useState(null);
  const [zoneSaving, setZoneSaving] = d.useState(false);
  const [zoneForm, setZoneForm] = d.useState({
    name: "",
    zone_type: "POLYGON",
    radius_meters: 350,
    restricted_vehicles: ["32ft SXL", "24ft SXL"],
    restriction_timing: "24/7 Permanent",
    reason: "Heavy Vehicle Ban",
    bypass_lat: "",
    bypass_lng: "",
    bypass_label: ""
  });

  const [formOpen, setFormOpen] = d.useState(false);
  const [editingLocId, setEditingLocId] = d.useState(null);
  const [saving, setSaving] = d.useState(false);
  const [toastMsg, setToastMsg] = d.useState("");
  const [formState, setFormState] = d.useState({
    name: "",
    category: "WAREHOUSE",
    parent_category: "FREIGHT_SITE",
    sub_category: "Warehouse",
    truck_access_32ft: "Full Bay",
    is_24x7: false,
    specialty_tags: "",
    google_place_id: "",
    lat: 17.385,
    lng: 78.4867,
    address: "",
    city: "",
    state: "",
    pincode: "",
    contact_name: "",
    contact_phone: "",
    supervisor_name: "",
    supervisor_phone: "",
    avg_halting_mins: 60,
    internal_rating: 4.5,
    gate_notes: "",
    linked_client_id: "",
    linked_client_name: "",
    linked_clients: [],
    linked_contact_id: "",
    operating_hours: DEFAULT_HOURS
  });
  const [dirContacts, setDirContacts] = d.useState([]);
  const [dirClients, setDirClients] = d.useState([]);
  d.useEffect(() => {
    let tok = "";
    try {
      tok = JSON.parse(localStorage.getItem("pocketbase_auth") || "{}")?.token || "";
    } catch (_) {}
    const hdrs = tok ? { Authorization: "Bearer " + tok } : {};
    fetch("/hcgi/platform/api/collections/contacts/records?perPage=200", { headers: hdrs })
      .then((r) => r.json())
      .then((j) => {
        if (j && Array.isArray(j.items)) setDirContacts(j.items);
      })
      .catch(() => {});
    fetch("/hcgi/platform/api/collections/clients/records?perPage=200", { headers: hdrs })
      .then((r) => r.json())
      .then((j) => {
        if (j && Array.isArray(j.items)) setDirClients(j.items);
      })
      .catch(() => {});
  }, []);

  const showNotice = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3500);
  };

  const fetchLocations = async () => {
    try {
      const res = await fetch("/api/locations");
      const json = await res.json();
      if (res.ok && json.success) {
        setLocations(Array.isArray(json.data) ? json.data : []);
      }
    } catch (_) {}
  };

  const fetchHeatmap = async (days = heatmapDays) => {
    try {
      const res = await fetch(`/api/locations/heatmap?days=${encodeURIComponent(days)}`);
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setHeatmapData(json.data);
      }
    } catch (_) {}
  };

  const fetchNoEntryZones = async () => {
    try {
      const res = await fetch("/api/locations/no-entry-zones");
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data)) {
        setNoEntryZones(json.data);
      }
    } catch (_) {}
  };

  d.useEffect(() => {
    fetchLocations();
    fetchHeatmap(heatmapDays);
    fetchNoEntryZones();
    fetch("/api/collections/employees/records?perPage=300", { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((j) => {
        const items = Array.isArray(j?.items) ? j.items : [];
        const bad = new Set(["terminated", "abscond", "left", "archived", "inactive"]);
        const active = items.filter((emp) => {
          if (!emp || emp.deleted_at) return false;
          const st = String(emp.active_status || emp.status || "active").trim().toLowerCase();
          if (bad.has(st) || emp.is_active === false || emp.active === false) return false;
          const et = String(emp.employee_type || "").trim().toLowerCase();
          return (!et || et === "driver" || et === "drivers") && (emp.phone || emp.mobile || emp.contact || emp.whatsapp || emp.phone_number);
        }).sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
        setDriversList(active);
      })
      .catch(() => {});
    const timer = setInterval(() => setLiveTick((t) => t + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  d.useEffect(() => {
    fetchHeatmap(heatmapDays);
  }, [heatmapDays]);

  d.useEffect(() => {
    if (embedded) return;
    const prevBodyOverflow = document.body.style.overflow;
    const mainEl = mapContainerRef.current?.closest("main");
    const prevMainOverflow = mainEl ? mainEl.style.overflowY : "";
    document.body.style.overflow = "hidden";
    if (mainEl) mainEl.style.overflowY = "hidden";
    const onResize = () => {
      try { mapInstanceRef.current?.invalidateSize(); } catch (_) {}
    };
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      if (mainEl) mainEl.style.overflowY = prevMainOverflow;
      window.removeEventListener("resize", onResize);
    };
  }, [embedded]);

  d.useEffect(() => {
    let cancelled = false;
    loadLeaflet().then((L) => {
      if (cancelled || !L || !mapContainerRef.current || mapInstanceRef.current) return;
      const map = L.map(mapContainerRef.current, {
        center: [17.385, 78.4867],
        zoom: 11,
        zoomControl: false
      });
      const initTheme = isDarkDispatch ? LEAFLET_DISPATCH_THEMES.dark : LEAFLET_DISPATCH_THEMES.light;
      if (mapContainerRef.current) mapContainerRef.current.style.backgroundColor = initTheme.bg;

      map.on("contextmenu", (ev) => {
        if (!ev?.latlng) return;
        handlePinDrop(ev.latlng.lat, ev.latlng.lng);
      });

      mapInstanceRef.current = map;
      setMapReady(true);
      setTimeout(() => { try { map.invalidateSize(); } catch (_) {} }, 150);
    });
    return () => { cancelled = true; };
  }, []);

  d.useEffect(() => {
    const map = mapInstanceRef.current;
    const L = window.L;
    if (!map || !L || !mapReady) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    const theme = LEAFLET_DISPATCH_THEMES.light;
    const urls = {
      google: "https://mt{s}.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}",
      street: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      satellite: "https://mt{s}.google.com/vt/lyrs=y&hl=en&x={x}&y={y}&z={z}"
    };
    const primaryUrl = urls[mapStyle] || urls.google;
    if (mapContainerRef.current) {
      mapContainerRef.current.style.backgroundColor = mapStyle === "satellite" ? "#0f172a" : "#e5e3df";
    }
    if (map.getPane("tilePane")) {
      map.getPane("tilePane").style.filter = "";
    }
    const tileOpts = {
      maxNativeZoom: 20,
      maxZoom: 20,
      attribution: mapStyle === "street" ? "OpenStreetMap" : "Google Maps"
    };
    if (primaryUrl.includes("{s}")) tileOpts.subdomains = ["0", "1", "2", "3"];
    const nextLayer = L.tileLayer(primaryUrl, tileOpts).addTo(map);
    const fallbackChain = [
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      ...(LEAFLET_TILE_FALLBACKS || [])
    ].filter((u) => u && u !== primaryUrl && !u.includes("{s}"));
    let fallbackIdx = 0;
    let errCount = 0;
    let activeFallbackLayer = nextLayer;
    const onTileErr = () => {
      errCount += 1;
      if (errCount >= 2 && fallbackIdx < fallbackChain.length) {
        errCount = 0;
        const nextUrl = fallbackChain[fallbackIdx++];
        try { if (activeFallbackLayer) map.removeLayer(activeFallbackLayer); } catch {}
        activeFallbackLayer = L.tileLayer(nextUrl, {
          maxNativeZoom: 19,
          maxZoom: 20,
          attribution: "Map Tiles"
        }).addTo(map);
        activeFallbackLayer.on("tileerror", onTileErr);
        tileLayerRef.current = activeFallbackLayer;
      }
    };
    nextLayer.on("tileerror", onTileErr);
    tileLayerRef.current = nextLayer;
    setTimeout(() => { try { map.invalidateSize(); } catch {} }, 200);
    setTimeout(() => { try { map.invalidateSize(); } catch {} }, 750);
    if (typeof map.setOptions === "function") {
      map.setOptions({ styles: [] });
    }
  }, [mapStyle, isDarkDispatch, mapReady]);

  d.useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !dropPinMode) return;
    const onClick = (ev) => {
      if (!ev?.latlng) return;
      setDropPinMode(false);
      handlePinDrop(ev.latlng.lat, ev.latlng.lng);
    };
    map.on("click", onClick);
    return () => { map.off("click", onClick); };
  }, [dropPinMode]);

  d.useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || zoneDrawMode === "NONE") return;
    const onClick = (ev) => {
      if (!ev?.latlng) return;
      const lat = Number(ev.latlng.lat.toFixed(6));
      const lng = Number(ev.latlng.lng.toFixed(6));
      if (zoneDrawMode === "POLYGON") {
        setZoneDraftVerts((prev) => [...prev, { lat, lng }]);
      } else if (zoneDrawMode === "PIN") {
        setZoneDraftPin({ lat, lng });
        setZoneDrawMode("NONE");
      } else if (zoneDrawMode === "BYPASS") {
        setZoneForm((prev) => ({
          ...prev,
          bypass_lat: String(lat),
          bypass_lng: String(lng),
          bypass_label: prev.bypass_label || "ORR / Truck Bypass"
        }));
        setZoneDrawMode("NONE");
      }
    };
    map.on("click", onClick);
    return () => { map.off("click", onClick); };
  }, [zoneDrawMode]);

  const reverseGeocodeAndOpenForm = async (lat, lng, preset = {}) => {
    let addr = preset.address || "";
    let city = preset.city || "";
    let state = preset.state || "";
    let pincode = preset.pincode || "";
    let placeId = preset.google_place_id || "";
    if (!addr) {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`);
        if (res.ok) {
          const j = await res.json();
          addr = j.display_name || "";
          city = j.address?.city || j.address?.town || j.address?.village || j.address?.county || "";
          state = j.address?.state || "";
          pincode = j.address?.postcode || "";
        }
      } catch (_) {}
    }
    const pc = pendingContactForPin;
    setEditingLocId(null);
    const pcMeta = pc ? resolveLocMeta({ sub_category: pc.sub_category, parent_category: pc.parent_category, category: pc.primary_category }) : null;
    setFormState({
      name: preset.name || pc?.company_name || pc?.organisation_name || pc?.contact_person || "",
      category: preset.category || pcMeta?.legacy || "WAREHOUSE",
      parent_category: preset.parent_category || pc?.parent_category || pcMeta?.parent_category || "FREIGHT_SITE",
      sub_category: preset.sub_category || pc?.sub_category || pcMeta?.sub_category || "Warehouse",
      truck_access_32ft: pc?.truck_access_32ft || "Full Bay",
      is_24x7: Boolean(pc?.is_24x7),
      specialty_tags: Array.isArray(pc?.specialty_tags) ? pc.specialty_tags.join(", ") : (pc?.specialty_tags || ""),
      google_place_id: placeId,
      lat: Math.round(lat * 1e6) / 1e6,
      lng: Math.round(lng * 1e6) / 1e6,
      address: addr || pc?.physical_address || "",
      city: city || pc?.city || "",
      state,
      pincode,
      contact_name: pc?.contact_person || "",
      contact_phone: pc ? (pc.phone_number || "").split(/[,;\/\n]+/)[0]?.trim() || "" : "",
      supervisor_name: "",
      supervisor_phone: "",
      avg_halting_mins: 60,
      internal_rating: 4.5,
      gate_notes: pc?.notes || "",
      linked_client_id: "",
      linked_contact_id: pc?.id || "",
      operating_hours: DEFAULT_HOURS
    });
    if (pc) setPendingContactForPin(null);
    setFormOpen(true);
  };

  const handlePinDrop = async (lat, lng) => {
    const map = mapInstanceRef.current;
    const L = window.L;
    if (map && L) {
      if (tempMarkerRef.current) map.removeLayer(tempMarkerRef.current);
      const pin = L.marker([lat, lng], {
        draggable: true,
        icon: makeDivPin(L, "WAREHOUSE", "New Pin")
      }).addTo(map);
      pin.on("dragend", () => {
        const pos = pin.getLatLng();
        setFormState((prev) => ({
          ...prev,
          lat: Math.round(pos.lat * 1e6) / 1e6,
          lng: Math.round(pos.lng * 1e6) / 1e6
        }));
      });
      tempMarkerRef.current = pin;
      map.setView([lat, lng], Math.max(map.getZoom(), 13));
    }
    await reverseGeocodeAndOpenForm(lat, lng);
  };

  const visibleLocations = d.useMemo(() => {
    return locations.filter((l) => {
      const m = resolveLocMeta(l);
      if (categoryFilter !== "ALL" && m.parent_category !== categoryFilter) return false;
      if (subCategoryFilter !== "ALL" && m.sub_category !== subCategoryFilter) return false;
      if (openNowOnly && !computeOpenStatus(l.operating_hours, Boolean(l.is_24x7)).isOpen) return false;
      return true;
    });
  }, [locations, categoryFilter, subCategoryFilter, openNowOnly, liveTick]);

  const missingGpsContacts = d.useMemo(() => {
    const linkedIds = new Set(locations.map((l) => l.linked_contact_id).filter(Boolean));
    return dirContacts.filter((ct) => {
      if (linkedIds.has(ct.id)) return false;
      const hasCoords = Number.isFinite(Number(ct.lat)) && Number.isFinite(Number(ct.lng)) && Number(ct.lat) !== 0;
      const hasMapUrl = /@[-0-9.]+,[-0-9.]+|query=[-0-9.]+,[-0-9.]+|q=[-0-9.]+,[-0-9.]+/.test(String(ct.google_map_link || ct.location_url || ""));
      return !hasCoords && !hasMapUrl && Boolean(ct.primary_category || ct.sub_category || ct.parent_category || ct.main_group);
    });
  }, [dirContacts, locations]);

  d.useEffect(() => {
    if (!selectedLoc) {
      setVendorHistory(null);
      setEditingNotes("");
      return;
    }
    setEditingNotes(selectedLoc.gate_notes || "");
    const m = resolveLocMeta(selectedLoc);
    if (m.parent_category === "REPAIR_SERVICE" || m.parent_category === "SPARES_NETWORK") {
      setVendorLoading(true);
      fetch(`/api/locations/${encodeURIComponent(selectedLoc.id)}/vendor-history`)
        .then((r) => r.json())
        .then((j) => { if (j?.success) setVendorHistory(j.data); else setVendorHistory(null); })
        .catch(() => setVendorHistory(null))
        .finally(() => setVendorLoading(false));
    } else {
      setVendorHistory(null);
    }
  }, [selectedLoc?.id]);

  const fitAllPins = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const pts = visibleLocations
      .map((l) => [Number(l.lat), Number(l.lng)])
      .filter(([la, ln]) => Number.isFinite(la) && Number.isFinite(ln));
    if (pts.length > 0) {
      map.fitBounds(pts, { padding: [80, 80], maxZoom: 12 });
    } else {
      map.setView([17.385, 78.4867], 10);
    }
  };

  // Render saved pins with clustering + single-click floating card + double-click drawer
  d.useEffect(() => {
    const map = mapInstanceRef.current;
    const L = window.L;
    if (!map || !L || !mapReady) return;

    markersRef.current.forEach((lyr) => { try { map.removeLayer(lyr); } catch (_) {} });
    markersRef.current = [];

    const cluster = typeof L.markerClusterGroup === "function"
      ? L.markerClusterGroup({
          maxClusterRadius: 48,
          spiderfyOnMaxZoom: true,
          showCoverageOnHover: false,
          iconCreateFunction: (cl) => {
            const cnt = cl.getChildCount();
            const sz = cnt >= 25 ? 44 : cnt >= 10 ? 38 : 34;
            const ring = cnt >= 25 ? "#2563eb" : cnt >= 10 ? "#0ea5e9" : "#38bdf8";
            return L.divIcon({
              className: "",
              html: `<div class="jbc-cluster-2026" style="width:${sz}px;height:${sz}px;box-shadow:0 0 0 3px ${ring}55,0 8px 20px rgba(15,23,42,0.4);">${cnt}</div>`,
              iconSize: [sz, sz],
              iconAnchor: [sz / 2, sz / 2]
            });
          }
        })
      : L.layerGroup();

    const bounds = [];
    visibleLocations.forEach((loc) => {
      const lat = Number(loc.lat);
      const lng = Number(loc.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      bounds.push([lat, lng]);
      const m = L.marker([lat, lng], { icon: makeDivPin(L, loc, loc.name) });
      m.on("click", () => {
        setTempPlace(null);
        setSelectedLoc(null);
        setLoadContactMenuOpen(false);
        setFloatingLoc(loc);
        try { map.panTo([lat, lng], { animate: true }); } catch (_) {}
      });
      m.on("dblclick", () => {
        setTempPlace(null);
        setFloatingLoc(null);
        setSelectedLoc(loc);
        map.setView([lat, lng], Math.max(map.getZoom(), 14));
      });
      cluster.addLayer(m);
    });
    cluster.addTo(map);
    markersRef.current.push(cluster);
  }, [visibleLocations, liveTick, mapReady]);

  d.useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady) return;
    const onBgClick = () => {
      if (!dropPinMode && zoneDrawMode === "NONE") {
        setFloatingLoc(null);
        setLoadContactMenuOpen(false);
      }
    };
    map.on("click", onBgClick);
    return () => { map.off("click", onBgClick); };
  }, [dropPinMode, zoneDrawMode, mapReady]);

  // Smooth Canvas Heatmap + Sleek Highway Lines
  d.useEffect(() => {
    const map = mapInstanceRef.current;
    const L = window.L;
    if (!map || !L || !mapReady) return;

    heatmapLayersRef.current.forEach((lyr) => map.removeLayer(lyr));
    heatmapLayersRef.current = [];

    if (!heatmapEnabled) return;

    const corridors = heatmapData?.corridors || [];
    const heatPoints = heatmapData?.heatPoints || [];
    const maxTrips = corridors[0]?.tripCount || 1;
    const heatBounds = [];

    // 1. Smooth Gaussian Canvas Heat Layer
    const heatCanvas = createSmoothHeatCanvasLayer(L, heatPoints);
    heatCanvas.addTo(map);
    heatmapLayersRef.current.push(heatCanvas);

    // 2. Sleek highway-snapped corridor lines with hover tooltips
    corridors.forEach((c) => {
      if (!Array.isArray(c.path) || c.path.length < 2) return;
      c.path.forEach((pt) => heatBounds.push(pt));
      const ratio = Math.max(0.25, c.tripCount / maxTrips);
      const color = ratio >= 0.75 ? "#dc2626" : ratio >= 0.5 ? "#ea580c" : ratio >= 0.3 ? "#d97706" : "#16a34a";

      const line = L.polyline(c.path, {
        color,
        weight: 2.5 + ratio * 2.5,
        opacity: 0.85,
        lineCap: "round",
        lineJoin: "round"
      }).addTo(map);

      line.bindTooltip(
        `<div style="font-family:sans-serif;font-size:12px;"><strong>${String(c.corridorName).replace(/</g, "&lt;")}</strong><br/>${c.tripCount} trips · ${Math.round(c.totalKm).toLocaleString()} km${c.trucks?.length ? `<br/>Trucks: ${c.trucks.slice(0, 4).join(", ")}` : ""}</div>`,
        { sticky: true }
      );
      heatmapLayersRef.current.push(line);
    });

    if (heatBounds.length > 0) {
      map.fitBounds(heatBounds, { padding: [80, 80], maxZoom: 10 });
    }
  }, [heatmapEnabled, heatmapData, mapReady]);

  // Multi-Stop Directions Route Rendering
  d.useEffect(() => {
    const map = mapInstanceRef.current;
    const L = window.L;
    if (!map || !L || !mapReady) return;

    routeLayersRef.current.forEach((lyr) => map.removeLayer(lyr));
    routeLayersRef.current = [];

    if (!routeResult?.geometry?.length) return;

    // Render blocked candidate routes as dashed red lines
    if (Array.isArray(routeResult.blockedRoutes)) {
      routeResult.blockedRoutes.forEach((br) => {
        if (!Array.isArray(br?.geometry) || br.geometry.length < 2) return;
        const blockedLine = L.polyline(br.geometry, {
          color: "#ef4444",
          weight: 4,
          opacity: 0.85,
          dashArray: "8, 8",
          lineCap: "round"
        }).addTo(map);
        const zoneNames = (br.hitZones || []).map((z) => z.name).join(", ");
        blockedLine.bindTooltip(`🚫 Blocked route (${br.distanceKm} km)${zoneNames ? " — Hits: " + zoneNames : ""}`, { sticky: true });
        routeLayersRef.current.push(blockedLine);
      });
    }

    const activeColor = routeResult.allRoutesBlocked ? "#dc2626" : "#4285f4";
    const casingColor = routeResult.allRoutesBlocked ? "#7f1d1d" : "#174ea6";
    const casing = L.polyline(routeResult.geometry, { color: casingColor, weight: 8, opacity: 0.85, lineCap: "round", lineJoin: "round" }).addTo(map);
    const inner = L.polyline(routeResult.geometry, { color: activeColor, weight: 5, opacity: 1, lineCap: "round", lineJoin: "round" }).addTo(map);
    // Invisible wider hit-target polyline so hovering/grabbing the route is effortless
    const hitLine = L.polyline(routeResult.geometry, { color: "#000000", weight: 20, opacity: 0.01, interactive: true }).addTo(map);
    routeLayersRef.current.push(casing, inner, hitLine);

    const validWps = waypoints.filter((w) => Number.isFinite(w.lat) && Number.isFinite(w.lng));
    let stopLetterIdx = 0;
    validWps.forEach((w) => {
      const isVia = Boolean(w.isCustomVia);
      const isFirst = w.id === validWps[0]?.id;
      const isLast = w.id === validWps[validWps.length - 1]?.id;
      const letter = isVia ? "•" : String.fromCharCode(65 + stopLetterIdx++);
      const col = isFirst ? "#0f9d58" : isLast ? "#d93025" : "#1a73e8";
      const mk = L.marker([w.lat, w.lng], {
        icon: isVia ? makeViaPin(L) : makeRouteStopPin(L, letter, col),
        draggable: true,
        zIndexOffset: isVia ? 600 : 700
      }).addTo(map);
      mk.bindTooltip(
        isVia ? "Via Point · Drag to adjust · Click or right-click to remove" : `${letter}: ${w.text || w.label} (Drag to move)`,
        { direction: "top" }
      );
      mk.on("dragstart", () => {
        skipFitBoundsRef.current = true;
      });
      mk.on("dragend", (ev) => {
        const pos = ev.target.getLatLng();
        const cur = waypointsRef.current || [];
        const nextWps = cur.map((item) =>
          item.id === w.id
            ? {
                ...item,
                lat: pos.lat,
                lng: pos.lng,
                text: item.isCustomVia ? `Via (${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)})` : item.text
              }
            : item
        );
        skipFitBoundsRef.current = true;
        setWaypoints(nextWps);
        calculateRoute(nextWps);
      });
      if (isVia) {
        const removeVia = (ev) => {
          if (ev?.originalEvent) ev.originalEvent.preventDefault();
          const cur = waypointsRef.current || [];
          const nextWps = cur.filter((item) => item.id !== w.id);
          skipFitBoundsRef.current = true;
          setWaypoints(nextWps);
          calculateRoute(nextWps);
        };
        mk.on("click", removeVia);
        mk.on("contextmenu", removeVia);
      }
      routeLayersRef.current.push(mk);
    });

    // Google Maps-style Hover & Drag-to-Reroute on the active polyline
    let dragState = null;
    const hoverHandle = L.marker([0, 0], {
      icon: makeDragHandleIcon(L),
      interactive: true,
      zIndexOffset: 900
    });
    let hoverVisible = false;

    const showHoverAt = (latlng) => {
      hoverHandle.setLatLng(latlng);
      if (!hoverVisible) {
        hoverHandle.addTo(map);
        hoverHandle.bindTooltip("Drag to change route", { direction: "top", offset: [0, -10] });
        routeLayersRef.current.push(hoverHandle);
        hoverVisible = true;
      }
    };
    const hideHover = () => {
      if (dragState) return;
      if (hoverVisible) {
        map.removeLayer(hoverHandle);
        hoverVisible = false;
      }
    };

    const startRouteDrag = (startLatLng) => {
      const closest = findClosestPointOnPolyline(startLatLng, routeResult.geometry);
      if (!closest) return;
      const curWps = (waypointsRef.current || []).filter((w) => Number.isFinite(w.lat) && Number.isFinite(w.lng));
      const legIdx = findLegIndexForGeometryIndex(closest.index, routeResult.geometry, curWps);
      const fromWp = curWps[legIdx];
      const toWp = curWps[legIdx + 1];
      if (!fromWp || !toWp) return;

      map.dragging.disable();
      const previewLine = L.polyline(
        [[fromWp.lat, fromWp.lng], closest.point, [toWp.lat, toWp.lng]],
        { color: "#1a73e8", weight: 4, dashArray: "6, 8", opacity: 0.9 }
      ).addTo(map);
      routeLayersRef.current.push(previewLine);

      dragState = { legIdx, fromWp, toWp, previewLine, lastLatLng: L.latLng(closest.point[0], closest.point[1]) };
      showHoverAt(dragState.lastLatLng);
    };

    const onMapMouseMove = (ev) => {
      if (dragState) {
        dragState.lastLatLng = ev.latlng;
        hoverHandle.setLatLng(ev.latlng);
        dragState.previewLine.setLatLngs([
          [dragState.fromWp.lat, dragState.fromWp.lng],
          [ev.latlng.lat, ev.latlng.lng],
          [dragState.toWp.lat, dragState.toWp.lng]
        ]);
        return;
      }
      const closest = findClosestPointOnPolyline(ev.latlng, routeResult.geometry);
      if (!closest) return;
      const p1 = map.latLngToContainerPoint(ev.latlng);
      const p2 = map.latLngToContainerPoint(L.latLng(closest.point[0], closest.point[1]));
      if (p1.distanceTo(p2) <= 16) {
        showHoverAt(L.latLng(closest.point[0], closest.point[1]));
      } else {
        hideHover();
      }
    };

    const finishRouteDrag = () => {
      if (!dragState) return;
      const { legIdx, previewLine, lastLatLng } = dragState;
      dragState = null;
      map.dragging.enable();
      map.removeLayer(previewLine);
      hideHover();

      const cur = waypointsRef.current || [];
      const validIds = cur.filter((w) => Number.isFinite(w.lat) && Number.isFinite(w.lng)).map((w) => w.id);
      const anchorId = validIds[legIdx];
      const insertAt = anchorId ? cur.findIndex((w) => w.id === anchorId) + 1 : 1;
      const newVia = {
        id: `via_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        label: "Via",
        text: `Via (${lastLatLng.lat.toFixed(4)}, ${lastLatLng.lng.toFixed(4)})`,
        lat: lastLatLng.lat,
        lng: lastLatLng.lng,
        isCustomVia: true
      };
      const nextWps = [...cur.slice(0, insertAt), newVia, ...cur.slice(insertAt)];
      skipFitBoundsRef.current = true;
      setWaypoints(nextWps);
      calculateRoute(nextWps);
    };

    hitLine.on("mousedown", (ev) => {
      if (ev.originalEvent) L.DomEvent.stopPropagation(ev.originalEvent);
      startRouteDrag(ev.latlng);
    });
    hoverHandle.on("mousedown", (ev) => {
      if (ev.originalEvent) L.DomEvent.stopPropagation(ev.originalEvent);
      startRouteDrag(ev.latlng || hoverHandle.getLatLng());
    });
    map.on("mousemove", onMapMouseMove);
    map.on("mouseup", finishRouteDrag);
    window.addEventListener("mouseup", finishRouteDrag);

    if (skipFitBoundsRef.current) {
      skipFitBoundsRef.current = false;
    } else {
      map.fitBounds(routeResult.geometry, { padding: [80, 80] });
    }

    return () => {
      map.off("mousemove", onMapMouseMove);
      map.off("mouseup", finishRouteDrag);
      window.removeEventListener("mouseup", finishRouteDrag);
      if (dragState) {
        map.dragging.enable();
      }
    };
  }, [routeResult, mapReady]);

  // Render No-Entry Zones ONLY when Route Search is active (matching vehicle) or Manage Zones is open
  d.useEffect(() => {
    const map = mapInstanceRef.current;
    const L = window.L;
    if (!map || !L || !mapReady) return;

    zoneLayersRef.current.forEach((lyr) => { try { map.removeLayer(lyr); } catch (_) {} });
    zoneLayersRef.current = [];

    const routeActive = Boolean(directionsMode && routeResult);
    if (!manageZonesOpen && !routeActive) return;

    const zonesToShow = manageZonesOpen
      ? noEntryZones
      : noEntryZones.filter((z) => z.is_active !== false && Array.isArray(z.restricted_vehicles) && z.restricted_vehicles.includes(routeVehicleType));

    zonesToShow.forEach((z) => {
      const tip = `🚫 <b>${z.name}</b><br/>${z.reason || "No-Entry"} · ${z.restriction_timing || "24/7"}<br/>Vehicles: ${(z.restricted_vehicles || []).join(", ")}`;
      if (z.zone_type === "POLYGON" && Array.isArray(z.coordinates) && z.coordinates.length >= 3) {
        const poly = L.polygon(
          z.coordinates.map((c) => [Number(c.lat), Number(c.lng)]),
          { color: "#dc2626", weight: 2, fillColor: "#ef4444", fillOpacity: 0.24 }
        ).addTo(map);
        poly.bindTooltip(tip, { sticky: true });
        zoneLayersRef.current.push(poly);
      } else if (z.zone_type === "PIN" && z.coordinates) {
        const lat = Number(z.coordinates.lat);
        const lng = Number(z.coordinates.lng);
        const rad = Number(z.coordinates.radius_meters || 350);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          const circ = L.circle([lat, lng], { radius: rad, color: "#dc2626", weight: 2, fillColor: "#ef4444", fillOpacity: 0.2 }).addTo(map);
          circ.bindTooltip(tip, { sticky: true });
          const pinIcon = L.divIcon({
            className: "",
            html: `<div style="width:24px;height:24px;border-radius:9999px;background:#dc2626;color:#fff;font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4)">🚫</div>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          });
          const mk = L.marker([lat, lng], { icon: pinIcon }).addTo(map);
          mk.bindTooltip(tip, { direction: "top" });
          zoneLayersRef.current.push(circ, mk);
        }
      }
      if (z.bypass_waypoint && Number.isFinite(Number(z.bypass_waypoint.lat)) && Number.isFinite(Number(z.bypass_waypoint.lng))) {
        const bpIcon = L.divIcon({
          className: "",
          html: `<div style="padding:2px 6px;border-radius:9999px;background:#0f766e;color:#fff;font-size:10px;font-weight:800;border:1.5px solid #fff;white-space:nowrap;box-shadow:0 2px 5px rgba(0,0,0,0.35)">↪ Bypass</div>`,
          iconSize: [60, 20],
          iconAnchor: [30, 10]
        });
        const bpMk = L.marker([Number(z.bypass_waypoint.lat), Number(z.bypass_waypoint.lng)], { icon: bpIcon }).addTo(map);
        bpMk.bindTooltip(`Bypass for ${z.name}: ${z.bypass_waypoint.label || ""}`, { direction: "top" });
        zoneLayersRef.current.push(bpMk);
      }
    });

    // Draft previews in Manage mode
    if (manageZonesOpen) {
      if (zoneDraftVerts.length > 0) {
        const pts = zoneDraftVerts.map((v) => [v.lat, v.lng]);
        const draftLyr = zoneDraftVerts.length >= 3
          ? L.polygon(pts, { color: "#f97316", weight: 2, dashArray: "5, 5", fillColor: "#fb923c", fillOpacity: 0.25 }).addTo(map)
          : L.polyline(pts, { color: "#f97316", weight: 2.5, dashArray: "5, 5" }).addTo(map);
        zoneLayersRef.current.push(draftLyr);
        zoneDraftVerts.forEach((v, i) => {
          const dot = L.circleMarker([v.lat, v.lng], { radius: 5, color: "#fff", weight: 1.5, fillColor: i === 0 ? "#16a34a" : "#ea580c", fillOpacity: 1 }).addTo(map);
          zoneLayersRef.current.push(dot);
        });
      }
      if (zoneDraftPin && Number.isFinite(zoneDraftPin.lat) && Number.isFinite(zoneDraftPin.lng)) {
        const circ = L.circle([zoneDraftPin.lat, zoneDraftPin.lng], {
          radius: Number(zoneForm.radius_meters || 350),
          color: "#f97316",
          weight: 2,
          dashArray: "5, 5",
          fillColor: "#fb923c",
          fillOpacity: 0.24
        }).addTo(map);
        zoneLayersRef.current.push(circ);
      }
      const bLat = Number(zoneForm.bypass_lat);
      const bLng = Number(zoneForm.bypass_lng);
      if (zoneForm.bypass_lat !== "" && Number.isFinite(bLat) && Number.isFinite(bLng)) {
        const bm = L.circleMarker([bLat, bLng], { radius: 7, color: "#fff", weight: 2, fillColor: "#0d9488", fillOpacity: 1 }).addTo(map);
        bm.bindTooltip("Draft Bypass Waypoint", { direction: "top" });
        zoneLayersRef.current.push(bm);
      }
    }
  }, [noEntryZones, manageZonesOpen, directionsMode, routeResult, routeVehicleType, zoneDraftVerts, zoneDraftPin, zoneForm.radius_meters, zoneForm.bypass_lat, zoneForm.bypass_lng, mapReady]);

  // Calculate route whenever >= 2 valid waypoints exist in directionsMode
  const calculateRoute = async (nextWps, vehicleOverride = null) => {
    const valid = nextWps.filter((w) => Number.isFinite(w.lat) && Number.isFinite(w.lng));
    if (valid.length < 2) {
      setRouteResult(null);
      return;
    }
    const vType = vehicleOverride || routeVehicleType;
    setRouteLoading(true);
    try {
      const res = await fetch("/api/locations/directions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          waypoints: valid.map((w) => ({ name: w.text, lat: w.lat, lng: w.lng })),
          vehicleType: vType
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setRouteResult(json.data);
      }
    } catch (_) {}
    setRouteLoading(false);
  };

  const resetZoneDraft = () => {
    setEditingZoneId(null);
    setZoneDrawMode("NONE");
    setZoneDraftVerts([]);
    setZoneDraftPin(null);
    setZoneForm({
      name: "",
      zone_type: "POLYGON",
      radius_meters: 350,
      restricted_vehicles: ["32ft SXL", "24ft SXL"],
      restriction_timing: "24/7 Permanent",
      reason: "Heavy Vehicle Ban",
      bypass_lat: "",
      bypass_lng: "",
      bypass_label: ""
    });
  };

  const handleSaveZone = async (ev) => {
    ev.preventDefault();
    if (!zoneForm.name.trim()) { showToast("Enter a No-Entry zone name."); return; }
    if (!zoneForm.restricted_vehicles.length) { showToast("Select at least one restricted vehicle."); return; }
    let coordinates;
    if (zoneForm.zone_type === "POLYGON") {
      if (zoneDraftVerts.length < 3) { showToast("Click at least 3 points on the map to draw a polygon."); return; }
      coordinates = zoneDraftVerts;
    } else {
      if (!zoneDraftPin) { showToast("Click on the map to place the No-Entry pin."); return; }
      coordinates = { lat: zoneDraftPin.lat, lng: zoneDraftPin.lng, radius_meters: Number(zoneForm.radius_meters || 350) };
    }
    const bLat = Number(zoneForm.bypass_lat);
    const bLng = Number(zoneForm.bypass_lng);
    const bypass_waypoint = (zoneForm.bypass_lat !== "" && zoneForm.bypass_lng !== "" && Number.isFinite(bLat) && Number.isFinite(bLng))
      ? { lat: bLat, lng: bLng, label: zoneForm.bypass_label.trim() || "ORR / Truck Bypass" }
      : null;

    setZoneSaving(true);
    try {
      const url = editingZoneId ? `/api/locations/no-entry-zones/${encodeURIComponent(editingZoneId)}` : "/api/locations/no-entry-zones";
      const method = editingZoneId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: zoneForm.name.trim(),
          zone_type: zoneForm.zone_type,
          coordinates,
          restricted_vehicles: zoneForm.restricted_vehicles,
          restriction_timing: zoneForm.restriction_timing.trim() || "24/7 Permanent",
          reason: zoneForm.reason.trim() || "Heavy Vehicle Ban",
          bypass_waypoint
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.error || "Failed to save zone.");
      } else {
        showToast(editingZoneId ? "No-Entry zone updated." : "No-Entry zone saved.");
        await fetchNoEntryZones();
        resetZoneDraft();
      }
    } catch (_) {
      showToast("Connection error saving zone.");
    } finally {
      setZoneSaving(false);
    }
  };

  const handleDeleteZone = async (id) => {
    if (!window.confirm("Delete this No-Entry zone?")) return;
    try {
      const res = await fetch(`/api/locations/no-entry-zones/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (res.ok) {
        showToast("No-Entry zone deleted.");
        await fetchNoEntryZones();
        if (editingZoneId === id) resetZoneDraft();
      }
    } catch (_) {}
  };

  const handleEditZone = (z) => {
    setEditingZoneId(z.id);
    setZoneDrawMode("NONE");
    setZoneForm({
      name: z.name || "",
      zone_type: z.zone_type || "POLYGON",
      radius_meters: z.coordinates?.radius_meters || 350,
      restricted_vehicles: Array.isArray(z.restricted_vehicles) ? z.restricted_vehicles : ["32ft SXL"],
      restriction_timing: z.restriction_timing || "24/7 Permanent",
      reason: z.reason || "Heavy Vehicle Ban",
      bypass_lat: z.bypass_waypoint?.lat != null ? String(z.bypass_waypoint.lat) : "",
      bypass_lng: z.bypass_waypoint?.lng != null ? String(z.bypass_waypoint.lng) : "",
      bypass_label: z.bypass_waypoint?.label || ""
    });
    if (z.zone_type === "POLYGON") {
      setZoneDraftVerts(Array.isArray(z.coordinates) ? z.coordinates : []);
      setZoneDraftPin(null);
    } else {
      setZoneDraftPin(z.coordinates ? { lat: z.coordinates.lat, lng: z.coordinates.lng } : null);
      setZoneDraftVerts([]);
    }
  };

  // Live Prefix Autocomplete (Search Box)
  const runUnifiedSearch = async (q) => {
    const trimmed = String(q || "").trim();
    if (trimmed.length < 2) {
      setSearchResults({ saved: [], places: [] });
      setSearchOpen(false);
      return;
    }
    setSearchLoading(true);
    try {
      const res = await fetch(`/api/locations/autocomplete?q=${encodeURIComponent(trimmed)}&limit=6`);
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        const saved = Array.isArray(json.data.saved) ? json.data.saved : [];
        const places = Array.isArray(json.data.places) ? json.data.places : [];
        setSearchResults({ saved, places });
        setSearchOpen(saved.length > 0 || places.length > 0);
      }
    } catch (_) {}
    setSearchLoading(false);
  };

  // Live Prefix Autocomplete (Waypoints: Origin / Intermediate / Destination)
  const runWaypointAutocomplete = async (idx, q) => {
    const trimmed = String(q || "").trim();
    if (trimmed.length < 2) {
      setWpSuggestions([]);
      return;
    }
    try {
      const res = await fetch(`/api/locations/autocomplete?q=${encodeURIComponent(trimmed)}&limit=5`);
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        const combined = [
          ...(json.data.saved || []).map((s) => ({ ...s, isSaved: true, subtitle: [s.city, s.state].filter(Boolean).join(", ") || s.address })),
          ...(json.data.places || []).map((p) => ({ ...p, isSaved: false }))
        ];
        setWpSuggestions(combined);
        setActiveWpIdx(idx);
      }
    } catch (_) {}
  };

  const handleSelectSaved = (loc) => {
    setSearchOpen(false);
    setSearchQuery(loc.name);
    setTempPlace(null);
    setSelectedLoc(loc);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([Number(loc.lat), Number(loc.lng)], 14);
    }
  };

  const handleSelectAutocompletePlace = (pl) => {
    setSearchOpen(false);
    setSearchQuery(pl.name);
    setSelectedLoc(null);
    setTempPlace(pl);
    const map = mapInstanceRef.current;
    const L = window.L;
    if (map && L && Number.isFinite(pl.lat) && Number.isFinite(pl.lng)) {
      if (tempMarkerRef.current) map.removeLayer(tempMarkerRef.current);
      tempMarkerRef.current = L.marker([pl.lat, pl.lng], { icon: makeDivPin(L, "WAREHOUSE", pl.name) }).addTo(map);
      map.setView([pl.lat, pl.lng], 14);
    }
  };

  const handleSelectWaypointSuggestion = (idx, item) => {
    const next = waypoints.map((w, i) => (i === idx ? { ...w, text: item.name, lat: Number(item.lat), lng: Number(item.lng) } : w));
    setWaypoints(next);
    setWpSuggestions([]);
    setActiveWpIdx(null);
    calculateRoute(next);
  };

  const addIntermediateStop = () => {
    const next = [...waypoints];
    const stopNum = next.length - 1;
    next.splice(next.length - 1, 0, { id: "stop_" + Date.now(), label: `Stop ${stopNum}`, text: "", lat: null, lng: null });
    setWaypoints(next);
  };

  const removeWaypoint = (idx) => {
    if (waypoints.length <= 2) return;
    const next = waypoints.filter((_, i) => i !== idx);
    setWaypoints(next);
    calculateRoute(next);
  };

  const openDirectionsToPlace = (place) => {
    setDirectionsMode(true);
    setSelectedLoc(null);
    setTempPlace(null);
    const next = [
      waypoints[0],
      ...waypoints.slice(1, -1),
      { id: "dest", label: "Destination", text: place.name, lat: Number(place.lat), lng: Number(place.lng) }
    ];
    setWaypoints(next);
    calculateRoute(next);
  };

  const handleSaveNotes = async () => {
    if (!selectedLoc) return;
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/locations/${encodeURIComponent(selectedLoc.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ gate_notes: editingNotes })
      });
      const j = await res.json();
      if (!res.ok || !j.success) throw new Error(j.error || "Failed to save notes");
      setSelectedLoc(j.data);
      await fetchLocations();
      showNotice("Notes saved!");
    } catch (err) {
      showNotice("Error: " + (err.message || "Failed to save notes"));
    } finally {
      setSavingNotes(false);
    }
  };

  const handleSaveForm = async (ev) => {
    ev.preventDefault();
    setSaving(true);
    try {
      const meta = resolveLocMeta(formState);
      const mapPinUrl = `https://www.google.com/maps/search/?api=1&query=${formState.lat},${formState.lng}`;
      let linkedCid = formState.linked_contact_id || "";
      let pbTok = "";
      try { pbTok = JSON.parse(localStorage.getItem("pocketbase_auth") || "{}")?.token || ""; } catch (_) {}
      const pbHeaders = { "Content-Type": "application/json", ...(pbTok ? { Authorization: "Bearer " + pbTok } : {}) };

      // Two-way sync: Create or update linked Contact in Contacts Directory
      if (linkedCid) {
        await fetch(`/hcgi/platform/api/collections/contacts/records/${encodeURIComponent(linkedCid)}`, {
          method: "PATCH",
          headers: pbHeaders,
          body: JSON.stringify({
            google_map_link: mapPinUrl,
            lat: Number(formState.lat),
            lng: Number(formState.lng),
            parent_category: meta.parent_category,
            sub_category: meta.sub_category,
            truck_access_32ft: formState.truck_access_32ft || "Full Bay",
            is_24x7: Boolean(formState.is_24x7),
            specialty_tags: formState.specialty_tags || ""
          })
        }).catch(() => {});
      } else if (pbTok) {
        const cRes = await fetch("/hcgi/platform/api/collections/contacts/records", {
          method: "POST",
          headers: pbHeaders,
          body: JSON.stringify({
            company_name: formState.name,
            contact_person: formState.contact_name || formState.supervisor_name || formState.name,
            phone_number: formState.contact_phone || formState.supervisor_phone || "",
            physical_address: formState.address || "",
            city: formState.city || "",
            primary_category: meta.sub_category,
            main_group: meta.parent_category,
            parent_category: meta.parent_category,
            sub_category: meta.sub_category,
            truck_access_32ft: formState.truck_access_32ft || "Full Bay",
            is_24x7: Boolean(formState.is_24x7),
            specialty_tags: formState.specialty_tags || "",
            google_map_link: mapPinUrl,
            lat: Number(formState.lat),
            lng: Number(formState.lng),
            notes: formState.gate_notes || ""
          })
        }).catch(() => null);
        if (cRes && cRes.ok) {
          const cJson = await cRes.json().catch(() => null);
          if (cJson?.id) linkedCid = cJson.id;
        }
      }

      const payloadToSave = {
        ...formState,
        category: meta.legacy,
        parent_category: meta.parent_category,
        sub_category: meta.sub_category,
        linked_contact_id: linkedCid || null
      };
      const url = editingLocId ? `/api/locations/${encodeURIComponent(editingLocId)}` : "/api/locations";
      const method = editingLocId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify(payloadToSave)
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to save location");
      setFormOpen(false);
      setTempPlace(null);
      if (tempMarkerRef.current && mapInstanceRef.current) {
        mapInstanceRef.current.removeLayer(tempMarkerRef.current);
        tempMarkerRef.current = null;
      }
      await fetchLocations();
      setFloatingLoc(json.data);
      showNotice(editingLocId ? "Location & Contact updated!" : "Saved to Map & Contacts Directory!");
    } catch (err) {
      showNotice("Error: " + (err.message || "Save failed"));
    } finally {
      setSaving(false);
    }
  };

  const getLinkedClientsForLoc = (loc) => {
    if (!loc) return [];
    const base = Array.isArray(loc.linked_clients) && loc.linked_clients.length > 0
      ? loc.linked_clients
      : (loc.linked_client_id ? [{ id: loc.linked_client_id, name: loc.linked_client_name || "", phone: "", contact_person: "" }] : []);
    return base.map((c) => {
      const live = dirClients.find((x) => x.id === c.id);
      const rawPhone = live?.phone || live?.mobile || live?.contact_number || live?.phone_number || c.phone || "";
      const phone = String(rawPhone).split(/[,;\/\n]+/)[0]?.trim() || "";
      return {
        id: c.id,
        name: live?.company_name || live?.client_name || c.name || "Client / Broker",
        contact_person: live?.contact_person || c.contact_person || "",
        phone
      };
    }).filter((c) => c.id);
  };

  const handleCreateTripFromLoc = (loc) => {
    if (!loc) return;
    const linked = getLinkedClientsForLoc(loc);
    const params = new URLSearchParams({
      createTrip: "1",
      originLocId: String(loc.id || ""),
      originName: String(loc.name || "")
    });
    if (linked.length === 1) params.set("clientId", String(linked[0].id));
    window.location.href = `/trip-logs?${params.toString()}`;
  };

  const handleDeleteLoc = async (loc) => {
    if (!window.confirm(`Delete "${loc.name}" from Locations Directory?`)) return;
    try {
      const res = await fetch(`/api/locations/${encodeURIComponent(loc.id)}`, {
        method: "DELETE",
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Delete failed");
      setSelectedLoc(null);
      await fetchLocations();
      showNotice("Location removed.");
    } catch (err) {
      showNotice("Error: " + (err.message || "Delete failed"));
    }
  };

  const buildShareText = (loc) => {
    const openSt = computeOpenStatus(loc.operating_hours);
    const pinUrl = `https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}${loc.google_place_id ? `&query_place_id=${encodeURIComponent(loc.google_place_id)}` : ""}`;
    return [
      `*JAI BHAVANI CARGO — ${loc.name}*`,
      `Category: ${loc.category}`,
      loc.address ? `Address: ${loc.address}` : null,
      loc.contact_name || loc.contact_phone ? `Gate Contact: ${[loc.contact_name, loc.contact_phone].filter(Boolean).join(" · ")}` : null,
      loc.supervisor_name || loc.supervisor_phone ? `Supervisor: ${[loc.supervisor_name, loc.supervisor_phone].filter(Boolean).join(" · ")}` : null,
      `Rating: ★ ${loc.internal_rating || 4.5}/5.0`,
      `Timings: ${openSt.label} (${openSt.detail})`,
      `Avg Halting: ${formatHaltingMins(loc.avg_halting_mins)}`,
      loc.gate_notes ? `Gate Notes: ${loc.gate_notes}` : null,
      `Google Maps Pin: ${pinUrl}`
    ].filter(Boolean).join("\n");
  };

  const handleUseInRoute = (loc) => {
    const pt = {
      placeId: loc.google_place_id || ("custom_" + loc.id),
      city: loc.city || loc.name,
      formattedAddress: loc.address || loc.name,
      shortCode: String(loc.city || loc.name || "LOC").replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 3) || "LOC",
      lat: Number(loc.lat),
      lng: Number(loc.lng)
    };
    if (onUseInRoute) {
      onUseInRoute(pt);
    } else {
      window.location.href = "/routes-master?useLocation=" + encodeURIComponent(JSON.stringify(pt));
    }
  };

  const [printMode, setPrintMode] = d.useState(null);
  const [printChoiceOpen, setPrintChoiceOpen] = d.useState(false);
  const handlePrintMap = () => {
    if (routeResult?.geometry?.length >= 4) {
      setPrintChoiceOpen(true);
    } else {
      setPrintMode("full");
    }
  };

  const openStatus = selectedLoc ? computeOpenStatus(selectedLoc.operating_hours, Boolean(selectedLoc.is_24x7)) : null;
  const heatSummary = heatmapData?.summary;

  return h(
    "div",
    {
      className: "jbc-print-root",
      style: embedded
        ? { position: "relative", width: "100%", height: "76vh", minHeight: "600px", borderRadius: "16px", overflow: "hidden", backgroundColor: "#e5e7eb" }
        : { position: "relative", width: "100%", height: "calc(100dvh - 64px)", overflow: "hidden", backgroundColor: "#e5e7eb" }
    },

    h(PrintSummaryHeader, { activeLoc: selectedLoc || floatingLoc, routeResult, vehicleType: routeVehicleType }),
    h(PrintMapDeck, {
      printMode,
      activeLoc: selectedLoc || floatingLoc,
      routeResult,
      waypoints,
      vehicleType: routeVehicleType,
      onReadyToPrint: () => {
        window.print();
        setTimeout(() => setPrintMode(null), 600);
      }
    }),
    printChoiceOpen && h(
      "div",
      { className: "jbc-no-print", style: { position: "fixed", inset: 0, zIndex: 1100, backgroundColor: "rgba(15,23,42,0.65)", backdropFilter: "blur(3px)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" } },
      h("div", { style: { width: "100%", maxWidth: "380px", borderRadius: "16px", backgroundColor: "#ffffff", color: "#0f172a", padding: "18px", boxShadow: "0 20px 50px rgba(0,0,0,0.3)", display: "flex", flexDirection: "column", gap: "12px" } },
        h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
          h("h3", { style: { fontSize: "15px", fontWeight: 800, margin: 0 } }, "🖨️ Print Map & Directions"),
          h("button", { type: "button", onClick: () => setPrintChoiceOpen(false), style: { border: "none", background: "transparent", fontSize: "15px", fontWeight: 700, color: "#64748b", cursor: "pointer" } }, "✕")
        ),
        h("p", { style: { fontSize: "12px", color: "#475569", margin: 0 } }, "Choose how you want to print this route (unrelated pins & nav bars are automatically hidden):"),
        h("button", {
          type: "button",
          onClick: () => { setPrintChoiceOpen(false); setPrintMode("full"); },
          style: { width: "100%", padding: "11px 14px", borderRadius: "10px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#0f172a", fontSize: "12.5px", fontWeight: 700, textAlign: "left", cursor: "pointer" }
        }, "🗺️ 1-Page Full Route Overview", h("div", { style: { fontSize: "10.5px", fontWeight: 500, color: "#64748b", marginTop: "2px" } }, "Entire Origin → Destination route fitted on 1 clean page")),
        h("button", {
          type: "button",
          onClick: () => { setPrintChoiceOpen(false); setPrintMode("zoomed"); },
          style: { width: "100%", padding: "11px 14px", borderRadius: "10px", border: "none", backgroundColor: "#1a73e8", color: "#ffffff", fontSize: "12.5px", fontWeight: 700, textAlign: "left", cursor: "pointer" }
        }, "🔍 Full Map + Zoomed Directions (3–4 Pages)", h("div", { style: { fontSize: "10.5px", fontWeight: 500, color: "#dbeafe", marginTop: "2px" } }, "Page 1: Full overview · Pages 2–4: Zoomed highway segments"))
      )
    ),

    // Full-bleed Google-style Map Canvas
    h("div", { className: "jbc-print-map-frame", style: { width: "100%", height: "100%" } },
      h("div", {
        ref: mapContainerRef,
        style: { width: "100%", height: "100%", zIndex: 0, cursor: (dropPinMode || zoneDrawMode !== "NONE") ? "crosshair" : "grab" }
      })
    ),

    h(PrintSummaryFooter, { activeLoc: selectedLoc || floatingLoc, routeResult, waypoints, vehicleType: routeVehicleType }),

    // TOP OVERLAY BAR: RESPONSIVE STACK ON MOBILE, INLINE ROW ON DESKTOP
    h(
      "div",
      {
        className: "jbc-no-print",
        style: {
          position: "absolute",
          top: isMobile ? "8px" : "12px",
          left: isMobile ? "8px" : "12px",
          right: isMobile ? "8px" : "12px",
          zIndex: 400,
          display: "flex",
          flexDirection: isMobile ? "column" : "row",
          flexWrap: isMobile ? "nowrap" : "wrap",
          alignItems: "flex-start",
          gap: isMobile ? "8px" : "12px",
          pointerEvents: "none"
        }
      },

      // LEFT FLOATING PANEL (100% ON MOBILE, 368px ON DESKTOP)
      h(
        "div",
        {
          style: {
            width: isMobile ? "100%" : "368px",
            maxWidth: isMobile ? "100%" : "calc(100vw - 24px)",
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            pointerEvents: "none"
          }
        },

        // CARD 1: SEARCH BOX OR MULTI-STOP DIRECTIONS PLANNER
        !directionsMode
          ? h(
              "div",
              {
                className: "jbc-loc-surface",
                style: {
                  pointerEvents: "auto",
                  backgroundColor: "#ffffff",
                  color: "#1f2937",
                  borderRadius: "20px",
                  boxShadow: "0 2px 14px rgba(0,0,0,0.2)",
                  border: "1px solid rgba(0,0,0,0.08)",
                  overflow: "hidden"
                }
              },
              // Search Input Row
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    padding: "8px 12px",
                    gap: "8px",
                    borderBottom: "1px solid #f1f5f9",
                    backgroundColor: "#ffffff"
                  }
                },
                h("span", { style: { color: "#5f6368", fontSize: "14px", flexShrink: 0 } }, searchLoading ? "⏳" : "🔍"),
                h("input", {
                  type: "text",
                  value: searchQuery,
                  onChange: (ev) => {
                    const v = ev.target.value;
                    setSearchQuery(v);
                    if (debounceRef.current) clearTimeout(debounceRef.current);
                    debounceRef.current = setTimeout(() => runUnifiedSearch(v), 180);
                  },
                  onFocus: () => { if (searchResults.saved.length || searchResults.places.length) setSearchOpen(true); },
                  placeholder: "Search warehouses, cities or places...",
                  className: "jbc-loc-search-input",
                  style: {
                    flex: 1,
                    backgroundColor: "#ffffff",
                    color: "#0f172a",
                    fontSize: "13px",
                    fontWeight: 500,
                    border: "none",
                    outline: "none",
                    padding: "4px 6px",
                    borderRadius: "8px",
                    minWidth: 0
                  }
                }),
                searchQuery &&
                  h("button", {
                    type: "button",
                    onClick: () => { setSearchQuery(""); setSearchResults({ saved: [], places: [] }); setSearchOpen(false); },
                    style: { color: "#64748b", background: "transparent", border: "none", cursor: "pointer", fontSize: "12px", padding: "2px 4px" }
                  }, "✕"),
                h("button", {
                  type: "button",
                  title: "Directions & Multi-Stop Route",
                  onClick: () => setDirectionsMode(true),
                  style: {
                    width: "28px",
                    height: "28px",
                    borderRadius: "8px",
                    backgroundColor: "#1a73e8",
                    color: "#ffffff",
                    border: "none",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: 700,
                    flexShrink: 0
                  }
                }, "↱"),
                h("button", {
                  type: "button",
                  title: sidebarOpen ? "Collapse saved list" : "Expand saved list",
                  onClick: () => setSidebarOpen((v) => !v),
                  style: {
                    width: "26px",
                    height: "26px",
                    borderRadius: "9999px",
                    backgroundColor: "#f1f5f9",
                    color: "#334155",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "10px",
                    fontWeight: 700,
                    flexShrink: 0
                  }
                }, sidebarOpen ? "▲" : "▼")
              ),

              // Autocomplete Suggestions OR Saved Places List
              searchOpen
                ? h(
                    "div",
                    { style: { maxHeight: "280px", overflowY: "auto", backgroundColor: "#ffffff" } },
                    searchResults.saved.map((loc) =>
                      h(
                        "button",
                        {
                          key: "saved_" + loc.id,
                          type: "button",
                          onClick: () => handleSelectSaved(loc),
                          style: {
                            width: "100%",
                            textAlign: "left",
                            padding: "10px 14px",
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            backgroundColor: "#ffffff",
                            border: "none",
                            borderBottom: "1px solid #f1f5f9",
                            cursor: "pointer"
                          }
                        },
                        h("div", {
                          style: {
                            width: "30px",
                            height: "30px",
                            borderRadius: "9999px",
                            backgroundColor: (CAT_META[loc.category]?.color || "#4f46e5") + "18",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0
                          }
                        }, h(CategorySvg, { category: loc.category, size: 14, color: CAT_META[loc.category]?.color || "#4f46e5" })),
                        h("div", { style: { flex: 1, minWidth: 0 } },
                          h("div", { style: { fontSize: "13px", color: "#374151", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, highlightPrefix(loc.name, searchQuery)),
                          h("div", { style: { fontSize: "11px", color: "#6b7280", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, [loc.city, loc.state].filter(Boolean).join(", ") || loc.address)
                        ),
                        h("span", { style: { fontSize: "10px", fontWeight: 700, color: "#1a73e8", backgroundColor: "#e8f0fe", padding: "2px 6px", borderRadius: "6px" } }, "Saved")
                      )
                    ),
                    searchResults.places.map((pl) =>
                      h(
                        "button",
                        {
                          key: pl.id,
                          type: "button",
                          onClick: () => handleSelectAutocompletePlace(pl),
                          style: {
                            width: "100%",
                            textAlign: "left",
                            padding: "10px 14px",
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            backgroundColor: "#ffffff",
                            border: "none",
                            borderBottom: "1px solid #f1f5f9",
                            cursor: "pointer"
                          }
                        },
                        h("div", {
                          style: {
                            width: "30px",
                            height: "30px",
                            borderRadius: "9999px",
                            backgroundColor: "#f1f5f9",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "13px",
                            flexShrink: 0
                          }
                        }, "📍"),
                        h("div", { style: { flex: 1, minWidth: 0 } },
                          h("div", { style: { fontSize: "13px", color: "#374151", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, highlightPrefix(pl.name, searchQuery)),
                          h("div", { style: { fontSize: "11px", color: "#6b7280", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, pl.subtitle)
                        )
                      )
                    )
                  )
                : sidebarOpen &&
                  h(
                    "div",
                    { style: { maxHeight: "230px", overflowY: "auto", backgroundColor: "#ffffff" } },
                    visibleLocations.length === 0
                      ? h(
                          "div",
                          { style: { padding: "12px 14px", fontSize: "12px", color: "#4b5563", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" } },
                          h("span", null, "No saved places yet."),
                          h("button", {
                            type: "button",
                            onClick: () => setDropPinMode(true),
                            style: { padding: "4px 10px", borderRadius: "9999px", backgroundColor: "#e8f0fe", color: "#1967d2", fontWeight: 700, fontSize: "11px", border: "none", cursor: "pointer" }
                          }, "+ Drop Pin")
                        )
                      : visibleLocations.map((loc) =>
                          h(
                            "button",
                            {
                              key: loc.id,
                              type: "button",
                              onClick: () => handleSelectSaved(loc),
                              style: {
                                width: "100%",
                                textAlign: "left",
                                padding: "10px 14px",
                                display: "flex",
                                alignItems: "center",
                                gap: "10px",
                                backgroundColor: selectedLoc?.id === loc.id ? "#e8f0fe" : "#ffffff",
                                border: "none",
                                borderBottom: "1px solid #f1f5f9",
                                cursor: "pointer"
                              }
                            },
                            h("div", {
                              style: {
                                width: "30px",
                                height: "30px",
                                borderRadius: "9999px",
                                backgroundColor: (CAT_META[loc.category]?.color || "#4f46e5") + "18",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0
                              }
                            }, h(CategorySvg, { category: loc.category, size: 14, color: CAT_META[loc.category]?.color || "#4f46e5" })),
                            h("div", { style: { flex: 1, minWidth: 0 } },
                              h("div", { style: { fontSize: "13px", fontWeight: 600, color: "#111827", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, loc.name),
                              h("div", { style: { fontSize: "11px", color: "#6b7280", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, [loc.city, loc.state].filter(Boolean).join(", ") || CAT_META[loc.category]?.label || loc.category)
                            ),
                            h("span", { style: { fontSize: "12px", color: "#9ca3af" } }, "›")
                          )
                        )
                  )
            )
          : // MULTI-STOP DIRECTIONS PLANNER (ORIGIN + INTERMEDIATE STOPS + DESTINATION)
            h(
              "div",
              {
                style: {
                  pointerEvents: "auto",
                  backgroundColor: "#ffffff",
                  color: "#1f2937",
                  borderRadius: "20px",
                  boxShadow: "0 2px 14px rgba(0,0,0,0.22)",
                  border: "1px solid rgba(0,0,0,0.08)",
                  padding: "12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px"
                }
              },
              h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: "4px", borderBottom: "1px solid #f1f5f9" } },
                h("div", { style: { fontSize: "13px", fontWeight: 700, color: "#1a73e8", display: "flex", alignItems: "center", gap: "6px" } }, "🚛 Multi-Stop Route Planner"),
                h("button", {
                  type: "button",
                  onClick: () => { setDirectionsMode(false); setRouteResult(null); },
                  style: { background: "#f1f5f9", border: "none", borderRadius: "9999px", width: "24px", height: "24px", cursor: "pointer", fontSize: "11px", fontWeight: 700, color: "#475569" }
                }, "✕")
              ),

              h("div", { style: { display: "flex", alignItems: "center", gap: "4px", flexWrap: "wrap" } },
                h("span", { style: { fontSize: "10px", fontWeight: 700, color: "#64748b", marginRight: "2px" } }, "Truck:"),
                VEHICLE_OPTIONS.map((vt) => {
                  const activeVt = routeVehicleType === vt;
                  return h("button", {
                    key: vt,
                    type: "button",
                    onClick: () => {
                      setRouteVehicleType(vt);
                      calculateRoute(waypoints, vt);
                    },
                    style: {
                      padding: "3px 8px",
                      borderRadius: "9999px",
                      fontSize: "10px",
                      fontWeight: 700,
                      cursor: "pointer",
                      border: activeVt ? "1px solid #1a73e8" : "1px solid #cbd5e1",
                      backgroundColor: activeVt ? "#1a73e8" : "#f8fafc",
                      color: activeVt ? "#ffffff" : "#334155"
                    }
                  }, vt);
                })
              ),

              waypoints.map((wp, idx) => {
                const letter = String.fromCharCode(65 + idx);
                const dotColor = idx === 0 ? "#0f9d58" : idx === waypoints.length - 1 ? "#d93025" : "#1a73e8";
                return h(
                  "div",
                  { key: wp.id, style: { position: "relative", display: "flex", alignItems: "center", gap: "8px" } },
                  h("span", {
                    style: {
                      width: "20px",
                      height: "20px",
                      borderRadius: "9999px",
                      backgroundColor: dotColor,
                      color: "#ffffff",
                      fontSize: "10px",
                      fontWeight: 800,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0
                    }
                  }, letter),
                  h("input", {
                    type: "text",
                    value: wp.text,
                    onChange: (ev) => {
                      const val = ev.target.value;
                      setWaypoints((prev) => prev.map((item, i) => (i === idx ? { ...item, text: val, lat: null, lng: null } : item)));
                      if (wpDebounceRef.current) clearTimeout(wpDebounceRef.current);
                      wpDebounceRef.current = setTimeout(() => runWaypointAutocomplete(idx, val), 180);
                    },
                    placeholder: idx === 0 ? "Choose origin (city, warehouse...)" : idx === waypoints.length - 1 ? "Choose destination..." : "Choose intermediate stop...",
                    style: {
                      flex: 1,
                      height: "34px",
                      padding: "0 10px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      backgroundColor: "#f8fafc",
                      color: "#111827",
                      fontSize: "12px",
                      outline: "none",
                      minWidth: 0
                    }
                  }),
                  waypoints.length > 2 && idx > 0 && idx < waypoints.length - 1 &&
                    h("button", {
                      type: "button",
                      onClick: () => removeWaypoint(idx),
                      style: { background: "transparent", border: "none", color: "#ef4444", cursor: "pointer", fontSize: "12px", fontWeight: 700 }
                    }, "✕")
                );
              }),

              // Waypoint Autocomplete Dropdown
              activeWpIdx !== null && wpSuggestions.length > 0 &&
                h(
                  "div",
                  { style: { maxHeight: "170px", overflowY: "auto", borderRadius: "12px", border: "1px solid #e2e8f0", backgroundColor: "#ffffff", boxShadow: "0 4px 12px rgba(0,0,0,0.12)" } },
                  wpSuggestions.map((s) =>
                    h("button", {
                      key: s.id,
                      type: "button",
                      onClick: () => handleSelectWaypointSuggestion(activeWpIdx, s),
                      style: { width: "100%", textAlign: "left", padding: "8px 10px", border: "none", borderBottom: "1px solid #f1f5f9", backgroundColor: "#ffffff", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }
                    },
                      h("span", { style: { fontSize: "12px" } }, s.isSaved ? "🏭" : "📍"),
                      h("div", { style: { minWidth: 0, flex: 1 } },
                        h("div", { style: { fontSize: "12px", fontWeight: 600, color: "#111827", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, s.name),
                        h("div", { style: { fontSize: "10px", color: "#6b7280", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, s.subtitle)
                      )
                    )
                  )
                ),

              h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", paddingTop: "2px" } },
                h("button", {
                  type: "button",
                  onClick: addIntermediateStop,
                  style: { padding: "6px 10px", borderRadius: "10px", backgroundColor: "#f1f5f9", color: "#1a73e8", border: "none", fontSize: "11px", fontWeight: 700, cursor: "pointer" }
                }, "+ Add Stop"),
                h("button", {
                  type: "button",
                  onClick: () => calculateRoute(waypoints),
                  disabled: routeLoading,
                  style: { padding: "6px 12px", borderRadius: "10px", backgroundColor: "#1a73e8", color: "#ffffff", border: "none", fontSize: "11px", fontWeight: 700, cursor: "pointer" }
                }, routeLoading ? "Routing..." : "Get Route")
              ),

              routeResult &&
                h("div", { style: { display: "flex", flexDirection: "column", gap: "6px" } },
                  h("div", { style: { padding: "10px", borderRadius: "12px", backgroundColor: "#eff6ff", border: "1px solid #bfdbfe", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" } },
                    h("div", null,
                      h("div", { style: { fontSize: "13px", fontWeight: 800, color: "#1e3a8a" } }, `${routeResult.distanceKm.toLocaleString()} km · ${formatDurationMins(routeResult.durationMins)}`),
                      h("div", { style: { fontSize: "10px", color: "#3b82f6" } }, `${waypoints.filter((w) => Number.isFinite(w.lat)).length} stops · ${routeVehicleType}`)
                    ),
                    h("div", { style: { display: "flex", gap: "4px", flexShrink: 0, flexWrap: "wrap", justifyContent: "flex-end" } },
                      waypoints.some((w) => w.isCustomVia) &&
                        h("button", {
                          type: "button",
                          onClick: () => {
                            const cleaned = waypoints.filter((w) => !w.isCustomVia);
                            setWaypoints(cleaned);
                            calculateRoute(cleaned);
                          },
                          style: { padding: "6px 8px", borderRadius: "8px", backgroundColor: "#fff7ed", color: "#c2410c", border: "1px solid #fdba74", fontSize: "11px", fontWeight: 700, cursor: "pointer" },
                          title: "Remove all dragged Via points"
                        }, "↩️ Reset Route"),
                      h("button", {
                        type: "button",
                        onClick: handlePrintMap,
                        style: { padding: "6px 8px", borderRadius: "8px", backgroundColor: "#0f172a", color: "#ffffff", border: "none", fontSize: "11px", fontWeight: 700, cursor: "pointer" }
                      }, "🖨️ Print"),
                      h("a", {
                        href: (() => {
                          const valid = waypoints.filter((w) => Number.isFinite(w.lat));
                          const orig = `${valid[0].lat},${valid[0].lng}`;
                          const dest = `${valid[valid.length - 1].lat},${valid[valid.length - 1].lng}`;
                          const mids = valid.slice(1, -1).map((w) => `${w.lat},${w.lng}`).join("|");
                          return `https://www.google.com/maps/dir/?api=1&origin=${orig}&destination=${dest}${mids ? `&waypoints=${encodeURIComponent(mids)}` : ""}&travelmode=driving`;
                        })(),
                        target: "_blank",
                        rel: "noreferrer",
                        style: { padding: "6px 10px", borderRadius: "8px", backgroundColor: "#1a73e8", color: "#ffffff", fontSize: "11px", fontWeight: 700, textDecoration: "none" }
                      }, "Google Maps ↗")
                    )
                  ),
                  h("div", { style: { fontSize: "10px", color: "#64748b", paddingLeft: "2px" } }, "💡 Drag anywhere on the blue route line to bend/customize via your preferred road."),
                  routeResult.rerouted &&
                    h("div", { style: { padding: "7px 10px", borderRadius: "10px", backgroundColor: "#fffbeb", border: "1px solid #fde68a", fontSize: "11px", fontWeight: 700, color: "#92400e", lineHeight: 1.35 } },
                      `⚠️ Auto-avoided No-Entry (${(routeResult.avoidedZones || []).map((z) => z.name).join(", ") || "Restricted Zone"})`,
                      routeResult.reroutedViaBypass && Array.isArray(routeResult.bypassLabels) && routeResult.bypassLabels.length > 0 ? ` via ${routeResult.bypassLabels.join(", ")}` : "",
                      Number(routeResult.detourDeltaKm) > 0 ? ` (+${routeResult.detourDeltaKm} km)` : ""
                    ),
                  !routeResult.rerouted && routeResult.allRoutesBlocked &&
                    h("div", { style: { padding: "7px 10px", borderRadius: "10px", backgroundColor: "#fef2f2", border: "1px solid #fecaca", fontSize: "11px", fontWeight: 700, color: "#991b1b", lineHeight: 1.35 } },
                      `🚫 Route enters No-Entry Zone (${(routeResult.avoidedZones || []).map((z) => z.name).join(", ")}) for ${routeVehicleType}. Add a Bypass Waypoint to force detour.`
                    )
                )
            ),

        // CARD 2: COMPACT FLEET ROUTE HEATMAP SUMMARY CARD (DESKTOP ONLY — MOBILE USES TOP CHIP)
        !isMobile && h(
          "div",
          {
            style: {
              pointerEvents: "auto",
              backgroundColor: "#ffffff",
              color: "#1f2937",
              borderRadius: "16px",
              boxShadow: "0 2px 12px rgba(0,0,0,0.16)",
              border: "1px solid rgba(0,0,0,0.08)",
              padding: "10px 12px",
              display: "flex",
              flexDirection: "column",
              gap: "8px"
            }
          },
          h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" } },
            h("div", { style: { minWidth: 0 } },
              h("div", { style: { fontSize: "10px", fontWeight: 700, textTransform: "uppercase", color: "#64748b", letterSpacing: "0.04em" } }, "Fleet Route Heatmap"),
              h("div", { style: { fontSize: "12px", fontWeight: 700, color: "#0f172a", marginTop: "2px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } },
                heatSummary?.hottestCorridor
                  ? `🔥 ${heatSummary.hottestCorridor.name} (${heatSummary.hottestCorridor.tripCount} trips)`
                  : `${locations.length} facilities · ${heatSummary?.totalTrips || 0} trips`
              )
            ),
            h("button", {
              type: "button",
              onClick: () => setHeatmapEnabled((v) => !v),
              style: {
                padding: "6px 12px",
                borderRadius: "9999px",
                backgroundColor: heatmapEnabled ? "#ea580c" : "#e8f0fe",
                color: heatmapEnabled ? "#ffffff" : "#1967d2",
                border: "none",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
                flexShrink: 0
              }
            }, heatmapEnabled ? "Heatmap ON" : "Show Heatmap")
          ),
          heatmapEnabled &&
            h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "6px", borderTop: "1px solid #f1f5f9", fontSize: "11px" } },
              h("span", { style: { color: "#475569" } }, `${heatSummary?.totalCorridors || 0} active routes`),
              h("div", { style: { display: "flex", gap: "4px" } },
                [{ d: 30, l: "30d" }, { d: 90, l: "90d" }, { d: 0, l: "All" }].map((opt) =>
                  h("button", {
                    key: opt.d,
                    type: "button",
                    onClick: () => setHeatmapDays(opt.d),
                    style: {
                      padding: "2px 8px",
                      borderRadius: "9999px",
                      border: "none",
                      backgroundColor: heatmapDays === opt.d ? "#0f172a" : "#f1f5f9",
                      color: heatmapDays === opt.d ? "#ffffff" : "#475569",
                      fontWeight: 700,
                      cursor: "pointer"
                    }
                  }, opt.l)
                )
              )
            )
        )
      ),

      // RIGHT TOP HORIZONTAL CATEGORY PILL BAR (FULL-WIDTH SWIPEABLE ON MOBILE)
      h(
        "div",
        { style: { flex: isMobile ? "none" : 1, width: isMobile ? "100%" : "auto", minWidth: 0, display: "flex", flexDirection: "column", gap: "6px", pointerEvents: "auto" } },
        h(
          "div",
          { className: "scrollbar-none", style: { display: "flex", alignItems: "center", gap: "6px", overflowX: "auto", WebkitOverflowScrolling: "touch", scrollbarWidth: "none", paddingBottom: "2px", paddingRight: "8px" } },
          PARENT_CATEGORIES.map((c) => {
            const active = categoryFilter === c.id;
            return h(
              "button",
              {
                key: c.id,
                type: "button",
                onClick: () => { setCategoryFilter(c.id); setSubCategoryFilter("ALL"); },
                style: {
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 12px",
                  borderRadius: "9999px",
                  fontSize: "12px",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                  cursor: "pointer",
                  backgroundColor: active ? c.color : "#ffffff",
                  color: active ? "#ffffff" : "#374151",
                  border: active ? `1px solid ${c.color}` : "1px solid rgba(0,0,0,0.08)",
                  boxShadow: "0 1px 6px rgba(0,0,0,0.16)"
                }
              },
              h("span", null, c.label)
            );
          }),
          h("button", {
            type: "button",
            onClick: () => setHeatmapEnabled((v) => !v),
            style: {
              display: "flex",
              alignItems: "center",
              gap: "5px",
              padding: "7px 12px",
              borderRadius: "9999px",
              fontSize: "12px",
              fontWeight: 700,
              whiteSpace: "nowrap",
              cursor: "pointer",
              backgroundColor: heatmapEnabled ? "#ea580c" : "#ffffff",
              color: heatmapEnabled ? "#ffffff" : "#374151",
              border: "1px solid rgba(0,0,0,0.08)",
              boxShadow: "0 1px 6px rgba(0,0,0,0.16)"
            }
          }, "🔥 Route Heatmap"),
          missingGpsContacts.length > 0 && h("button", {
            type: "button",
            onClick: () => setMissingGpsOpen((v) => !v),
            style: {
              display: "flex",
              alignItems: "center",
              gap: "5px",
              padding: "7px 12px",
              borderRadius: "9999px",
              fontSize: "12px",
              fontWeight: 700,
              whiteSpace: "nowrap",
              cursor: "pointer",
              backgroundColor: missingGpsOpen ? "#b91c1c" : "#fef2f2",
              color: missingGpsOpen ? "#ffffff" : "#b91c1c",
              border: "1px solid #fecaca",
              boxShadow: "0 1px 6px rgba(0,0,0,0.16)"
            }
          }, `⚠ Missing GPS (${missingGpsContacts.length})`),
          h("button", {
            type: "button",
            onClick: () => setDropPinMode((v) => !v),
            style: {
              display: "flex",
              alignItems: "center",
              gap: "5px",
              padding: "7px 14px",
              borderRadius: "9999px",
              fontSize: "12px",
              fontWeight: 700,
              whiteSpace: "nowrap",
              cursor: "pointer",
              backgroundColor: dropPinMode ? "#f59e0b" : "#1a73e8",
              color: dropPinMode ? "#0f172a" : "#ffffff",
              border: "none",
              boxShadow: "0 1px 6px rgba(0,0,0,0.2)"
            }
          }, dropPinMode ? "Click Map..." : "📍 Drop Pin"),
          h("button", {
            type: "button",
            onClick: () => {
              setManageZonesOpen((v) => !v);
              setZoneDrawMode("NONE");
            },
            style: {
              display: "flex",
              alignItems: "center",
              gap: "5px",
              padding: "7px 12px",
              borderRadius: "9999px",
              fontSize: "12px",
              fontWeight: 700,
              whiteSpace: "nowrap",
              cursor: "pointer",
              backgroundColor: manageZonesOpen ? "#dc2626" : "rgba(255,255,255,0.96)",
              color: manageZonesOpen ? "#ffffff" : "#991b1b",
              border: manageZonesOpen ? "1px solid #dc2626" : "1px solid #fecaca",
              boxShadow: "0 1px 6px rgba(0,0,0,0.16)"
            }
          }, `🚫 No-Entry Zones (${noEntryZones.length})`),
          h("button", {
            type: "button",
            onClick: toggleDarkDispatch,
            title: isDarkDispatch ? "Switch to Light Logistics Map" : "Switch to Dark Dispatch Map",
            style: {
              display: "flex",
              alignItems: "center",
              gap: "5px",
              padding: "7px 12px",
              borderRadius: "9999px",
              fontSize: "12px",
              fontWeight: 700,
              whiteSpace: "nowrap",
              cursor: "pointer",
              backgroundColor: isDarkDispatch ? "#0f172a" : "rgba(255,255,255,0.96)",
              color: isDarkDispatch ? "#fbbf24" : "#334155",
              border: isDarkDispatch ? "1px solid #334155" : "1px solid rgba(0,0,0,0.12)",
              boxShadow: "0 1px 6px rgba(0,0,0,0.18)"
            }
          }, isDarkDispatch ? "🌙 Dark" : "☀️ Light"),
          h("button", {
            type: "button",
            onClick: handlePrintMap,
            title: "Print Map & Directions",
            style: {
              display: "flex",
              alignItems: "center",
              gap: "5px",
              padding: "7px 12px",
              borderRadius: "9999px",
              fontSize: "12px",
              fontWeight: 700,
              whiteSpace: "nowrap",
              cursor: "pointer",
              backgroundColor: "rgba(255,255,255,0.96)",
              color: "#0f172a",
              border: "1px solid rgba(0,0,0,0.12)",
              boxShadow: "0 1px 6px rgba(0,0,0,0.16)"
            }
          }, "🖨️ Print Map"),
          h("button", {
            type: "button",
            onClick: () => setOpenNowOnly((v) => !v),
            title: "Show only locations currently open",
            style: {
              display: "flex",
              alignItems: "center",
              gap: "5px",
              padding: "7px 12px",
              borderRadius: "9999px",
              fontSize: "12px",
              fontWeight: 700,
              whiteSpace: "nowrap",
              cursor: "pointer",
              backgroundColor: openNowOnly ? "#059669" : "rgba(255,255,255,0.96)",
              color: openNowOnly ? "#ffffff" : "#047857",
              border: openNowOnly ? "1px solid #059669" : "1px solid #a7f3d0",
              boxShadow: "0 1px 6px rgba(0,0,0,0.16)"
            }
          }, openNowOnly ? "🟢 Open Now ✓" : "🟢 Open Now")
        ),
        categoryFilter !== "ALL" && h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: "6px", overflowX: "auto", paddingBottom: "2px" } },
          h("button", {
            type: "button",
            onClick: () => setSubCategoryFilter("ALL"),
            style: {
              padding: "4px 10px",
              borderRadius: "9999px",
              fontSize: "11px",
              fontWeight: 700,
              whiteSpace: "nowrap",
              cursor: "pointer",
              backgroundColor: subCategoryFilter === "ALL" ? "#0f172a" : "rgba(255,255,255,0.94)",
              color: subCategoryFilter === "ALL" ? "#ffffff" : "#334155",
              border: "1px solid rgba(0,0,0,0.12)",
              boxShadow: "0 1px 4px rgba(0,0,0,0.12)"
            }
          }, "All Sub-Types"),
          SUBCATEGORIES.filter((s) => s.parent === categoryFilter).map((s) => {
            const subActive = subCategoryFilter === s.id;
            return h("button", {
              key: s.id,
              type: "button",
              onClick: () => setSubCategoryFilter(subActive ? "ALL" : s.id),
              style: {
                display: "flex",
                alignItems: "center",
                gap: "5px",
                padding: "4px 10px",
                borderRadius: "9999px",
                fontSize: "11px",
                fontWeight: 600,
                whiteSpace: "nowrap",
                cursor: "pointer",
                backgroundColor: subActive ? "#e0f2fe" : "rgba(255,255,255,0.94)",
                color: subActive ? "#0369a1" : "#1e293b",
                border: subActive ? "1px solid #0284c7" : "1px solid rgba(0,0,0,0.1)",
                boxShadow: "0 1px 4px rgba(0,0,0,0.12)"
              }
            },
            h("img", { src: s.icon, alt: s.id, style: { width: "16px", height: "16px", objectFit: "contain" } }),
            h("span", null, s.id));
          })
        ),
        missingGpsOpen && missingGpsContacts.length > 0 && h(
          "div",
          { style: { maxWidth: "360px", maxHeight: "240px", overflowY: "auto", backgroundColor: "#ffffff", color: "#0f172a", borderRadius: "14px", border: "1px solid #fecaca", boxShadow: "0 10px 25px rgba(0,0,0,0.22)", padding: "10px", fontSize: "12px" } },
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" } },
            h("strong", { style: { fontSize: "11px", color: "#b91c1c" } }, "Contacts Missing GPS — Click to Pin on Map"),
            h("button", { type: "button", onClick: () => setMissingGpsOpen(false), style: { border: "none", background: "transparent", cursor: "pointer", color: "#64748b" } }, "✕")
          ),
          missingGpsContacts.map((ct) => h("button", {
            key: ct.id,
            type: "button",
            onClick: () => {
              setPendingContactForPin(ct);
              setMissingGpsOpen(false);
              setDropPinMode(true);
              showNotice(`Click anywhere on the map to pin "${ct.company_name || ct.contact_person}"`);
            },
            style: { width: "100%", textAlign: "left", padding: "6px 8px", borderRadius: "8px", border: "1px solid #f1f5f9", backgroundColor: "#f8fafc", marginBottom: "4px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }
          },
          h("span", { style: { fontWeight: 700, color: "#0f172a" } }, ct.company_name || ct.contact_person || "Contact"),
          h("span", { style: { fontSize: "10px", color: "#64748b" } }, ct.sub_category || ct.primary_category || "Unpinned")))
        )
      )
    ),

    // BOTTOM-LEFT GOOGLE MAPS "LAYERS" THUMBNAIL + POPOVER
    h(
      "div",
      { className: "jbc-no-print", style: { position: "absolute", bottom: isMobile ? (floatingLoc ? "225px" : "82px") : "16px", left: isMobile ? "10px" : "16px", zIndex: 400, display: "flex", alignItems: "flex-end", gap: "8px" } },
      h(
        "button",
        {
          type: "button",
          onClick: () => setLayersMenuOpen((v) => !v),
          style: {
            position: "relative",
            width: isMobile ? "52px" : "68px",
            height: isMobile ? "52px" : "68px",
            borderRadius: "12px",
            overflow: "hidden",
            border: "2px solid #ffffff",
            boxShadow: "0 2px 10px rgba(0,0,0,0.3)",
            cursor: "pointer",
            padding: 0,
            background: mapStyle === "satellite"
              ? "linear-gradient(135deg,#1e3a2f,#2d4f3c,#172822)"
              : "linear-gradient(135deg,#dbeafe 0%,#dcfce7 50%,#fef9c3 100%)"
          }
        },
        h("div", { style: { position: "absolute", left: 0, right: 0, bottom: 0, background: "linear-gradient(to top, rgba(0,0,0,0.78), transparent)", padding: "4px", fontSize: "11px", fontWeight: 700, color: "#ffffff", textAlign: "center" } }, "Layers")
      ),
      layersMenuOpen &&
        h(
          "div",
          { style: { borderRadius: "16px", backgroundColor: "#ffffff", color: "#0f172a", boxShadow: "0 4px 18px rgba(0,0,0,0.22)", border: "1px solid #e2e8f0", padding: "10px", width: "210px", display: "flex", flexDirection: "column", gap: "8px" } },
          h("div", { style: { fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "#64748b" } }, "Map Type"),
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "6px" } },
            [{ id: "google", label: "Google" }, { id: "street", label: "OSM" }, { id: "satellite", label: "Satellite" }].map((m) =>
              h("button", {
                key: m.id,
                type: "button",
                onClick: () => { setMapStyle(m.id); setLayersMenuOpen(false); },
                style: {
                  padding: "6px 4px",
                  borderRadius: "8px",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                  backgroundColor: mapStyle === m.id ? "#e8f0fe" : "#f8fafc",
                  color: mapStyle === m.id ? "#1967d2" : "#334155",
                  border: mapStyle === m.id ? "1px solid #1a73e8" : "1px solid #e2e8f0"
                }
              }, m.label)
            )
          ),
          h("button", {
            type: "button",
            onClick: () => { toggleDarkDispatch(); },
            style: {
              width: "100%",
              padding: "6px",
              borderRadius: "8px",
              fontSize: "11px",
              fontWeight: 700,
              cursor: "pointer",
              backgroundColor: isDarkDispatch ? "#0f172a" : "#f8fafc",
              color: isDarkDispatch ? "#fbbf24" : "#334155",
              border: isDarkDispatch ? "1px solid #334155" : "1px solid #e2e8f0"
            }
          }, isDarkDispatch ? "🌙 Dark Dispatch Mode (On)" : "☀️ Light Logistics Mode"),
          h("button", {
            type: "button",
            onClick: () => { setHeatmapEnabled((v) => !v); setLayersMenuOpen(false); },
            style: {
              width: "100%",
              padding: "6px",
              borderRadius: "8px",
              fontSize: "11px",
              fontWeight: 700,
              cursor: "pointer",
              backgroundColor: heatmapEnabled ? "#fff7ed" : "#f8fafc",
              color: heatmapEnabled ? "#c2410c" : "#334155",
              border: heatmapEnabled ? "1px solid #fb923c" : "1px solid #e2e8f0"
            }
          }, heatmapEnabled ? "✓ Route Heatmap Active" : "Show Route Heatmap")
        )
    ),

    // BOTTOM-RIGHT ZOOM + MY GPS + FIT PINS + HEATMAP LEGEND
    h(
      "div",
      { className: "jbc-no-print", style: { position: "absolute", bottom: isMobile ? (floatingLoc ? "225px" : "82px") : "16px", right: isMobile ? "10px" : "16px", zIndex: 400, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "8px" } },
      heatmapEnabled &&
        h("div", { style: { borderRadius: "12px", backgroundColor: "#ffffff", color: "#1e293b", boxShadow: "0 2px 10px rgba(0,0,0,0.18)", border: "1px solid #e2e8f0", padding: "6px 12px", fontSize: "11px", display: "flex", alignItems: "center", gap: "8px" } },
          h("span", { style: { fontWeight: 600, color: "#64748b" } }, "Low"),
          h("div", { style: { width: "90px", height: "8px", borderRadius: "9999px", background: "linear-gradient(90deg, #22c55e, #eab308, #f97316, #dc2626)" } }),
          h("span", { style: { fontWeight: 700, color: "#0f172a" } }, "High Traffic")
        ),
      h("button", {
        type: "button",
        title: "Center on my live GPS",
        onClick: locateMe,
        style: { width: isMobile ? "40px" : "36px", height: isMobile ? "40px" : "36px", borderRadius: "12px", backgroundColor: "#ffffff", color: "#1a73e8", boxShadow: "0 2px 8px rgba(0,0,0,0.22)", border: "1px solid #e2e8f0", fontSize: "16px", cursor: "pointer" }
      }, "📍"),
      h("button", {
        type: "button",
        title: "Fit all saved pins",
        onClick: fitAllPins,
        style: { width: isMobile ? "40px" : "36px", height: isMobile ? "40px" : "36px", borderRadius: "12px", backgroundColor: "#ffffff", color: "#334155", boxShadow: "0 2px 8px rgba(0,0,0,0.2)", border: "1px solid #e2e8f0", fontSize: "15px", cursor: "pointer" }
      }, "⌖"),
      !isMobile && h("div", { style: { display: "flex", flexDirection: "column", borderRadius: "10px", backgroundColor: "#ffffff", boxShadow: "0 2px 8px rgba(0,0,0,0.2)", border: "1px solid #e2e8f0", overflow: "hidden" } },
        h("button", { type: "button", onClick: () => mapInstanceRef.current?.zoomIn(), style: { width: "36px", height: "32px", backgroundColor: "#ffffff", color: "#334155", fontWeight: 700, fontSize: "16px", border: "none", borderBottom: "1px solid #e2e8f0", cursor: "pointer" } }, "+"),
        h("button", { type: "button", onClick: () => mapInstanceRef.current?.zoomOut(), style: { width: "36px", height: "32px", backgroundColor: "#ffffff", color: "#334155", fontWeight: 700, fontSize: "16px", border: "none", cursor: "pointer" } }, "−")
      )
    ),

    toastMsg && h("div", { style: { position: "absolute", bottom: isMobile ? "86px" : "20px", left: "50%", transform: "translateX(-50%)", zIndex: 500, padding: "8px 16px", borderRadius: "12px", backgroundColor: "#0f172a", color: "#ffffff", fontSize: "12px", fontWeight: 600, boxShadow: "0 6px 20px rgba(0,0,0,0.3)", whiteSpace: "nowrap", maxWidth: "calc(100vw - 24px)", overflow: "hidden", textOverflow: "ellipsis" } }, toastMsg),

    // Selected Autocomplete Place Card (Save to Directory or Route)
    tempPlace &&
      h(
        "div",
        { style: { position: "absolute", bottom: isMobile ? "84px" : "96px", left: isMobile ? "10px" : "16px", right: isMobile ? "10px" : "auto", zIndex: 450, width: isMobile ? "auto" : "320px", borderRadius: "16px", backgroundColor: "#ffffff", color: "#0f172a", border: "1px solid #e2e8f0", padding: "14px", boxShadow: "0 8px 28px rgba(0,0,0,0.22)", display: "flex", flexDirection: "column", gap: "8px" } },
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" } },
          h("div", null,
            h("div", { style: { fontSize: "10px", fontWeight: 700, textTransform: "uppercase", color: "#1a73e8" } }, "Selected Map Place"),
            h("h4", { style: { fontSize: "14px", fontWeight: 700, color: "#0f172a", margin: "2px 0 0" } }, tempPlace.name)
          ),
          h("button", { type: "button", onClick: () => setTempPlace(null), style: { background: "transparent", border: "none", color: "#64748b", cursor: "pointer" } }, "✕")
        ),
        h("p", { style: { fontSize: "12px", color: "#475569", margin: 0 } }, tempPlace.address || tempPlace.subtitle),
        h("div", { style: { display: "flex", gap: "8px", paddingTop: "4px" } },
          h("button", { type: "button", onClick: () => reverseGeocodeAndOpenForm(tempPlace.lat, tempPlace.lng, tempPlace), style: { flex: 1, padding: "8px", borderRadius: "10px", backgroundColor: "#1a73e8", color: "#ffffff", border: "none", fontSize: "12px", fontWeight: 700, cursor: "pointer" } }, "+ Save to Directory"),
          h("button", { type: "button", onClick: () => openDirectionsToPlace(tempPlace), style: { padding: "8px 12px", borderRadius: "10px", backgroundColor: "#f1f5f9", color: "#1e293b", border: "none", fontSize: "12px", fontWeight: 700, cursor: "pointer" } }, "Directions")
        )
      ),

    // Single-Click Compact Floating Card
    floatingLoc && !selectedLoc && (() => {
      const fMeta = resolveLocMeta(floatingLoc);
      const fStatus = computeOpenStatus(floatingLoc.operating_hours, Boolean(floatingLoc.is_24x7));
      const phone = floatingLoc.contact_phone || floatingLoc.supervisor_phone || "";
      const linkedClients = getLinkedClientsForLoc(floatingLoc);
      return h(
        "div",
        { className: "jbc-loc-surface", style: isMobile
          ? { position: "fixed", bottom: "76px", left: "8px", right: "8px", zIndex: 460, borderRadius: "20px", backgroundColor: "#ffffff", color: "#0f172a", border: "1px solid #e2e8f0", boxShadow: "0 12px 34px rgba(0,0,0,0.28)", padding: "12px 14px", display: "flex", flexDirection: "column", gap: "8px" }
          : { position: "absolute", bottom: "22px", left: "50%", transform: "translateX(-50%)", zIndex: 420, width: "370px", maxWidth: "calc(100vw - 32px)", borderRadius: "16px", backgroundColor: "#ffffff", color: "#0f172a", border: "1px solid #e2e8f0", boxShadow: "0 12px 32px rgba(0,0,0,0.25)", padding: "12px 14px", display: "flex", flexDirection: "column", gap: "8px" } },
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" } },
          h("div", null,
            h("div", { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
              h("img", { src: fMeta.icon, alt: fMeta.sub_category, style: { width: "16px", height: "16px", objectFit: "contain" } }),
              h("span", { style: { fontSize: "11px", fontWeight: 700, color: "#334155" } }, fMeta.sub_category),
              h("span", { style: { padding: "1px 7px", borderRadius: "9999px", fontSize: "10px", fontWeight: 800, backgroundColor: fStatus.bg, color: fStatus.text, border: `1px solid ${fStatus.color}44` } }, fStatus.label),
              h("span", { style: { padding: "1px 6px", borderRadius: "6px", fontSize: "10px", fontWeight: 700, backgroundColor: "#eff6ff", color: "#1d4ed8", border: "1px solid #bfdbfe" } }, floatingLoc.truck_access_32ft || "Full Bay"),
              linkedClients.map((cl) => h("span", { key: cl.id, style: { padding: "1px 6px", borderRadius: "6px", fontSize: "10px", fontWeight: 700, backgroundColor: "#eef2ff", color: "#4338ca", border: "1px solid #c7d2fe" } }, `🏢 ${cl.name}`))
            ),
            h("div", { style: { fontSize: "15px", fontWeight: 800, color: "#0f172a", marginTop: "4px" } }, floatingLoc.name)
          ),
          h("button", { type: "button", onClick: () => { setFloatingLoc(null); setLoadContactMenuOpen(false); }, style: { border: "none", background: "transparent", color: "#64748b", cursor: "pointer", fontSize: "14px" } }, "✕")
        ),
        loadContactMenuOpen && linkedClients.length > 0 && h("div", { style: { borderRadius: "10px", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", padding: "8px", display: "flex", flexDirection: "column", gap: "5px", maxHeight: "175px", overflowY: "auto" } },
          h("div", { style: { fontSize: "10px", fontWeight: 800, textTransform: "uppercase", color: "#4338ca" } }, "Select Broker / Client to Call for Load"),
          linkedClients.map((cl) => h("div", { key: cl.id, style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", backgroundColor: "#ffffff", padding: "6px 8px", borderRadius: "8px", border: "1px solid #e2e8f0" } },
            h("div", { style: { minWidth: 0, flex: 1 } },
              h("div", { style: { fontSize: "11px", fontWeight: 700, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, cl.name),
              h("div", { style: { fontSize: "10px", color: "#64748b" } }, [cl.contact_person, cl.phone || "No phone saved"].filter(Boolean).join(" · "))
            ),
            cl.phone
              ? h("a", { href: `tel:${cl.phone}`, style: { padding: "4px 10px", borderRadius: "8px", backgroundColor: "#16a34a", color: "#ffffff", textDecoration: "none", fontSize: "11px", fontWeight: 700, whiteSpace: "nowrap", flexShrink: 0 } }, "📞 Call")
              : h("span", { style: { fontSize: "10px", color: "#94a3b8", whiteSpace: "nowrap" } }, "No #")
          ))
        ),
        h("div", { style: { display: "flex", flexDirection: "column", gap: "6px" } },
          linkedClients.length > 0 && h("button", { type: "button", onClick: () => setLoadContactMenuOpen((v) => !v), style: { width: "100%", height: "34px", padding: "0 12px", borderRadius: "10px", backgroundColor: loadContactMenuOpen ? "#0f172a" : "#0ea5e9", color: "#ffffff", border: "none", fontSize: "11px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", whiteSpace: "nowrap" } }, `📞 Contact for Load (${linkedClients.length}) ${loadContactMenuOpen ? "▴" : "▾"}`),
          h("div", { style: { display: "flex", gap: "6px" } },
            fMeta.parent_category === "FREIGHT_SITE" && h("button", { type: "button", onClick: () => handleCreateTripFromLoc(floatingLoc), style: { flex: 1, height: "34px", padding: "0 8px", borderRadius: "10px", backgroundColor: "#4f46e5", color: "#ffffff", border: "none", fontSize: "11px", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" } }, "🚛 Trip"),
            phone && h("a", { href: `tel:${phone}`, style: { flex: 1, height: "34px", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 8px", borderRadius: "10px", backgroundColor: "#16a34a", color: "#ffffff", textDecoration: "none", fontSize: "11px", fontWeight: 700, whiteSpace: "nowrap" } }, "📞 Gate"),
            h("a", { href: `https://wa.me/?text=${encodeURIComponent(buildShareText(floatingLoc))}`, target: "_blank", rel: "noreferrer", style: { flex: 1, height: "34px", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 8px", borderRadius: "10px", backgroundColor: "#0d9488", color: "#ffffff", textDecoration: "none", fontSize: "11px", fontWeight: 700, whiteSpace: "nowrap" } }, "💬 WA"),
            h("button", { type: "button", onClick: () => { setSendDriverLoc(floatingLoc); setSelectedDriverId(""); }, title: "Send Location Pin to Driver", style: { flex: 1, height: "34px", padding: "0 8px", borderRadius: "10px", backgroundColor: "#0284c7", color: "#ffffff", border: "none", fontSize: "11px", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" } }, "🚛 Driver"),
            h("button", { type: "button", onClick: handlePrintMap, title: "Print Map & Directions", style: { height: "34px", padding: "0 10px", borderRadius: "10px", backgroundColor: "#0f172a", color: "#ffffff", border: "none", fontSize: "11px", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" } }, "🖨️ Print"),
            h("button", { type: "button", onClick: () => { setSelectedLoc(floatingLoc); setFloatingLoc(null); setLoadContactMenuOpen(false); }, style: { flex: 1, height: "34px", padding: "0 8px", borderRadius: "10px", backgroundColor: "#1a73e8", color: "#ffffff", border: "none", fontSize: "11px", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" } }, "Details →")
          )
        )
      );
    })(),

    // Right Slide-Over Drawer (Desktop) / Full-Width Bottom Sheet (Mobile)
    selectedLoc &&
      h(
        "div",
        { className: "jbc-loc-surface", style: isMobile
          ? { position: "fixed", left: 0, right: 0, bottom: 0, height: "85dvh", zIndex: 520, width: "100%", borderRadius: "22px 22px 0 0", backgroundColor: "#ffffff", color: "#0f172a", borderTop: "1px solid #e2e8f0", boxShadow: "0 -10px 34px rgba(0,0,0,0.3)", display: "flex", flexDirection: "column", overflow: "hidden" }
          : { position: "absolute", top: "64px", right: "14px", bottom: "96px", zIndex: 400, width: "360px", maxWidth: "calc(100vw - 28px)", borderRadius: "18px", backgroundColor: "#ffffff", color: "#0f172a", border: "1px solid #e2e8f0", boxShadow: "0 10px 30px rgba(0,0,0,0.22)", display: "flex", flexDirection: "column", overflow: "hidden" } },
        isMobile && h("div", { style: { display: "flex", justifyContent: "center", paddingTop: "8px", paddingBottom: "2px", flexShrink: 0 } },
          h("div", { style: { width: "40px", height: "4px", borderRadius: "9999px", backgroundColor: "#cbd5e1" } })
        ),
        h("div", { style: { padding: "14px 16px", borderBottom: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" } },
          h("div", null,
            h("div", { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } },
              h("span", { style: { padding: "2px 8px", borderRadius: "6px", fontSize: "10px", fontWeight: 700, textTransform: "uppercase", border: `1px solid ${(CAT_META[selectedLoc.category]?.color || "#4f46e5")}55`, color: CAT_META[selectedLoc.category]?.color || "#4f46e5", backgroundColor: (CAT_META[selectedLoc.category]?.color || "#4f46e5") + "14" } }, CAT_META[selectedLoc.category]?.label || selectedLoc.category),
              h("span", { style: { fontSize: "12px", fontWeight: 700, color: "#f59e0b" } }, `★ ${selectedLoc.internal_rating || 4.5} / 5`),
              h("span", { style: { padding: "2px 8px", borderRadius: "9999px", fontSize: "10px", fontWeight: 700, backgroundColor: openStatus?.isOpen ? "#ecfdf5" : "#fff1f2", color: openStatus?.isOpen ? "#047857" : "#be123c" } }, `${openStatus?.label} · ${openStatus?.detail}`)
            ),
            h("h3", { style: { fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: "6px 0 0" } }, selectedLoc.name),
            selectedLoc.address && h("p", { style: { fontSize: "11px", color: "#64748b", margin: "3px 0 0" } }, selectedLoc.address)
          ),
          h("button", { type: "button", onClick: () => setSelectedLoc(null), style: { background: "transparent", border: "none", color: "#64748b", fontSize: "14px", cursor: "pointer" } }, "✕")
        ),
        h("div", { style: { flex: 1, overflowY: "auto", padding: isMobile ? "14px 16px 86px" : "14px 16px", display: "flex", flexDirection: "column", gap: "12px", fontSize: "12px" } },
          // Action Strip: Directions, Call, Share, WhatsApp
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "6px" } },
            h("button", {
              type: "button",
              onClick: () => openDirectionsToPlace(selectedLoc),
              style: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "3px", padding: "8px 4px", borderRadius: "12px", backgroundColor: "#1a73e8", color: "#ffffff", border: "none", fontWeight: 700, fontSize: "11px", cursor: "pointer" }
            }, h("span", null, "🧭"), h("span", null, "Directions")),
            selectedLoc.contact_phone || selectedLoc.supervisor_phone
              ? h("a", {
                  href: `tel:${selectedLoc.contact_phone || selectedLoc.supervisor_phone}`,
                  style: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "3px", padding: "8px 4px", borderRadius: "12px", backgroundColor: "#16a34a", color: "#ffffff", textDecoration: "none", fontWeight: 700, fontSize: "11px" }
                }, h("span", null, "📞"), h("span", null, "Call"))
              : h("button", {
                  type: "button",
                  onClick: () => { setEditingLocId(selectedLoc.id); setFormState({ ...selectedLoc, operating_hours: selectedLoc.operating_hours || DEFAULT_HOURS }); setFormOpen(true); },
                  style: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "3px", padding: "8px 4px", borderRadius: "12px", backgroundColor: "#f1f5f9", color: "#64748b", border: "none", fontWeight: 600, fontSize: "11px", cursor: "pointer" }
                }, h("span", null, "📞"), h("span", null, "Add Call")),
            h("button", {
              type: "button",
              onClick: async () => {
                const txt = buildShareText(selectedLoc);
                if (navigator.share) { try { await navigator.share({ title: selectedLoc.name, text: txt }); return; } catch (_) {} }
                try { await navigator.clipboard.writeText(txt); showNotice("Copied pin & details!"); } catch (_) {}
              },
              style: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "3px", padding: "8px 4px", borderRadius: "12px", backgroundColor: "#f1f5f9", color: "#1e293b", border: "none", fontWeight: 700, fontSize: "11px", cursor: "pointer" }
            }, h("span", null, "📋"), h("span", null, "Share")),
            h("a", {
              href: `https://wa.me/?text=${encodeURIComponent(buildShareText(selectedLoc))}`,
              target: "_blank",
              rel: "noreferrer",
              style: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "3px", padding: "8px 4px", borderRadius: "12px", backgroundColor: "#0d9488", color: "#ffffff", textDecoration: "none", fontWeight: 700, fontSize: "11px" }
            }, h("span", null, "💬"), h("span", null, "WhatsApp")),
            h("button", {
              type: "button",
              onClick: () => { setSendDriverLoc(selectedLoc); setSelectedDriverId(""); },
              style: { gridColumn: "1 / -1", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: "9px 10px", borderRadius: "12px", backgroundColor: "#0284c7", color: "#ffffff", border: "none", fontWeight: 700, fontSize: "12px", cursor: "pointer" }
            }, "🚛 Send Location Pin to Driver (WhatsApp)")
          ),

          selectedLoc.linked_contact_id && h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 10px", borderRadius: "10px", backgroundColor: "#ecfeff", border: "1px solid #a5f3fc", color: "#0e7490", fontSize: "11px", fontWeight: 700 } },
            h("span", null, "👤 Linked to Contacts Directory"),
            h("a", { href: "/contacts", style: { color: "#0284c7", textDecoration: "underline", fontWeight: 800 } }, "Open Contacts →")
          ),

          (() => {
            const linkedClients = getLinkedClientsForLoc(selectedLoc);
            if (linkedClients.length === 0) return null;
            return h("div", { style: { borderRadius: "12px", backgroundColor: "#eef2ff", border: "1px solid #c7d2fe", padding: "10px", display: "flex", flexDirection: "column", gap: "6px" } },
              h("div", { style: { fontSize: "10px", fontWeight: 800, textTransform: "uppercase", color: "#3730a3" } }, `📞 Contact for Load (${linkedClients.length} Linked Broker${linkedClients.length > 1 ? "s" : ""} / Client${linkedClients.length > 1 ? "s" : ""})`),
              linkedClients.map((cl) => h("div", { key: cl.id, style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", backgroundColor: "#ffffff", padding: "6px 8px", borderRadius: "8px", border: "1px solid #e0e7ff" } },
                h("div", { style: { minWidth: 0, flex: 1 } },
                  h("div", { style: { fontSize: "12px", fontWeight: 700, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, cl.name),
                  h("div", { style: { fontSize: "10px", color: "#64748b" } }, [cl.contact_person, cl.phone || "No phone in Clients"].filter(Boolean).join(" · "))
                ),
                cl.phone
                  ? h("div", { style: { display: "flex", gap: "4px", shrink: 0 } },
                      h("a", { href: `tel:${cl.phone}`, style: { padding: "4px 9px", borderRadius: "7px", backgroundColor: "#16a34a", color: "#ffffff", textDecoration: "none", fontSize: "11px", fontWeight: 700 } }, "📞 Call"),
                      h("a", { href: `https://wa.me/${cl.phone.replace(/\D/g, "").length === 10 ? "91" + cl.phone.replace(/\D/g, "") : cl.phone.replace(/\D/g, "")}`, target: "_blank", rel: "noreferrer", style: { padding: "4px 7px", borderRadius: "7px", backgroundColor: "#0d9488", color: "#ffffff", textDecoration: "none", fontSize: "11px", fontWeight: 700 } }, "💬")
                    )
                  : h("span", { style: { fontSize: "10px", color: "#94a3b8" } }, "No phone")
              ))
            );
          })(),

          // Contacts Grid: Gate Contact + Supervisor Contact
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" } },
            h("div", { style: { borderRadius: "12px", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", padding: "10px" } },
              h("div", { style: { fontSize: "10px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" } }, "Gate Contact"),
              h("div", { style: { fontSize: "12px", fontWeight: 700, color: "#0f172a", marginTop: "2px" } }, selectedLoc.contact_name || "Not added"),
              selectedLoc.contact_phone
                ? h("a", { href: `tel:${selectedLoc.contact_phone}`, style: { fontSize: "11px", color: "#1a73e8", fontWeight: 600, textDecoration: "none" } }, `📞 ${selectedLoc.contact_phone}`)
                : h("div", { style: { fontSize: "11px", color: "#94a3b8" } }, "No phone")
            ),
            h("div", { style: { borderRadius: "12px", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", padding: "10px" } },
              h("div", { style: { fontSize: "10px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" } }, "Supervisor Contact"),
              h("div", { style: { fontSize: "12px", fontWeight: 700, color: "#0f172a", marginTop: "2px" } }, selectedLoc.supervisor_name || "Not added"),
              selectedLoc.supervisor_phone
                ? h("a", { href: `tel:${selectedLoc.supervisor_phone}`, style: { fontSize: "11px", color: "#1a73e8", fontWeight: 600, textDecoration: "none" } }, `📞 ${selectedLoc.supervisor_phone}`)
                : h("div", { style: { fontSize: "11px", color: "#94a3b8" } }, "No phone")
            )
          ),

          // Rating & Halting
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" } },
            h("div", { style: { borderRadius: "12px", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", padding: "10px" } },
              h("div", { style: { fontSize: "10px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" } }, "Rating"),
              h("div", { style: { fontSize: "13px", fontWeight: 700, color: "#f59e0b", marginTop: "2px" } }, `${"★".repeat(Math.round(Number(selectedLoc.internal_rating || 4.5)))} (${selectedLoc.internal_rating || 4.5})`)
            ),
            h("div", { style: { borderRadius: "12px", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", padding: "10px" } },
              h("div", { style: { fontSize: "10px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" } }, "Avg Halting"),
              h("div", { style: { fontSize: "13px", fontWeight: 700, color: "#0f172a", marginTop: "2px" } }, formatHaltingMins(selectedLoc.avg_halting_mins))
            )
          ),

          // Timings
          h("div", { style: { borderRadius: "12px", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", padding: "10px" } },
            h("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: "6px" } },
              h("span", { style: { fontSize: "10px", fontWeight: 700, textTransform: "uppercase", color: "#64748b" } }, "Timings & Hours"),
              h("span", { style: { fontSize: "10px", fontWeight: 700, color: openStatus?.isOpen ? "#047857" : "#be123c" } }, openStatus?.label)
            ),
            h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 12px", fontSize: "11px" } },
              DAYS.map((dy) => {
                const slot = (selectedLoc.operating_hours || DEFAULT_HOURS)[dy.key];
                return h("div", { key: dy.key, style: { display: "flex", justifyContent: "space-between" } },
                  h("span", { style: { fontWeight: 600, color: "#64748b" } }, dy.label),
                  h("span", { style: { fontFamily: "monospace", color: "#0f172a" } }, slot?.closed ? "Closed" : `${slot?.open || "09:00"}–${slot?.close || "19:00"}`)
                );
              })
            )
          ),

          h("div", { style: { borderRadius: "12px", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", padding: "10px", display: "flex", flexDirection: "column", gap: "6px" } },
            h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
              h("span", { style: { fontSize: "10px", fontWeight: 700, textTransform: "uppercase", color: "#64748b" } }, "Operational Notes"),
              h("button", { type: "button", onClick: handleSaveNotes, disabled: savingNotes, style: { padding: "3px 8px", borderRadius: "6px", border: "none", backgroundColor: "#1a73e8", color: "#ffffff", fontSize: "10px", fontWeight: 700, cursor: "pointer" } }, savingNotes ? "Saving..." : "Save Notes")
            ),
            h("textarea", { rows: 2, value: editingNotes, onChange: (ev) => setEditingNotes(ev.target.value), placeholder: "Add gate instructions, landmark, or vendor notes...", style: { width: "100%", padding: "6px 8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#ffffff", color: "#0f172a", fontSize: "12px" } }),
            Array.isArray(selectedLoc.specialty_tags) && selectedLoc.specialty_tags.length > 0 && h("div", { style: { display: "flex", gap: "4px", flexWrap: "wrap" } },
              selectedLoc.specialty_tags.map((tg, idx) => h("span", { key: idx, style: { padding: "2px 6px", borderRadius: "6px", backgroundColor: "#eef2ff", color: "#4338ca", fontSize: "10px", fontWeight: 700 } }, tg))
            )
          ),

          (() => {
            const sMeta = resolveLocMeta(selectedLoc);
            if (sMeta.parent_category !== "REPAIR_SERVICE" && sMeta.parent_category !== "SPARES_NETWORK") return null;
            return h("div", { style: { borderRadius: "12px", backgroundColor: "#fff7ed", border: "1px solid #fed7aa", padding: "10px", display: "flex", flexDirection: "column", gap: "6px" } },
              h("div", { style: { fontSize: "10px", fontWeight: 800, textTransform: "uppercase", color: "#9a3412" } }, "🔧 Vendor Spend History (Expenses & Maintenance)"),
              vendorLoading
                ? h("div", { style: { fontSize: "11px", color: "#9a3412" } }, "Loading spend history...")
                : vendorHistory
                  ? h("div", { style: { display: "flex", flexDirection: "column", gap: "6px" } },
                      h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px", textAlign: "center" } },
                        h("div", { style: { backgroundColor: "#ffffff", borderRadius: "8px", padding: "6px", border: "1px solid #ffedd5" } },
                          h("div", { style: { fontSize: "9px", color: "#9a3412", fontWeight: 700 } }, "LIFETIME SPEND"),
                          h("div", { style: { fontSize: "13px", fontWeight: 800, color: "#0f172a" } }, `₹${Number(vendorHistory.totalSpend || 0).toLocaleString("en-IN")}`)
                        ),
                        h("div", { style: { backgroundColor: "#ffffff", borderRadius: "8px", padding: "6px", border: "1px solid #ffedd5" } },
                          h("div", { style: { fontSize: "9px", color: "#9a3412", fontWeight: 700 } }, "VISITS"),
                          h("div", { style: { fontSize: "13px", fontWeight: 800, color: "#0f172a" } }, String(vendorHistory.visitCount || 0))
                        ),
                        h("div", { style: { backgroundColor: "#ffffff", borderRadius: "8px", padding: "6px", border: "1px solid #ffedd5" } },
                          h("div", { style: { fontSize: "9px", color: "#9a3412", fontWeight: 700 } }, "LAST VISIT"),
                          h("div", { style: { fontSize: "11px", fontWeight: 800, color: "#0f172a" } }, vendorHistory.lastVisitDate ? String(vendorHistory.lastVisitDate).slice(0, 10) : "None")
                        )
                      ),
                      Array.isArray(vendorHistory.recentEntries) && vendorHistory.recentEntries.length > 0 && h("div", { style: { display: "flex", flexDirection: "column", gap: "4px" } },
                        vendorHistory.recentEntries.map((ent) => h("div", { key: ent.id, style: { display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "#ffffff", padding: "5px 8px", borderRadius: "6px", border: "1px solid #ffedd5", fontSize: "11px" } },
                          h("div", { style: { minWidth: 0, flex: 1 } },
                            h("div", { style: { fontWeight: 700, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, ent.description),
                            h("div", { style: { fontSize: "10px", color: "#64748b" } }, `${String(ent.date || "").slice(0, 10)} · ${ent.source}${ent.truck_number ? " · " + ent.truck_number : ""}`)
                          ),
                          h("strong", { style: { color: "#c2410c", marginLeft: "6px" } }, `₹${Number(ent.amount || 0).toLocaleString("en-IN")}`)
                        ))
                      )
                    )
                  : h("div", { style: { fontSize: "11px", color: "#9a3412" } }, "No expense or repair logs matched yet.")
            );
          })(),

          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", paddingTop: "4px" } },
            resolveLocMeta(selectedLoc).parent_category === "FREIGHT_SITE" && h("button", { type: "button", onClick: () => handleCreateTripFromLoc(selectedLoc), style: { padding: "9px", borderRadius: "10px", backgroundColor: "#16a34a", color: "#ffffff", border: "none", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" } }, "🚛 Create Trip"),
            h("button", { type: "button", onClick: () => handleUseInRoute(selectedLoc), style: { gridColumn: resolveLocMeta(selectedLoc).parent_category === "FREIGHT_SITE" ? "auto" : "span 2", padding: "9px", borderRadius: "10px", backgroundColor: "#4f46e5", color: "#ffffff", border: "none", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" } }, "🛣️ Use in Route"),
            h("button", { type: "button", onClick: () => { setEditingLocId(selectedLoc.id); setFormState({ ...selectedLoc, linked_clients: getLinkedClientsForLoc(selectedLoc), supervisor_name: selectedLoc.supervisor_name || "", supervisor_phone: selectedLoc.supervisor_phone || "", operating_hours: selectedLoc.operating_hours || DEFAULT_HOURS }); setFormOpen(true); }, style: { padding: "8px 12px", borderRadius: "10px", backgroundColor: "#f1f5f9", color: "#b45309", border: "1px solid #e2e8f0", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" } }, "✏️ Edit"),
            h("button", { type: "button", onClick: () => handleDeleteLoc(selectedLoc), style: { padding: "8px 12px", borderRadius: "10px", backgroundColor: "#fff1f2", color: "#be123c", border: "1px solid #fecdd3", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" } }, "🗑️ Delete")
          )
        )
      ),

    // Send Location to Driver Modal
    sendDriverLoc &&
      (() => {
        const drv = driversList.find((x) => x.id === selectedDriverId);
        const rawPh = String(drv?.phone || drv?.mobile || drv?.contact || drv?.whatsapp || drv?.phone_number || "").replace(/\D/g, "");
        const waPh = rawPh.length === 10 ? "91" + rawPh : rawPh;
        const msgText = buildShareText(sendDriverLoc);
        return h(
          "div",
          { className: "jbc-no-print", style: { position: "fixed", inset: 0, zIndex: 9999, backgroundColor: "rgba(15,23,42,0.65)", backdropFilter: "blur(3px)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" } },
          h("div", { className: "jbc-loc-modal", style: { backgroundColor: "#ffffff", color: "#0f172a", borderRadius: "18px", maxWidth: "460px", width: "100%", padding: "20px", display: "flex", flexDirection: "column", gap: "12px", fontSize: "12px", boxShadow: "0 20px 50px rgba(0,0,0,0.3)" } },
            h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f1f5f9", paddingBottom: "10px" } },
              h("h3", { style: { fontSize: "15px", fontWeight: 800, color: "#0f172a", margin: 0 } }, "🚛 Send Location Pin to Driver"),
              h("button", { type: "button", onClick: () => setSendDriverLoc(null), style: { background: "transparent", border: "none", color: "#64748b", fontSize: "16px", cursor: "pointer" } }, "✕")
            ),
            h("div", { style: { padding: "8px 10px", borderRadius: "10px", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", fontWeight: 700, color: "#0f172a" } }, `📍 ${sendDriverLoc.name}${sendDriverLoc.city ? ` (${sendDriverLoc.city})` : ""}`),
            h("div", { style: { display: "flex", flexDirection: "column", gap: "6px" } },
              h("label", { style: { fontSize: "11px", fontWeight: 700, color: "#475569" } }, "Select Active Driver"),
              h("select", {
                value: selectedDriverId,
                onChange: (ev) => setSelectedDriverId(ev.target.value),
                style: { width: "100%", height: "38px", borderRadius: "10px", padding: "0 10px", fontSize: "12px" }
              },
                h("option", { value: "" }, "-- Choose Driver --"),
                driversList.map((d0) => h("option", { key: d0.id, value: d0.id }, `${d0.name || d0.full_name} · ${d0.phone || d0.mobile || d0.whatsapp || ""}`))
              )
            ),
            h("div", { style: { padding: "10px", borderRadius: "10px", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "11px", color: "#334155", whiteSpace: "pre-wrap", maxHeight: "170px", overflowY: "auto", lineHeight: 1.45 } }, msgText),
            h("div", { style: { display: "flex", gap: "8px", justifyContent: "flex-end", paddingTop: "4px" } },
              h("button", { type: "button", onClick: () => setSendDriverLoc(null), style: { padding: "8px 14px", borderRadius: "10px", border: "1px solid #cbd5e1", backgroundColor: "#ffffff", color: "#334155", fontWeight: 700, cursor: "pointer" } }, "Cancel"),
              h("button", {
                type: "button",
                onClick: async () => { try { await navigator.clipboard.writeText(msgText); showNotice("Copied pin message!"); } catch (_) {} },
                style: { padding: "8px 14px", borderRadius: "10px", border: "1px solid #cbd5e1", backgroundColor: "#f1f5f9", color: "#0f172a", fontWeight: 700, cursor: "pointer" }
              }, "📋 Copy"),
              h("a", {
                href: waPh ? `https://wa.me/${waPh}?text=${encodeURIComponent(msgText)}` : `https://wa.me/?text=${encodeURIComponent(msgText)}`,
                target: "_blank",
                rel: "noreferrer",
                onClick: () => setTimeout(() => setSendDriverLoc(null), 300),
                style: { padding: "8px 16px", borderRadius: "10px", backgroundColor: "#0d9488", color: "#ffffff", textDecoration: "none", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "5px" }
              }, waPh ? `💬 Send to ${drv?.name || "Driver"}` : "💬 Open WhatsApp")
            )
          )
        );
      })(),

    // Save / Edit Modal
    formOpen &&
      h(
        "div",
        { style: { position: "fixed", inset: 0, zIndex: 9999, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" } },
        h(
          "form",
          { className: "jbc-loc-modal", onSubmit: handleSaveForm, style: { backgroundColor: "#ffffff", color: "#1e293b", borderRadius: "18px", maxWidth: "600px", width: "100%", maxHeight: "90vh", overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: "12px", fontSize: "12px", boxShadow: "0 20px 50px rgba(0,0,0,0.3)" } },
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f1f5f9", paddingBottom: "10px" } },
            h("h3", { style: { fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 } }, editingLocId ? "Edit Custom Location" : "Save to Locations Directory"),
            h("button", { type: "button", onClick: () => setFormOpen(false), style: { background: "transparent", border: "none", color: "#64748b", fontSize: "16px", cursor: "pointer" } }, "✕")
          ),
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" } },
            h("div", { style: { padding: "8px 10px", borderRadius: "10px", backgroundColor: "#eef2ff", border: "1px solid #c7d2fe", display: "flex", flexDirection: "column", gap: "6px" } },
              h("label", { style: { display: "block", fontSize: "11px", fontWeight: 700, color: "#3730a3" } }, "🏢 Link B2B Clients / Brokers (Multi-Select)"),
              h("select", {
                value: "",
                onChange: (ev) => {
                  const clId = ev.target.value;
                  if (!clId) return;
                  const cl = dirClients.find((x) => x.id === clId);
                  if (!cl) return;
                  const cur = Array.isArray(formState.linked_clients) ? formState.linked_clients : [];
                  if (cur.some((x) => x.id === clId)) return;
                  const rawPhone = cl.phone || cl.mobile || cl.contact_number || cl.phone_number || "";
                  const phone = String(rawPhone).split(/[,;\/\n]+/)[0]?.trim() || "";
                  const nextList = [...cur, { id: cl.id, name: cl.company_name || cl.client_name || "Client", phone, contact_person: cl.contact_person || "" }];
                  setFormState({
                    ...formState,
                    linked_clients: nextList,
                    linked_client_id: nextList[0]?.id || "",
                    linked_client_name: nextList[0]?.name || ""
                  });
                },
                style: { width: "100%", height: "34px", padding: "0 8px", borderRadius: "8px", fontSize: "12px" }
              },
                h("option", { value: "" }, dirClients.length > 0 ? `+ Add Client / Broker (${dirClients.length})...` : "-- No Clients Loaded --"),
                dirClients.filter((cl) => !(formState.linked_clients || []).some((x) => x.id === cl.id)).map((cl) => h("option", { key: cl.id, value: cl.id }, cl.company_name || cl.client_name || "Client"))
              ),
              Array.isArray(formState.linked_clients) && formState.linked_clients.length > 0 && h("div", { style: { display: "flex", flexWrap: "wrap", gap: "4px" } },
                formState.linked_clients.map((cl) => h("span", { key: cl.id, style: { display: "inline-flex", alignItems: "center", gap: "4px", padding: "2px 7px", borderRadius: "9999px", backgroundColor: "#ffffff", border: "1px solid #a5b4fc", color: "#3730a3", fontSize: "10px", fontWeight: 700 } },
                  `🏢 ${cl.name}`,
                  h("button", {
                    type: "button",
                    onClick: () => {
                      const nextList = (formState.linked_clients || []).filter((x) => x.id !== cl.id);
                      setFormState({
                        ...formState,
                        linked_clients: nextList,
                        linked_client_id: nextList[0]?.id || "",
                        linked_client_name: nextList[0]?.name || ""
                      });
                    },
                    style: { border: "none", background: "transparent", color: "#be123c", cursor: "pointer", fontWeight: 800, padding: 0, fontSize: "11px" }
                  }, "×")
                ))
              )
            ),
            h("div", { style: { padding: "8px 10px", borderRadius: "10px", backgroundColor: "#f0f9ff", border: "1px solid #bae6fd" } },
              h("label", { style: { display: "block", fontSize: "11px", fontWeight: 700, color: "#0369a1", marginBottom: "4px" } }, "👤 Link Contact (Optional)"),
              h("select", {
                value: formState.linked_contact_id || "",
                onChange: (ev) => {
                  const cid = ev.target.value;
                  const ct = dirContacts.find((x) => x.id === cid);
                  if (!ct) {
                    setFormState({ ...formState, linked_contact_id: "" });
                    return;
                  }
                  const txt = `${ct.main_group || ""} ${ct.primary_category || ct.contact_type || ""}`.toLowerCase();
                  let autoCat = formState.category || "WAREHOUSE";
                  if (txt.includes("fuel") || txt.includes("diesel") || txt.includes("petrol")) autoCat = "FUEL_PUMP";
                  else if (txt.includes("repair") || txt.includes("mechanic") || txt.includes("electrician") || txt.includes("puncture") || txt.includes("showroom") || txt.includes("spare") || txt.includes("service")) autoCat = "SERVICE_CENTER";
                  else if (txt.includes("warehouse") || txt.includes("godown")) autoCat = "WAREHOUSE";
                  else if (txt.includes("industry") || txt.includes("factory")) autoCat = "INDUSTRY";
                  else if (txt.includes("hub")) autoCat = "HUB";
                  else if (txt.includes("client") || txt.includes("corporate")) autoCat = "CLIENT_SITE";
                  setFormState({
                    ...formState,
                    linked_contact_id: cid,
                    name: formState.name || ct.company_name || ct.organisation_name || "",
                    category: autoCat,
                    contact_name: formState.contact_name || ct.contact_person || ct.company_name || "",
                    contact_phone: formState.contact_phone || (ct.phone_number || "").split(/[,;\/\n]+/)[0]?.trim() || "",
                    address: formState.address || ct.physical_address || "",
                    city: formState.city || ct.city || ""
                  });
                },
                style: { width: "100%", height: "34px", padding: "0 8px", borderRadius: "8px", fontSize: "12px" }
              },
                h("option", { value: "" }, dirContacts.length > 0 ? `-- Select Contact (${dirContacts.length}) --` : "-- No Contacts Loaded --"),
                dirContacts.map((ct) => h("option", { key: ct.id, value: ct.id }, `${ct.company_name || ct.contact_person || "Contact"}${ct.primary_category ? " (" + ct.primary_category + ")" : ""}`))
              )
            )
          ),
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" } },
            h("div", null,
              h("label", { style: { display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" } }, "Facility / Vendor Name*"),
              h("input", { required: true, value: formState.name, onChange: (ev) => setFormState({ ...formState, name: ev.target.value }), style: { width: "100%", height: "36px", padding: "0 10px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#ffffff", color: "#0f172a" } })
            ),
            h("div", null,
              h("label", { style: { display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" } }, "Category / Sub-Type*"),
              h("select", {
                value: formState.sub_category || resolveLocMeta(formState).sub_category,
                onChange: (ev) => {
                  const subId = ev.target.value;
                  const sub = SUB_META[subId] || SUBCATEGORIES[0];
                  setFormState({ ...formState, sub_category: sub.id, parent_category: sub.parent, category: sub.legacy });
                },
                style: { width: "100%", height: "36px", padding: "0 10px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#ffffff", color: "#0f172a" }
              },
                PARENT_CATEGORIES.filter((p) => p.id !== "ALL").map((p) =>
                  h("optgroup", { key: p.id, label: p.label },
                    SUBCATEGORIES.filter((s) => s.parent === p.id).map((s) => h("option", { key: s.id, value: s.id }, s.id))
                  )
                )
              )
            )
          ),
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", alignItems: "end" } },
            h("div", null,
              h("label", { style: { display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" } }, "32ft Truck Access"),
              h("select", { value: formState.truck_access_32ft || "Full Bay", onChange: (ev) => setFormState({ ...formState, truck_access_32ft: ev.target.value }), style: { width: "100%", height: "34px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#ffffff", color: "#0f172a" } },
                h("option", { value: "Full Bay" }, "Full Bay"),
                h("option", { value: "Highway Shoulder" }, "Highway Shoulder"),
                h("option", { value: "Two-Wheeler Pickup Only" }, "Two-Wheeler Pickup Only")
              )
            ),
            h("div", null,
              h("label", { style: { display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" } }, "Specialty Tags"),
              h("input", { value: Array.isArray(formState.specialty_tags) ? formState.specialty_tags.join(", ") : (formState.specialty_tags || ""), onChange: (ev) => setFormState({ ...formState, specialty_tags: ev.target.value }), placeholder: "e.g. BharatBenz, Air Brake", style: { width: "100%", height: "34px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#ffffff", color: "#0f172a" } })
            ),
            h("label", { style: { display: "flex", alignItems: "center", gap: "6px", height: "34px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", cursor: "pointer", fontWeight: 700, color: "#0f172a" } },
              h("input", { type: "checkbox", checked: Boolean(formState.is_24x7), onChange: (ev) => setFormState({ ...formState, is_24x7: ev.target.checked }) }),
              "24/7 Open"
            )
          ),
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" } },
            h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#64748b", marginBottom: "4px" } }, "City"), h("input", { value: formState.city, onChange: (ev) => setFormState({ ...formState, city: ev.target.value }), style: { width: "100%", height: "34px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#0f172a" } })),
            h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#64748b", marginBottom: "4px" } }, "State"), h("input", { value: formState.state, onChange: (ev) => setFormState({ ...formState, state: ev.target.value }), style: { width: "100%", height: "34px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#0f172a" } })),
            h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#64748b", marginBottom: "4px" } }, "Pincode"), h("input", { value: formState.pincode, onChange: (ev) => setFormState({ ...formState, pincode: ev.target.value }), style: { width: "100%", height: "34px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#0f172a" } }))
          ),
          h("div", null,
            h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#64748b", marginBottom: "4px" } }, "Full Address"),
            h("input", { value: formState.address, onChange: (ev) => setFormState({ ...formState, address: ev.target.value }), style: { width: "100%", height: "34px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#0f172a" } })
          ),
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" } },
            h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#64748b", marginBottom: "4px" } }, "Gate Contact Name"), h("input", { value: formState.contact_name, onChange: (ev) => setFormState({ ...formState, contact_name: ev.target.value }), style: { width: "100%", height: "34px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#0f172a" } })),
            h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#64748b", marginBottom: "4px" } }, "Gate Phone"), h("input", { value: formState.contact_phone, onChange: (ev) => setFormState({ ...formState, contact_phone: ev.target.value }), style: { width: "100%", height: "34px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#0f172a" } }))
          ),
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" } },
            h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#64748b", marginBottom: "4px" } }, "Supervisor Name"), h("input", { value: formState.supervisor_name || "", onChange: (ev) => setFormState({ ...formState, supervisor_name: ev.target.value }), style: { width: "100%", height: "34px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#0f172a" } })),
            h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#64748b", marginBottom: "4px" } }, "Supervisor Phone"), h("input", { value: formState.supervisor_phone || "", onChange: (ev) => setFormState({ ...formState, supervisor_phone: ev.target.value }), style: { width: "100%", height: "34px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#0f172a" } }))
          ),
          h("div", { style: { borderRadius: "12px", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", padding: "10px", display: "flex", flexDirection: "column", gap: "8px" } },
            h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" } },
              h("span", { style: { fontSize: "11px", fontWeight: 800, color: "#0f172a" } }, "🕒 Weekly Schedule (Sun – Sat)"),
              h("div", { style: { display: "flex", gap: "4px", flexWrap: "wrap" } },
                h("button", {
                  type: "button",
                  onClick: () => {
                    const next = {};
                    DAYS.forEach((dy) => { next[dy.key] = { open: "00:00", close: "23:59", closed: false }; });
                    setFormState({ ...formState, operating_hours: next, is_24x7: true });
                  },
                  style: { padding: "3px 8px", borderRadius: "6px", border: "1px solid #a7f3d0", backgroundColor: "#ecfdf5", color: "#047857", fontSize: "10px", fontWeight: 700, cursor: "pointer" }
                }, "24/7 All Days"),
                h("button", {
                  type: "button",
                  onClick: () => {
                    setFormState({ ...formState, operating_hours: DEFAULT_HOURS, is_24x7: false });
                  },
                  style: { padding: "3px 8px", borderRadius: "6px", border: "1px solid #cbd5e1", backgroundColor: "#ffffff", color: "#334155", fontSize: "10px", fontWeight: 700, cursor: "pointer" }
                }, "Mon–Sat (9–7)"),
                h("button", {
                  type: "button",
                  onClick: () => {
                    const hrs = formState.operating_hours || DEFAULT_HOURS;
                    const mon = hrs.mon || { open: "09:00", close: "19:00", closed: false };
                    const next = { ...hrs };
                    DAYS.forEach((dy) => {
                      const cur = next[dy.key] || { open: "09:00", close: "19:00", closed: false };
                      if (!cur.closed) next[dy.key] = { ...cur, open: mon.open, close: mon.close };
                    });
                    setFormState({ ...formState, operating_hours: next });
                  },
                  style: { padding: "3px 8px", borderRadius: "6px", border: "1px solid #bfdbfe", backgroundColor: "#eff6ff", color: "#1d4ed8", fontSize: "10px", fontWeight: 700, cursor: "pointer" }
                }, "Copy Mon → Open Days")
              )
            ),
            h("div", { style: { display: "flex", flexDirection: "column", gap: "4px" } },
              DAYS.map((dy) => {
                const hrs = formState.operating_hours || DEFAULT_HOURS;
                const dCfg = hrs[dy.key] || { open: "09:00", close: "19:00", closed: false };
                return h("div", { key: dy.key, style: { display: "grid", gridTemplateColumns: "56px 76px 1fr 1fr", gap: "6px", alignItems: "center" } },
                  h("span", { style: { fontSize: "11px", fontWeight: 700, color: dCfg.closed ? "#94a3b8" : "#0f172a" } }, dy.label),
                  h("button", {
                    type: "button",
                    onClick: () => {
                      const next = { ...hrs, [dy.key]: { ...dCfg, closed: !dCfg.closed } };
                      setFormState({ ...formState, operating_hours: next });
                    },
                    style: {
                      height: "28px",
                      borderRadius: "6px",
                      border: dCfg.closed ? "1px solid #fecdd3" : "1px solid #bbf7d0",
                      backgroundColor: dCfg.closed ? "#fff1f2" : "#ecfdf5",
                      color: dCfg.closed ? "#be123c" : "#15803d",
                      fontSize: "10px",
                      fontWeight: 800,
                      cursor: "pointer"
                    }
                  }, dCfg.closed ? "Closed" : "Open"),
                  h("input", {
                    type: "time",
                    disabled: Boolean(dCfg.closed),
                    value: dCfg.open || "09:00",
                    onChange: (ev) => {
                      const next = { ...hrs, [dy.key]: { ...dCfg, open: ev.target.value } };
                      setFormState({ ...formState, operating_hours: next });
                    },
                    style: { width: "100%", height: "28px", padding: "0 6px", borderRadius: "6px", fontSize: "11px", opacity: dCfg.closed ? 0.45 : 1 }
                  }),
                  h("input", {
                    type: "time",
                    disabled: Boolean(dCfg.closed),
                    value: dCfg.close || "19:00",
                    onChange: (ev) => {
                      const next = { ...hrs, [dy.key]: { ...dCfg, close: ev.target.value } };
                      setFormState({ ...formState, operating_hours: next });
                    },
                    style: { width: "100%", height: "28px", padding: "0 6px", borderRadius: "6px", fontSize: "11px", opacity: dCfg.closed ? 0.45 : 1 }
                  })
                );
              })
            )
          ),
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" } },
            h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#64748b", marginBottom: "4px" } }, "Avg Halting (mins)"), h("input", { type: "number", min: 0, value: formState.avg_halting_mins, onChange: (ev) => setFormState({ ...formState, avg_halting_mins: Number(ev.target.value) }), style: { width: "100%", height: "34px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#0f172a" } })),
            h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#64748b", marginBottom: "4px" } }, "Rating (1.0 - 5.0)"), h("input", { type: "number", step: "0.1", min: 1, max: 5, value: formState.internal_rating, onChange: (ev) => setFormState({ ...formState, internal_rating: Number(ev.target.value) }), style: { width: "100%", height: "34px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#0f172a" } }))
          ),
          h("div", null,
            h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#64748b", marginBottom: "4px" } }, "Gate Notes / Entry Instructions"),
            h("textarea", { rows: 2, value: formState.gate_notes, onChange: (ev) => setFormState({ ...formState, gate_notes: ev.target.value }), style: { width: "100%", padding: "8px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#0f172a" } })
          ),
          h("div", { style: { display: "flex", justifyContent: "flex-end", gap: "8px", paddingTop: "8px", borderTop: "1px solid #f1f5f9" } },
            h("button", { type: "button", onClick: () => setFormOpen(false), style: { padding: "8px 16px", borderRadius: "10px", backgroundColor: "#f1f5f9", color: "#334155", border: "none", fontWeight: 700, cursor: "pointer" } }, "Cancel"),
            h("button", { type: "submit", disabled: saving, style: { padding: "8px 16px", borderRadius: "10px", backgroundColor: "#1a73e8", color: "#ffffff", border: "none", fontWeight: 700, cursor: "pointer" } }, saving ? "Saving..." : "Save Location")
          )
        )
      ),

      manageZonesOpen && h(
        "div",
        {
          style: {
            position: "absolute",
            top: isMobile ? "72px" : "68px",
            right: isMobile ? "10px" : "16px",
            bottom: isMobile ? "76px" : "16px",
            width: isMobile ? "calc(100% - 20px)" : "360px",
            zIndex: 1002,
            backgroundColor: "#ffffff",
            borderRadius: "16px",
            boxShadow: "0 12px 32px rgba(0,0,0,0.22)",
            border: "1px solid #e2e8f0",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden"
          }
        },
        h("div", { style: { padding: "12px 14px", backgroundColor: "#fef2f2", borderBottom: "1px solid #fecaca", display: "flex", alignItems: "center", justifyContent: "space-between" } },
          h("div", null,
            h("div", { style: { fontSize: "13px", fontWeight: 800, color: "#991b1b" } }, "🚫 No-Entry Zones Manager"),
            h("div", { style: { fontSize: "10px", color: "#b91c1c" } }, "Hidden during normal map view · Active on Route Search")
          ),
          h("button", {
            type: "button",
            onClick: () => { setManageZonesOpen(false); setZoneDrawMode("NONE"); },
            style: { width: "26px", height: "26px", borderRadius: "9999px", border: "none", backgroundColor: "#fee2e2", color: "#991b1b", fontWeight: 800, cursor: "pointer" }
          }, "✕")
        ),
        h("form", {
          onSubmit: handleSaveZone,
          style: { padding: "12px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "10px", flex: 1 }
        },
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" } },
            h("button", {
              type: "button",
              onClick: () => {
                setZoneForm((p) => ({ ...p, zone_type: "POLYGON" }));
                setZoneDraftPin(null);
                setZoneDrawMode(zoneDrawMode === "POLYGON" ? "NONE" : "POLYGON");
              },
              style: {
                padding: "7px 8px",
                borderRadius: "10px",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
                border: zoneForm.zone_type === "POLYGON" ? "1.5px solid #dc2626" : "1px solid #cbd5e1",
                backgroundColor: zoneDrawMode === "POLYGON" ? "#dc2626" : zoneForm.zone_type === "POLYGON" ? "#fef2f2" : "#f8fafc",
                color: zoneDrawMode === "POLYGON" ? "#ffffff" : "#991b1b"
              }
            }, zoneDrawMode === "POLYGON" ? `Drawing (${zoneDraftVerts.length} pts)...` : "⬠ Draw Polygon"),
            h("button", {
              type: "button",
              onClick: () => {
                setZoneForm((p) => ({ ...p, zone_type: "PIN" }));
                setZoneDraftVerts([]);
                setZoneDrawMode(zoneDrawMode === "PIN" ? "NONE" : "PIN");
              },
              style: {
                padding: "7px 8px",
                borderRadius: "10px",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
                border: zoneForm.zone_type === "PIN" ? "1.5px solid #dc2626" : "1px solid #cbd5e1",
                backgroundColor: zoneDrawMode === "PIN" ? "#dc2626" : zoneForm.zone_type === "PIN" ? "#fef2f2" : "#f8fafc",
                color: zoneDrawMode === "PIN" ? "#ffffff" : "#991b1b"
              }
            }, zoneDrawMode === "PIN" ? "Click Map for Pin..." : "📍 Drop No-Entry Pin")
          ),
          zoneForm.zone_type === "POLYGON" && zoneDraftVerts.length > 0 && h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11px", color: "#475569", backgroundColor: "#fff7ed", padding: "5px 8px", borderRadius: "8px", border: "1px solid #fed7aa" } },
            h("span", null, `${zoneDraftVerts.length} vertices placed`),
            h("div", { style: { display: "flex", gap: "6px" } },
              h("button", { type: "button", onClick: () => setZoneDraftVerts((p) => p.slice(0, -1)), style: { border: "none", background: "#ffedd5", color: "#9a3412", borderRadius: "6px", padding: "2px 6px", fontSize: "10px", fontWeight: 700, cursor: "pointer" } }, "Undo"),
              h("button", { type: "button", onClick: () => setZoneDraftVerts([]), style: { border: "none", background: "#fee2e2", color: "#991b1b", borderRadius: "6px", padding: "2px 6px", fontSize: "10px", fontWeight: 700, cursor: "pointer" } }, "Clear"),
              zoneDrawMode === "POLYGON" && zoneDraftVerts.length >= 3 && h("button", { type: "button", onClick: () => setZoneDrawMode("NONE"), style: { border: "none", background: "#16a34a", color: "#fff", borderRadius: "6px", padding: "2px 6px", fontSize: "10px", fontWeight: 700, cursor: "pointer" } }, "Done")
            )
          ),
          zoneForm.zone_type === "PIN" && h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", fontSize: "11px", color: "#475569", backgroundColor: "#f8fafc", padding: "6px 8px", borderRadius: "8px", border: "1px solid #e2e8f0" } },
            h("span", null, zoneDraftPin ? `Pin: ${zoneDraftPin.lat.toFixed(4)}, ${zoneDraftPin.lng.toFixed(4)}` : "No pin placed yet"),
            h("div", { style: { display: "flex", alignItems: "center", gap: "4px" } },
              h("span", { style: { fontSize: "10px", fontWeight: 700 } }, "Radius(m):"),
              h("input", {
                type: "number",
                min: 50,
                max: 10000,
                step: 50,
                value: zoneForm.radius_meters,
                onChange: (ev) => setZoneForm({ ...zoneForm, radius_meters: Number(ev.target.value) || 350 }),
                style: { width: "68px", height: "26px", padding: "0 6px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "11px" }
              })
            )
          ),
          h("input", {
            type: "text",
            placeholder: "Zone Name (e.g., Uppal Flyover Heavy Ban)",
            value: zoneForm.name,
            onChange: (ev) => setZoneForm({ ...zoneForm, name: ev.target.value }),
            style: { width: "100%", height: "32px", padding: "0 10px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "12px", color: "#0f172a" }
          }),
          h("div", null,
            h("div", { style: { fontSize: "10px", fontWeight: 700, color: "#64748b", marginBottom: "4px" } }, "Restricted Vehicles"),
            h("div", { style: { display: "flex", flexWrap: "wrap", gap: "4px" } },
              VEHICLE_OPTIONS.map((vt) => {
                const selected = zoneForm.restricted_vehicles.includes(vt);
                return h("button", {
                  key: vt,
                  type: "button",
                  onClick: () => {
                    const next = selected
                      ? zoneForm.restricted_vehicles.filter((x) => x !== vt)
                      : [...zoneForm.restricted_vehicles, vt];
                    setZoneForm({ ...zoneForm, restricted_vehicles: next });
                  },
                  style: {
                    padding: "4px 8px",
                    borderRadius: "9999px",
                    fontSize: "10px",
                    fontWeight: 700,
                    cursor: "pointer",
                    border: selected ? "1px solid #dc2626" : "1px solid #cbd5e1",
                    backgroundColor: selected ? "#dc2626" : "#f8fafc",
                    color: selected ? "#ffffff" : "#334155"
                  }
                }, vt);
              })
            )
          ),
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" } },
            h("input", {
              type: "text",
              placeholder: "Timing (24/7 Permanent)",
              value: zoneForm.restriction_timing,
              onChange: (ev) => setZoneForm({ ...zoneForm, restriction_timing: ev.target.value }),
              style: { width: "100%", height: "30px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "11px", color: "#0f172a" }
            }),
            h("input", {
              type: "text",
              placeholder: "Reason (Low Bridge, Ban)",
              value: zoneForm.reason,
              onChange: (ev) => setZoneForm({ ...zoneForm, reason: ev.target.value }),
              style: { width: "100%", height: "30px", padding: "0 8px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "11px", color: "#0f172a" }
            })
          ),
          h("div", { style: { padding: "8px", borderRadius: "10px", backgroundColor: "#f0fdfa", border: "1px solid #99f6e4", display: "flex", flexDirection: "column", gap: "6px" } },
            h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
              h("span", { style: { fontSize: "10px", fontWeight: 800, color: "#0f766e" } }, "Optional Bypass Waypoint (e.g., ORR Exit)"),
              h("button", {
                type: "button",
                onClick: () => setZoneDrawMode(zoneDrawMode === "BYPASS" ? "NONE" : "BYPASS"),
                style: { border: "none", borderRadius: "6px", padding: "3px 8px", fontSize: "10px", fontWeight: 700, cursor: "pointer", backgroundColor: zoneDrawMode === "BYPASS" ? "#0f766e" : "#ccfbf1", color: zoneDrawMode === "BYPASS" ? "#ffffff" : "#0f766e" }
              }, zoneDrawMode === "BYPASS" ? "Click Map..." : "📍 Pick on Map")
            ),
            h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px" } },
              h("input", { type: "text", placeholder: "Bypass Lat", value: zoneForm.bypass_lat, onChange: (ev) => setZoneForm({ ...zoneForm, bypass_lat: ev.target.value }), style: { height: "26px", padding: "0 6px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "11px" } }),
              h("input", { type: "text", placeholder: "Bypass Lng", value: zoneForm.bypass_lng, onChange: (ev) => setZoneForm({ ...zoneForm, bypass_lng: ev.target.value }), style: { height: "26px", padding: "0 6px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "11px" } })
            ),
            h("input", { type: "text", placeholder: "Bypass Label (e.g., ORR Exit 9)", value: zoneForm.bypass_label, onChange: (ev) => setZoneForm({ ...zoneForm, bypass_label: ev.target.value }), style: { height: "26px", padding: "0 6px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "11px" } })
          ),
          h("div", { style: { display: "flex", gap: "6px" } },
            h("button", { type: "submit", disabled: zoneSaving, style: { flex: 1, height: "32px", borderRadius: "8px", border: "none", backgroundColor: "#dc2626", color: "#ffffff", fontSize: "12px", fontWeight: 700, cursor: "pointer" } }, zoneSaving ? "Saving..." : editingZoneId ? "Update Zone" : "Save No-Entry Zone"),
            editingZoneId && h("button", { type: "button", onClick: resetZoneDraft, style: { height: "32px", padding: "0 10px", borderRadius: "8px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#334155", fontSize: "11px", fontWeight: 700, cursor: "pointer" } }, "New")
          ),
          h("div", { style: { borderTop: "1px solid #e2e8f0", paddingTop: "8px", display: "flex", flexDirection: "column", gap: "6px" } },
            h("div", { style: { fontSize: "11px", fontWeight: 800, color: "#334155" } }, `Saved Zones (${noEntryZones.length})`),
            noEntryZones.length === 0 && h("div", { style: { fontSize: "11px", color: "#94a3b8" } }, "No saved No-Entry zones yet."),
            noEntryZones.map((z) =>
              h("div", { key: z.id, style: { padding: "7px 8px", borderRadius: "8px", border: "1px solid #e2e8f0", backgroundColor: "#f8fafc", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" } },
                h("div", { style: { minWidth: 0, flex: 1 } },
                  h("div", { style: { fontSize: "11px", fontWeight: 700, color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, `${z.zone_type === "POLYGON" ? "⬠" : "📍"} ${z.name}`),
                  h("div", { style: { fontSize: "10px", color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, `${(z.restricted_vehicles || []).join(", ")} · ${z.restriction_timing || "24/7"}`)
                ),
                h("div", { style: { display: "flex", gap: "4px", flexShrink: 0 } },
                  h("button", { type: "button", onClick: () => handleEditZone(z), style: { border: "1px solid #cbd5e1", background: "#fff", color: "#1e293b", borderRadius: "6px", padding: "2px 6px", fontSize: "10px", fontWeight: 700, cursor: "pointer" } }, "Edit"),
                  h("button", { type: "button", onClick: () => handleDeleteZone(z.id), style: { border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", borderRadius: "6px", padding: "2px 6px", fontSize: "10px", fontWeight: 700, cursor: "pointer" } }, "Del")
                )
              )
            )
          )
        )
      )
  );
}

export { LocationsDirectoryPage as default };
