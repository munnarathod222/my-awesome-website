import { r as d } from "./vendor-react-Bs5V2qFE.js";

const h = d.createElement;

const HYD_LOCAL_HUBS = [
  "Jeedimetla", "Balanagar", "Patancheru", "Keesara / Rampally",
  "Uppal / Nacharam", "Shamshabad", "Medchal", "Katedan",
  "Cherlapally", "Sanathnagar", "Pashamylaram", "Gachibowli / Madhapur",
  "Kompally", "Hayathnagar / ORR"
];

const CITY_GROUPS = [
  { region: "SOUTH & TELANGANA", cities: ["Hyderabad", "Hubli", "Bangalore", "Chennai", "Vijayawada", "Vizag", "Coimbatore", "Mysore", "Cochin", "Tirunelveli", "Trichy", "Salem"] },
  { region: "WEST", cities: ["Mumbai", "Pune", "Goa", "Nagpur", "Ahmedabad", "Surat", "Aurangabad", "Indore", "Rajkot", "Vapi"] },
  { region: "NORTH & CENTRAL", cities: ["Delhi", "Gurgaon", "Jaipur", "Kanpur", "Ludhiana", "Ambala", "Haridwar", "Rudrapur"] },
  { region: "EAST", cities: ["Kolkata", "Raipur", "Bhubaneshwar", "Durgapur", "Guwahati", "Patna", "Ranchi", "Siliguri"] },
];

const VEHICLE_TIERS = [
  { key: "mxl_32", name: "32 ft Container Truck (MXL)", spec: "15 Ton · 32×8×8.5 ft", bodyLabel: "Closed Body", img: "/assets/truck-images/mxl-32.jpg?v=20261220_qlocal1" },
  { key: "sxl_32", name: "32 ft Container Truck (SXL)", spec: "7–9 Ton · 32×8×8.5 ft", bodyLabel: "Closed Body", img: "/assets/truck-images/sxl-32.jpg?v=20261220_qlocal1" },
  { key: "c_20_24", name: "20ft / 22ft / 24ft Container", spec: "6–8 Ton · Closed Box", bodyLabel: "Closed Body", img: "/assets/truck-images/container-20-24.jpg?v=20261220_qlocal1" },
  { key: "open_19", name: "17ft / 19ft Open Truck", spec: "6–7 Ton · Side-Open", bodyLabel: "Open Body", img: "/assets/truck-images/open-19.jpg?v=20261220_qlocal1" },
  { key: "tyre_10", name: "10 Tyre Open Truck", spec: "16–18 Ton · Heavy Haul", bodyLabel: "Open Body", img: "/assets/truck-images/tyre-10.jpg?v=20261220_qlocal1" },
  { key: "tyre_12", name: "12 Tyre Open Truck", spec: "22–25 Ton · Multi-Axle", bodyLabel: "Open Body", img: "/assets/truck-images/tyre-12.jpg?v=20261220_qlocal1" },
];

const FLEET_CHIPS = ["32 FT SXL", "32 FT MXL", "24 FT SXL", "20 FT Container", "17/19 FT Open", "10/12 Tyre"];
const VOLUME_OPTIONS = ["1–5 Loads / Month", "5–20 Loads / Month", "20–50 Loads / Month", "50+ Loads / Month (Enterprise)"];
const ENGAGEMENT_OPTIONS = ["Empanelled B2B Vendor", "Dedicated Monthly Contract", "Spot / Reverse Auction"];

const normCity = (s) => String(s || "").trim().toLowerCase();

export default function PublicQuotePortal() {
  const [mode, setMode] = d.useState("spot");
  const [tripScope, setTripScope] = d.useState("outstation"); // "outstation" | "local"
  const [corridors, setCorridors] = d.useState([]);
  const [origin, setOrigin] = d.useState("");
  const [destination, setDestination] = d.useState("");
  const [searched, setSearched] = d.useState(false);
  const [fleetFilter, setFleetFilter] = d.useState("all");

  const [cityPickerFor, setCityPickerFor] = d.useState(null);
  const [citySearch, setCitySearch] = d.useState("");

  const [leadModal, setLeadModal] = d.useState(null);
  const [leadForm, setLeadForm] = d.useState({ customer_name: "", customer_phone: "", customer_email: "", loading_date: "", notes: "" });
  const [leadSaving, setLeadSaving] = d.useState(false);
  const [leadError, setLeadError] = d.useState("");
  const [leadSaved, setLeadSaved] = d.useState(null);

  const [vndForm, setVndForm] = d.useState({
    company_name: "",
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    gstin: "",
    primary_corridors: "Hyderabad ↔ Hubli / Bengaluru / Pune",
    monthly_volume: VOLUME_OPTIONS[1],
    engagement_model: ENGAGEMENT_OPTIONS[0],
    preferred_fleet: ["32 FT SXL"],
    notes: "",
  });
  const [vndSubmitting, setVndSubmitting] = d.useState(false);
  const [vndError, setVndError] = d.useState("");
  const [vndSubmitted, setVndSubmitted] = d.useState(null);

  d.useEffect(() => {
    if (!document.getElementById("jbc-quote-portal-css")) {
      const link = document.createElement("link");
      link.id = "jbc-quote-portal-css";
      link.rel = "stylesheet";
      link.href = "/assets/quotePortal.css?v=20261220_mob2";
      document.head.appendChild(link);
    }
    // Preload lite truck JPEGs (~10 KB each) for instant rendering
    VEHICLE_TIERS.forEach((t) => {
      const img = new Image();
      img.src = t.img;
    });
    fetch("/api/quotes/public-corridor-rates?t=" + Date.now())
      .then((r) => r.json())
      .then((j) => {
        if (j && j.success && Array.isArray(j.corridors)) {
          setCorridors(j.corridors);
        }
      })
      .catch(() => {});
  }, []);

  const isLocalTrip = d.useMemo(() => {
    if (tripScope === "local") return true;
    const o = normCity(origin);
    const dst = normCity(destination);
    return Boolean(o && dst && (o === dst || (o.includes("hyderabad") && dst.includes("hyderabad"))));
  }, [tripScope, origin, destination]);

  const matchedCorridor = d.useMemo(() => {
    if (!origin.trim() || !destination.trim()) return null;
    const o = normCity(origin);
    const dst = normCity(destination);
    const exact =
      corridors.find((c) => normCity(c.origin) === o && normCity(c.destination) === dst) ||
      corridors.find((c) => normCity(c.origin).includes(o) && normCity(c.destination).includes(dst));
    if (exact) return exact;
    if (isLocalTrip) {
      return corridors.find((c) => normCity(c.origin).includes("hyderabad local") || normCity(c.destination).includes("hyderabad local")) || null;
    }
    return null;
  }, [corridors, origin, destination, isLocalTrip]);

  const featuredCorridors = d.useMemo(() => {
    const feat = corridors.filter((c) => c.is_featured !== false);
    return (feat.length > 0 ? feat : corridors).slice(0, 4);
  }, [corridors]);

  const allAdminCities = d.useMemo(() => {
    const set = new Set();
    corridors.forEach((c) => {
      if (c.origin) set.add(c.origin.trim());
      if (c.destination) set.add(c.destination.trim());
    });
    return Array.from(set);
  }, [corridors]);

  const handleSwap = () => {
    const prevO = origin;
    setOrigin(destination);
    setDestination(prevO);
  };

  const handleSearchSubmit = (ev) => {
    if (ev && ev.preventDefault) ev.preventDefault();
    if (!origin.trim()) { setCityPickerFor("origin"); return; }
    if (!destination.trim()) { setCityPickerFor("destination"); return; }
    setSearched(true);
  };

  const openLeadModal = (tier = null, price = 0, intent = "book") => {
    setLeadError("");
    setLeadSaved(null);
    setLeadModal({ tier, price, intent });
  };

  const handleLeadSubmit = async (ev) => {
    ev.preventDefault();
    setLeadError("");
    if (!leadForm.customer_name.trim() || !leadForm.customer_phone.trim()) {
      setLeadError("Please enter your Name / Company and Mobile number to view our Dispatch Contact.");
      return;
    }
    setLeadSaving(true);
    try {
      const truckLabel = leadModal?.tier?.name || "32 FT Container (SXL)";
      const origLabel = isLocalTrip && origin.trim() ? `Hyderabad (${origin.trim()})` : (origin.trim() || "As Discussed");
      const destLabel = isLocalTrip && destination.trim() ? `Hyderabad (${destination.trim()})` : (destination.trim() || "As Discussed");
      const res = await fetch("/api/quotes/public-inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inquiry_type: "spot_quote",
          customer_name: leadForm.customer_name.trim(),
          customer_phone: leadForm.customer_phone.trim(),
          customer_email: leadForm.customer_email.trim(),
          origin: origLabel,
          destination: destLabel,
          truck_size: truckLabel,
          total_price: Number(leadModal?.price || 0) || 0,
          notes: `[${leadModal?.intent === "contact" ? "CONTACT_DESK" : "BOOK_TRUCK"}]${isLocalTrip ? " [HYD_LOCAL]" : ""}${leadForm.loading_date ? ` Loading Date: ${leadForm.loading_date}.` : ""}${leadForm.notes.trim() ? ` ${leadForm.notes.trim()}` : ""}`,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || "Could not save inquiry");
      setLeadSaved(json.quote);
      window.dispatchEvent(new CustomEvent("jbc_new_quote_submitted", { detail: json.quote }));
      try {
        const bc = new BroadcastChannel("jbc_quotes_channel");
        bc.postMessage({ quote: json.quote });
        setTimeout(() => bc.close(), 1000);
      } catch (_) {}
    } catch (err) {
      setLeadError(err.message || "Failed to save details. Please try again.");
    } finally {
      setLeadSaving(false);
    }
  };

  const toggleFleet = (fl) => {
    setVndForm((prev) => {
      const has = prev.preferred_fleet.includes(fl);
      const next = has ? prev.preferred_fleet.filter((x) => x !== fl) : [...prev.preferred_fleet, fl];
      return { ...prev, preferred_fleet: next.length ? next : [fl] };
    });
  };

  const handleVendorshipSubmit = async (ev) => {
    ev.preventDefault();
    setVndError("");
    if (!vndForm.company_name.trim() || !vndForm.customer_phone.trim()) {
      setVndError("Please enter your Company Name and Mobile / WhatsApp number.");
      return;
    }
    setVndSubmitting(true);
    try {
      const res = await fetch("/api/quotes/public-inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inquiry_type: "vendorship",
          company_name: vndForm.company_name.trim(),
          customer_name: vndForm.customer_name.trim() || vndForm.company_name.trim(),
          customer_phone: vndForm.customer_phone.trim(),
          customer_email: vndForm.customer_email.trim(),
          gstin: vndForm.gstin.trim(),
          primary_corridors: vndForm.primary_corridors.trim(),
          monthly_volume: vndForm.monthly_volume,
          engagement_model: vndForm.engagement_model,
          preferred_fleet: vndForm.preferred_fleet,
          notes: vndForm.notes.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || "Submission failed");
      setVndSubmitted(json.quote);
      window.dispatchEvent(new CustomEvent("jbc_new_quote_submitted", { detail: json.quote }));
    } catch (err) {
      setVndError(err.message || "Could not submit application.");
    } finally {
      setVndSubmitting(false);
    }
  };

  const showResults = searched && origin.trim() && destination.trim();
  const routeHeadline = isLocalTrip
    ? (normCity(origin) === normCity(destination) ? "Hyderabad Local / Intra-City Fleet Service" : `Hyderabad Local: ${origin} → ${destination}`)
    : `${origin} → ${destination} Transportation Service`;

  const darkInputStyle = {
    height: "42px",
    padding: "0 12px",
    borderRadius: "10px",
    backgroundColor: "#060b16",
    border: "1px solid #334155",
    color: "#ffffff",
    fontSize: "13.5px",
    colorScheme: "dark",
    width: "100%",
  };

  return h(
    "div",
    { className: "jbc-qp-wrap jbc-qp-spotlight" },

    // Header + Mode Switcher + Contact Desk
    h(
      "div",
      { className: "jbc-qp-header" },
      h(
        "div",
        null,
        h(
          "div",
          { className: "jbc-qp-pill" },
          h("span", { style: { width: "7px", height: "7px", borderRadius: "9999px", backgroundColor: "#34d399" } }),
          "JAI BHAVANI CARGO · DIRECT FLEET & CORRIDOR DESK"
        ),
        h("h1", { className: "jbc-qp-title" }, "Check Fleet Rates & Book Trucks"),
        h("p", { className: "jbc-qp-subtitle" }, "Owner-operated 14ft–32ft fleet · Live GPS tracking · Digital e-POD & GST billing")
      ),
      h(
        "div",
        { className: "jbc-qp-controls" },
        h(
          "div",
          { className: "jbc-qp-tabs" },
          h("button", { type: "button", onClick: () => setMode("spot"), className: `jbc-qp-tab ${mode === "spot" ? "active-spot" : ""}` }, "🚛 Book Truck"),
          h("button", { type: "button", onClick: () => setMode("vendorship"), className: `jbc-qp-tab ${mode === "vendorship" ? "active-vnd" : ""}` }, "🤝 B2B Vendorship")
        ),
        h("button", { type: "button", onClick: () => openLeadModal(null, 0, "contact"), className: "jbc-qp-contact-top" }, "📞 Contact Desk")
      )
    ),

    mode === "spot" &&
      h(
        "div",
        null,
        // Search Bar with Outstation / Hyderabad Local Toggle
        h(
          "form",
          { onSubmit: handleSearchSubmit, className: "jbc-qp-searchbar" },
          h(
            "div",
            { className: "jbc-qp-scope-row" },
            h(
              "div",
              { className: "jbc-qp-scope-pills" },
              h(
                "button",
                {
                  type: "button",
                  onClick: () => { setTripScope("outstation"); setSearched(false); setOrigin(""); setDestination(""); },
                  className: `jbc-qp-scope-btn ${tripScope === "outstation" ? "active" : ""}`
                },
                "🛣️ Outstation / Inter-City"
              ),
              h(
                "button",
                {
                  type: "button",
                  onClick: () => { setTripScope("local"); setSearched(false); setOrigin(""); setDestination(""); },
                  className: `jbc-qp-scope-btn ${tripScope === "local" ? "active-local" : ""}`
                },
                "🏙️ Hyderabad Local (Intra-City)"
              )
            ),
            h("span", { className: "jbc-qp-scope-hint" }, tripScope === "local" ? "Select Hyderabad loading & unloading industrial hubs" : "Select origin & destination cities")
          ),
          h(
            "div",
            { className: "jbc-qp-search-grid" },
            h(
              "button",
              { type: "button", onClick: () => { setCitySearch(""); setCityPickerFor("origin"); }, className: "jbc-qp-loc-btn" },
              h("div", { className: "jbc-qp-loc-kicker" }, tripScope === "local" ? "HYD PICKUP HUB" : "FROM (LOADING HUB)"),
              h("div", { className: `jbc-qp-loc-val ${origin ? "" : "empty"}` }, origin ? `📍 ${origin}` : (tripScope === "local" ? "Select Hyd Loading Area..." : "Select Loading City..."))
            ),
            h("button", { type: "button", onClick: handleSwap, title: "Swap Origin & Destination", className: "jbc-qp-swap" }, "⇄"),
            h(
              "button",
              { type: "button", onClick: () => { setCitySearch(""); setCityPickerFor("destination"); }, className: "jbc-qp-loc-btn" },
              h("div", { className: "jbc-qp-loc-kicker" }, tripScope === "local" ? "HYD DROP HUB" : "TO (UNLOADING HUB)"),
              h("div", { className: `jbc-qp-loc-val ${destination ? "" : "empty"}` }, destination ? `📍 ${destination}` : (tripScope === "local" ? "Select Hyd Drop Area..." : "Select Unloading City..."))
            ),
            h("button", { type: "submit", className: "jbc-qp-submit-btn" }, "Get Rates & Book →")
          )
        ),

        // Instant Vehicle Fleet Cards
        showResults &&
          h(
            "div",
            null,
            h(
              "div",
              { className: "jbc-qp-results-head" },
              h(
                "div",
                null,
                h("h2", { className: "jbc-qp-results-title" }, routeHeadline),
                h("p", { className: "jbc-qp-results-sub" }, matchedCorridor ? "Verified Jai Bhavani Cargo Corridor · Direct Owner-Operated Fleet" : (isLocalTrip ? "Hyderabad Local / ORR Intra-City Shifting & Industrial Transfer" : "Custom Corridor · Request instant dispatch rate from our desk"))
              ),
              h(
                "div",
                { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
                matchedCorridor?.distance_km > 0 &&
                  h("span", { style: { padding: "5px 12px", borderRadius: "9999px", backgroundColor: "#0f172a", border: "1px solid #334155", fontSize: "12px", fontWeight: 600, color: "#cbd5e1", fontVariantNumeric: "tabular-nums" } }, `~${matchedCorridor.distance_km} km`),
                h("button", { type: "button", onClick: () => { setSearched(false); }, className: "jbc-qp-btn-ghost" }, "← All Corridors"),
                h("button", { type: "button", onClick: () => openLeadModal(null, 0, "contact"), className: "jbc-qp-btn-ghost" }, "📞 Contact Desk")
              )
            ),
            h(
              "div",
              { className: "jbc-qp-filter-strip" },
              [
                { id: "all", label: "🚛 All Fleet (6)" },
                { id: "container", label: "📦 Closed Container" },
                { id: "open", label: "🛣️ Open Body" },
                { id: "32ft", label: "32ft SXL / MXL" },
                { id: "mid", label: "17ft – 24ft" }
              ].map((fc) =>
                h("button", {
                  key: fc.id,
                  type: "button",
                  onClick: () => setFleetFilter(fc.id),
                  className: `jbc-qp-filter-chip ${fleetFilter === fc.id ? "active" : ""}`
                }, fc.label)
              )
            ),
            h(
              "div",
              { className: "jbc-qp-truck-grid" },
              VEHICLE_TIERS.filter((tier) => {
                if (fleetFilter === "container") return tier.bodyLabel === "Closed Body";
                if (fleetFilter === "open") return tier.bodyLabel === "Open Body";
                if (fleetFilter === "32ft") return tier.key === "mxl_32" || tier.key === "sxl_32";
                if (fleetFilter === "mid") return tier.key === "c_20_24" || tier.key === "open_19";
                return true;
              }).map((tier) => {
                const rateObj = matchedCorridor?.rates?.[tier.key];
                const price = Number(rateObj?.price || 0);
                const rangeText = rateObj?.range_text || "";
                return h(
                  "div",
                  { key: tier.key, className: "jbc-qp-truck-tile" },
                  h(
                    "div",
                    { className: "jbc-qp-tile-stage" },
                    h("span", { className: "jbc-qp-tile-badge-left" }, tier.bodyLabel),
                    h("span", { className: "jbc-qp-tile-badge-right" }, "● GPS"),
                    h("img", { src: tier.img, alt: tier.name, className: "jbc-qp-tile-img", decoding: "async" })
                  ),
                  h(
                    "div",
                    { className: "jbc-qp-tile-body" },
                    h(
                      "div",
                      null,
                      h("div", { className: "jbc-qp-truck-name" }, tier.name),
                      h("div", { className: "jbc-qp-truck-spec" }, tier.spec)
                    ),
                    h(
                      "div",
                      { style: { display: "flex", flexDirection: "column", gap: "10px" } },
                      h(
                        "div",
                        { className: "jbc-qp-tile-price-row" },
                        price > 0
                          ? h(
                              d.Fragment,
                              null,
                              h("div", { className: "jbc-qp-price" }, `₹${price.toLocaleString("en-IN")}`),
                              rangeText && h("div", { className: "jbc-qp-range" }, rangeText)
                            )
                          : h(
                              d.Fragment,
                              null,
                              h("div", { style: { fontSize: "13px", fontWeight: 600, color: "#fbbf24" } }, isLocalTrip ? "Local Shift Rate" : "Custom Lane Rate"),
                              h("div", { style: { fontSize: "11px", color: "#64748b" } }, "Instant Desk Quote")
                            )
                      ),
                      h(
                        "div",
                        { className: "jbc-qp-tile-actions" },
                        h("button", { type: "button", onClick: () => openLeadModal(tier, price, "contact"), className: "jbc-qp-btn-ghost", style: { textAlign: "center", padding: "9px 8px" } }, "📞 Contact Desk"),
                        h("button", { type: "button", onClick: () => openLeadModal(tier, price, price > 0 ? "book" : "contact"), className: "jbc-qp-btn-primary", style: { textAlign: "center", padding: "9px 8px" } }, price > 0 ? "Book Truck →" : "Get Rates →")
                      )
                    )
                  )
                );
              })
            )
          ),

        // Authentic JBC Trust Bar
        h(
          "div",
          { className: "jbc-qp-trust-bar" },
          [
            { icon: "🚛", k: "14ft – 32ft Fleet", v: "SXL, MXL & Open Trucks" },
            { icon: "📡", k: "24×7 Live GPS", v: "Real-Time Tracking Links" },
            { icon: "⏱️", k: "99.2% On-Time SLA", v: "Direct Owner Fleet" },
            { icon: "📄", k: "GST & Digital e-POD", v: "Instant LR & B2B Billing" },
          ].map((item) =>
            h(
              "div",
              { key: item.k, className: "jbc-qp-trust-item" },
              h("div", { className: "jbc-qp-trust-icon" }, item.icon),
              h(
                "div",
                null,
                h("div", { style: { fontSize: "13px", fontWeight: 600, color: "#f8fafc" } }, item.k),
                h("div", { style: { fontSize: "11.5px", color: "#94a3b8" } }, item.v)
              )
            )
          )
        ),

        // Featured Admin-Managed Corridor Rate Cards
        h(
          "div",
          { style: { marginBottom: "16px" } },
          h(
            "div",
            { style: { textAlign: "center", marginBottom: "18px" } },
            h("span", { className: "jbc-qp-pill", style: { marginBottom: "6px" } }, "DIRECT CORRIDOR RATES"),
            h("h2", { style: { fontSize: "22px", fontWeight: 700, color: "#ffffff", margin: "4px 0", letterSpacing: "-0.02em" } }, "Truck Rates & Transport Charges"),
            h("p", { style: { fontSize: "13px", color: "#94a3b8", margin: 0 } }, "Click any verified corridor card below to view full fleet availability & book.")
          ),
          featuredCorridors.length === 0
            ? h(
                "div",
                { style: { borderRadius: "16px", border: "1px dashed rgba(148,163,184,0.22)", backgroundColor: "rgba(15,23,42,0.45)", padding: "28px", textAlign: "center" } },
                h("p", { style: { fontSize: "13.5px", color: "#cbd5e1", margin: "0 0 12px" } }, "Search any Outstation or Hyderabad Local route above to check fleet availability & connect with our dispatch desk."),
                h("button", { type: "button", onClick: () => openLeadModal(null, 0, "contact"), className: "jbc-qp-contact-top" }, "📞 Contact Dispatch Desk")
              )
            : h(
                "div",
                { className: "jbc-qp-corridor-grid" },
                featuredCorridors.map((cItem) =>
                  h(
                    "button",
                    {
                      key: cItem.id,
                      type: "button",
                      onClick: () => {
                        const isHydLoc = normCity(cItem.origin).includes("hyderabad local");
                        setTripScope(isHydLoc ? "local" : "outstation");
                        setOrigin(cItem.origin);
                        setDestination(cItem.destination);
                        setSearched(true);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      },
                      className: "jbc-qp-corridor-card"
                    },
                    h(
                      "div",
                      { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", borderBottom: "1px solid rgba(148,163,184,0.14)", paddingBottom: "10px", marginBottom: "10px" } },
                      h("div", { style: { fontSize: "13px", fontWeight: 600, color: "#ffffff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, normCity(cItem.origin) === normCity(cItem.destination) ? cItem.origin : `${cItem.origin} → ${cItem.destination}`),
                      cItem.distance_km > 0 && h("span", { style: { padding: "2px 8px", borderRadius: "9999px", backgroundColor: "#060b16", border: "1px solid #334155", fontSize: "10.5px", color: "#cbd5e1", flexShrink: 0 } }, `${cItem.distance_km} km`)
                    ),
                    h(
                      "div",
                      { style: { display: "flex", flexDirection: "column", gap: "6px" } },
                      VEHICLE_TIERS.slice(0, 4).map((t) => {
                        const r = cItem.rates?.[t.key];
                        return h(
                          "div",
                          { key: t.key, style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", fontSize: "11.5px" } },
                          h("span", { style: { color: "#94a3b8", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, t.name),
                          r && r.price > 0
                            ? h("span", { style: { fontWeight: 700, color: "#34d399", flexShrink: 0, fontVariantNumeric: "tabular-nums" } }, `₹${Number(r.price).toLocaleString("en-IN")}`)
                            : h("span", { style: { fontSize: "10.5px", fontWeight: 600, color: "#fbbf24", flexShrink: 0 } }, "Contact Desk")
                        );
                      })
                    )
                  )
                )
              )
        )
      ),

    // Mode 2: B2B Fleet Vendorship Onboarding
    mode === "vendorship" &&
      (vndSubmitted
        ? h(
            "div",
            { style: { maxWidth: "620px", margin: "0 auto", borderRadius: "20px", border: "1px solid rgba(16,185,129,0.4)", backgroundColor: "#0f172a", overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,0.4)" } },
            h(
              "div",
              { style: { backgroundColor: "#059669", padding: "26px", textAlign: "center", color: "#ffffff" } },
              h("div", { style: { fontSize: "28px", marginBottom: "6px" } }, "✓"),
              h("h2", { style: { fontSize: "20px", fontWeight: 700, margin: 0 } }, "Vendorship Application Received!"),
              h("p", { style: { fontSize: "13px", opacity: 0.9, margin: "4px 0 0" } }, `Reference: ${vndSubmitted.quote_number}`)
            ),
            h(
              "div",
              { style: { padding: "24px", display: "flex", flexDirection: "column", gap: "14px", fontSize: "13.5px", color: "#e2e8f0" } },
              h("p", { style: { margin: 0 } }, "Thank you! Your company details are saved with our Contracts Desk. You can now call or WhatsApp us directly:"),
              h(
                "div",
                { style: { display: "flex", gap: "10px", flexWrap: "wrap" } },
                h("a", { href: "tel:+917794072244", style: { flex: 1, textAlign: "center", padding: "12px 16px", borderRadius: "10px", backgroundColor: "#2563eb", color: "#ffffff", fontWeight: 600, textDecoration: "none" } }, "📞 Call +91 7794072244"),
                h("a", { href: `https://wa.me/917794072244?text=${encodeURIComponent(`Hello Jai Bhavani Cargo, we submitted Vendorship #${vndSubmitted.quote_number} for ${vndForm.company_name} (${vndForm.primary_corridors}).`)}`, target: "_blank", rel: "noreferrer", style: { flex: 1, textAlign: "center", padding: "12px 16px", borderRadius: "10px", backgroundColor: "#059669", color: "#ffffff", fontWeight: 600, textDecoration: "none" } }, "💬 WhatsApp Dispatch")
              )
            )
          )
        : h(
            "form",
            { onSubmit: handleVendorshipSubmit, style: { maxWidth: "820px", margin: "0 auto", borderRadius: "20px", border: "1px solid rgba(148,163,184,0.18)", backgroundColor: "#0f172a", padding: "28px", display: "flex", flexDirection: "column", gap: "16px", boxShadow: "0 20px 50px rgba(0,0,0,0.4)" } },
            h(
              "div",
              { style: { borderBottom: "1px solid rgba(148,163,184,0.15)", paddingBottom: "14px" } },
              h("h2", { style: { fontSize: "20px", fontWeight: 700, color: "#ffffff", margin: 0 } }, "B2B Fleet Vendorship & Contract Onboarding"),
              h("p", { style: { fontSize: "13px", color: "#94a3b8", margin: "4px 0 0" } }, "Share your monthly lanes & fleet requirements to receive our company profile, RC/GST pack & contract rate card.")
            ),
            h(
              "div",
              { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px" } },
              h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#94a3b8", marginBottom: "5px" } }, "Company / Factory Name *"), h("input", { type: "text", required: true, placeholder: "e.g. ABC Manufacturing Pvt Ltd", value: vndForm.company_name, onChange: (ev) => setVndForm({ ...vndForm, company_name: ev.target.value }), style: darkInputStyle })),
              h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#94a3b8", marginBottom: "5px" } }, "Contact Person Name"), h("input", { type: "text", placeholder: "Logistics / Procurement Manager", value: vndForm.customer_name, onChange: (ev) => setVndForm({ ...vndForm, customer_name: ev.target.value }), style: darkInputStyle })),
              h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#94a3b8", marginBottom: "5px" } }, "Mobile / WhatsApp Number *"), h("input", { type: "tel", required: true, placeholder: "10-digit mobile number", value: vndForm.customer_phone, onChange: (ev) => setVndForm({ ...vndForm, customer_phone: ev.target.value }), style: darkInputStyle })),
              h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#94a3b8", marginBottom: "5px" } }, "Work Email (Optional)"), h("input", { type: "email", placeholder: "name@company.com", value: vndForm.customer_email, onChange: (ev) => setVndForm({ ...vndForm, customer_email: ev.target.value }), style: darkInputStyle })),
              h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#94a3b8", marginBottom: "5px" } }, "Estimated Monthly Volume"), h("select", { value: vndForm.monthly_volume, onChange: (ev) => setVndForm({ ...vndForm, monthly_volume: ev.target.value }), style: darkInputStyle }, VOLUME_OPTIONS.map((v) => h("option", { key: v, value: v }, v)))),
              h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#94a3b8", marginBottom: "5px" } }, "Engagement Model"), h("select", { value: vndForm.engagement_model, onChange: (ev) => setVndForm({ ...vndForm, engagement_model: ev.target.value }), style: darkInputStyle }, ENGAGEMENT_OPTIONS.map((v) => h("option", { key: v, value: v }, v))))
            ),
            h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#94a3b8", marginBottom: "5px" } }, "Primary Operating Corridors"), h("input", { type: "text", placeholder: "e.g. Hyderabad ↔ Hubli / Pune / Local ORR", value: vndForm.primary_corridors, onChange: (ev) => setVndForm({ ...vndForm, primary_corridors: ev.target.value }), style: darkInputStyle })),
            h(
              "div",
              null,
              h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#94a3b8", marginBottom: "6px" } }, "Preferred Fleet Sizes"),
              h(
                "div",
                { style: { display: "flex", flexWrap: "wrap", gap: "8px" } },
                FLEET_CHIPS.map((fl) => {
                  const active = vndForm.preferred_fleet.includes(fl);
                  return h("button", { key: fl, type: "button", onClick: () => toggleFleet(fl), style: { padding: "7px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 600, cursor: "pointer", border: active ? "1px solid #f59e0b" : "1px solid #334155", backgroundColor: active ? "#f59e0b" : "#060b16", color: active ? "#090d16" : "#cbd5e1" } }, fl);
                })
              )
            ),
            vndError && h("p", { style: { fontSize: "12px", fontWeight: 600, color: "#fb7185", margin: 0 } }, vndError),
            h("button", { type: "submit", disabled: vndSubmitting, style: { width: "100%", height: "46px", borderRadius: "12px", backgroundColor: "#f59e0b", color: "#090d16", fontWeight: 700, fontSize: "14px", border: "none", cursor: "pointer" } }, vndSubmitting ? "Submitting..." : "Submit Vendorship Inquiry & Get Contact →")
          )),

    // City / Hyderabad Hub Picker Modal (Bottom Sheet on Mobile)
    cityPickerFor &&
      h(
        "div",
        { className: "jbc-qp-modal-backdrop", onClick: () => setCityPickerFor(null) },
        h(
          "div",
          { className: "jbc-qp-modal-sheet", onClick: (ev) => ev.stopPropagation() },
          h("div", { className: "jbc-qp-sheet-handle" }),
          h(
            "div",
            { style: { padding: "14px 18px", borderBottom: "1px solid #1e293b", display: "flex", alignItems: "center", justifyContent: "space-between" } },
            h("h3", { style: { fontSize: "16px", fontWeight: 700, color: "#ffffff", margin: 0 } }, tripScope === "local" ? (cityPickerFor === "origin" ? "Select Hyderabad Loading Area" : "Select Hyderabad Drop Area") : (cityPickerFor === "origin" ? "Select Loading City" : "Select Unloading City")),
            h("button", { type: "button", onClick: () => setCityPickerFor(null), style: { border: "none", background: "transparent", color: "#94a3b8", fontSize: "16px", fontWeight: 700, cursor: "pointer" } }, "✕")
          ),
          h(
            "div",
            { style: { padding: "16px 20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px" } },
            h(
              "div",
              { style: { display: "flex", gap: "8px" } },
              h("input", {
                type: "text",
                autoFocus: true,
                placeholder: tripScope === "local" ? "Search Hyderabad area or industrial hub..." : "Search or type any city name...",
                value: citySearch,
                onChange: (ev) => setCitySearch(ev.target.value),
                style: { flex: 1, height: "40px", padding: "0 12px", borderRadius: "10px", backgroundColor: "#060b16", border: "1px solid #3b82f6", color: "#ffffff", fontSize: "13.5px", colorScheme: "dark" }
              }),
              citySearch.trim().length >= 2 &&
                h("button", {
                  type: "button",
                  onClick: () => {
                    const val = citySearch.trim();
                    if (cityPickerFor === "origin") setOrigin(val);
                    else { setDestination(val); if (origin.trim()) setSearched(true); }
                    setCityPickerFor(null);
                  },
                  style: { padding: "0 14px", height: "40px", borderRadius: "10px", backgroundColor: "#2563eb", color: "#ffffff", border: "none", fontSize: "12.5px", fontWeight: 600, cursor: "pointer" }
                }, "Use Place")
            ),
            tripScope === "local"
              ? h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: "8px" } },
                  h("div", { style: { fontSize: "10.5px", fontWeight: 700, letterSpacing: "0.06em", color: "#34d399" } }, "HYDERABAD INDUSTRIAL & ORR HUBS"),
                  h(
                    "div",
                    { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
                    HYD_LOCAL_HUBS.filter((c) => !citySearch || c.toLowerCase().includes(citySearch.toLowerCase())).map((c) =>
                      h("button", {
                        key: c,
                        type: "button",
                        onClick: () => {
                          if (cityPickerFor === "origin") setOrigin(c);
                          else { setDestination(c); if (origin.trim()) setSearched(true); }
                          setCityPickerFor(null);
                        },
                        style: { padding: "6px 12px", borderRadius: "9999px", backgroundColor: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.35)", fontSize: "12px", fontWeight: 600, color: "#6ee7b7", cursor: "pointer" }
                      }, c)
                    )
                  )
                )
              : h(
                  d.Fragment,
                  null,
                  allAdminCities.length > 0 &&
                    h(
                      "div",
                      { style: { display: "flex", flexDirection: "column", gap: "8px" } },
                      h("div", { style: { fontSize: "10.5px", fontWeight: 700, letterSpacing: "0.06em", color: "#34d399" } }, "ACTIVE CORRIDOR HUBS"),
                      h(
                        "div",
                        { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
                        allAdminCities.filter((c) => !citySearch || c.toLowerCase().includes(citySearch.toLowerCase())).map((c) =>
                          h("button", {
                            key: "adm-" + c,
                            type: "button",
                            onClick: () => {
                              if (cityPickerFor === "origin") setOrigin(c);
                              else { setDestination(c); if (origin.trim()) setSearched(true); }
                              setCityPickerFor(null);
                            },
                            style: { padding: "6px 12px", borderRadius: "9999px", backgroundColor: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.35)", fontSize: "12px", fontWeight: 600, color: "#6ee7b7", cursor: "pointer" }
                          }, c)
                        )
                      )
                    ),
                  CITY_GROUPS.map((grp) => {
                    const filtered = grp.cities.filter((c) => !citySearch || c.toLowerCase().includes(citySearch.toLowerCase()));
                    if (filtered.length === 0) return null;
                    return h(
                      "div",
                      { key: grp.region, style: { display: "flex", flexDirection: "column", gap: "8px" } },
                      h("div", { style: { fontSize: "10.5px", fontWeight: 700, letterSpacing: "0.06em", color: "#64748b" } }, grp.region),
                      h(
                        "div",
                        { style: { display: "flex", flexWrap: "wrap", gap: "6px" } },
                        filtered.map((c) =>
                          h("button", {
                            key: c,
                            type: "button",
                            onClick: () => {
                              if (cityPickerFor === "origin") setOrigin(c);
                              else { setDestination(c); if (origin.trim()) setSearched(true); }
                              setCityPickerFor(null);
                            },
                            style: { padding: "6px 12px", borderRadius: "9999px", backgroundColor: "#060b16", border: "1px solid #1e293b", fontSize: "12px", fontWeight: 500, color: "#e2e8f0", cursor: "pointer" }
                          }, c)
                        )
                      )
                    );
                  })
                )
          )
        )
      ),

    // Lead Capture -> Unlocks Call +91 7794072244 & WhatsApp Modal (Bottom Sheet on Mobile)
    leadModal &&
      h(
        "div",
        { className: "jbc-qp-modal-backdrop", onClick: () => setLeadModal(null) },
        h(
          "div",
          { className: "jbc-qp-modal-sheet", onClick: (ev) => ev.stopPropagation(), style: { maxWidth: "460px", overflowY: "auto" } },
          h("div", { className: "jbc-qp-sheet-handle" }),
          h(
            "div",
            { style: { padding: "14px 18px", borderBottom: "1px solid #1e293b", backgroundColor: "#060b16", display: "flex", alignItems: "center", justifyContent: "space-between" } },
            h(
              "div",
              null,
              h("h3", { style: { fontSize: "15px", fontWeight: 700, color: "#ffffff", margin: 0 } }, leadSaved ? "Dispatch Contact Unlocked!" : "Enter Details to Connect with Dispatch Desk"),
              h("p", { style: { fontSize: "11.5px", color: "#94a3b8", margin: "2px 0 0" } }, `${origin || "Any Origin"} → ${destination || "Any Destination"}${leadModal.tier ? ` · ${leadModal.tier.name}` : ""}`)
            ),
            h("button", { type: "button", onClick: () => setLeadModal(null), style: { border: "none", background: "transparent", color: "#94a3b8", fontSize: "16px", fontWeight: 700, cursor: "pointer" } }, "✕")
          ),
          leadSaved
            ? h(
                "div",
                { style: { padding: "20px", display: "flex", flexDirection: "column", gap: "12px" } },
                h("div", { style: { padding: "12px", borderRadius: "10px", backgroundColor: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.3)", fontSize: "12.5px", color: "#6ee7b7", fontWeight: 600 } }, `✓ Request #${leadSaved.quote_number} saved! Our dispatch desk has received your details.`),
                h("a", { href: "tel:+917794072244", style: { width: "100%", padding: "13px 16px", borderRadius: "12px", backgroundColor: "#2563eb", color: "#ffffff", fontWeight: 700, fontSize: "14px", textAlign: "center", textDecoration: "none" } }, "📞 Call Dispatch: +91 7794072244"),
                h("a", { href: `https://wa.me/917794072244?text=${encodeURIComponent(`Hello Jai Bhavani Cargo, I am ${leadForm.customer_name} (${leadForm.customer_phone}). Inquiry #${leadSaved.quote_number} for ${origin || "Route"} to ${destination || "Destination"}${leadModal.tier ? ` (${leadModal.tier.name})` : ""}.`)}`, target: "_blank", rel: "noreferrer", style: { width: "100%", padding: "13px 16px", borderRadius: "12px", backgroundColor: "#059669", color: "#ffffff", fontWeight: 700, fontSize: "14px", textAlign: "center", textDecoration: "none" } }, "💬 WhatsApp +91 7794072244")
              )
            : h(
                "form",
                { onSubmit: handleLeadSubmit, style: { padding: "20px", display: "flex", flexDirection: "column", gap: "12px" } },
                h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#94a3b8", marginBottom: "4px" } }, "Your Name / Company *"), h("input", { type: "text", required: true, placeholder: "e.g. Rajesh / ABC Logistics", value: leadForm.customer_name, onChange: (ev) => setLeadForm({ ...leadForm, customer_name: ev.target.value }), style: darkInputStyle })),
                h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#94a3b8", marginBottom: "4px" } }, "Mobile / WhatsApp Number *"), h("input", { type: "tel", required: true, placeholder: "10-digit mobile number", value: leadForm.customer_phone, onChange: (ev) => setLeadForm({ ...leadForm, customer_phone: ev.target.value }), style: darkInputStyle })),
                h(
                  "div",
                  { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" } },
                  h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#94a3b8", marginBottom: "4px" } }, "Loading Date"), h("input", { type: "date", value: leadForm.loading_date, onChange: (ev) => setLeadForm({ ...leadForm, loading_date: ev.target.value }), style: { ...darkInputStyle, padding: "0 10px", fontSize: "12px" } })),
                  h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#94a3b8", marginBottom: "4px" } }, "Email (Optional)"), h("input", { type: "email", placeholder: "name@company.com", value: leadForm.customer_email, onChange: (ev) => setLeadForm({ ...leadForm, customer_email: ev.target.value }), style: { ...darkInputStyle, padding: "0 10px", fontSize: "12px" } }))
                ),
                h("div", null, h("label", { style: { display: "block", fontSize: "11px", fontWeight: 600, color: "#94a3b8", marginBottom: "4px" } }, "Material / Pickup Notes (Optional)"), h("textarea", { rows: 2, placeholder: "Cargo type, weight, or pickup notes...", value: leadForm.notes, onChange: (ev) => setLeadForm({ ...leadForm, notes: ev.target.value }), style: { width: "100%", padding: "10px 12px", borderRadius: "10px", backgroundColor: "#060b16", border: "1px solid #334155", color: "#ffffff", fontSize: "12.5px", colorScheme: "dark" } })),
                leadError && h("p", { style: { fontSize: "12px", fontWeight: 600, color: "#fb7185", margin: 0 } }, leadError),
                h("button", { type: "submit", disabled: leadSaving, style: { width: "100%", height: "44px", borderRadius: "12px", backgroundColor: "#2563eb", color: "#ffffff", fontWeight: 700, fontSize: "13.5px", border: "none", cursor: "pointer" } }, leadSaving ? "Saving..." : "Submit & Show Call / WhatsApp Number →")
              )
        )
      ),

    // Sticky Mobile Bottom Dispatch Bar
    h(
      "div",
      { className: "jbc-qp-sticky-bar" },
      h("a", {
        href: "tel:+917794072244",
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "6px",
          height: "44px",
          borderRadius: "12px",
          backgroundColor: "#059669",
          color: "#ffffff",
          fontSize: "13.5px",
          fontWeight: 700,
          textDecoration: "none"
        }
      }, "📞 Call Dispatch"),
      h("button", {
        type: "button",
        onClick: () => openLeadModal(null, 0, "contact"),
        style: {
          height: "44px",
          borderRadius: "12px",
          backgroundColor: "#2563eb",
          color: "#ffffff",
          fontSize: "13.5px",
          fontWeight: 700,
          border: "none",
          cursor: "pointer"
        }
      }, "💬 Instant Quote →")
    )
  );
}
