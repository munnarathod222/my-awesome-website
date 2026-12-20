import { r as d } from "./vendor-react-Bs5V2qFE.js";

const h = d.createElement;

function formatHoursSummary(loc) {
  if (!loc) return "—";
  if (loc.is_24x7) return "Open 24/7";
  const hrs = loc.operating_hours;
  if (!hrs || typeof hrs !== "object") return "Standard Day Hours";
  const days = [
    ["mon", "Mon"],
    ["tue", "Tue"],
    ["wed", "Wed"],
    ["thu", "Thu"],
    ["fri", "Fri"],
    ["sat", "Sat"],
    ["sun", "Sun"],
  ];
  return days
    .map(([k, lbl]) => {
      const cfg = hrs[k];
      if (!cfg) return `${lbl}: 09:00-19:00`;
      return cfg.closed ? `${lbl}: Closed` : `${lbl}: ${cfg.open || "09:00"}-${cfg.close || "19:00"}`;
    })
    .join(" · ");
}

function formatDuration(mins) {
  const m = Math.max(0, Math.round(Number(mins) || 0));
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  return hrs > 0 ? `${hrs} hr ${rem} min` : `${rem} min`;
}

export function PrintSummaryHeader({ activeLoc, routeResult, vehicleType }) {
  const nowStr = new Date().toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return h(
    "div",
    {
      className: "jbc-print-sheet-only",
      style: {
        padding: "0 0 10px 0",
        marginBottom: "10px",
        borderBottom: "2px solid #0f172a",
        color: "#0f172a",
        fontFamily: "Inter, system-ui, sans-serif",
      },
    },
    h(
      "div",
      { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" } },
      h(
        "div",
        null,
        h("div", { style: { fontSize: "16px", fontWeight: 800, letterSpacing: "-0.01em" } }, "JAI BHAVANI CARGO — Dispatch Map & Route Sheet"),
        h("div", { style: { fontSize: "11px", color: "#475569", marginTop: "2px" } }, `Printed on ${nowStr}`)
      ),
      routeResult &&
        h(
          "div",
          { style: { textAlign: "right", fontSize: "12px", fontWeight: 700, border: "1px solid #cbd5e1", borderRadius: "6px", padding: "4px 10px" } },
          `${vehicleType || "32ft SXL"} · ${routeResult.distanceKm} km · ${formatDuration(routeResult.durationMins)}`
        )
    ),
    activeLoc &&
      h(
        "div",
        {
          style: {
            marginTop: "8px",
            padding: "8px 10px",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            backgroundColor: "#f8fafc",
            display: "grid",
            gridTemplateColumns: "1.4fr 1fr",
            gap: "8px",
            fontSize: "11px",
          },
        },
        h(
          "div",
          null,
          h("div", { style: { fontSize: "13px", fontWeight: 800 } }, `${activeLoc.name || "Selected Hub"} (${activeLoc.sub_category || activeLoc.category || "Hub"})`),
          h("div", { style: { color: "#334155", marginTop: "2px" } }, [activeLoc.address, activeLoc.city, activeLoc.state, activeLoc.pincode].filter(Boolean).join(", ") || "Address not specified")
        ),
        h(
          "div",
          { style: { textAlign: "right" } },
          h("div", { style: { fontWeight: 700 } }, `GPS: ${Number(activeLoc.lat).toFixed(5)}, ${Number(activeLoc.lng).toFixed(5)}`),
          h("div", { style: { color: "#334155", marginTop: "2px" } }, `32ft Access: ${activeLoc.truck_access_32ft || "Full Bay"}`),
          h("div", { style: { color: "#475569", marginTop: "2px", fontSize: "10px" } }, formatHoursSummary(activeLoc))
        )
      )
  );
}

export function PrintSummaryFooter({ activeLoc, routeResult, waypoints = [], vehicleType }) {
  const validWps = (Array.isArray(waypoints) ? waypoints : []).filter((w) => Number.isFinite(w.lat) && Number.isFinite(w.lng));
  const legs = Array.isArray(routeResult?.legs) ? routeResult.legs : [];

  return h(
    "div",
    {
      className: "jbc-print-sheet-only",
      style: {
        marginTop: "10px",
        paddingTop: "8px",
        borderTop: "1.5px solid #cbd5e1",
        color: "#0f172a",
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: "11px",
      },
    },
    routeResult &&
      h(
        "div",
        { style: { marginBottom: "8px" } },
        h(
          "div",
          { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" } },
          h("div", { style: { fontSize: "12px", fontWeight: 800 } }, `Route Stops & Directions (${vehicleType || "32ft SXL"})`),
          h("div", { style: { fontWeight: 700 } }, `Total: ${routeResult.distanceKm} km · Est. ${formatDuration(routeResult.durationMins)}`)
        ),
        routeResult.rerouted &&
          h(
            "div",
            { style: { marginBottom: "6px", padding: "5px 8px", border: "1px solid #94a3b8", borderRadius: "4px", fontWeight: 700, fontSize: "10px" } },
            `Auto-Avoided No-Entry Zones: ${(routeResult.avoidedZones || []).map((z) => z.name).join(", ") || "Restricted Zone"}`,
            routeResult.reroutedViaBypass && Array.isArray(routeResult.bypassLabels) && routeResult.bypassLabels.length > 0
              ? ` (Via ${routeResult.bypassLabels.join(", ")})`
              : ""
          ),
        validWps.length >= 2 &&
          h(
            "table",
            { style: { width: "100%", borderCollapse: "collapse", fontSize: "10.5px" } },
            h(
              "thead",
              null,
              h(
                "tr",
                { style: { borderBottom: "1px solid #94a3b8", textAlign: "left" } },
                h("th", { style: { padding: "4px 6px", width: "36px" } }, "Stop"),
                h("th", { style: { padding: "4px 6px" } }, "Location / Hub"),
                h("th", { style: { padding: "4px 6px", width: "145px" } }, "GPS Coordinates"),
                h("th", { style: { padding: "4px 6px", width: "130px", textAlign: "right" } }, "Leg Distance / ETA")
              )
            ),
            h(
              "tbody",
              null,
              validWps.map((wp, idx) => {
                const letter = String.fromCharCode(65 + idx);
                const leg = idx > 0 ? legs[idx - 1] : null;
                return h(
                  "tr",
                  { key: wp.id || idx, style: { borderBottom: "1px solid #e2e8f0" } },
                  h("td", { style: { padding: "4px 6px", fontWeight: 800 } }, letter),
                  h("td", { style: { padding: "4px 6px", fontWeight: 600 } }, wp.text || wp.label || `Stop ${letter}`),
                  h("td", { style: { padding: "4px 6px", fontFamily: "monospace" } }, `${Number(wp.lat).toFixed(5)}, ${Number(wp.lng).toFixed(5)}`),
                  h("td", { style: { padding: "4px 6px", textAlign: "right" } }, leg ? `${leg.distanceKm} km · ${formatDuration(leg.durationMins)}` : "Origin")
                );
              })
            )
          )
      ),
    h(
      "div",
      { style: { display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#475569", marginTop: "6px" } },
      h("span", null, activeLoc?.contact_name || activeLoc?.contact_phone ? `Hub Contact: ${activeLoc.contact_name || ""} ${activeLoc.contact_phone || activeLoc.supervisor_phone || ""}` : "Jai Bhavani Cargo · Dispatch Operations"),
      h("span", null, "www.jaibhavanicargo.com")
    )
  );
}
