import {
  r as React,
  b2 as RefreshIcon,
  at as SearchIcon,
  a5 as CheckCircleIcon,
  an as PlusIcon,
  aE as EyeIcon,
  X as CloseIcon,
  a6 as TruckIcon
} from "./vendor-react-Bs5V2qFE.js";
import {
  B as Button,
  I as Input,
  C as Card,
  O as CardContent,
  p as pb,
  t as toast
} from "./index-DLxf9dwO.js";

const { useState, useEffect, useMemo } = React;
const h = React.createElement;

const CATEGORIES = [
  { id: "all", label: "All Categories" },
  { id: "DELAY", label: "Delay" },
  { id: "DAMAGE", label: "Damage" },
  { id: "POD", label: "POD" },
  { id: "BILLING", label: "Billing" },
  { id: "DRIVER", label: "Driver" },
  { id: "OTHER", label: "Other" }
];

const STATUS_TABS = [
  { id: "all", label: "All Status" },
  { id: "OPEN", label: "Open" },
  { id: "INVESTIGATING", label: "Investigating" },
  { id: "ESCALATED", label: "Escalated" },
  { id: "RESOLVED", label: "Resolved" },
  { id: "CLOSED", label: "Closed" }
];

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

function formatSlaCountdown(slaDueAt, status) {
  if (["RESOLVED", "CLOSED"].includes(String(status || "").toUpperCase())) {
    return { label: "SLA Met / Closed", breached: false, tone: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" };
  }
  if (!slaDueAt) return { label: "No SLA", breached: false, tone: "bg-slate-800 text-slate-400 border-slate-700" };
  const diffMs = new Date(slaDueAt).getTime() - Date.now();
  const mins = Math.round(Math.abs(diffMs) / 60000);
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (diffMs < 0) {
    return {
      label: `Breached ${hrs > 0 ? `${hrs}h ` : ""}${rem}m ago`,
      breached: true,
      tone: "bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse"
    };
  }
  if (diffMs <= 3600000) {
    return { label: `${rem}m left`, breached: false, tone: "bg-amber-500/20 text-amber-300 border-amber-500/40" };
  }
  return { label: `${hrs}h ${rem}m left`, breached: false, tone: "bg-sky-500/15 text-sky-300 border-sky-500/30" };
}

function statusBadgeClass(st) {
  const s = String(st || "OPEN").toUpperCase();
  if (s === "ESCALATED") return "bg-rose-500/20 text-rose-300 border-rose-500/40";
  if (s === "INVESTIGATING") return "bg-amber-500/20 text-amber-300 border-amber-500/40";
  if (s === "RESOLVED") return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";
  if (s === "CLOSED") return "bg-slate-700/50 text-slate-300 border-slate-600";
  return "bg-blue-500/20 text-blue-300 border-blue-500/40";
}

function priorityBadgeClass(pr) {
  const p = String(pr || "MEDIUM").toUpperCase();
  if (p === "CRITICAL") return "bg-rose-600 text-white";
  if (p === "HIGH") return "bg-orange-500/20 text-orange-300 border border-orange-500/40";
  if (p === "LOW") return "bg-slate-800 text-slate-300 border border-slate-700";
  return "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40";
}

function SupportTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState({ total: 0, openOrInvestigating: 0, escalatedCritical: 0, resolved: 0, csatSatisfactionPct: null, avgCsat: null, csatCount: 0, categoryCounts: {} });
  const [clients, setClients] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [activeTicket, setActiveTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [drawerLoading, setDrawerLoading] = useState(false);

  const [replyText, setReplyText] = useState("");
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [resolutionSummary, setResolutionSummary] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const [isCreatingTicket, setIsCreatingTicket] = useState(false);
  const [createForm, setCreateForm] = useState({
    clientId: "",
    tripId: "",
    category: "DELAY",
    priority: "HIGH",
    subject: "",
    description: "",
    evidenceUrl: ""
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [tRes, sRes, clientList, tripList] = await Promise.all([
        fetch("/api/tickets", { headers: getAuthHeaders() }).then((r) => r.json()).catch(() => ({ success: false, tickets: [] })),
        fetch("/api/tickets/stats", { headers: getAuthHeaders() }).then((r) => r.json()).catch(() => ({ success: false })),
        pb.collection("clients").getFullList({ $autoCancel: false }).catch(() => []),
        pb.collection("trip_logs").getFullList({ sort: "-date", $autoCancel: false }).catch(() => [])
      ]);
      if (tRes?.success && Array.isArray(tRes.tickets)) setTickets(tRes.tickets);
      if (sRes?.success && sRes.stats) setStats(sRes.stats);
      setClients(Array.isArray(clientList) ? clientList : []);
      setTrips(Array.isArray(tripList) ? tripList : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 30000);
    return () => clearInterval(timer);
  }, []);

  const openInvestigate = async (tkt) => {
    setActiveTicket(tkt);
    setDrawerLoading(true);
    setResolutionSummary(tkt.resolution_summary || "");
    try {
      const res = await fetch(`/api/tickets/${encodeURIComponent(tkt.id)}`, { headers: getAuthHeaders() });
      const json = await res.json();
      if (res.ok && json.success) {
        setActiveTicket(json.ticket);
        setMessages(Array.isArray(json.messages) ? json.messages : []);
      }
    } catch (_) {}
    setDrawerLoading(false);
  };

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== "all" && String(t.status || "").toUpperCase() !== statusFilter) return false;
      if (categoryFilter !== "all" && String(t.category || "").toUpperCase() !== categoryFilter) return false;
      if (q) {
        const hay = `${t.ticket_number || ""} ${t.client_name || ""} ${t.subject || ""} ${t.truck_number || ""} ${t.lr_number || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, statusFilter, categoryFilter, search]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await fetch(`/api/tickets/${encodeURIComponent(activeTicket.id)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          senderRole: "OPS",
          senderName: "Operations Team",
          message: replyText.trim(),
          isInternalNote
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to send message");
      setReplyText("");
      await openInvestigate(activeTicket);
      await loadData();
      toast.success(isInternalNote ? "Internal ops note saved." : "Public reply sent to client.");
    } catch (err) {
      toast.error(err.message || "Failed to send message");
    } finally {
      setSendingReply(false);
    }
  };

  const handleStatusChange = async (newStatus, extra = {}) => {
    if (!activeTicket) return;
    try {
      const res = await fetch(`/api/tickets/${encodeURIComponent(activeTicket.id)}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ status: newStatus, resolution_summary: resolutionSummary, ...extra })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Update failed");
      await openInvestigate(json.ticket);
      await loadData();
      toast.success(`Ticket updated to ${newStatus}`);
    } catch (err) {
      toast.error(err.message || "Status update failed");
    }
  };

  const handleEscalate = async () => {
    if (!activeTicket) return;
    const reason = window.prompt("Enter escalation reason for Management / Owner Inbox:", "SLA Critical / Urgent Customer Dispute");
    if (!reason) return;
    try {
      const res = await fetch(`/api/tickets/${encodeURIComponent(activeTicket.id)}/escalate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ reason, escalatedBy: "Operations Manager" })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Escalation failed");
      await openInvestigate(json.ticket);
      await loadData();
      toast.success("Escalated to Senior Management & Owner Inbox.");
    } catch (err) {
      toast.error(err.message || "Escalation failed");
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const cl = clients.find((c) => c.id === createForm.clientId);
    const tr = trips.find((t) => t.id === createForm.tripId);
    try {
      const res = await fetch("/api/tickets/create", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          clientId: createForm.clientId || "client-portal",
          clientName: cl ? (cl.company_name || cl.name) : "Client Partner",
          clientEmail: cl?.email || "",
          clientPhone: cl?.phone || "",
          tripId: tr?.id || null,
          tripNumber: tr?.trip_number || "",
          lrNumber: tr?.lr_number || "",
          truckNumber: tr?.truck_number || "",
          driverName: tr?.driver_name || "",
          driverPhone: tr?.driver_phone || "",
          category: createForm.category,
          priority: createForm.priority,
          subject: createForm.subject,
          description: createForm.description,
          evidenceUrl: createForm.evidenceUrl
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Create failed");
      setIsCreatingTicket(false);
      setCreateForm({ clientId: "", tripId: "", category: "DELAY", priority: "HIGH", subject: "", description: "", evidenceUrl: "" });
      await loadData();
      toast.success(`Ticket ${json.ticket.ticket_number} created!`);
    } catch (err) {
      toast.error(err.message || "Failed to create ticket");
    }
  };

  return h(
    "div",
    { className: "w-full px-3 sm:px-5 lg:px-6 py-4 space-y-5 text-slate-100" },

    // Header
    h(
      "div",
      { className: "flex flex-col md:flex-row md:items-center justify-between gap-3" },
      h("div", null,
        h("h1", { className: "text-2xl font-extrabold tracking-tight text-white" }, "Support & Complaints Management"),
        h("p", { className: "text-xs text-slate-400 mt-0.5" }, "Live two-way Client Portal disputes, SLA tracking & Owner Inbox escalations")
      ),
      h("div", { className: "flex items-center gap-2" },
        h(Button, { variant: "outline", onClick: loadData, className: "rounded-xl border-slate-700 text-slate-200 cursor-pointer" },
          h(RefreshIcon, { className: `w-4 h-4 mr-1.5 ${loading ? "animate-spin" : ""}` }),
          "Refresh"
        ),
        h(Button, { onClick: () => setIsCreatingTicket(true), className: "rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer" },
          h(PlusIcon, { className: "w-4 h-4 mr-1.5" }),
          "New Ticket"
        )
      )
    ),

    // 5 Real-Time KPI Cards
    h(
      "div",
      { className: "grid grid-cols-2 lg:grid-cols-5 gap-3" },
      [
        { label: "TOTAL TICKETS", val: stats.total, sub: "All recorded cases", tone: "text-white" },
        { label: "OPEN / INVESTIGATING", val: stats.openOrInvestigating, sub: "Active ops queue", tone: "text-amber-400" },
        { label: "ESCALATED CRITICAL", val: stats.escalatedCritical, sub: "Surfaced in Owner Inbox", tone: "text-rose-400" },
        { label: "RESOLVED CASES", val: stats.resolved, sub: "Closed & verified", tone: "text-emerald-400" },
        {
          label: "CSAT SATISFACTION",
          val: stats.csatSatisfactionPct !== null ? `${stats.csatSatisfactionPct}%` : "—",
          sub: stats.csatCount > 0 ? `${stats.avgCsat}/5.0 (${stats.csatCount} ratings)` : "Awaiting ratings",
          tone: "text-cyan-400"
        }
      ].map((kpi) =>
        h(Card, { key: kpi.label, className: "bg-slate-900/90 border-slate-800 rounded-2xl" },
          h(CardContent, { className: "p-4" },
            h("div", { className: "text-[10px] font-bold uppercase tracking-wider text-slate-400" }, kpi.label),
            h("div", { className: `text-2xl font-black mt-1 ${kpi.tone}` }, kpi.val),
            h("div", { className: "text-[11px] text-slate-500 mt-0.5" }, kpi.sub)
          )
        )
      )
    ),

    // Filters Bar: Search + Status + Category Pills
    h(
      "div",
      { className: "rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5 space-y-3" },
      h("div", { className: "flex flex-col md:flex-row gap-3 items-stretch md:items-center" },
        h("div", { className: "relative flex-1" },
          h(SearchIcon, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }),
          h(Input, {
            value: search,
            onChange: (e) => setSearch(e.target.value),
            placeholder: "Search by JBC/TKT/..., client, truck #, LR #, or subject...",
            className: "pl-9 bg-slate-950 border-slate-800 text-white rounded-xl"
          })
        ),
        h("div", { className: "flex flex-wrap gap-1.5" },
          STATUS_TABS.map((st) =>
            h("button", {
              key: st.id,
              type: "button",
              onClick: () => setStatusFilter(st.id),
              className: `px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${statusFilter === st.id ? "bg-blue-600 text-white border-blue-500" : "bg-slate-950 text-slate-300 border-slate-800 hover:text-white"}`
            }, st.label)
          )
        )
      ),
      h("div", { className: "flex flex-wrap gap-1.5 pt-1 border-t border-slate-800/80" },
        CATEGORIES.map((c) => {
          const cnt = c.id === "all" ? stats.total : (stats.categoryCounts?.[c.id] || 0);
          return h("button", {
            key: c.id,
            type: "button",
            onClick: () => setCategoryFilter(c.id),
            className: `px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${categoryFilter === c.id ? "bg-indigo-600 text-white border-indigo-500" : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"}`
          }, `${c.label} (${cnt})`);
        })
      )
    ),

    // Tickets Table
    h(
      "div",
      { className: "rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden" },
      h(
        "div",
        { className: "overflow-x-auto" },
        h(
          "table",
          { className: "w-full text-left text-xs" },
          h("thead", { className: "bg-slate-950/80 text-slate-400 uppercase text-[10px] border-b border-slate-800" },
            h("tr", null,
              h("th", { className: "px-4 py-3" }, "Ticket #"),
              h("th", { className: "px-4 py-3" }, "Client & Consignment"),
              h("th", { className: "px-4 py-3" }, "Issue & Category"),
              h("th", { className: "px-4 py-3" }, "Priority & SLA"),
              h("th", { className: "px-4 py-3" }, "Status"),
              h("th", { className: "px-4 py-3 text-right" }, "Action")
            )
          ),
          h("tbody", { className: "divide-y divide-slate-800/70" },
            filteredTickets.length === 0
              ? h("tr", null, h("td", { colSpan: 6, className: "px-4 py-10 text-center text-slate-400" }, loading ? "Loading live support tickets..." : "No support tickets match your filters. All tickets raised from Client Portal or Ops appear here."))
              : filteredTickets.map((t) => {
                  const sla = formatSlaCountdown(t.sla_due_at, t.status);
                  return h("tr", { key: t.id, className: "hover:bg-slate-800/40 transition" },
                    h("td", { className: "px-4 py-3 font-mono font-bold text-blue-300 whitespace-nowrap" },
                      t.ticket_number,
                      t.csat_rating && h("div", { className: "text-[10px] text-amber-400 font-sans mt-0.5" }, `${"★".repeat(t.csat_rating)} (${t.csat_rating}/5)`)
                    ),
                    h("td", { className: "px-4 py-3" },
                      h("div", { className: "font-bold text-white" }, t.client_name || "Client Partner"),
                      h("div", { className: "text-[11px] text-slate-400" }, [t.truck_number, t.lr_number || t.trip_number].filter(Boolean).join(" · ") || "General Account")
                    ),
                    h("td", { className: "px-4 py-3 max-w-xs" },
                      h("span", { className: "inline-block px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-bold mb-1" }, t.category),
                      h("div", { className: "font-semibold text-slate-100 truncate" }, t.subject)
                    ),
                    h("td", { className: "px-4 py-3 space-y-1 whitespace-nowrap" },
                      h("span", { className: `inline-block px-2 py-0.5 rounded text-[10px] font-bold ${priorityBadgeClass(t.priority)}` }, t.priority),
                      h("div", { className: `inline-block ml-1.5 px-2 py-0.5 rounded border text-[10px] font-semibold ${sla.tone}` }, sla.label)
                    ),
                    h("td", { className: "px-4 py-3 whitespace-nowrap" },
                      h("span", { className: `px-2.5 py-1 rounded-full border text-[10px] font-bold ${statusBadgeClass(t.status)}` }, t.status)
                    ),
                    h("td", { className: "px-4 py-3 text-right whitespace-nowrap" },
                      h(Button, { size: "sm", onClick: () => openInvestigate(t), className: "rounded-xl bg-slate-800 hover:bg-blue-600 text-white text-xs font-bold cursor-pointer" },
                        h(EyeIcon, { className: "w-3.5 h-3.5 mr-1" }),
                        "Investigate"
                      )
                    )
                  );
                })
          )
        )
      )
    ),

    // Investigate Slide-Over Drawer
    activeTicket &&
      h(
        "div",
        { className: "fixed inset-0 z-[9990] bg-black/70 backdrop-blur-sm flex justify-end" },
        h(
          "div",
          { className: "w-full max-w-2xl bg-[#0b1120] border-l border-slate-800 h-full flex flex-col shadow-2xl" },

          // Drawer Header
          h("div", { className: "p-4 border-b border-slate-800 flex items-start justify-between gap-3 bg-slate-950/60" },
            h("div", null,
              h("div", { className: "flex items-center gap-2 flex-wrap" },
                h("span", { className: "font-mono text-xs font-bold text-blue-400" }, activeTicket.ticket_number),
                h("span", { className: `px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusBadgeClass(activeTicket.status)}` }, activeTicket.status),
                h("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold ${priorityBadgeClass(activeTicket.priority)}` }, activeTicket.priority),
                h("span", { className: `px-2 py-0.5 rounded border text-[10px] font-semibold ${formatSlaCountdown(activeTicket.sla_due_at, activeTicket.status).tone}` }, formatSlaCountdown(activeTicket.sla_due_at, activeTicket.status).label)
              ),
              h("h2", { className: "text-lg font-bold text-white mt-1.5" }, activeTicket.subject),
              h("div", { className: "text-xs text-slate-400" }, `${activeTicket.client_name}${activeTicket.client_phone ? ` · ${activeTicket.client_phone}` : ""}`)
            ),
            h("button", { type: "button", onClick: () => setActiveTicket(null), className: "p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer" }, h(CloseIcon, { className: "w-4 h-4" }))
          ),

          // Drawer Body
          h(
            "div",
            { className: "flex-1 overflow-y-auto p-4 space-y-4 text-xs" },

            // Linked Consignment Snapshot
            h("div", { className: "rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-2" },
              h("div", { className: "text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5" },
                h(TruckIcon, { className: "w-3.5 h-3.5 text-blue-400" }),
                "Linked Consignment & Driver Snapshot"
              ),
              h("div", { className: "grid grid-cols-2 sm:grid-cols-3 gap-2.5" },
                h("div", null, h("div", { className: "text-[10px] text-slate-500" }, "Route"), h("div", { className: "font-semibold text-white" }, activeTicket.route_summary || "—")),
                h("div", null, h("div", { className: "text-[10px] text-slate-500" }, "Truck #"), h("div", { className: "font-mono font-bold text-amber-300" }, activeTicket.truck_number || "—")),
                h("div", null, h("div", { className: "text-[10px] text-slate-500" }, "LR / Trip #"), h("div", { className: "font-mono text-cyan-300" }, activeTicket.lr_number || activeTicket.trip_number || "—")),
                h("div", null, h("div", { className: "text-[10px] text-slate-500" }, "Driver"), h("div", { className: "font-semibold text-white" }, activeTicket.driver_name || "Unassigned")),
                h("div", { className: "col-span-2 flex items-center gap-2 flex-wrap" },
                  activeTicket.driver_phone && h("a", { href: `tel:${activeTicket.driver_phone}`, className: "px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold" }, `📞 Call ${activeTicket.driver_phone}`),
                  activeTicket.driver_phone && h("a", { href: `https://wa.me/${String(activeTicket.driver_phone).replace(/\D/g, "")}`, target: "_blank", rel: "noreferrer", className: "px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold" }, "💬 WhatsApp Driver"),
                  activeTicket.pod_url && h("a", { href: activeTicket.pod_url, target: "_blank", rel: "noreferrer", className: "px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold" }, "📄 View POD")
                )
              )
            ),

            // Evidence Gallery
            Array.isArray(activeTicket.evidence_urls) && activeTicket.evidence_urls.length > 0 &&
              h("div", { className: "rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-2" },
                h("div", { className: "text-[10px] font-bold uppercase tracking-wider text-slate-400" }, "Uploaded Evidence"),
                h("div", { className: "flex flex-wrap gap-2" },
                  activeTicket.evidence_urls.map((u, idx) =>
                    h("a", { key: idx, href: u, target: "_blank", rel: "noreferrer", className: "px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-blue-300 hover:text-blue-200 font-semibold" }, `📎 Evidence #${idx + 1}`)
                  )
                )
              ),

            // Controls: Status / Escalate / Resolve
            h("div", { className: "rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-2.5" },
              h("div", { className: "flex flex-wrap items-center gap-2" },
                h("button", { type: "button", onClick: () => handleStatusChange("INVESTIGATING"), className: "px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold cursor-pointer" }, "Mark Investigating"),
                h("button", { type: "button", onClick: handleEscalate, className: "px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 font-bold cursor-pointer" }, "🚨 Escalate to Owner Inbox"),
                h("button", { type: "button", onClick: () => handleStatusChange("RESOLVED"), className: "px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer" }, "✓ Mark Resolved")
              ),
              h("input", {
                type: "text",
                value: resolutionSummary,
                onChange: (e) => setResolutionSummary(e.target.value),
                placeholder: "Optional resolution summary (visible when resolved)...",
                className: "w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100"
              })
            ),

            // Two-Way Conversation Thread
            h("div", { className: "space-y-2" },
              h("div", { className: "text-[10px] font-bold uppercase tracking-wider text-slate-400" }, drawerLoading ? "Loading conversation..." : `Conversation Thread (${messages.length})`),
              messages.map((m) =>
                h("div", {
                  key: m.id,
                  className: `rounded-2xl p-3 border ${m.is_internal_note ? "bg-amber-950/30 border-amber-500/40" : m.sender_role === "CLIENT" ? "bg-slate-900 border-slate-700" : m.sender_role === "SYSTEM" ? "bg-slate-950/70 border-slate-800 text-slate-400" : "bg-blue-950/40 border-blue-500/40"}`
                },
                  h("div", { className: "flex items-center justify-between gap-2 mb-1" },
                    h("span", { className: "font-bold text-[11px]" },
                      m.sender_name,
                      m.is_internal_note && h("span", { className: "ml-2 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] uppercase" }, "Internal Note (Hidden from Client)")
                    ),
                    h("span", { className: "text-[10px] text-slate-500" }, m.created_at ? new Date(m.created_at).toLocaleString() : "")
                  ),
                  h("div", { className: "text-slate-200 whitespace-pre-line" }, m.message)
                )
              )
            )
          ),

          // Reply Composer
          h("form", { onSubmit: handleSendMessage, className: "p-4 border-t border-slate-800 bg-slate-950/80 space-y-2" },
            h("div", { className: "flex items-center gap-2 text-xs" },
              h("button", { type: "button", onClick: () => setIsInternalNote(false), className: `px-3 py-1 rounded-lg font-bold cursor-pointer ${!isInternalNote ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-400"}` }, "Public Reply (Client Sees)"),
              h("button", { type: "button", onClick: () => setIsInternalNote(true), className: `px-3 py-1 rounded-lg font-bold cursor-pointer ${isInternalNote ? "bg-amber-600 text-white" : "bg-slate-800 text-slate-400"}` }, "Internal Ops Note (Team Only)")
            ),
            h("div", { className: "flex gap-2" },
              h("textarea", {
                rows: 2,
                value: replyText,
                onChange: (e) => setReplyText(e.target.value),
                placeholder: isInternalNote ? "Write an internal ops note..." : "Reply to client...",
                className: "flex-1 p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none"
              }),
              h(Button, { type: "submit", disabled: sendingReply || !replyText.trim(), className: "rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 cursor-pointer" }, sendingReply ? "..." : "Send")
            )
          )
        )
      ),

    // New Support Ticket Modal
    isCreatingTicket &&
      h(
        "div",
        { className: "fixed inset-0 z-[9995] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" },
        h(
          "form",
          { onSubmit: handleCreateSubmit, className: "bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-5 space-y-3 text-xs shadow-2xl" },
          h("div", { className: "flex items-center justify-between border-b border-slate-800 pb-2.5" },
            h("h3", { className: "text-base font-bold text-white" }, "Create Support Ticket"),
            h("button", { type: "button", onClick: () => setIsCreatingTicket(false), className: "text-slate-400 hover:text-white cursor-pointer" }, "✕")
          ),
          h("div", { className: "grid grid-cols-2 gap-3" },
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Client"),
              h("select", { value: createForm.clientId, onChange: (e) => setCreateForm({ ...createForm, clientId: e.target.value }), className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white" },
                h("option", { value: "" }, "Select Client..."),
                clients.map((c) => h("option", { key: c.id, value: c.id }, c.company_name || c.name))
              )
            ),
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Linked Trip / LR"),
              h("select", { value: createForm.tripId, onChange: (e) => setCreateForm({ ...createForm, tripId: e.target.value }), className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white" },
                h("option", { value: "" }, "Optional Trip..."),
                trips.slice(0, 60).map((tr) => h("option", { key: tr.id, value: tr.id }, `${tr.lr_number || tr.trip_number || tr.id} (${tr.truck_number || "Truck"})`))
              )
            )
          ),
          h("div", { className: "grid grid-cols-2 gap-3" },
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Category"),
              h("select", { value: createForm.category, onChange: (e) => setCreateForm({ ...createForm, category: e.target.value }), className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white" },
                CATEGORIES.filter((c) => c.id !== "all").map((c) => h("option", { key: c.id, value: c.id }, c.label))
              )
            ),
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Priority"),
              h("select", { value: createForm.priority, onChange: (e) => setCreateForm({ ...createForm, priority: e.target.value }), className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white" },
                ["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((p) => h("option", { key: p, value: p }, p))
              )
            )
          ),
          h("div", null,
            h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Subject*"),
            h(Input, { required: true, value: createForm.subject, onChange: (e) => setCreateForm({ ...createForm, subject: e.target.value }), className: "bg-slate-950 border-slate-800 text-white" })
          ),
          h("div", null,
            h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Description*"),
            h("textarea", { required: true, rows: 3, value: createForm.description, onChange: (e) => setCreateForm({ ...createForm, description: e.target.value }), className: "w-full p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white" })
          ),
          h("div", null,
            h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Evidence URL (optional)"),
            h(Input, { value: createForm.evidenceUrl, onChange: (e) => setCreateForm({ ...createForm, evidenceUrl: e.target.value }), placeholder: "https://...", className: "bg-slate-950 border-slate-800 text-white font-mono text-xs" })
          ),
          h("div", { className: "flex justify-end gap-2 pt-2 border-t border-slate-800" },
            h(Button, { type: "button", variant: "outline", onClick: () => setIsCreatingTicket(false), className: "rounded-xl border-slate-700 text-slate-300" }, "Cancel"),
            h(Button, { type: "submit", className: "rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer" }, "Submit Ticket")
          )
        )
      )
  );
}

export { SupportTicketsPage as default };
