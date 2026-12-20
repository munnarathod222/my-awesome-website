import { r as d } from "./vendor-react-Bs5V2qFE.js";

const h = d.createElement;

const CITY_GROUPS = [
  { region: "SOUTH & TELANGANA", cities: ["Hyderabad", "Hubli", "Bangalore", "Chennai", "Vijayawada", "Vizag", "Coimbatore", "Mysore", "Cochin", "Tirunelveli", "Trichy", "Salem"] },
  { region: "WEST", cities: ["Mumbai", "Pune", "Goa", "Nagpur", "Ahmedabad", "Surat", "Aurangabad", "Indore", "Rajkot", "Vapi"] },
  { region: "NORTH & CENTRAL", cities: ["Delhi", "Gurgaon", "Jaipur", "Kanpur", "Ludhiana", "Ambala", "Haridwar", "Rudrapur"] },
  { region: "EAST", cities: ["Kolkata", "Raipur", "Bhubaneshwar", "Durgapur", "Guwahati", "Patna", "Ranchi", "Siliguri"] },
];

const VEHICLE_TIERS = [
  { key: "mxl_32", name: "32 ft Container Truck (MXL)", spec: "Closed body · 15 Ton · 32×8×8.5 ft", badge: "MXL" },
  { key: "sxl_32", name: "32 ft Container Truck (SXL)", spec: "Closed body · 7–9 Ton · 32×8×8.5 ft", badge: "SXL" },
  { key: "c_20_24", name: "20ft / 22ft / 24ft Container", spec: "Closed body · 6–8 Ton", badge: "20–24FT" },
  { key: "open_19", name: "17ft / 19ft Open Truck", spec: "Open body · 6–7 Ton", badge: "19FT" },
  { key: "tyre_10", name: "10 Tyre Open Truck", spec: "Open body · 16–18 Ton", badge: "10 TYRE" },
  { key: "tyre_12", name: "12 Tyre Open Truck", spec: "Open body · 22–25 Ton", badge: "12 TYRE" },
];

const FLEET_CHIPS = ["32 FT SXL", "32 FT MXL", "24 FT SXL", "20 FT Container", "17/19 FT Open", "10/12 Tyre"];
const VOLUME_OPTIONS = ["1–5 Loads / Month", "5–20 Loads / Month", "20–50 Loads / Month", "50+ Loads / Month (Enterprise)"];
const ENGAGEMENT_OPTIONS = ["Empanelled B2B Vendor", "Dedicated Monthly Contract", "Spot / Reverse Auction"];

const normCity = (s) => String(s || "").trim().toLowerCase();

export default function PublicQuotePortal() {
  const [mode, setMode] = d.useState("spot"); // "spot" | "vendorship"
  const [corridors, setCorridors] = d.useState([]);
  const [origin, setOrigin] = d.useState("");
  const [destination, setDestination] = d.useState("");
  const [searched, setSearched] = d.useState(false);

  // City Picker Modal
  const [cityPickerFor, setCityPickerFor] = d.useState(null); // "origin" | "destination" | null
  const [citySearch, setCitySearch] = d.useState("");

  // Lead Capture / Contact Desk Modal (required before revealing Call button)
  const [leadModal, setLeadModal] = d.useState(null); // { tier, price, intent: "book" | "contact" } | null
  const [leadForm, setLeadForm] = d.useState({ customer_name: "", customer_phone: "", customer_email: "", loading_date: "", notes: "" });
  const [leadSaving, setLeadSaving] = d.useState(false);
  const [leadError, setLeadError] = d.useState("");
  const [leadSaved, setLeadSaved] = d.useState(null); // saved quote object -> unlocks Call +91 7794072244

  // Vendorship Form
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
    fetch("/api/quotes/public-corridor-rates?t=" + Date.now())
      .then((r) => r.json())
      .then((j) => {
        if (j && j.success && Array.isArray(j.corridors)) {
          setCorridors(j.corridors);
        }
      })
      .catch(() => {});
  }, []);

  const matchedCorridor = d.useMemo(() => {
    if (!origin.trim() || !destination.trim()) return null;
    const o = normCity(origin);
    const dst = normCity(destination);
    return (
      corridors.find((c) => normCity(c.origin) === o && normCity(c.destination) === dst) ||
      corridors.find((c) => normCity(c.origin).includes(o) && normCity(c.destination).includes(dst)) ||
      null
    );
  }, [corridors, origin, destination]);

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
      const res = await fetch("/api/quotes/public-inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inquiry_type: "spot_quote",
          customer_name: leadForm.customer_name.trim(),
          customer_phone: leadForm.customer_phone.trim(),
          customer_email: leadForm.customer_email.trim(),
          origin: origin.trim() || "As Discussed",
          destination: destination.trim() || "As Discussed",
          truck_size: truckLabel,
          total_price: Number(leadModal?.price || 0) || 0,
          notes: `[${leadModal?.intent === "contact" ? "CONTACT_DESK" : "BOOK_TRUCK"}]${leadForm.loading_date ? ` Loading Date: ${leadForm.loading_date}.` : ""}${leadForm.notes.trim() ? ` ${leadForm.notes.trim()}` : ""}`,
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

  return h(
    "div",
    { className: "space-y-8 max-w-6xl mx-auto" },

    // Top Brand & Mode Switcher Bar
    h(
      "div",
      { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2" },
      h(
        "div",
        null,
        h(
          "div",
          { className: "inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold mb-2" },
          h("span", { className: "w-2 h-2 rounded-full bg-emerald-400 animate-pulse" }),
          "JAI BHAVANI CARGO · DIRECT FLEET & CORRIDOR DESK"
        ),
        h("h1", { className: "text-2xl sm:text-3xl font-black tracking-tight text-white" }, "Check Fleet Rates & Book Trucks")
      ),
      h(
        "div",
        { className: "flex items-center gap-2 flex-wrap" },
        h(
          "div",
          { className: "inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800 gap-1" },
          h(
            "button",
            {
              type: "button",
              onClick: () => setMode("spot"),
              className: `px-3.5 py-2 rounded-lg text-xs font-extrabold transition cursor-pointer ${mode === "spot" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`
            },
            "🚛 Book Truck"
          ),
          h(
            "button",
            {
              type: "button",
              onClick: () => setMode("vendorship"),
              className: `px-3.5 py-2 rounded-lg text-xs font-extrabold transition cursor-pointer ${mode === "vendorship" ? "bg-amber-500 text-slate-950" : "text-slate-400 hover:text-white"}`
            },
            "🤝 B2B Vendorship"
          )
        ),
        h(
          "button",
          {
            type: "button",
            onClick: () => openLeadModal(null, 0, "contact"),
            className: "px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-lg transition cursor-pointer"
          },
          "📞 Contact Desk"
        )
      )
    ),

    mode === "spot" &&
      h(
        "div",
        { className: "space-y-8" },

        // Clean Search-First FROM <-> TO Bar
        h(
          "form",
          {
            onSubmit: handleSearchSubmit,
            className: "rounded-2xl border border-slate-700/80 bg-slate-900/95 p-3 sm:p-4 shadow-2xl"
          },
          h(
            "div",
            { className: "grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center" },
            h(
              "button",
              {
                type: "button",
                onClick: () => { setCitySearch(""); setCityPickerFor("origin"); },
                className: "md:col-span-4 text-left px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-blue-500/50 transition cursor-pointer"
              },
              h("div", { className: "text-[10px] font-bold uppercase tracking-wider text-slate-400" }, "FROM (LOADING HUB)"),
              h("div", { className: `text-sm font-extrabold mt-0.5 truncate ${origin ? "text-white" : "text-slate-500"}` }, origin ? `📍 ${origin}` : "Select Loading City...")
            ),
            h(
              "div",
              { className: "md:col-span-1 flex justify-center" },
              h(
                "button",
                {
                  type: "button",
                  onClick: handleSwap,
                  title: "Swap Origin & Destination",
                  className: "w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center justify-center text-sm font-bold cursor-pointer"
                },
                "⇄"
              )
            ),
            h(
              "button",
              {
                type: "button",
                onClick: () => { setCitySearch(""); setCityPickerFor("destination"); },
                className: "md:col-span-4 text-left px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/50 transition cursor-pointer"
              },
              h("div", { className: "text-[10px] font-bold uppercase tracking-wider text-slate-400" }, "TO (UNLOADING HUB)"),
              h("div", { className: `text-sm font-extrabold mt-0.5 truncate ${destination ? "text-white" : "text-slate-500"}` }, destination ? `📍 ${destination}` : "Select Unloading City...")
            ),
            h(
              "div",
              { className: "md:col-span-3" },
              h(
                "button",
                {
                  type: "submit",
                  className: "w-full h-[54px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm shadow-lg transition cursor-pointer"
                },
                "🔍 Get Rates & Book"
              )
            )
          )
        ),

        // Instant Horizontal Vehicle Fleet Cards (shown when route is searched)
        showResults &&
          h(
            "div",
            { className: "space-y-4" },
            h(
              "div",
              { className: "flex flex-wrap items-center justify-between gap-3 px-1" },
              h(
                "div",
                null,
                h("h2", { className: "text-lg sm:text-xl font-black text-white" }, `${origin} → ${destination} Transportation Service`),
                h("p", { className: "text-xs text-slate-400" }, matchedCorridor ? "Verified Jai Bhavani Cargo Corridor · Direct Owner-Operated Fleet" : "Custom Corridor · Request instant dispatch rate from our desk")
              ),
              h(
                "div",
                { className: "flex items-center gap-2" },
                matchedCorridor?.distance_km > 0 &&
                  h("span", { className: "px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-mono font-bold text-slate-200" }, `~${matchedCorridor.distance_km} km`),
                h(
                  "button",
                  {
                    type: "button",
                    onClick: () => openLeadModal(null, 0, "contact"),
                    className: "px-3.5 py-1.5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold cursor-pointer"
                  },
                  "📞 Contact Desk"
                )
              )
            ),

            h(
              "div",
              { className: "space-y-3" },
              VEHICLE_TIERS.map((tier) => {
                const rateObj = matchedCorridor?.rates?.[tier.key];
                const price = Number(rateObj?.price || 0);
                const rangeText = rateObj?.range_text || "";
                return h(
                  "div",
                  {
                    key: tier.key,
                    className: "rounded-2xl border border-slate-800 bg-slate-900/90 hover:border-slate-700 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg transition"
                  },
                  h(
                    "div",
                    { className: "flex items-center gap-4 min-w-0" },
                    h(
                      "div",
                      { className: "w-16 h-12 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center shrink-0" },
                      h("span", { className: "text-base leading-none" }, "🚛"),
                      h("span", { className: "text-[9px] font-black text-amber-400 mt-1" }, tier.badge)
                    ),
                    h(
                      "div",
                      { className: "min-w-0" },
                      h("div", { className: "text-sm sm:text-base font-extrabold text-white truncate" }, tier.name),
                      h("div", { className: "text-xs text-slate-400 mt-0.5" }, tier.spec)
                    )
                  ),
                  h(
                    "div",
                    { className: "flex items-center justify-between sm:justify-end gap-4 shrink-0 border-t sm:border-t-0 border-slate-800 pt-3 sm:pt-0" },
                    price > 0
                      ? h(
                          "div",
                          { className: "text-left sm:text-right" },
                          h("div", { className: "text-xl sm:text-2xl font-black font-mono text-emerald-400" }, `₹${price.toLocaleString("en-IN")}`),
                          rangeText && h("div", { className: "text-[11px] text-slate-400 font-mono" }, rangeText)
                        )
                      : h(
                          "div",
                          { className: "text-left sm:text-right" },
                          h("div", { className: "text-xs font-bold text-amber-400" }, "Custom Lane Rate"),
                          h("div", { className: "text-[10px] text-slate-400" }, "Instant Desk Quote")
                        ),
                    h(
                      "div",
                      { className: "flex items-center gap-2" },
                      h(
                        "button",
                        {
                          type: "button",
                          onClick: () => openLeadModal(tier, price, "contact"),
                          className: "px-3 py-2.5 rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
                        },
                        "📞 Contact Desk"
                      ),
                      h(
                        "button",
                        {
                          type: "button",
                          onClick: () => openLeadModal(tier, price, price > 0 ? "book" : "contact"),
                          className: "px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold shadow cursor-pointer"
                        },
                        price > 0 ? "Book Truck →" : "Get Rates & Book →"
                      )
                    )
                  )
                );
              })
            )
          ),

        // JBC Capabilities Strip
        h(
          "div",
          { className: "rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 grid grid-cols-2 lg:grid-cols-4 gap-4" },
          [
            { icon: "🚛", k: "14ft – 32ft Fleet", v: "SXL, MXL & Open Trucks" },
            { icon: "📡", k: "24×7 Live GPS", v: "Real-Time Tracking Links" },
            { icon: "⏱️", k: "99.2% On-Time SLA", v: "Direct Owner Fleet" },
            { icon: "📄", k: "GST & Digital e-POD", v: "Instant LR & B2B Billing" },
          ].map((item) =>
            h(
              "div",
              { key: item.k, className: "flex items-center gap-3" },
              h("div", { className: "text-2xl shrink-0" }, item.icon),
              h(
                "div",
                null,
                h("div", { className: "text-xs sm:text-sm font-extrabold text-white" }, item.k),
                h("div", { className: "text-[11px] text-slate-400" }, item.v)
              )
            )
          )
        ),

        // Featured Admin-Managed Corridor Rate Cards
        h(
          "div",
          { className: "space-y-4" },
          h(
            "div",
            { className: "text-center space-y-1" },
            h("span", { className: "inline-block px-3 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold uppercase tracking-wider" }, "DIRECT CORRIDOR RATES"),
            h("h2", { className: "text-xl sm:text-2xl font-black text-white" }, "Truck Rates & Transport Charges"),
            h("p", { className: "text-xs text-slate-400" }, "Click any corridor card to view full fleet availability & book.")
          ),
          featuredCorridors.length === 0
            ? h(
                "div",
                { className: "rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center space-y-3" },
                h("p", { className: "text-sm text-slate-300 font-semibold" }, "Search any Origin → Destination above to check truck availability & request an instant quote from our dispatch desk."),
                h(
                  "button",
                  {
                    type: "button",
                    onClick: () => openLeadModal(null, 0, "contact"),
                    className: "px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
                  },
                  "📞 Contact Dispatch Desk"
                )
              )
            : h(
                "div",
                { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" },
                featuredCorridors.map((cItem) =>
                  h(
                    "button",
                    {
                      key: cItem.id,
                      type: "button",
                      onClick: () => {
                        setOrigin(cItem.origin);
                        setDestination(cItem.destination);
                        setSearched(true);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      },
                      className: "text-left rounded-2xl border border-slate-800 bg-slate-900/90 hover:border-blue-500/60 p-4 space-y-3 transition shadow-lg cursor-pointer"
                    },
                    h(
                      "div",
                      { className: "flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5" },
                      h("div", { className: "text-xs font-black text-white truncate" }, `${cItem.origin} → ${cItem.destination}`),
                      cItem.distance_km > 0 && h("span", { className: "px-2 py-0.5 rounded-full bg-slate-950 border border-slate-700 text-[10px] font-mono text-slate-300 shrink-0" }, `${cItem.distance_km} km`)
                    ),
                    h(
                      "div",
                      { className: "space-y-1.5 text-xs" },
                      VEHICLE_TIERS.slice(0, 4).map((t) => {
                        const r = cItem.rates?.[t.key];
                        return h(
                          "div",
                          { key: t.key, className: "flex items-center justify-between gap-2" },
                          h("span", { className: "text-slate-400 truncate text-[11px]" }, t.name),
                          r && r.price > 0
                            ? h("span", { className: "font-mono font-extrabold text-emerald-400 shrink-0" }, `₹${Number(r.price).toLocaleString("en-IN")}`)
                            : h("span", { className: "text-[10px] font-bold text-amber-400 shrink-0" }, "Contact Desk")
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
            { className: "max-w-2xl mx-auto rounded-3xl border border-emerald-500/40 bg-slate-900 overflow-hidden shadow-2xl" },
            h(
              "div",
              { className: "bg-emerald-600 p-7 text-center text-white" },
              h("div", { className: "text-3xl mb-2" }, "✓"),
              h("h2", { className: "text-2xl font-black" }, "Vendorship Application Received!"),
              h("p", { className: "text-sm text-emerald-100 mt-1" }, `Reference: ${vndSubmitted.quote_number}`)
            ),
            h(
              "div",
              { className: "p-6 space-y-4 text-sm text-slate-200" },
              h("p", null, "Thank you! Your details are saved with our Contracts Desk. You can now call or WhatsApp us directly:"),
              h(
                "div",
                { className: "flex flex-col sm:flex-row gap-3 pt-2" },
                h("a", { href: "tel:+917794072244", className: "flex-1 text-center py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold" }, "📞 Call +91 7794072244"),
                h(
                  "a",
                  {
                    href: `https://wa.me/917794072244?text=${encodeURIComponent(`Hello Jai Bhavani Cargo, we submitted Vendorship #${vndSubmitted.quote_number} for ${vndForm.company_name} (${vndForm.primary_corridors}).`)}`,
                    target: "_blank",
                    rel: "noreferrer",
                    className: "flex-1 text-center py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                  },
                  "💬 WhatsApp Dispatch"
                )
              )
            )
          )
        : h(
            "form",
            { onSubmit: handleVendorshipSubmit, className: "max-w-4xl mx-auto rounded-3xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8 shadow-2xl space-y-5" },
            h(
              "div",
              { className: "border-b border-slate-800 pb-4" },
              h("h2", { className: "text-xl font-black text-white" }, "B2B Fleet Vendorship & Contract Onboarding"),
              h("p", { className: "text-xs text-slate-400 mt-1" }, "Share your monthly lanes & fleet requirements to receive our company profile, RC/GST pack & contract rate card.")
            ),
            h(
              "div",
              { className: "grid grid-cols-1 md:grid-cols-2 gap-4" },
              h("input", { type: "text", required: true, placeholder: "Company / Factory Name *", value: vndForm.company_name, onChange: (ev) => setVndForm({ ...vndForm, company_name: ev.target.value }), className: "h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white" }),
              h("input", { type: "text", placeholder: "Contact Person Name", value: vndForm.customer_name, onChange: (ev) => setVndForm({ ...vndForm, customer_name: ev.target.value }), className: "h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white" }),
              h("input", { type: "tel", required: true, placeholder: "Mobile / WhatsApp Number *", value: vndForm.customer_phone, onChange: (ev) => setVndForm({ ...vndForm, customer_phone: ev.target.value }), className: "h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white" }),
              h("input", { type: "email", placeholder: "Work Email (Optional)", value: vndForm.customer_email, onChange: (ev) => setVndForm({ ...vndForm, customer_email: ev.target.value }), className: "h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white" }),
              h("input", { type: "text", placeholder: "Primary Corridors (e.g. Hyderabad ↔ Hubli / Pune)", value: vndForm.primary_corridors, onChange: (ev) => setVndForm({ ...vndForm, primary_corridors: ev.target.value }), className: "md:col-span-2 h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white" }),
              h("select", { value: vndForm.monthly_volume, onChange: (ev) => setVndForm({ ...vndForm, monthly_volume: ev.target.value }), className: "h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white" }, VOLUME_OPTIONS.map((v) => h("option", { key: v, value: v }, v))),
              h("select", { value: vndForm.engagement_model, onChange: (ev) => setVndForm({ ...vndForm, engagement_model: ev.target.value }), className: "h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white" }, ENGAGEMENT_OPTIONS.map((v) => h("option", { key: v, value: v }, v)))
            ),
            h(
              "div",
              { className: "flex flex-wrap gap-2" },
              FLEET_CHIPS.map((fl) => {
                const active = vndForm.preferred_fleet.includes(fl);
                return h("button", { key: fl, type: "button", onClick: () => toggleFleet(fl), className: `px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${active ? "bg-amber-500 text-slate-950 border-amber-400" : "bg-slate-950 text-slate-300 border-slate-700"}` }, fl);
              })
            ),
            vndError && h("p", { className: "text-xs font-bold text-rose-400" }, vndError),
            h("button", { type: "submit", disabled: vndSubmitting, className: "w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm cursor-pointer" }, vndSubmitting ? "Submitting..." : "Submit Vendorship Inquiry & Get Contact →")
          )),

    // Grouped City / Hub Picker Modal
    cityPickerFor &&
      h(
        "div",
        { className: "fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" },
        h(
          "div",
          { className: "w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]" },
          h(
            "div",
            { className: "p-4 border-b border-slate-800 flex items-center justify-between" },
            h("h3", { className: "text-base font-black text-white" }, cityPickerFor === "origin" ? "Select Loading City" : "Select Unloading City"),
            h("button", { type: "button", onClick: () => setCityPickerFor(null), className: "text-slate-400 hover:text-white font-bold px-2 cursor-pointer" }, "✕")
          ),
          h(
            "div",
            { className: "p-4 space-y-4 overflow-y-auto" },
            h("div", { className: "flex gap-2" },
              h("input", {
                type: "text",
                autoFocus: true,
                placeholder: "Search or type any city name...",
                value: citySearch,
                onChange: (ev) => setCitySearch(ev.target.value),
                className: "flex-1 h-10 px-3 rounded-xl bg-slate-950 border border-blue-500/60 text-sm text-white"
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
                  className: "px-3.5 h-10 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
                }, "Use City")
            ),
            allAdminCities.length > 0 &&
              h(
                "div",
                { className: "space-y-1.5" },
                h("div", { className: "text-[10px] font-bold uppercase tracking-wider text-emerald-400" }, "ACTIVE CORRIDOR HUBS"),
                h(
                  "div",
                  { className: "flex flex-wrap gap-1.5" },
                  allAdminCities.filter((c) => !citySearch || c.toLowerCase().includes(citySearch.toLowerCase())).map((c) =>
                    h("button", {
                      key: "adm-" + c,
                      type: "button",
                      onClick: () => {
                        if (cityPickerFor === "origin") setOrigin(c);
                        else { setDestination(c); if (origin.trim()) setSearched(true); }
                        setCityPickerFor(null);
                      },
                      className: "px-3 py-1.5 rounded-full bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-xs font-bold text-emerald-300 cursor-pointer"
                    }, c)
                  )
                )
              ),
            CITY_GROUPS.map((grp) => {
              const filtered = grp.cities.filter((c) => !citySearch || c.toLowerCase().includes(citySearch.toLowerCase()));
              if (filtered.length === 0) return null;
              return h(
                "div",
                { key: grp.region, className: "space-y-1.5" },
                h("div", { className: "text-[10px] font-bold uppercase tracking-wider text-slate-400" }, grp.region),
                h(
                  "div",
                  { className: "flex flex-wrap gap-1.5" },
                  filtered.map((c) =>
                    h("button", {
                      key: c,
                      type: "button",
                      onClick: () => {
                        if (cityPickerFor === "origin") setOrigin(c);
                        else { setDestination(c); if (origin.trim()) setSearched(true); }
                        setCityPickerFor(null);
                      },
                      className: "px-3 py-1.5 rounded-full bg-slate-950 hover:bg-blue-600/20 border border-slate-800 hover:border-blue-500/50 text-xs font-semibold text-slate-200 cursor-pointer"
                    }, c)
                  )
                )
              );
            })
          )
        )
      ),

    // Lead Capture -> Unlocks Call +91 7794072244 & WhatsApp Modal
    leadModal &&
      h(
        "div",
        { className: "fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" },
        h(
          "div",
          { className: "w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden" },
          h(
            "div",
            { className: "p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950" },
            h(
              "div",
              null,
              h("h3", { className: "text-sm font-black text-white" }, leadSaved ? "Dispatch Contact Unlocked!" : "Enter Details to Connect with Dispatch Desk"),
              h("p", { className: "text-[11px] text-slate-400" }, `${origin || "Any Origin"} → ${destination || "Any Destination"}${leadModal.tier ? ` · ${leadModal.tier.name}` : ""}`)
            ),
            h("button", { type: "button", onClick: () => setLeadModal(null), className: "text-slate-400 hover:text-white font-bold px-2 cursor-pointer" }, "✕")
          ),
          leadSaved
            ? h(
                "div",
                { className: "p-5 space-y-4" },
                h(
                  "div",
                  { className: "p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 font-semibold" },
                  `✓ Request #${leadSaved.quote_number} saved! Our dispatch desk has received your details.`
                ),
                h(
                  "div",
                  { className: "space-y-2.5" },
                  h(
                    "a",
                    {
                      href: "tel:+917794072244",
                      className: "w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg"
                    },
                    "📞 Call Dispatch: +91 7794072244"
                  ),
                  h(
                    "a",
                    {
                      href: `https://wa.me/917794072244?text=${encodeURIComponent(`Hello Jai Bhavani Cargo, I am ${leadForm.customer_name} (${leadForm.customer_phone}). Inquiry #${leadSaved.quote_number} for ${origin || "Route"} to ${destination || "Destination"}${leadModal.tier ? ` (${leadModal.tier.name})` : ""}.`)}`,
                      target: "_blank",
                      rel: "noreferrer",
                      className: "w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg"
                    },
                    "💬 WhatsApp +91 7794072244"
                  )
                )
              )
            : h(
                "form",
                { onSubmit: handleLeadSubmit, className: "p-5 space-y-3.5" },
                h("input", {
                  type: "text",
                  required: true,
                  placeholder: "Your Name / Company Name *",
                  value: leadForm.customer_name,
                  onChange: (ev) => setLeadForm({ ...leadForm, customer_name: ev.target.value }),
                  className: "w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                }),
                h("input", {
                  type: "tel",
                  required: true,
                  placeholder: "Mobile / WhatsApp Number *",
                  value: leadForm.customer_phone,
                  onChange: (ev) => setLeadForm({ ...leadForm, customer_phone: ev.target.value }),
                  className: "w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                }),
                h("div", { className: "grid grid-cols-2 gap-2" },
                  h("input", {
                    type: "date",
                    value: leadForm.loading_date,
                    onChange: (ev) => setLeadForm({ ...leadForm, loading_date: ev.target.value }),
                    className: "h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  }),
                  h("input", {
                    type: "email",
                    placeholder: "Email (Optional)",
                    value: leadForm.customer_email,
                    onChange: (ev) => setLeadForm({ ...leadForm, customer_email: ev.target.value }),
                    className: "h-10 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  })
                ),
                h("textarea", {
                  rows: 2,
                  placeholder: "Material, weight, or pickup notes (Optional)",
                  value: leadForm.notes,
                  onChange: (ev) => setLeadForm({ ...leadForm, notes: ev.target.value }),
                  className: "w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                }),
                leadError && h("p", { className: "text-xs font-bold text-rose-400" }, leadError),
                h(
                  "button",
                  {
                    type: "submit",
                    disabled: leadSaving,
                    className: "w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm shadow-lg cursor-pointer"
                  },
                  leadSaving ? "Saving..." : "Submit & Show Call / WhatsApp Number →"
                )
              )
        )
      )
  );
}
