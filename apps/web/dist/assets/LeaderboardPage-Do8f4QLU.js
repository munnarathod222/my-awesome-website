import { r as d } from "./vendor-react-Bs5V2qFE.js";

const h = d.createElement;
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const formatINR = (val) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(val) || 0);

const PODIUM_STYLES = [
  {
    rankLabel: "#1 CHAMPION",
    border: "border-amber-400/60",
    glow: "shadow-[0_0_32px_rgba(251,191,36,0.16)]",
    badgeBg: "bg-amber-500/20 text-amber-300 border-amber-400/40",
    accent: "text-amber-400"
  },
  {
    rankLabel: "#2 RUNNER-UP",
    border: "border-slate-400/40",
    glow: "shadow-[0_0_24px_rgba(148,163,184,0.10)]",
    badgeBg: "bg-slate-500/20 text-slate-200 border-slate-400/40",
    accent: "text-slate-300"
  },
  {
    rankLabel: "#3 CONTENDER",
    border: "border-orange-500/40",
    glow: "shadow-[0_0_24px_rgba(249,115,22,0.10)]",
    badgeBg: "bg-orange-500/20 text-orange-300 border-orange-400/40",
    accent: "text-orange-400"
  }
];

function getAuthHeaders() {
  try {
    const raw = localStorage.getItem("pocketbase_auth");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.token) {
        return { Authorization: "Bearer " + parsed.token };
      }
    }
    const sbToken = localStorage.getItem("sb_access_token") || localStorage.getItem("access_token");
    if (sbToken) return { Authorization: "Bearer " + sbToken };
  } catch (_) {}
  return {};
}

function UnifiedLeaderboardPage() {
  const now = new Date();
  const [month, setMonth] = d.useState(now.getMonth() + 1);
  const [year, setYear] = d.useState(now.getFullYear());
  const [activeTab, setActiveTab] = d.useState("podium");
  const [filterMode, setFilterMode] = d.useState("all");
  const [searchQuery, setSearchQuery] = d.useState("");
  const [selectedDriver, setSelectedDriver] = d.useState(null);
  const [loading, setLoading] = d.useState(true);
  const [finalizing, setFinalizing] = d.useState(false);
  const [error, setError] = d.useState("");
  const [notice, setNotice] = d.useState("");
  const [data, setData] = d.useState(null);

  const fetchUnifiedData = async (m = month, y = year) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/leaderboard/unified?month=${m}&year=${y}`, {
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to load unified driver scorecard & leaderboard");
      }
      setData(json);
    } catch (err) {
      setError(err.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  d.useEffect(() => {
    fetchUnifiedData(month, year);
  }, [month, year]);

  const handleFinalize = async () => {
    if (!window.confirm(`Finalize and lock ${MONTHS[month - 1]} ${year} Leaderboard & inject ₹10,000 winner bonus into Payroll?`)) {
      return;
    }
    setFinalizing(true);
    setNotice("");
    setError("");
    try {
      const res = await fetch("/api/leaderboard/finalize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders()
        },
        body: JSON.stringify({ month, year })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Finalization failed");
      }
      setNotice(`Finalized ${MONTHS[month - 1]} ${year}! Winner: ${json.winner?.name || "Confirmed"}`);
      await fetchUnifiedData(month, year);
    } catch (err) {
      setError(err.message || "Finalization failed");
    } finally {
      setFinalizing(false);
    }
  };

  const standings = data?.standings || [];
  const fleetSummary = data?.fleetSummary || {
    total_drivers: 0,
    active_drivers: 0,
    eligible_drivers: 0,
    prize_eligible_drivers: 0,
    total_trips: 0,
    total_kms: 0,
    avg_score: 0,
    avg_mileage: 0,
    on_time_sla: 0,
    pod_compliance: 0
  };
  const top3 = data?.top3 || [];
  const payoutSummary = data?.payoutSummary || [];
  const isFinalized = Boolean(data?.is_finalized);
  const policy = data?.policy || {
    baseTripsThreshold: 15,
    efficiencyGrandPrize: 10000,
    targetKmpl: 5.5,
    minPodComplianceForPrize: 80
  };

  const filteredStandings = d.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return standings.filter((drv) => {
      if (q && !drv.name.toLowerCase().includes(q) && !(drv.trucks || []).some((t) => t.toLowerCase().includes(q))) {
        return false;
      }
      if (filterMode === "prize_eligible") return drv.is_prize_eligible;
      if (filterMode === "trip_eligible") return drv.is_eligible;
      if (filterMode === "ineligible") return !drv.is_prize_eligible;
      return true;
    });
  }, [standings, searchQuery, filterMode]);

  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return h(
    "div",
    { className: "min-h-screen bg-[#070b14] text-slate-100 p-4 md:p-6 space-y-6" },
    // Header
    h(
      "div",
      { className: "flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-[#0d1424] border border-slate-800/80 rounded-2xl p-5" },
      h(
        "div",
        { className: "flex items-center gap-3" },
        h(
          "span",
          { className: "inline-flex items-center justify-center w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-400 text-lg font-bold" },
          "★"
        ),
        h(
          "div",
          null,
          h("h1", { className: "text-xl md:text-2xl font-bold tracking-tight text-white" }, "Driver Scorecard & Leaderboard"),
          h("p", { className: "text-xs md:text-sm text-slate-400" }, "Unified 100-point performance engine · Distance-weighted KMPL · Safety, POD & DL prize gates")
        )
      ),
      h(
        "div",
        { className: "flex flex-wrap items-center gap-2.5" },
        h(
          "select",
          {
            value: month,
            onChange: (ev) => setMonth(Number(ev.target.value)),
            className: "bg-[#090e1a] border border-slate-700/80 text-slate-200 text-sm rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500"
          },
          MONTHS.map((mName, idx) => h("option", { key: mName, value: idx + 1 }, mName))
        ),
        h(
          "select",
          {
            value: year,
            onChange: (ev) => setYear(Number(ev.target.value)),
            className: "bg-[#090e1a] border border-slate-700/80 text-slate-200 text-sm rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500"
          },
          years.map((y) => h("option", { key: y, value: y }, y))
        ),
        h(
          "button",
          {
            onClick: () => fetchUnifiedData(month, year),
            disabled: loading,
            className: "px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 transition disabled:opacity-50"
          },
          loading ? "Refreshing..." : "Refresh"
        ),
        isFinalized
          ? h(
              "span",
              { className: "px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-sm font-semibold" },
              "Locked & Finalized"
            )
          : h(
              "button",
              {
                onClick: handleFinalize,
                disabled: finalizing || loading || fleetSummary.prize_eligible_drivers === 0,
                className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-lg shadow-blue-600/20 transition disabled:opacity-40 disabled:cursor-not-allowed"
              },
              finalizing ? "Finalizing..." : "Finalize & Lock Month"
            )
      )
    ),

    // Fleet KPI Strip
    h(
      "div",
      { className: "grid grid-cols-2 md:grid-cols-5 gap-3" },
      h(
        "div",
        { className: "bg-[#0d1424] border border-slate-800/80 rounded-2xl p-4" },
        h("div", { className: "text-xs text-slate-400" }, "Active / Total Drivers"),
        h(
          "div",
          { className: "text-2xl font-bold text-white mt-1" },
          fleetSummary.active_drivers,
          " ",
          h("span", { className: "text-sm font-normal text-slate-400" }, `/ ${fleetSummary.total_drivers}`)
        ),
        h("div", { className: "text-[11px] text-emerald-400 mt-1" }, `${fleetSummary.prize_eligible_drivers} Prize Eligible`)
      ),
      h(
        "div",
        { className: "bg-[#0d1424] border border-slate-800/80 rounded-2xl p-4" },
        h("div", { className: "text-xs text-slate-400" }, "Fleet Avg Score"),
        h(
          "div",
          { className: "text-2xl font-bold text-amber-400 mt-1" },
          fleetSummary.avg_score,
          h("span", { className: "text-sm text-slate-400" }, "/100")
        ),
        h("div", { className: "text-[11px] text-slate-400 mt-1" }, "0 trips = 0/100")
      ),
      h(
        "div",
        { className: "bg-[#0d1424] border border-slate-800/80 rounded-2xl p-4" },
        h("div", { className: "text-xs text-slate-400" }, "Weighted Fleet KMPL"),
        h(
          "div",
          { className: "text-2xl font-bold text-cyan-400 mt-1" },
          fleetSummary.avg_mileage,
          " ",
          h("span", { className: "text-sm text-slate-400" }, "km/l")
        ),
        h("div", { className: "text-[11px] text-slate-400 mt-1" }, `Target: ${policy.targetKmpl} km/l`)
      ),
      h(
        "div",
        { className: "bg-[#0d1424] border border-slate-800/80 rounded-2xl p-4" },
        h("div", { className: "text-xs text-slate-400" }, "On-Time SLA"),
        h("div", { className: "text-2xl font-bold text-emerald-400 mt-1" }, `${fleetSummary.on_time_sla}%`),
        h("div", { className: "text-[11px] text-slate-400 mt-1" }, `${fleetSummary.total_trips} Trips Logged`)
      ),
      h(
        "div",
        { className: "bg-[#0d1424] border border-slate-800/80 rounded-2xl p-4" },
        h("div", { className: "text-xs text-slate-400" }, "POD Compliance"),
        h("div", { className: "text-2xl font-bold text-indigo-400 mt-1" }, `${fleetSummary.pod_compliance}%`),
        h("div", { className: "text-[11px] text-slate-400 mt-1" }, `${Number(fleetSummary.total_kms || 0).toLocaleString("en-IN")} Total km`)
      )
    ),

    // Sub-Tabs
    h(
      "div",
      { className: "flex flex-wrap gap-2 border-b border-slate-800/80 pb-3" },
      [
        { id: "podium", label: "Championship & Podium" },
        { id: "scorecards", label: `100-Point Driver Scorecards (${standings.length})` },
        { id: "payroll", label: `Payout & Lock Snapshot (${payoutSummary.length})` }
      ].map((tab) =>
        h(
          "button",
          {
            key: tab.id,
            onClick: () => setActiveTab(tab.id),
            className: `px-4 py-2 rounded-xl text-sm font-semibold transition ${
              activeTab === tab.id
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                : "bg-[#0d1424] text-slate-400 hover:text-slate-200 border border-slate-800"
            }`
          },
          tab.label
        )
      )
    ),

    notice && h("div", { className: "bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 rounded-2xl p-4 text-sm" }, notice),
    error && h("div", { className: "bg-rose-500/10 border border-rose-500/40 text-rose-300 rounded-2xl p-4 text-sm" }, error),

    // TAB 1: Championship & Podium
    activeTab === "podium" &&
      h(
        "div",
        { className: "space-y-6" },
        top3.length === 0
          ? h(
              "div",
              { className: "bg-[#0d1424] border border-slate-800/80 rounded-2xl p-10 text-center" },
              h("div", { className: "text-lg font-semibold text-slate-200" }, `No Prize-Eligible Drivers Yet for ${MONTHS[month - 1]} ${year}`),
              h(
                "p",
                { className: "text-sm text-slate-400 mt-2" },
                `Grand Prize (${formatINR(policy.efficiencyGrandPrize)}) requires at least ${policy.baseTripsThreshold} completed trips, 0 major accidents, ≥${policy.minPodComplianceForPrize || 80}% POD compliance, valid DL, and verified KMPL.`
              )
            )
          : h(
              "div",
              { className: "grid grid-cols-1 md:grid-cols-3 gap-4" },
              top3.map((driver, idx) => {
                const st = PODIUM_STYLES[idx] || PODIUM_STYLES[2];
                const dName = driver.name || driver.employee_name || "Driver";
                return h(
                  "div",
                  {
                    key: driver.driver_id || dName + idx,
                    className: `bg-[#0d1424] border ${st.border} ${st.glow} rounded-2xl p-5 flex flex-col justify-between`
                  },
                  h(
                    "div",
                    null,
                    h(
                      "div",
                      { className: "flex items-center justify-between gap-2" },
                      h("span", { className: `px-2.5 py-1 rounded-lg border text-xs font-bold ${st.badgeBg}` }, st.rankLabel),
                      idx === 0 &&
                        h("span", { className: "px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold" }, `Prize: ${formatINR(policy.efficiencyGrandPrize)}`)
                    ),
                    h("h3", { className: "text-xl font-bold text-white mt-4" }, dName),
                    h(
                      "div",
                      { className: "grid grid-cols-2 gap-3 mt-4" },
                      h(
                        "div",
                        { className: "bg-[#090e1a] border border-slate-800 rounded-xl p-3" },
                        h("div", { className: "text-[11px] text-slate-400" }, "Unified Score"),
                        h("div", { className: `text-xl font-bold ${st.accent}` }, `${driver.total_score ?? "—"}/100`)
                      ),
                      h(
                        "div",
                        { className: "bg-[#090e1a] border border-slate-800 rounded-xl p-3" },
                        h("div", { className: "text-[11px] text-slate-400" }, "Weighted KMPL"),
                        h("div", { className: "text-xl font-bold text-cyan-400" }, driver.avg_kmpl)
                      ),
                      h(
                        "div",
                        { className: "bg-[#090e1a] border border-slate-800 rounded-xl p-3" },
                        h("div", { className: "text-[11px] text-slate-400" }, "Trips Completed"),
                        h("div", { className: "text-lg font-bold text-white" }, driver.total_trips)
                      ),
                      h(
                        "div",
                        { className: "bg-[#090e1a] border border-slate-800 rounded-xl p-3" },
                        h("div", { className: "text-[11px] text-slate-400" }, "POD / On-Time"),
                        h("div", { className: "text-sm font-semibold text-emerald-400 mt-1" }, `${driver.pod_compliance ?? 100}% / ${driver.on_time_rate ?? 100}%`)
                      )
                    )
                  )
                );
              })
            ),

        h(
          "div",
          { className: "bg-[#0d1424] border border-slate-800/80 rounded-2xl p-5" },
          h("h3", { className: "text-base font-bold text-white mb-3" }, "Prize Gate & Disqualification Watchlist"),
          h(
            "div",
            { className: "space-y-2 max-h-80 overflow-y-auto" },
            standings.filter((drv) => !drv.is_prize_eligible).slice(0, 15).map((drv) =>
              h(
                "div",
                {
                  key: drv.driver_id,
                  className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-[#090e1a] border border-slate-800/80 rounded-xl px-4 py-2.5"
                },
                h(
                  "div",
                  null,
                  h("span", { className: "font-semibold text-slate-200" }, drv.name),
                  h("span", { className: "text-xs text-slate-400 ml-2" }, `Score ${drv.total_score}/100 · ${drv.total_trips} trips · ${drv.avg_kmpl} km/l`)
                ),
                h(
                  "div",
                  { className: "flex flex-wrap gap-1.5" },
                  (drv.disqualification_reasons || []).map((r, i) =>
                    h("span", { key: i, className: "px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px]" }, r)
                  )
                )
              )
            ),
            standings.filter((drv) => !drv.is_prize_eligible).length === 0 &&
              h("div", { className: "text-sm text-slate-400" }, "All listed drivers passed every prize gate.")
          )
        )
      ),

    // TAB 2: 100-Point Driver Scorecards
    activeTab === "scorecards" &&
      h(
        "div",
        { className: "space-y-4" },
        h(
          "div",
          { className: "flex flex-col sm:flex-row gap-3 justify-between" },
          h("input", {
            type: "text",
            value: searchQuery,
            onChange: (ev) => setSearchQuery(ev.target.value),
            placeholder: "Search driver name or truck number...",
            className: "w-full sm:w-80 bg-[#0d1424] border border-slate-700/80 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          }),
          h(
            "div",
            { className: "flex flex-wrap gap-2" },
            [
              { id: "all", label: "All Drivers" },
              { id: "prize_eligible", label: "Prize Eligible" },
              { id: "trip_eligible", label: `Trip Eligible (${policy.baseTripsThreshold}+)` },
              { id: "ineligible", label: "Ineligible" }
            ].map((f) =>
              h(
                "button",
                {
                  key: f.id,
                  onClick: () => setFilterMode(f.id),
                  className: `px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    filterMode === f.id
                      ? "bg-blue-600/20 border-blue-500 text-blue-300"
                      : "bg-[#0d1424] border-slate-800 text-slate-400 hover:text-slate-200"
                  }`
                },
                f.label
              )
            )
          )
        ),
        h(
          "div",
          { className: "bg-[#0d1424] border border-slate-800/80 rounded-2xl overflow-x-auto" },
          h(
            "table",
            { className: "w-full text-left text-sm" },
            h(
              "thead",
              { className: "bg-[#090e1a] text-slate-400 text-xs uppercase border-b border-slate-800" },
              h(
                "tr",
                null,
                h("th", { className: "px-4 py-3" }, "Rank"),
                h("th", { className: "px-4 py-3" }, "Driver"),
                h("th", { className: "px-4 py-3" }, "Score (100)"),
                h("th", { className: "px-4 py-3" }, "KMPL"),
                h("th", { className: "px-4 py-3" }, "Trips / KMs"),
                h("th", { className: "px-4 py-3" }, "On-Time"),
                h("th", { className: "px-4 py-3" }, "POD"),
                h("th", { className: "px-4 py-3" }, "Safety / DL"),
                h("th", { className: "px-4 py-3" }, "Gate Status")
              )
            ),
            h(
              "tbody",
              { className: "divide-y divide-slate-800/70" },
              filteredStandings.map((drv) =>
                h(
                  "tr",
                  {
                    key: drv.driver_id,
                    onClick: () => setSelectedDriver(drv),
                    className: "hover:bg-slate-800/30 cursor-pointer transition"
                  },
                  h("td", { className: "px-4 py-3 font-bold text-slate-300" }, `#${drv.rank}`),
                  h(
                    "td",
                    { className: "px-4 py-3" },
                    h("div", { className: "font-semibold text-white" }, drv.name),
                    h("div", { className: "text-[11px] text-slate-400" }, (drv.trucks || []).slice(0, 3).join(", ") || "No truck assigned")
                  ),
                  h(
                    "td",
                    { className: "px-4 py-3" },
                    h(
                      "span",
                      {
                        className: `font-bold text-base ${
                          drv.total_score >= 85 ? "text-emerald-400" : drv.total_score >= 60 ? "text-amber-400" : "text-slate-400"
                        }`
                      },
                      drv.total_score
                    ),
                    h("span", { className: "text-xs text-slate-500" }, "/100")
                  ),
                  h("td", { className: "px-4 py-3 font-semibold text-cyan-400" }, drv.avg_kmpl),
                  h(
                    "td",
                    { className: "px-4 py-3 text-slate-200" },
                    drv.total_trips,
                    " ",
                    h("span", { className: "text-xs text-slate-400" }, `(${Number(drv.total_kms || 0).toLocaleString("en-IN")} km)`)
                  ),
                  h("td", { className: "px-4 py-3 text-slate-200" }, `${drv.on_time_rate}%`),
                  h("td", { className: "px-4 py-3 text-slate-200" }, `${drv.pod_compliance}%`),
                  h(
                    "td",
                    { className: "px-4 py-3" },
                    h(
                      "div",
                      { className: "text-xs" },
                      drv.major_accidents > 0
                        ? h("span", { className: "text-rose-400 font-semibold" }, `${drv.major_accidents} Major Acc`)
                        : h("span", { className: "text-emerald-400" }, "Clean"),
                      drv.dl_expired && h("span", { className: "ml-1.5 text-rose-400 font-semibold" }, "· DL Exp")
                    )
                  ),
                  h(
                    "td",
                    { className: "px-4 py-3" },
                    drv.is_prize_eligible
                      ? h("span", { className: "px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold" }, "Prize Eligible")
                      : h("span", { className: "px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-400 text-xs" }, drv.disqualification_reasons?.[0] || "Ineligible")
                  )
                )
              ),
              filteredStandings.length === 0 &&
                h(
                  "tr",
                  null,
                  h("td", { colSpan: 9, className: "px-4 py-8 text-center text-slate-400" }, "No drivers match your current filter.")
                )
            )
          )
        )
      ),

    // TAB 3: Payout & Lock Snapshot
    activeTab === "payroll" &&
      h(
        "div",
        { className: "bg-[#0d1424] border border-slate-800/80 rounded-2xl overflow-x-auto" },
        h(
          "table",
          { className: "w-full text-left text-sm" },
          h(
            "thead",
            { className: "bg-[#090e1a] text-slate-400 text-xs uppercase border-b border-slate-800" },
            h(
              "tr",
              null,
              h("th", { className: "px-4 py-3" }, "Driver"),
              h("th", { className: "px-4 py-3" }, "Trips"),
              h("th", { className: "px-4 py-3" }, "KMPL"),
              h("th", { className: "px-4 py-3" }, "Base Pay"),
              h("th", { className: "px-4 py-3" }, "Extra Trips"),
              h("th", { className: "px-4 py-3" }, "Grand Prize"),
              h("th", { className: "px-4 py-3" }, "Gross Payout")
            )
          ),
          h(
            "tbody",
            { className: "divide-y divide-slate-800/70" },
            payoutSummary.map((p) =>
              h(
                "tr",
                { key: p.driver_id || p.driver_name, className: "hover:bg-slate-800/30" },
                h(
                  "td",
                  { className: "px-4 py-3 font-semibold text-white" },
                  p.driver_name,
                  p.is_winner &&
                    h("span", { className: "ml-2 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[11px] font-bold" }, "CHAMPION")
                ),
                h("td", { className: "px-4 py-3" }, p.total_trips),
                h("td", { className: "px-4 py-3 text-cyan-400" }, p.avg_kmpl),
                h("td", { className: "px-4 py-3" }, formatINR(p.base_pay)),
                h(
                  "td",
                  { className: "px-4 py-3" },
                  p.extra_trips,
                  " ",
                  h("span", { className: "text-xs text-slate-400" }, `(${formatINR(p.extra_trips_pay)})`)
                ),
                h("td", { className: "px-4 py-3 text-amber-400 font-semibold" }, formatINR(p.efficiency_grand_prize)),
                h("td", { className: "px-4 py-3 text-emerald-400 font-bold" }, formatINR(p.gross_monthly_payout))
              )
            ),
            payoutSummary.length === 0 &&
              h(
                "tr",
                null,
                h("td", { colSpan: 7, className: "px-4 py-8 text-center text-slate-400" }, `No active trip payroll records for ${MONTHS[month - 1]} ${year}.`)
              )
          )
        )
      ),

    // Driver Score Breakdown Modal
    selectedDriver &&
      h(
        "div",
        {
          className: "fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4",
          onClick: () => setSelectedDriver(null)
        },
        h(
          "div",
          {
            className: "bg-[#0d1424] border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-4",
            onClick: (ev) => ev.stopPropagation()
          },
          h(
            "div",
            { className: "flex items-start justify-between" },
            h(
              "div",
              null,
              h("h3", { className: "text-xl font-bold text-white" }, selectedDriver.name),
              h("p", { className: "text-xs text-slate-400" }, `Rank #${selectedDriver.rank} · ${selectedDriver.total_trips} trips · ${Number(selectedDriver.total_kms || 0).toLocaleString("en-IN")} km`)
            ),
            h(
              "button",
              {
                onClick: () => setSelectedDriver(null),
                className: "text-slate-400 hover:text-white text-lg px-2"
              },
              "✕"
            )
          ),
          h(
            "div",
            { className: "bg-[#090e1a] border border-slate-800 rounded-xl p-4 flex items-center justify-between" },
            h("span", { className: "text-sm text-slate-300 font-medium" }, "Total Unified Score"),
            h("span", { className: "text-2xl font-bold text-amber-400" }, `${selectedDriver.total_score} / 100`)
          ),
          h(
            "div",
            { className: "space-y-2.5 text-sm" },
            [
              { label: "Fuel Efficiency (30 pts)", val: selectedDriver.score_breakdown?.fuel || 0, max: 30 },
              { label: "On-Time SLA (25 pts)", val: selectedDriver.score_breakdown?.on_time || 0, max: 25 },
              { label: "POD Compliance (25 pts)", val: selectedDriver.score_breakdown?.pod || 0, max: 25 },
              { label: "Trip Volume (10 pts)", val: selectedDriver.score_breakdown?.volume || 0, max: 10 },
              { label: "Safety Record (10 pts)", val: selectedDriver.score_breakdown?.safety || 0, max: 10 }
            ].map((b) =>
              h(
                "div",
                { key: b.label },
                h(
                  "div",
                  { className: "flex justify-between text-xs text-slate-300 mb-1" },
                  h("span", null, b.label),
                  h("span", { className: "font-semibold" }, `${b.val} / ${b.max}`)
                ),
                h(
                  "div",
                  { className: "h-2 bg-slate-800 rounded-full overflow-hidden" },
                  h("div", {
                    className: "h-full bg-blue-500 rounded-full",
                    style: { width: `${Math.min(100, Math.round((b.val / b.max) * 100))}%` }
                  })
                )
              )
            )
          ),
          selectedDriver.disqualification_reasons?.length > 0 &&
            h(
              "div",
              { className: "bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 space-y-1" },
              h("div", { className: "text-xs font-semibold text-rose-300" }, "Prize Gate Blocks:"),
              selectedDriver.disqualification_reasons.map((r, i) =>
                h("div", { key: i, className: "text-xs text-rose-200" }, `• ${r}`)
              )
            )
        )
      )
  );
}

export { UnifiedLeaderboardPage as default };
