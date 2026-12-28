import { r as React } from "./vendor-react-Bs5V2qFE.js";

const { useState, useEffect, useMemo } = React;
const h = React.createElement;

const CATEGORIES = [
  { id: "ALL", label: "All Events", badge: "bg-slate-800 text-slate-200 border-slate-700", dot: "bg-slate-400" },
  { id: "DISPATCHES", label: "Dispatches & Trips", badge: "bg-blue-500/15 text-blue-300 border-blue-500/40", dot: "bg-blue-400" },
  { id: "EXPIRIES", label: "Doc & Tax Expiries", badge: "bg-rose-500/15 text-rose-300 border-rose-500/40", dot: "bg-rose-400" },
  { id: "MAINTENANCE", label: "Maintenance", badge: "bg-amber-500/15 text-amber-300 border-amber-500/40", dot: "bg-amber-400" },
  { id: "FINANCE", label: "Payroll & EMIs", badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40", dot: "bg-emerald-400" },
  { id: "CUSTOM", label: "Custom Tasks", badge: "bg-violet-500/15 text-violet-300 border-violet-500/40", dot: "bg-violet-400" }
];

const CAT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function toDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getMonthGridDays(year, monthIdx) {
  const first = new Date(year, monthIdx, 1);
  const startOffset = (first.getDay() + 6) % 7; // Monday = 0
  const gridStart = new Date(year, monthIdx, 1 - startOffset);
  const days = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    days.push(d);
  }
  return days;
}

function getWeekDays(anchorDate) {
  const d = new Date(anchorDate);
  const offset = (d.getDay() + 6) % 7;
  const monday = new Date(d);
  monday.setDate(d.getDate() - offset);
  const list = [];
  for (let i = 0; i < 7; i++) {
    const x = new Date(monday);
    x.setDate(monday.getDate() + i);
    list.push(x);
  }
  return list;
}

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

function FleetOperationsCommandCalendar() {
  const [activeTab, setActiveTab] = useState("calendar"); // 'calendar' | 'today' | 'tasks'
  const [calMode, setCalMode] = useState("month"); // 'month' | 'week' | 'hourly'
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const [events, setEvents] = useState([]);
  const [customTasks, setCustomTasks] = useState([]);
  const [categoryCounts, setCategoryCounts] = useState({ ALL: 0, DISPATCHES: 0, EXPIRIES: 0, MAINTENANCE: 0, FINANCE: 0, CUSTOM: 0 });
  const [loading, setLoading] = useState(true);

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [savingTask, setSavingTask] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    category: "CUSTOM",
    priority: "MEDIUM",
    due_date: toDateStr(new Date()),
    due_time: "09:00",
    truck_number: "",
    related_route: ""
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3200);
  };

  const monthKey = `${cursorDate.getFullYear()}-${String(cursorDate.getMonth() + 1).padStart(2, "0")}`;
  const todayKey = toDateStr(new Date());

  const loadCalendar = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/calendar/events?month=${encodeURIComponent(monthKey)}`, { headers: getAuthHeaders() });
      const json = await res.json();
      if (res.ok && json.success) {
        setEvents(Array.isArray(json.events) ? json.events : []);
        setCustomTasks(Array.isArray(json.customTasks) ? json.customTasks : []);
        if (json.categoryCounts) setCategoryCounts(json.categoryCounts);
      }
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => {
    loadCalendar();
  }, [monthKey]);

  const filteredEvents = useMemo(() => {
    if (categoryFilter === "ALL") return events;
    return events.filter((e) => e.category === categoryFilter);
  }, [events, categoryFilter]);

  const todayEvents = useMemo(() => {
    return filteredEvents.filter((e) => {
      const start = e.date;
      const end = e.endDate || e.date;
      return start <= todayKey && end >= todayKey;
    });
  }, [filteredEvents, todayKey]);

  const eventsByDate = useMemo(() => {
    const map = {};
    for (const ev of filteredEvents) {
      if (!ev.date) continue;
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    return map;
  }, [filteredEvents]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    setSavingTask(true);
    try {
      const res = await fetch("/api/calendar/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify(taskForm)
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to save reminder");
      setShowTaskModal(false);
      setTaskForm({
        title: "",
        description: "",
        category: "CUSTOM",
        priority: "MEDIUM",
        due_date: todayKey,
        due_time: "09:00",
        truck_number: "",
        related_route: ""
      });
      await loadCalendar();
      showToast("Task / Reminder added to Command Calendar!");
    } catch (err) {
      showToast("Error: " + (err.message || "Save failed"));
    } finally {
      setSavingTask(false);
    }
  };

  const handleToggleTaskStatus = async (task) => {
    const nextStatus = task.status === "COMPLETED" ? "PENDING" : "COMPLETED";
    try {
      const res = await fetch(`/api/calendar/tasks/${encodeURIComponent(task.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        await loadCalendar();
        showToast(nextStatus === "COMPLETED" ? "Task marked completed!" : "Task reopened.");
      }
    } catch (_) {}
  };

  const handleRescheduleTomorrow = async (task) => {
    const d = new Date(task.due_date || todayKey);
    d.setDate(d.getDate() + 1);
    const nextDate = toDateStr(d);
    try {
      const res = await fetch(`/api/calendar/tasks/${encodeURIComponent(task.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ due_date: nextDate })
      });
      if (res.ok) {
        await loadCalendar();
        showToast(`Rescheduled to ${nextDate}`);
      }
    } catch (_) {}
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm("Delete this reminder?")) return;
    try {
      const res = await fetch(`/api/calendar/tasks/${encodeURIComponent(taskId)}`, {
        method: "DELETE",
        headers: getAuthHeaders()
      });
      if (res.ok) {
        setSelectedEvent(null);
        await loadCalendar();
        showToast("Reminder deleted.");
      }
    } catch (_) {}
  };

  const shiftCursor = (dir) => {
    const d = new Date(cursorDate);
    if (calMode === "month") d.setMonth(d.getMonth() + dir);
    else if (calMode === "week") d.setDate(d.getDate() + dir * 7);
    else d.setDate(d.getDate() + dir);
    setCursorDate(d);
  };

  const monthGridDays = useMemo(() => getMonthGridDays(cursorDate.getFullYear(), cursorDate.getMonth()), [cursorDate]);
  const weekDays = useMemo(() => getWeekDays(cursorDate), [cursorDate]);

  return h(
    "div",
    { className: "w-full px-3 sm:px-5 lg:px-6 py-4 space-y-4 text-slate-100" },

    // Header
    h(
      "div",
      { className: "flex flex-col md:flex-row md:items-center justify-between gap-3" },
      h("div", null,
        h("h1", { className: "text-2xl font-extrabold tracking-tight text-white" }, "Fleet & Operations Command Calendar"),
        h("p", { className: "text-xs text-slate-400 mt-0.5" }, "Auto-synced dispatches, compliance expiries, workshop maintenance, payroll & EMIs")
      ),
      h("div", { className: "flex items-center gap-2" },
        h("button", {
          type: "button",
          onClick: loadCalendar,
          className: "px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer"
        }, loading ? "Syncing..." : "↻ Sync Now"),
        h("button", {
          type: "button",
          onClick: () => { setTaskForm((p) => ({ ...p, due_date: toDateStr(cursorDate) })); setShowTaskModal(true); },
          className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white shadow-lg cursor-pointer"
        }, "+ New Task / Reminder")
      )
    ),

    // 3 Clean Tabs
    h(
      "div",
      { className: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3" },
      h(
        "div",
        { className: "flex items-center gap-2 flex-wrap" },
        [
          { id: "calendar", label: "📅 Master Calendar" },
          { id: "today", label: `⚡ Today's Command Queue (${todayEvents.length})` },
          { id: "tasks", label: `📝 My Tasks & Reminders (${customTasks.length})` }
        ].map((tab) =>
          h("button", {
            key: tab.id,
            type: "button",
            onClick: () => setActiveTab(tab.id),
            className: `px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${activeTab === tab.id ? "bg-blue-600 text-white border-blue-500 shadow" : "bg-slate-900 text-slate-300 border-slate-800 hover:text-white"}`
          }, tab.label)
        )
      ),

      // View mode toggle for Master Calendar
      activeTab === "calendar" &&
        h("div", { className: "flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-xl" },
          [
            { id: "month", label: "Month" },
            { id: "week", label: "7-Day Week" },
            { id: "hourly", label: "Hourly" }
          ].map((m) =>
            h("button", {
              key: m.id,
              type: "button",
              onClick: () => setCalMode(m.id),
              className: `px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${calMode === m.id ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white"}`
            }, m.label)
          )
        )
    ),

    // Category Filter Pills with Live Counts
    h(
      "div",
      { className: "flex flex-wrap items-center gap-1.5" },
      CATEGORIES.map((c) => {
        const count = categoryCounts[c.id] ?? 0;
        const active = categoryFilter === c.id;
        return h(
          "button",
          {
            key: c.id,
            type: "button",
            onClick: () => setCategoryFilter(c.id),
            className: `flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${active ? "bg-white text-slate-950 border-white" : "bg-slate-900/90 text-slate-300 border-slate-800 hover:border-slate-700"}`
          },
          h("span", { className: `w-2 h-2 rounded-full ${c.dot}` }),
          h("span", null, `${c.label} (${count})`)
        );
      })
    ),

    // TAB 1: MASTER CALENDAR
    activeTab === "calendar" &&
      h(
        "div",
        { className: "rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden shadow-xl" },

        // Calendar Navigation Header
        h("div", { className: "flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/60" },
          h("div", { className: "flex items-center gap-2" },
            h("button", { type: "button", onClick: () => shiftCursor(-1), className: "px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer" }, "‹ Prev"),
            h("button", { type: "button", onClick: () => setCursorDate(new Date()), className: "px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer" }, "Today"),
            h("button", { type: "button", onClick: () => shiftCursor(1), className: "px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer" }, "Next ›")
          ),
          h("h2", { className: "text-sm font-bold text-white" },
            calMode === "hourly"
              ? cursorDate.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", year: "numeric" })
              : cursorDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" })
          ),
          h("span", { className: "text-[11px] text-slate-400" }, `${filteredEvents.length} synced events`)
        ),

        // MONTH GRID
        calMode === "month" &&
          h("div", null,
            h("div", { className: "grid grid-cols-7 border-b border-slate-800 bg-slate-950/40" },
              WEEKDAYS.map((w) => h("div", { key: w, className: "py-2 text-center text-[11px] font-bold uppercase text-slate-400" }, w))
            ),
            h("div", { className: "grid grid-cols-7 divide-x divide-y divide-slate-800/80" },
              monthGridDays.map((d) => {
                const dk = toDateStr(d);
                const inMonth = d.getMonth() === cursorDate.getMonth();
                const isToday = dk === todayKey;
                const dayEvents = eventsByDate[dk] || [];
                return h(
                  "div",
                  {
                    key: dk,
                    className: `min-h-[112px] p-1.5 flex flex-col gap-1 ${inMonth ? "bg-slate-900/60" : "bg-slate-950/50 opacity-50"} ${isToday ? "ring-1 ring-inset ring-blue-500/70 bg-blue-950/20" : ""}`
                  },
                  h("div", { className: "flex items-center justify-between px-1" },
                    h("span", { className: `text-[11px] font-bold ${isToday ? "px-1.5 py-0.5 rounded-full bg-blue-600 text-white" : "text-slate-300"}` }, d.getDate()),
                    dayEvents.length > 0 && h("span", { className: "text-[10px] text-slate-500" }, dayEvents.length)
                  ),
                  h("div", { className: "space-y-1 overflow-y-auto max-h-[82px]" },
                    dayEvents.slice(0, 3).map((ev) => {
                      const meta = CAT_MAP[ev.category] || CAT_MAP.CUSTOM;
                      return h("button", {
                        key: ev.id,
                        type: "button",
                        onClick: () => setSelectedEvent(ev),
                        className: `w-full text-left px-1.5 py-0.5 rounded border text-[10px] font-semibold truncate cursor-pointer ${meta.badge}`
                      }, ev.title);
                    }),
                    dayEvents.length > 3 && h("div", { className: "text-[10px] text-blue-400 px-1 font-semibold" }, `+${dayEvents.length - 3} more`)
                  )
                );
              })
            )
          ),

        // 7-DAY WEEK GRID
        calMode === "week" &&
          h("div", { className: "grid grid-cols-1 md:grid-cols-7 divide-y md:divide-y-0 md:divide-x divide-slate-800" },
            weekDays.map((d) => {
              const dk = toDateStr(d);
              const isToday = dk === todayKey;
              const dayEvents = eventsByDate[dk] || [];
              return h("div", { key: dk, className: `min-h-[340px] p-2.5 space-y-2 ${isToday ? "bg-blue-950/20" : ""}` },
                h("div", { className: "flex items-center justify-between border-b border-slate-800 pb-1.5" },
                  h("span", { className: "text-xs font-bold text-slate-300" }, d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" })),
                  isToday && h("span", { className: "px-1.5 py-0.5 rounded bg-blue-600 text-[10px] font-bold text-white" }, "TODAY")
                ),
                dayEvents.length === 0
                  ? h("div", { className: "text-[11px] text-slate-600 py-4 text-center" }, "No events")
                  : dayEvents.map((ev) => {
                      const meta = CAT_MAP[ev.category] || CAT_MAP.CUSTOM;
                      return h("button", {
                        key: ev.id,
                        type: "button",
                        onClick: () => setSelectedEvent(ev),
                        className: `w-full text-left p-2 rounded-xl border text-xs space-y-0.5 cursor-pointer ${meta.badge}`
                      },
                        h("div", { className: "font-bold truncate" }, ev.title),
                        h("div", { className: "text-[10px] opacity-80 truncate" }, `${ev.time || ""} · ${ev.sourceModule}`)
                      );
                    })
              );
            })
          ),

        // HOURLY VIEW
        calMode === "hourly" &&
          h("div", { className: "divide-y divide-slate-800/80 max-h-[540px] overflow-y-auto" },
            Array.from({ length: 15 }, (_, i) => i + 6).map((hr) => {
              const hh = String(hr).padStart(2, "0");
              const dk = toDateStr(cursorDate);
              const slotEvents = (eventsByDate[dk] || []).filter((ev) => String(ev.time || "09:00").startsWith(hh));
              return h("div", { key: hr, className: "flex items-stretch min-h-[52px]" },
                h("div", { className: "w-20 shrink-0 px-3 py-2 text-[11px] font-mono text-slate-400 border-r border-slate-800 bg-slate-950/40" }, `${hh}:00`),
                h("div", { className: "flex-1 p-1.5 flex flex-wrap gap-1.5" },
                  slotEvents.map((ev) => {
                    const meta = CAT_MAP[ev.category] || CAT_MAP.CUSTOM;
                    return h("button", {
                      key: ev.id,
                      type: "button",
                      onClick: () => setSelectedEvent(ev),
                      className: `px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${meta.badge}`
                    }, ev.title);
                  })
                )
              );
            })
          )
      ),

    // TAB 2: TODAY'S COMMAND QUEUE
    activeTab === "today" &&
      h(
        "div",
        { className: "rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3" },
        h("div", { className: "flex items-center justify-between" },
          h("h2", { className: "text-sm font-bold text-white" }, `Today's Operations Queue — ${todayKey}`),
          h("span", { className: "text-xs text-slate-400" }, `${todayEvents.length} actionable items`)
        ),
        todayEvents.length === 0
          ? h("div", { className: "py-10 text-center text-xs text-slate-400" }, "No dispatches, expiries, workshop jobs, or tasks scheduled for today.")
          : h("div", { className: "space-y-2" },
              todayEvents.map((ev) => {
                const meta = CAT_MAP[ev.category] || CAT_MAP.CUSTOM;
                return h("div", {
                  key: ev.id,
                  onClick: () => setSelectedEvent(ev),
                  className: "p-3 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-slate-600 flex items-center justify-between gap-3 cursor-pointer"
                },
                  h("div", { className: "min-w-0 flex-1" },
                    h("div", { className: "flex items-center gap-2 flex-wrap" },
                      h("span", { className: `px-2 py-0.5 rounded-full border text-[10px] font-bold ${meta.badge}` }, meta.label),
                      h("span", { className: "text-[11px] text-slate-400" }, `${ev.time || "All day"} · ${ev.sourceModule}`)
                    ),
                    h("div", { className: "text-sm font-bold text-white mt-1 truncate" }, ev.title),
                    ev.subtitle && h("div", { className: "text-xs text-slate-400 truncate" }, ev.subtitle)
                  ),
                  ev.recordUrl && h("a", {
                    href: ev.recordUrl,
                    onClick: (e) => e.stopPropagation(),
                    className: "px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shrink-0"
                  }, "Open Record →")
                );
              })
            )
      ),

    // TAB 3: MY TASKS & REMINDERS
    activeTab === "tasks" &&
      h(
        "div",
        { className: "rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3" },
        h("div", { className: "flex items-center justify-between" },
          h("h2", { className: "text-sm font-bold text-white" }, "Manual Operational Tasks & Reminders"),
          h("button", {
            type: "button",
            onClick: () => setShowTaskModal(true),
            className: "px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white cursor-pointer"
          }, "+ Add Reminder")
        ),
        customTasks.length === 0
          ? h("div", { className: "py-10 text-center text-xs text-slate-400" }, "No custom reminders yet. Click '+ New Task / Reminder' to create one.")
          : h("div", { className: "space-y-2" },
              customTasks.map((t) =>
                h("div", { key: t.id, className: "p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3" },
                  h("div", { className: "min-w-0 flex-1" },
                    h("div", { className: "flex items-center gap-2" },
                      h("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold ${t.status === "COMPLETED" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}` }, t.status),
                      h("span", { className: "text-[11px] font-mono text-slate-400" }, `${t.due_date} ${t.due_time || ""}`),
                      t.truck_number && h("span", { className: "text-[11px] font-mono text-cyan-300" }, t.truck_number)
                    ),
                    h("div", { className: `text-sm font-bold mt-1 ${t.status === "COMPLETED" ? "line-through text-slate-500" : "text-white"}` }, t.title),
                    t.description && h("div", { className: "text-xs text-slate-400" }, t.description)
                  ),
                  h("div", { className: "flex items-center gap-1.5 shrink-0" },
                    h("button", { type: "button", onClick: () => handleToggleTaskStatus(t), className: "px-2.5 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold cursor-pointer" }, t.status === "COMPLETED" ? "Reopen" : "✓ Done"),
                    h("button", { type: "button", onClick: () => handleRescheduleTomorrow(t), className: "px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer" }, "+1 Day"),
                    h("button", { type: "button", onClick: () => handleDeleteTask(t.id), className: "px-2.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer" }, "Delete")
                  )
                )
              )
            )
      ),

    toastMsg && h("div", { className: "fixed bottom-5 right-5 z-[9999] px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-2xl" }, toastMsg),

    // Event Detail Drawer / Popover
    selectedEvent &&
      h(
        "div",
        { className: "fixed inset-0 z-[9990] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" },
        h(
          "div",
          { className: "bg-[#0d1424] border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-3 text-xs shadow-2xl" },
          h("div", { className: "flex items-start justify-between gap-2 border-b border-slate-800 pb-3" },
            h("div", null,
              h("span", { className: `inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${(CAT_MAP[selectedEvent.category] || CAT_MAP.CUSTOM).badge}` }, selectedEvent.sourceModule),
              h("h3", { className: "text-base font-bold text-white mt-1.5" }, selectedEvent.title)
            ),
            h("button", { type: "button", onClick: () => setSelectedEvent(null), className: "text-slate-400 hover:text-white text-sm cursor-pointer" }, "✕")
          ),
          selectedEvent.subtitle && h("p", { className: "text-slate-300" }, selectedEvent.subtitle),
          h("div", { className: "grid grid-cols-2 gap-2" },
            h("div", { className: "rounded-xl bg-slate-900 border border-slate-800 p-2.5" },
              h("div", { className: "text-[10px] text-slate-400 uppercase" }, "Date & Time"),
              h("div", { className: "font-mono font-bold text-white mt-0.5" }, `${selectedEvent.date} ${selectedEvent.time || ""}`)
            ),
            h("div", { className: "rounded-xl bg-slate-900 border border-slate-800 p-2.5" },
              h("div", { className: "text-[10px] text-slate-400 uppercase" }, "Truck / Driver"),
              h("div", { className: "font-bold text-cyan-300 mt-0.5 truncate" }, [selectedEvent.truckNumber, selectedEvent.driverName].filter(Boolean).join(" · ") || "—")
            )
          ),
          selectedEvent.route &&
            h("div", { className: "rounded-xl bg-slate-900 border border-slate-800 p-2.5" },
              h("div", { className: "text-[10px] text-slate-400 uppercase" }, "Route"),
              h("div", { className: "font-semibold text-white mt-0.5" }, selectedEvent.route)
            ),
          h("div", { className: "flex justify-end gap-2 pt-2 border-t border-slate-800" },
            selectedEvent.isCustomTask &&
              h("button", { type: "button", onClick: () => handleDeleteTask(selectedEvent.taskId), className: "px-3 py-2 rounded-xl bg-rose-500/20 text-rose-300 font-semibold cursor-pointer" }, "Delete"),
            selectedEvent.recordUrl &&
              h("a", { href: selectedEvent.recordUrl, className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold" }, selectedEvent.recordLabel || "Open Record →"),
            h("button", { type: "button", onClick: () => setSelectedEvent(null), className: "px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-semibold cursor-pointer" }, "Close")
          )
        )
      ),

    // New Task / Reminder Modal
    showTaskModal &&
      h(
        "div",
        { className: "fixed inset-0 z-[9995] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" },
        h(
          "form",
          { onSubmit: handleCreateTask, className: "bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-5 space-y-3 text-xs shadow-2xl" },
          h("div", { className: "flex items-center justify-between border-b border-slate-800 pb-2.5" },
            h("h3", { className: "text-base font-bold text-white" }, "New Operational Task / Reminder"),
            h("button", { type: "button", onClick: () => setShowTaskModal(false), className: "text-slate-400 hover:text-white cursor-pointer" }, "✕")
          ),
          h("div", null,
            h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Title*"),
            h("input", { required: true, value: taskForm.title, onChange: (e) => setTaskForm({ ...taskForm, title: e.target.value }), placeholder: "e.g. Renew TG12U2637 National Permit", className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-800 text-white" })
          ),
          h("div", { className: "grid grid-cols-2 gap-2" },
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Date*"),
              h("input", { type: "date", required: true, value: taskForm.due_date, onChange: (e) => setTaskForm({ ...taskForm, due_date: e.target.value }), className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white" })
            ),
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Time"),
              h("input", { type: "time", value: taskForm.due_time, onChange: (e) => setTaskForm({ ...taskForm, due_time: e.target.value }), className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white" })
            )
          ),
          h("div", { className: "grid grid-cols-2 gap-2" },
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Priority"),
              h("select", { value: taskForm.priority, onChange: (e) => setTaskForm({ ...taskForm, priority: e.target.value }), className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white" },
                ["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((p) => h("option", { key: p, value: p }, p))
              )
            ),
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Truck # (optional)"),
              h("input", { value: taskForm.truck_number, onChange: (e) => setTaskForm({ ...taskForm, truck_number: e.target.value }), placeholder: "TG12U2637", className: "w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white" })
            )
          ),
          h("div", null,
            h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Notes"),
            h("textarea", { rows: 2, value: taskForm.description, onChange: (e) => setTaskForm({ ...taskForm, description: e.target.value }), className: "w-full p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white" })
          ),
          h("div", { className: "flex justify-end gap-2 pt-2 border-t border-slate-800" },
            h("button", { type: "button", onClick: () => setShowTaskModal(false), className: "px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold cursor-pointer" }, "Cancel"),
            h("button", { type: "submit", disabled: savingTask, className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer" }, savingTask ? "Saving..." : "Save Reminder")
          )
        )
      )
  );
}

export { FleetOperationsCommandCalendar as default };
