import { r as d } from "./vendor-react-Bs5V2qFE.js";

const h = d.createElement;

const FLEET_CHIPS = ["32 FT SXL", "32 FT MXL", "24 FT SXL", "20 FT Container", "14 FT / 17 FT", "Open 10/12 Tyre"];
const VOLUME_OPTIONS = ["1–5 Loads / Month", "5–20 Loads / Month", "20–50 Loads / Month", "50+ Loads / Month (Enterprise)"];
const ENGAGEMENT_OPTIONS = ["Empanelled B2B Vendor", "Dedicated Monthly Contract", "Spot / Reverse Auction"];

export default function PublicQuotePortal({ SpotQuoteCalculator, onPrefillLane }) {
  const [mode, setMode] = d.useState("spot"); // "spot" | "vendorship"
  const [corridors, setCorridors] = d.useState([]);
  const [vndForm, setVndForm] = d.useState({
    company_name: "",
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    gstin: "",
    primary_corridors: "Hyderabad ↔ Bengaluru / Hubli / Pune",
    monthly_volume: VOLUME_OPTIONS[1],
    engagement_model: ENGAGEMENT_OPTIONS[0],
    preferred_fleet: ["32 FT SXL"],
    notes: "",
  });
  const [vndSubmitting, setVndSubmitting] = d.useState(false);
  const [vndError, setVndError] = d.useState("");
  const [vndSubmitted, setVndSubmitted] = d.useState(null);

  d.useEffect(() => {
    fetch("/api/public/routes?t=" + Date.now())
      .then((r) => r.json())
      .then((j) => {
        if (j && Array.isArray(j.routes)) {
          setCorridors(j.routes.slice(0, 6));
        }
      })
      .catch(() => {});
  }, []);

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
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Submission failed");
      }
      setVndSubmitted(json.quote);
      window.dispatchEvent(new CustomEvent("jbc_new_quote_submitted", { detail: json.quote }));
      try {
        const bc = new BroadcastChannel("jbc_quotes_channel");
        bc.postMessage({ quote: json.quote });
        setTimeout(() => bc.close(), 1000);
      } catch (_) {}
    } catch (err) {
      setVndError(err.message || "Could not submit application. Please WhatsApp us directly.");
    } finally {
      setVndSubmitting(false);
    }
  };

  const cards = [
    { icon: "🚛", title: "Owned 14ft–32ft Fleet", desc: "32ft SXL/MXL Containers & Open Trucks ready for placement" },
    { icon: "📡", title: "Live GPS & e-POD", desc: "Real-time tracking links & digital POD dispatch" },
    { icon: "⏱️", title: "99.2% On-Time SLA", desc: "Dedicated Hyderabad, Karnataka, Maharashtra & Pan-India lanes" },
    { icon: "📄", title: "GST & B2B Billing", desc: "100% compliant LR, e-Way Bill & corporate credit terms" },
  ];

  return h(
    "div",
    { className: "space-y-8" },

    // Enterprise Trust & Direct Desk Header
    h(
      "div",
      { className: "rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 p-6 sm:p-8 shadow-2xl" },
      h(
        "div",
        { className: "flex flex-col lg:flex-row lg:items-center justify-between gap-6" },
        h(
          "div",
          { className: "space-y-3 max-w-2xl" },
          h(
            "div",
            { className: "inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold" },
            h("span", { className: "w-2 h-2 rounded-full bg-emerald-400 animate-pulse" }),
            "24×7 Direct Dispatch & B2B Vendorship Desk"
          ),
          h("h1", { className: "text-2xl sm:text-4xl font-black tracking-tight text-white" }, "Book a Truck or Empanel Jai Bhavani Cargo"),
          h("p", { className: "text-sm sm:text-base text-slate-300" }, "Instant freight estimates for spot loads or fast-track corporate vendorship onboarding. Direct owner-operated fleet — zero middlemen.")
        ),
        h(
          "div",
          { className: "flex flex-wrap sm:flex-nowrap gap-3 shrink-0" },
          h(
            "a",
            {
              href: "tel:+917794072244",
              className: "inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-sm font-bold transition"
            },
            "📞 +91 7794072244"
          ),
          h(
            "a",
            {
              href: "https://wa.me/917794072244?text=" + encodeURIComponent("Hello Jai Bhavani Cargo, I scanned your visiting card and would like to discuss loads / vendorship."),
              target: "_blank",
              rel: "noreferrer",
              className: "inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold shadow-lg transition"
            },
            "💬 WhatsApp Dispatch"
          )
        )
      ),

      // 4-Card Capabilities Strip
      h(
        "div",
        { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-800/80" },
        cards.map((c) =>
          h(
            "div",
            { key: c.title, className: "p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800/90 flex items-start gap-3" },
            h("div", { className: "text-2xl shrink-0" }, c.icon),
            h(
              "div",
              null,
              h("div", { className: "text-xs font-extrabold text-white" }, c.title),
              h("div", { className: "text-[11px] text-slate-400 mt-0.5 leading-snug" }, c.desc)
            )
          )
        )
      )
    ),

    // Dual-Mode Switcher: Spot Load Quote vs Fleet Vendorship
    h(
      "div",
      { className: "flex justify-center" },
      h(
        "div",
        { className: "inline-flex p-1.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-lg gap-1.5 w-full sm:w-auto" },
        h(
          "button",
          {
            type: "button",
            onClick: () => setMode("spot"),
            className: `flex-1 sm:flex-initial px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
              mode === "spot"
                ? "bg-blue-600 text-white shadow-md"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`
          },
          "⚡ Request a Spot Load Quote"
        ),
        h(
          "button",
          {
            type: "button",
            onClick: () => setMode("vendorship"),
            className: `flex-1 sm:flex-initial px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
              mode === "vendorship"
                ? "bg-amber-500 text-slate-950 shadow-md"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`
          },
          "🤝 Apply for Fleet Vendorship"
        )
      )
    ),

    // Mode 1: Existing Spot Quote Calculator
    mode === "spot" && h(SpotQuoteCalculator, null),

    // Mode 2: Fleet Vendorship / B2B Contract Application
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
              h("p", null, "Thank you! Your company details and preferred lanes have been sent directly to our Operations & Contracts Desk."),
              h(
                "div",
                { className: "flex flex-col sm:flex-row gap-3 pt-2" },
                h(
                  "a",
                  {
                    href: `https://wa.me/917794072244?text=${encodeURIComponent(`Hello Jai Bhavani Cargo, we submitted Vendorship Application #${vndSubmitted.quote_number} for ${vndForm.company_name} (${vndForm.primary_corridors}).`)}`,
                    target: "_blank",
                    rel: "noreferrer",
                    className: "flex-1 text-center py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                  },
                  "💬 Connect on WhatsApp"
                ),
                h(
                  "button",
                  {
                    type: "button",
                    onClick: () => setVndSubmitted(null),
                    className: "flex-1 py-3 px-4 rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 font-bold cursor-pointer"
                  },
                  "Submit Another Inquiry"
                )
              )
            )
          )
        : h(
            "form",
            {
              onSubmit: handleVendorshipSubmit,
              className: "max-w-4xl mx-auto rounded-3xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8 shadow-2xl space-y-6"
            },
            h(
              "div",
              { className: "border-b border-slate-800 pb-4" },
              h("h2", { className: "text-xl sm:text-2xl font-black text-white" }, "B2B Fleet Vendorship & Contract Onboarding"),
              h("p", { className: "text-xs sm:text-sm text-slate-400 mt-1" }, "Share your monthly load lanes and fleet requirements — receive our company profile, RC/GST pack & contract rate card within 2 hours.")
            ),
            h(
              "div",
              { className: "grid grid-cols-1 md:grid-cols-2 gap-4" },
              h(
                "div",
                { className: "space-y-1.5" },
                h("label", { className: "text-xs font-bold text-slate-300" }, "Company / Factory Name *"),
                h("input", {
                  type: "text",
                  required: true,
                  placeholder: "e.g. ABC Manufacturing Pvt Ltd",
                  value: vndForm.company_name,
                  onChange: (ev) => setVndForm({ ...vndForm, company_name: ev.target.value }),
                  className: "w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                })
              ),
              h(
                "div",
                { className: "space-y-1.5" },
                h("label", { className: "text-xs font-bold text-slate-300" }, "Contact Person Name"),
                h("input", {
                  type: "text",
                  placeholder: "Logistics / Procurement Manager",
                  value: vndForm.customer_name,
                  onChange: (ev) => setVndForm({ ...vndForm, customer_name: ev.target.value }),
                  className: "w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                })
              ),
              h(
                "div",
                { className: "space-y-1.5" },
                h("label", { className: "text-xs font-bold text-slate-300" }, "Mobile / WhatsApp Number *"),
                h("input", {
                  type: "tel",
                  required: true,
                  placeholder: "10-digit mobile number",
                  value: vndForm.customer_phone,
                  onChange: (ev) => setVndForm({ ...vndForm, customer_phone: ev.target.value }),
                  className: "w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                })
              ),
              h(
                "div",
                { className: "space-y-1.5" },
                h("label", { className: "text-xs font-bold text-slate-300" }, "Work Email & GSTIN (Optional)"),
                h(
                  "div",
                  { className: "grid grid-cols-2 gap-2" },
                  h("input", {
                    type: "email",
                    placeholder: "name@company.com",
                    value: vndForm.customer_email,
                    onChange: (ev) => setVndForm({ ...vndForm, customer_email: ev.target.value }),
                    className: "w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  }),
                  h("input", {
                    type: "text",
                    placeholder: "GSTIN (Optional)",
                    value: vndForm.gstin,
                    onChange: (ev) => setVndForm({ ...vndForm, gstin: ev.target.value.toUpperCase() }),
                    className: "w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                  })
                )
              ),
              h(
                "div",
                { className: "space-y-1.5 md:col-span-2" },
                h("label", { className: "text-xs font-bold text-slate-300" }, "Primary Operating Corridors / Lanes"),
                h("input", {
                  type: "text",
                  placeholder: "e.g. Hyderabad ↔ Hubli, Pune, Bengaluru, Mumbai",
                  value: vndForm.primary_corridors,
                  onChange: (ev) => setVndForm({ ...vndForm, primary_corridors: ev.target.value }),
                  className: "w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                })
              ),
              h(
                "div",
                { className: "space-y-1.5" },
                h("label", { className: "text-xs font-bold text-slate-300" }, "Estimated Monthly Load Volume"),
                h(
                  "select",
                  {
                    value: vndForm.monthly_volume,
                    onChange: (ev) => setVndForm({ ...vndForm, monthly_volume: ev.target.value }),
                    className: "w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  },
                  VOLUME_OPTIONS.map((v) => h("option", { key: v, value: v }, v))
                )
              ),
              h(
                "div",
                { className: "space-y-1.5" },
                h("label", { className: "text-xs font-bold text-slate-300" }, "Engagement Model"),
                h(
                  "select",
                  {
                    value: vndForm.engagement_model,
                    onChange: (ev) => setVndForm({ ...vndForm, engagement_model: ev.target.value }),
                    className: "w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  },
                  ENGAGEMENT_OPTIONS.map((v) => h("option", { key: v, value: v }, v))
                )
              )
            ),
            h(
              "div",
              { className: "space-y-2" },
              h("label", { className: "text-xs font-bold text-slate-300" }, "Required Fleet Types"),
              h(
                "div",
                { className: "flex flex-wrap gap-2" },
                FLEET_CHIPS.map((fl) => {
                  const active = vndForm.preferred_fleet.includes(fl);
                  return h(
                    "button",
                    {
                      key: fl,
                      type: "button",
                      onClick: () => toggleFleet(fl),
                      className: `px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        active
                          ? "bg-amber-500 text-slate-950 border-amber-400"
                          : "bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500"
                      }`
                    },
                    fl
                  );
                })
              )
            ),
            h(
              "div",
              { className: "space-y-1.5" },
              h("label", { className: "text-xs font-bold text-slate-300" }, "Material / Additional Requirements"),
              h("textarea", {
                rows: 2,
                placeholder: "Cargo type, loading bay timings, target rate expectations, or vendor registration link...",
                value: vndForm.notes,
                onChange: (ev) => setVndForm({ ...vndForm, notes: ev.target.value }),
                className: "w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              })
            ),
            vndError && h("p", { className: "text-xs font-bold text-rose-400" }, vndError),
            h(
              "button",
              {
                type: "submit",
                disabled: vndSubmitting,
                className: "w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm shadow-xl transition cursor-pointer"
              },
              vndSubmitting ? "Submitting Vendorship Application..." : "Submit Vendorship / Contract Inquiry →"
            )
          )),

    // Verified Corridors Showcase
    corridors.length > 0 &&
      h(
        "div",
        { className: "rounded-3xl border border-slate-800 bg-slate-900/60 p-6 space-y-4" },
        h(
          "div",
          { className: "flex items-center justify-between" },
          h("h3", { className: "text-base sm:text-lg font-extrabold text-white" }, "Verified High-Frequency Corridors"),
          h("span", { className: "text-xs text-emerald-400 font-semibold" }, "Click any lane to pre-fill quote")
        ),
        h(
          "div",
          { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" },
          corridors.map((rt) =>
            h(
              "button",
              {
                key: rt.id || rt.route_name,
                type: "button",
                onClick: () => {
                  setMode("spot");
                  if (onPrefillLane) onPrefillLane(rt.origin || "", rt.destination || "");
                },
                className: "text-left p-4 rounded-2xl bg-slate-950/80 hover:bg-slate-800/80 border border-slate-800 hover:border-blue-500/50 transition flex items-center justify-between gap-3 cursor-pointer"
              },
              h(
                "div",
                { className: "min-w-0" },
                h("div", { className: "text-xs font-extrabold text-white truncate" }, `${rt.origin} → ${rt.destination}`),
                h("div", { className: "text-[11px] text-slate-400 mt-0.5" }, `${rt.distance_km || 0} km · Dedicated Container & Open Fleet`)
              ),
              h("span", { className: "text-xs font-bold text-blue-400 shrink-0" }, "Quote →")
            )
          )
        )
      )
  );
}
