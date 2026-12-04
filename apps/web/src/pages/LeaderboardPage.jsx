import React, { useState, useEffect, useMemo } from 'react';
import pb from '@/lib/pocketbaseClient';
import { toast } from 'sonner';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const formatINR = (val) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);

const PODIUM_STYLES = [
  {
    rankLabel: '#1 CHAMPION',
    border: 'border-amber-400/60',
    glow: 'shadow-[0_0_32px_rgba(251,191,36,0.16)]',
    badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    accent: 'text-amber-400',
  },
  {
    rankLabel: '#2 RUNNER-UP',
    border: 'border-slate-400/40',
    glow: 'shadow-[0_0_24px_rgba(148,163,184,0.10)]',
    badgeBg: 'bg-slate-500/20 text-slate-200 border-slate-400/40',
    accent: 'text-slate-300',
  },
  {
    rankLabel: '#3 CONTENDER',
    border: 'border-orange-500/40',
    glow: 'shadow-[0_0_24px_rgba(249,115,22,0.10)]',
    badgeBg: 'bg-orange-500/20 text-orange-300 border-orange-400/40',
    accent: 'text-orange-400',
  },
];

function getAuthHeaders() {
  const token = pb?.authStore?.token || '';
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function LeaderboardPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [activeTab, setActiveTab] = useState('podium'); // 'podium' | 'scorecards' | 'payroll'
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'prize_eligible' | 'trip_eligible' | 'ineligible'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDriver, setSelectedDriver] = useState(null);

  const [loading, setLoading] = useState(true);
  const [finalizing, setFinalizing] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  const fetchUnifiedData = async (m = month, y = year) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/leaderboard/unified?month=${m}&year=${y}`, {
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to load unified driver scorecard & leaderboard');
      }
      setData(json);
    } catch (err) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnifiedData(month, year);
  }, [month, year]);

  const handleFinalize = async () => {
    if (!window.confirm(`Finalize and lock ${MONTHS[month - 1]} ${year} Leaderboard & inject ₹10,000 winner bonus into Payroll?`)) {
      return;
    }
    setFinalizing(true);
    try {
      const res = await fetch('/api/leaderboard/finalize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ month, year }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Finalization failed');
      }
      toast.success(`Finalized ${MONTHS[month - 1]} ${year}! Winner: ${json.winner?.name}`);
      await fetchUnifiedData(month, year);
    } catch (err) {
      toast.error(err.message || 'Finalization failed');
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
    pod_compliance: 0,
  };
  const top3 = data?.top3 || [];
  const payoutSummary = data?.payoutSummary || [];
  const isFinalized = Boolean(data?.is_finalized);
  const policy = data?.policy || { baseTripsThreshold: 15, efficiencyGrandPrize: 10000, targetKmpl: 5.5 };

  const filteredStandings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return standings.filter((d) => {
      if (q && !d.name.toLowerCase().includes(q) && !(d.trucks || []).some((t) => t.toLowerCase().includes(q))) {
        return false;
      }
      if (filterMode === 'prize_eligible') return d.is_prize_eligible;
      if (filterMode === 'trip_eligible') return d.is_eligible;
      if (filterMode === 'ineligible') return !d.is_prize_eligible;
      return true;
    });
  }, [standings, searchQuery, filterMode]);

  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-[#0d1424] border border-slate-800/80 rounded-2xl p-5">
        <div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-400 text-lg font-bold">
              ★
            </span>
            <div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white">
                Driver Scorecard &amp; Leaderboard
              </h1>
              <p className="text-xs md:text-sm text-slate-400">
                Unified 100-point performance engine · Distance-weighted KMPL · Safety, POD &amp; DL prize gates
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="bg-[#090e1a] border border-slate-700/80 text-slate-200 text-sm rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500"
          >
            {MONTHS.map((mName, idx) => (
              <option key={mName} value={idx + 1}>{mName}</option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="bg-[#090e1a] border border-slate-700/80 text-slate-200 text-sm rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500"
          >
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          <button
            onClick={() => fetchUnifiedData(month, year)}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 transition disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>

          {isFinalized ? (
            <span className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-sm font-semibold">
              Locked &amp; Finalized
            </span>
          ) : (
            <button
              onClick={handleFinalize}
              disabled={finalizing || loading || fleetSummary.prize_eligible_drivers === 0}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-lg shadow-blue-600/20 transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {finalizing ? 'Finalizing...' : 'Finalize & Lock Month'}
            </button>
          )}
        </div>
      </div>

      {/* Fleet KPI Strip (strictly computed from real data, 0 when empty) */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-[#0d1424] border border-slate-800/80 rounded-2xl p-4">
          <div className="text-xs text-slate-400">Active / Total Drivers</div>
          <div className="text-2xl font-bold text-white mt-1">
            {fleetSummary.active_drivers} <span className="text-sm font-normal text-slate-400">/ {fleetSummary.total_drivers}</span>
          </div>
          <div className="text-[11px] text-emerald-400 mt-1">
            {fleetSummary.prize_eligible_drivers} Prize Eligible
          </div>
        </div>

        <div className="bg-[#0d1424] border border-slate-800/80 rounded-2xl p-4">
          <div className="text-xs text-slate-400">Fleet Avg Score</div>
          <div className="text-2xl font-bold text-amber-400 mt-1">{fleetSummary.avg_score}<span className="text-sm text-slate-400">/100</span></div>
          <div className="text-[11px] text-slate-400 mt-1">0 trips = 0/100</div>
        </div>

        <div className="bg-[#0d1424] border border-slate-800/80 rounded-2xl p-4">
          <div className="text-xs text-slate-400">Weighted Fleet KMPL</div>
          <div className="text-2xl font-bold text-cyan-400 mt-1">{fleetSummary.avg_mileage} <span className="text-sm text-slate-400">km/l</span></div>
          <div className="text-[11px] text-slate-400 mt-1">Target: {policy.targetKmpl} km/l</div>
        </div>

        <div className="bg-[#0d1424] border border-slate-800/80 rounded-2xl p-4">
          <div className="text-xs text-slate-400">On-Time SLA</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{fleetSummary.on_time_sla}%</div>
          <div className="text-[11px] text-slate-400 mt-1">{fleetSummary.total_trips} Trips Logged</div>
        </div>

        <div className="bg-[#0d1424] border border-slate-800/80 rounded-2xl p-4">
          <div className="text-xs text-slate-400">POD Compliance</div>
          <div className="text-2xl font-bold text-indigo-400 mt-1">{fleetSummary.pod_compliance}%</div>
          <div className="text-[11px] text-slate-400 mt-1">{fleetSummary.total_kms.toLocaleString('en-IN')} Total km</div>
        </div>
      </div>

      {/* Unified Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800/80 pb-3">
        {[
          { id: 'podium', label: 'Championship & Podium' },
          { id: 'scorecards', label: `100-Point Driver Scorecards (${standings.length})` },
          { id: 'payroll', label: `Payout & Lock Snapshot (${payoutSummary.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                : 'bg-[#0d1424] text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/40 text-rose-300 rounded-2xl p-4 text-sm">
          {error}
        </div>
      )}

      {/* TAB 1: Championship & Podium */}
      {activeTab === 'podium' && (
        <div className="space-y-6">
          {top3.length === 0 ? (
            <div className="bg-[#0d1424] border border-slate-800/80 rounded-2xl p-10 text-center">
              <div className="text-lg font-semibold text-slate-200">No Prize-Eligible Drivers Yet for {MONTHS[month - 1]} {year}</div>
              <p className="text-sm text-slate-400 mt-2">
                Grand Prize ({formatINR(policy.efficiencyGrandPrize)}) requires at least {policy.baseTripsThreshold} completed trips, 0 major accidents, &ge;{policy.minPodComplianceForPrize || 80}% POD compliance, valid DL, and verified KMPL.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {top3.map((driver, idx) => {
                const st = PODIUM_STYLES[idx] || PODIUM_STYLES[2];
                const dName = driver.name || driver.employee_name || 'Driver';
                return (
                  <div
                    key={driver.driver_id || dName + idx}
                    className={`bg-[#0d1424] border ${st.border} ${st.glow} rounded-2xl p-5 flex flex-col justify-between`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${st.badgeBg}`}>
                          {st.rankLabel}
                        </span>
                        {idx === 0 && (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                            Prize: {formatINR(policy.efficiencyGrandPrize)}
                          </span>
                        )}
                      </div>

                      <h3 className="text-xl font-bold text-white mt-4">{dName}</h3>
                      <div className="grid grid-cols-2 gap-3 mt-4">
                        <div className="bg-[#090e1a] border border-slate-800 rounded-xl p-3">
                          <div className="text-[11px] text-slate-400">Unified Score</div>
                          <div className={`text-xl font-bold ${st.accent}`}>{driver.total_score ?? '—'}/100</div>
                        </div>
                        <div className="bg-[#090e1a] border border-slate-800 rounded-xl p-3">
                          <div className="text-[11px] text-slate-400">Weighted KMPL</div>
                          <div className="text-xl font-bold text-cyan-400">{driver.avg_kmpl}</div>
                        </div>
                        <div className="bg-[#090e1a] border border-slate-800 rounded-xl p-3">
                          <div className="text-[11px] text-slate-400">Trips Completed</div>
                          <div className="text-lg font-bold text-white">{driver.total_trips}</div>
                        </div>
                        <div className="bg-[#090e1a] border border-slate-800 rounded-xl p-3">
                          <div className="text-[11px] text-slate-400">POD / On-Time</div>
                          <div className="text-sm font-semibold text-emerald-400 mt-1">
                            {driver.pod_compliance ?? 100}% / {driver.on_time_rate ?? 100}%
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Eligibility Watchlist */}
          <div className="bg-[#0d1424] border border-slate-800/80 rounded-2xl p-5">
            <h3 className="text-base font-bold text-white mb-3">Prize Gate &amp; Disqualification Watchlist</h3>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {standings.filter((d) => !d.is_prize_eligible).slice(0, 15).map((d) => (
                <div key={d.driver_id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-[#090e1a] border border-slate-800/80 rounded-xl px-4 py-2.5">
                  <div>
                    <span className="font-semibold text-slate-200">{d.name}</span>
                    <span className="text-xs text-slate-400 ml-2">
                      Score {d.total_score}/100 · {d.total_trips} trips · {d.avg_kmpl} km/l
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(d.disqualification_reasons || []).map((r, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px]">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              {standings.filter((d) => !d.is_prize_eligible).length === 0 && (
                <div className="text-sm text-slate-400">All listed drivers passed every prize gate.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 100-Point Driver Scorecards */}
      {activeTab === 'scorecards' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search driver name or truck number..."
              className="w-full sm:w-80 bg-[#0d1424] border border-slate-700/80 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'All Drivers' },
                { id: 'prize_eligible', label: 'Prize Eligible' },
                { id: 'trip_eligible', label: `Trip Eligible (${policy.baseTripsThreshold}+)` },
                { id: 'ineligible', label: 'Ineligible' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilterMode(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    filterMode === f.id
                      ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                      : 'bg-[#0d1424] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#0d1424] border border-slate-800/80 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#090e1a] text-slate-400 text-xs uppercase border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Driver</th>
                  <th className="px-4 py-3">Score (100)</th>
                  <th className="px-4 py-3">KMPL</th>
                  <th className="px-4 py-3">Trips / KMs</th>
                  <th className="px-4 py-3">On-Time</th>
                  <th className="px-4 py-3">POD</th>
                  <th className="px-4 py-3">Safety / DL</th>
                  <th className="px-4 py-3">Gate Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredStandings.map((d) => (
                  <tr
                    key={d.driver_id}
                    onClick={() => setSelectedDriver(d)}
                    className="hover:bg-slate-800/30 cursor-pointer transition"
                  >
                    <td className="px-4 py-3 font-bold text-slate-300">#{d.rank}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-white">{d.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {(d.trucks || []).slice(0, 3).join(', ') || 'No truck assigned'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-bold text-base ${
                        d.total_score >= 85 ? 'text-emerald-400' : d.total_score >= 60 ? 'text-amber-400' : 'text-slate-400'
                      }`}>
                        {d.total_score}
                      </span>
                      <span className="text-xs text-slate-500">/100</span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-cyan-400">{d.avg_kmpl}</td>
                    <td className="px-4 py-3 text-slate-200">
                      {d.total_trips} <span className="text-xs text-slate-400">({d.total_kms.toLocaleString('en-IN')} km)</span>
                    </td>
                    <td className="px-4 py-3 text-slate-200">{d.on_time_rate}%</td>
                    <td className="px-4 py-3 text-slate-200">{d.pod_compliance}%</td>
                    <td className="px-4 py-3">
                      <div className="text-xs">
                        {d.major_accidents > 0 ? (
                          <span className="text-rose-400 font-semibold">{d.major_accidents} Major Acc</span>
                        ) : (
                          <span className="text-emerald-400">Clean</span>
                        )}
                        {d.dl_expired && <span className="ml-1.5 text-rose-400 font-semibold">· DL Exp</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {d.is_prize_eligible ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
                          Prize Eligible
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-400 text-xs">
                          {d.disqualification_reasons?.[0] || 'Ineligible'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredStandings.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                      No drivers match your current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Payout & Lock Snapshot */}
      {activeTab === 'payroll' && (
        <div className="bg-[#0d1424] border border-slate-800/80 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#090e1a] text-slate-400 text-xs uppercase border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Driver</th>
                <th className="px-4 py-3">Trips</th>
                <th className="px-4 py-3">KMPL</th>
                <th className="px-4 py-3">Base Pay</th>
                <th className="px-4 py-3">Extra Trips</th>
                <th className="px-4 py-3">Grand Prize</th>
                <th className="px-4 py-3">Gross Payout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {payoutSummary.map((p) => (
                <tr key={p.driver_id || p.driver_name} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-semibold text-white">
                    {p.driver_name}
                    {p.is_winner && (
                      <span className="ml-2 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[11px] font-bold">
                        CHAMPION
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{p.total_trips}</td>
                  <td className="px-4 py-3 text-cyan-400">{p.avg_kmpl}</td>
                  <td className="px-4 py-3">{formatINR(p.base_pay)}</td>
                  <td className="px-4 py-3">
                    {p.extra_trips} <span className="text-xs text-slate-400">({formatINR(p.extra_trips_pay)})</span>
                  </td>
                  <td className="px-4 py-3 text-amber-400 font-semibold">{formatINR(p.efficiency_grand_prize)}</td>
                  <td className="px-4 py-3 text-emerald-400 font-bold">{formatINR(p.gross_monthly_payout)}</td>
                </tr>
              ))}
              {payoutSummary.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No active trip payroll records for {MONTHS[month - 1]} {year}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Driver Score Breakdown Modal */}
      {selectedDriver && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setSelectedDriver(null)}
        >
          <div
            className="bg-[#0d1424] border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-white">{selectedDriver.name}</h3>
                <p className="text-xs text-slate-400">
                  Rank #{selectedDriver.rank} · {selectedDriver.total_trips} trips · {selectedDriver.total_kms.toLocaleString('en-IN')} km
                </p>
              </div>
              <button
                onClick={() => setSelectedDriver(null)}
                className="text-slate-400 hover:text-white text-lg px-2"
              >
                ✕
              </button>
            </div>

            <div className="bg-[#090e1a] border border-slate-800 rounded-xl p-4 flex items-center justify-between">
              <span className="text-sm text-slate-300 font-medium">Total Unified Score</span>
              <span className="text-2xl font-bold text-amber-400">{selectedDriver.total_score} / 100</span>
            </div>

            <div className="space-y-2.5 text-sm">
              {[
                { label: 'Fuel Efficiency (30 pts)', val: selectedDriver.score_breakdown?.fuel || 0, max: 30 },
                { label: 'On-Time SLA (25 pts)', val: selectedDriver.score_breakdown?.on_time || 0, max: 25 },
                { label: 'POD Compliance (25 pts)', val: selectedDriver.score_breakdown?.pod || 0, max: 25 },
                { label: 'Trip Volume (10 pts)', val: selectedDriver.score_breakdown?.volume || 0, max: 10 },
                { label: 'Safety Record (10 pts)', val: selectedDriver.score_breakdown?.safety || 0, max: 10 },
              ].map((b) => (
                <div key={b.label}>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>{b.label}</span>
                    <span className="font-semibold">{b.val} / {b.max}</span>
                  </div>
                  <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full"
                      style={{ width: `${Math.min(100, Math.round((b.val / b.max) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {selectedDriver.disqualification_reasons?.length > 0 && (
              <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 space-y-1">
                <div className="text-xs font-semibold text-rose-300">Prize Gate Blocks:</div>
                {selectedDriver.disqualification_reasons.map((r, i) => (
                  <div key={i} className="text-xs text-rose-200">• {r}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
