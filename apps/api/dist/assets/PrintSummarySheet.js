import { r as d } from "./vendor-react-Bs5V2qFE.js";

const h = d.createElement;

function formatHoursSummary(loc) {
  if (!loc) return "—";
  if (loc.is_24x7) return "Open 24/7";
  const hrs = loc.operating_hours;
  if (!hrs || typeof hrs !== "object") return "Standard Day Hours";
  const days = [
    ["mon", "Mon"], ["tue", "Tue"], ["wed", "Wed"], ["thu", "Thu"],
    ["fri", "Fri"], ["sat", "Sat"], ["sun", "Sun"],
  ];
  return days.map(([k, lbl]) => {
    const cfg = hrs[k];
    if (!cfg) return `${lbl}: 09:00-19:00`;
    return cfg.closed ? `${lbl}: Closed` : `${lbl}: ${cfg.open || "09:00"}-${cfg.close || "19:00"}`;
  }).join(" · ");
}

function formatDuration(mins) {
  const m = Math.max(0, Math.round(Number(mins) || 0));
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  return hrs > 0 ? `${hrs} hr ${rem} min` : `${rem} min`;
}

function buildSegments(geometry, distanceKm) {
  if (!Array.isArray(geometry) || geometry.length < 4) return [];
  const count = Number(distanceKm) >= 350 ? 3 : 2;
  const labels = count === 3
    ? ["Segment 1 of 3 — Origin Departure & Initial Highway", "Segment 2 of 3 — Mid-Corridor & Highway Junctions", "Segment 3 of 3 — Destination Arrival & Hub Approach"]
    : ["Segment 1 of 2 — Origin Departure & First Half", "Segment 2 of 2 — Second Half & Destination Arrival"];
  const segs = [];
  const n = geometry.length;
  for (let i = 0; i < count; i++) {
    const startIdx = Math.max(0, Math.floor((i * n) / count) - (i > 0 ? 4 : 0));
    const endIdx = Math.min(n, Math.ceil(((i + 1) * n) / count) + (i < count - 1 ? 4 : 0));
    const pts = geometry.slice(startIdx, endIdx);
    if (pts.length >= 2) {
      segs.push({ title: labels[i], pts });
    }
  }
  return segs;
}

function SinglePrintMap({ pts, fullGeom, waypoints, activeLoc, heightPx, fitAll }) {
  const divRef = d.useRef(null);

  d.useEffect(() => {
    const L = window.L;
    const el = divRef.current;
    if (!L || !el) return;
    el.innerHTML = "";

    const map = L.map(el, {
      zoomControl: false,
      attributionControl: false,
      fadeAnimation: false,
      zoomAnimation: false,
    }).setView([17.385, 78.4867], 11);

    L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", { maxZoom: 19 }).addTo(map);

    const validWps = (Array.isArray(waypoints) ? waypoints : []).filter((w) => Number.isFinite(w.lat) && Number.isFinite(w.lng));
    const linePts = Array.isArray(fullGeom) && fullGeom.length >= 2 ? fullGeom : pts;

    if (Array.isArray(linePts) && linePts.length >= 2) {
      L.polyline(linePts, { color: "#0f172a", weight: 7, opacity: 0.85, lineCap: "round" }).addTo(map);
      L.polyline(linePts, { color: "#2563eb", weight: 4, opacity: 1, lineCap: "round" }).addTo(map);
    }

    // ONLY render route stop markers (A, B, C) or active selected pin — NO other directory pins or clusters
    if (validWps.length >= 2) {
      validWps.forEach((w, idx) => {
        const letter = String.fromCharCode(65 + idx);
        const bg = idx === 0 ? "#059669" : idx === validWps.length - 1 ? "#dc2626" : "#2563eb";
        const icon = L.divIcon({
          className: "",
          html: `<div style="width:26px;height:26px;border-radius:9999px;background:${bg};color:#fff;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.45)">${letter}</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });
        L.marker([w.lat, w.lng], { icon }).addTo(map);
      });
    } else if (activeLoc && Number.isFinite(Number(activeLoc.lat)) && Number.isFinite(Number(activeLoc.lng))) {
      const icon = L.divIcon({
        className: "",
        html: `<div style="width:24px;height:24px;border-radius:9999px;background:#dc2626;color:#fff;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.45)">●</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
      L.marker([Number(activeLoc.lat), Number(activeLoc.lng)], { icon }).addTo(map);
    }

    const boundPts = Array.isArray(pts) && pts.length >= 2 ? pts : linePts;
    if (Array.isArray(boundPts) && boundPts.length >= 2) {
      map.fitBounds(boundPts, { padding: [32, 32], animate: false });
    } else if (activeLoc && Number.isFinite(Number(activeLoc.lat)) && Number.isFinite(Number(activeLoc.lng))) {
      map.setView([Number(activeLoc.lat), Number(activeLoc.lng)], 14, { animate: false });
    }

    setTimeout(() => { try { map.invalidateSize(false); } catch (_) {} }, 60);

    return () => {
      try { map.remove(); } catch (_) {}
    };
  }, [pts, fullGeom, waypoints, activeLoc, fitAll]);

  return h("div", {
    ref: divRef,
    className: "jbc-print-canvas",
    style: { width: "720px", height: `${heightPx}px` },
  });
}

export function PrintMapDeck({ printMode, activeLoc, routeResult, waypoints = [], vehicleType, onReadyToPrint }) {
  const segments = d.useMemo(() => {
    if (printMode !== "zoomed" || !routeResult?.geometry?.length) return [];
    return buildSegments(routeResult.geometry, routeResult.distanceKm);
  }, [printMode, routeResult]);

  d.useEffect(() => {
    if (!printMode) return;
    const t = setTimeout(() => {
      if (onReadyToPrint) onReadyToPrint();
    }, 1050);
    return () => clearTimeout(t);
  }, [printMode, segments.length]);

  if (!printMode) return null;

  const nowStr = new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  const validWps = (Array.isArray(waypoints) ? waypoints : []).filter((w) => Number.isFinite(w.lat) && Number.isFinite(w.lng));
  const legs = Array.isArray(routeResult?.legs) ? routeResult.legs : [];
  const hasRoute = Boolean(routeResult?.geometry?.length >= 2);

  return h(
    "div",
    { className: "jbc-print-deck", style: { fontFamily: "Inter, system-ui, sans-serif", color: "#0f172a" } },

    // PAGE 1: FULL OVERVIEW MAP + HEADER + STOPS TABLE
    h(
      "div",
      { className: "jbc-print-page" },
      h(
        "div",
        { style: { paddingBottom: "8px", marginBottom: "8px", borderBottom: "2px solid #0f172a", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" } },
        h(
          "div",
          null,
          h("div", { style: { fontSize: "15px", fontWeight: 800 } }, "JAI BHAVANI CARGO — Full Route Overview Map"),
          h("div", { style: { fontSize: "10.5px", color: "#475569", marginTop: "2px" } }, `Printed on ${nowStr}`)
        ),
        hasRoute &&
          h("div", { style: { fontSize: "11.5px", fontWeight: 700, border: "1px solid #94a3b8", borderRadius: "6px", padding: "4px 10px" } }, `${vehicleType || "32ft SXL"} · ${routeResult.distanceKm} km · ${formatDuration(routeResult.durationMins)}`)
      ),
      activeLoc &&
        h(
          "div",
          { style: { marginBottom: "8px", padding: "7px 10px", border: "1px solid #cbd5e1", borderRadius: "6px", backgroundColor: "#f8fafc", display: "flex", justifyContent: "space-between", gap: "10px", fontSize: "10.5px" } },
          h("div", null, h("strong", null, `${activeLoc.name} (${activeLoc.sub_category || activeLoc.category || "Hub"})`), h("div", null, [activeLoc.address, activeLoc.city, activeLoc.state].filter(Boolean).join(", "))),
          h("div", { style: { textAlign: "right" } }, h("div", { style: { fontWeight: 700 } }, `GPS: ${Number(activeLoc.lat).toFixed(5)}, ${Number(activeLoc.lng).toFixed(5)}`), h("div", null, formatHoursSummary(activeLoc)))
        ),

      h(SinglePrintMap, {
        pts: hasRoute ? routeResult.geometry : [],
        fullGeom: hasRoute ? routeResult.geometry : [],
        waypoints,
        activeLoc,
        heightPx: hasRoute ? 620 : 740,
        fitAll: true,
      }),

      hasRoute && validWps.length >= 2 &&
        h(
          "div",
          { style: { marginTop: "8px" } },
          h(
            "table",
            { style: { width: "100%", borderCollapse: "collapse", fontSize: "10px" } },
            h("thead", null, h("tr", { style: { borderBottom: "1px solid #94a3b8", textAlign: "left" } }, h("th", { style: { padding: "4px" } }, "Stop"), h("th", { style: { padding: "4px" } }, "Location"), h("th", { style: { padding: "4px" } }, "GPS"), h("th", { style: { padding: "4px", textAlign: "right" } }, "Distance / ETA"))),
            h("tbody", null, validWps.map((wp, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const leg = idx > 0 ? legs[idx - 1] : null;
              return h("tr", { key: idx, style: { borderBottom: "1px solid #e2e8f0" } },
                h("td", { style: { padding: "4px", fontWeight: 800 } }, letter),
                h("td", { style: { padding: "4px", fontWeight: 600 } }, wp.text || wp.label),
                h("td", { style: { padding: "4px", fontFamily: "monospace" } }, `${Number(wp.lat).toFixed(5)}, ${Number(wp.lng).toFixed(5)}`),
                h("td", { style: { padding: "4px", textAlign: "right" } }, leg ? `${leg.distanceKm} km · ${formatDuration(leg.durationMins)}` : "Origin")
              );
            }))
          )
        )
    ),

    // PAGES 2-3+: ZOOMED CORRIDOR SEGMENTS
    segments.map((seg, sIdx) =>
      h(
        "div",
        { key: sIdx, className: "jbc-print-page" },
        h(
          "div",
          { style: { paddingBottom: "8px", marginBottom: "8px", borderBottom: "2px solid #0f172a", display: "flex", justifyContent: "space-between", alignItems: "center" } },
          h("div", { style: { fontSize: "14px", fontWeight: 800 } }, `JAI BHAVANI CARGO — ${seg.title}`),
          h("div", { style: { fontSize: "11px", fontWeight: 700, color: "#475569" } }, `${validWps[0]?.text || "Origin"} → ${validWps[validWps.length - 1]?.text || "Destination"}`)
        ),
        h(SinglePrintMap, {
          pts: seg.pts,
          fullGeom: routeResult.geometry,
          waypoints,
          activeLoc: null,
          heightPx: 820,
          fitAll: false,
        }),
        h("div", { style: { marginTop: "6px", fontSize: "10px", color: "#475569", display: "flex", justifyContent: "space-between" } },
          h("span", null, `Zoomed Corridor Detail · Page ${sIdx + 2} of ${segments.length + 1}`),
          h("span", null, "www.jaibhavanicargo.com")
        )
      )
    )
  );
}

export function PrintSummaryHeader() { return null; }
export function PrintSummaryFooter() { return null; }
