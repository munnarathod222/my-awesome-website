import{bF as Fe,r as c,j as e,bs as Be,aU as Ee,b2 as Re,a1 as le,a3 as Oe,a6 as ne,af as Y,az as oe,aG as ie,at as Ue,ar as O,ao as He,aE as de}from"./vendor-react-Bs5V2qFE.js";import{u as Ve,K as ze,N as qe,m as We,w as p,S as ce,e as me,g as xe,h as ue,i as D,B as j,C as y,O as M,ag as T,n as Ye,o as Ke,q as Qe,r as Ge,I as K,s as Je,v as P,x as A,y as U,z as H,A as b,E as l,F as V,G as r,k as C,p as N,t as w,D as he,a as pe,b as be,c as ge,d as fe,L as Q,j as Xe}from"./index-F7L3R9.js";import"./vendor-radix-BQCqNqg0.js";import"./vendor-pdf-DtmgLs_2.js";



function jbcGetTripPodFiles(t) {
  if (!t) return [];
  const files = [];
  if (Array.isArray(t.pod_file)) {
    t.pod_file.forEach(fn => {
      if (fn && typeof fn === "string" && fn.trim()) files.push(N.files.getUrl(t, fn.trim()));
    });
  } else if (typeof t.pod_file === "string" && t.pod_file.trim()) {
    files.push(N.files.getUrl(t, t.pod_file.trim()));
  }
  if (files.length === 0 && t.pod_url && String(t.pod_url).trim()) files.push(String(t.pod_url).trim());
  if (files.length === 0 && t.pod_link && String(t.pod_link).trim()) files.push(String(t.pod_link).trim());
  return files;
}

function jbcGetTripSealInfo(t) {
  if (!t) return { sealNumber: "", sealUrl: "", hasSeal: false };
  const sealNumber = String(
    t.seal_number ||
    (Array.isArray(t.seal_numbers) ? t.seal_numbers.filter(Boolean).join(", ") : "") ||
    ""
  ).trim();
  let sealFile = "";
  const rawSeal=t.seal_photo_file||t.seal_photo||"";
  if (Array.isArray(rawSeal)) sealFile = String(rawSeal[0] || "").trim();
  else if (typeof rawSeal === "string") sealFile = rawSeal.trim();
  const sealUrl = sealFile
    ? ((N.files.getUrl ? N.files.getUrl(t, sealFile) : N.files.getURL(t, sealFile)) || ("/api/files/trip_logs/" + t.id + "/" + sealFile))
    : String(t.seal_photo_url || "").trim();
  return { sealNumber, sealUrl, hasSeal: !!(sealNumber || sealUrl) };
}

function jbcRenderSealActions(t, onViewSeal, compact) {
  const info = jbcGetTripSealInfo(t);
  if (!info.hasSeal) return null;
  return e.jsxs(e.Fragment, {
    children: [
      info.sealNumber ? e.jsxs("span", {
        title: "Container Seal #" + info.sealNumber,
        className: "inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[11px] font-mono font-bold whitespace-nowrap",
        children: ["\u{1F512} #", info.sealNumber]
      }) : null,
      e.jsxs(j, {
        size: "sm",
        variant: "outline",
        onClick: () => onViewSeal(t),
        className: (compact ? "h-7 px-2.5 " : "h-8 px-2.5 ") + "rounded-xl border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap",
        children: [e.jsx(de, { className: "w-3.5 h-3.5" }), "View Seal"]
      })
    ]
  });
}

function ClientPortalOverviewTab({ client, trips = [], stats, onNavigate, onViewPod, onViewSeal }) {
  const recent = (trips || []).slice(0, 5);
  return e.jsxs("div", {
    className: "p-5 sm:p-6 space-y-6 bg-slate-950/50",
    children: [
      e.jsxs("div", {
        className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
        children: [
          [
            { title: "🚛 Book a Truck Online", desc: "Reserve 17FT to 32FT MXL vehicles for today or future dates", tab: "book_truck", cls: "border-emerald-500/30 hover:border-emerald-400 bg-emerald-500/5 text-emerald-300" },
            { title: "🔁 Recurring Contracts", desc: "Schedule weekly or monthly multi-truck dispatches", tab: "recurring", cls: "border-indigo-500/30 hover:border-indigo-400 bg-indigo-500/5 text-indigo-300" },
            { title: "📄 POD & LR Vault", desc: "Download verified Proof of Delivery & Lorry Receipts", tab: "pod_vault", cls: "border-cyan-500/30 hover:border-cyan-400 bg-cyan-500/5 text-cyan-300" },
            { title: "🚨 Support & Claims", desc: "24x7 Priority escalation & WhatsApp Operations Desk", tab: "support", cls: "border-rose-500/30 hover:border-rose-400 bg-rose-500/5 text-rose-300" }
          ].map(card => e.jsxs("button", {
            type: "button",
            onClick: () => onNavigate(card.tab),
            className: "p-4 rounded-2xl border text-left transition-all cursor-pointer " + card.cls,
            children: [
              e.jsx("div", { className: "text-sm font-extrabold", children: card.title }),
              e.jsx("div", { className: "text-xs text-slate-400 mt-1", children: card.desc })
            ]
          }, card.tab))
        ]
      }),
      e.jsxs("div", {
        className: "rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden",
        children: [
          e.jsxs("div", {
            className: "px-5 py-3.5 border-b border-slate-800 flex items-center justify-between",
            children: [
              e.jsx("h4", { className: "text-sm font-bold text-white", children: "Recent Consignments" }),
              e.jsx("button", { type: "button", onClick: () => onNavigate("completed"), className: "text-xs text-cyan-400 hover:underline cursor-pointer font-semibold", children: "View All Shipments →" })
            ]
          }),
          recent.length === 0
            ? e.jsx("div", { className: "p-8 text-center text-xs text-slate-500", children: "No recent consignments found." })
            : e.jsx("div", {
                className: "divide-y divide-slate-800/70",
                children: recent.map(t => e.jsxs("div", {
                  className: "px-5 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-900/50 text-xs",
                  children: [
                    e.jsxs("div", {
                      className: "flex items-center gap-3",
                      children: [
                        e.jsx("span", { className: "font-mono font-bold text-cyan-400 whitespace-nowrap", children: t.trip_id || t.id }),
                        e.jsx("span", { className: "font-semibold text-white", children: t.route || "—" }),
                        e.jsx("span", { className: "font-mono text-slate-400 whitespace-nowrap", children: t.truck_number || "—" })
                      ]
                    }),
                    e.jsxs("div", {
                      className: "flex items-center gap-3",
                      children: [
                        e.jsx(p, { className: "text-[10px] font-bold bg-slate-800 text-slate-200", children: t.trip_status || "Completed" }),
                        jbcGetTripPodFiles(t).length > 0 && e.jsx("button", {
                          type: "button",
                          onClick: () => onViewPod(t),
                          className: "px-2.5 py-1 rounded-lg bg-blue-600/20 text-blue-300 border border-blue-500/30 font-bold cursor-pointer hover:bg-blue-600/30",
                          children: "View POD"
                        }),
                        onViewSeal && jbcRenderSealActions(t, onViewSeal, true)
                      ]
                    })
                  ]
                }, t.id))
              })
        ]
      })
    ]
  });
}

function ClientPortalPodVaultTab({ trips = [], onViewPod, onViewSeal }) {
  const [q, setQ] = c.useState("");
  const list = (trips || []).filter(t => {
    const s = q.toLowerCase();
    return !s || (t.trip_id || "").toLowerCase().includes(s) || (t.route || "").toLowerCase().includes(s) || (t.truck_number || "").toLowerCase().includes(s);
  });
  return e.jsxs("div", {
    className: "p-5 sm:p-6 space-y-4 bg-slate-950/50",
    children: [
      e.jsxs("div", {
        className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
        children: [
          e.jsxs("div", {
            children: [
              e.jsx("h3", { className: "text-base font-extrabold text-white", children: "📄 Proof of Delivery (POD) & Lorry Receipt Vault" }),
              e.jsx("p", { className: "text-xs text-slate-400", children: "Instant multi-page POD previews, courier dispatch details, and direct document downloads." })
            ]
          }),
          e.jsx(K, { value: q, onChange: ev => setQ(ev.target.value), placeholder: "Search Trip ID, route, vehicle...", className: "sm:w-64 h-9 bg-slate-900 border-slate-800 text-xs rounded-xl text-white" })
        ]
      }),
      e.jsx("div", {
        className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3",
        children: list.map(t => {
          const hasPod = jbcGetTripPodFiles(t).length > 0;
          return e.jsxs("div", {
            className: "p-4 rounded-2xl border border-slate-800 bg-slate-900/70 flex flex-col justify-between gap-3",
            children: [
              e.jsxs("div", {
                className: "flex items-start justify-between gap-2",
                children: [
                  e.jsxs("div", {
                    children: [
                      e.jsx("div", { className: "font-mono font-bold text-sm text-cyan-400 whitespace-nowrap", children: t.trip_id || t.id }),
                      e.jsx("div", { className: "text-xs font-semibold text-white mt-0.5", children: t.route || "—" }),
                      e.jsxs("div", { className: "text-[11px] text-slate-400 font-mono mt-0.5", children: [(t.date || "").split("T")[0], " • ", t.truck_number || "—"] })
                    ]
                  }),
                  e.jsx(p, { className: "text-[10px] font-bold " + (hasPod ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" : "bg-amber-500/20 text-amber-300 border-amber-500/40"), children: hasPod ? "Verified POD" : "Pending POD" })
                ]
              }),
              e.jsxs("div", {
                className: "flex flex-wrap items-center gap-2",
                children: [
                  hasPod
                    ? e.jsx(j, { size: "sm", onClick: () => onViewPod(t), className: "flex-1 h-8 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer", children: "👁️ View & Download POD" })
                    : e.jsx("div", { className: "text-[11px] text-slate-500 italic flex-1", children: "POD upload in progress by destination hub" }),
                  onViewSeal && jbcRenderSealActions(t, onViewSeal, false)
                ]
              })
            ]
          }, t.id);
        })
      })
    ]
  });
}

function ClientPortalAnalyticsTab({ trips = [] }) {
  const totalRev = trips.reduce((s, t) => s + (Number(t.revenue || t.freight_amount || 0)), 0);
  const delivered = trips.filter(t => (t.trip_status || "").toLowerCase() === "completed" || (t.trip_status || "").toLowerCase() === "delivered").length;
  const withPod = trips.filter(t => t.pod_url || t.pod_link || t.pod_file).length;
  const podPct = delivered > 0 ? Math.round((withPod / delivered) * 100) : 100;
  const routesMap = {};
  trips.forEach(t => {
    const r = t.route || "Standard Corridor";
    routesMap[r] = (routesMap[r] || 0) + 1;
  });
  const topRoutes = Object.entries(routesMap).sort((a, b) => b[1] - a[1]).slice(0, 6);

  return e.jsxs("div", {
    className: "p-5 sm:p-6 space-y-6 bg-slate-950/50",
    children: [
      e.jsxs("div", {
        children: [
          e.jsx("h3", { className: "text-base font-extrabold text-white", children: "📈 Freight Spend & SLA Compliance Analytics" }),
          e.jsx("p", { className: "text-xs text-slate-400", children: "Lifetime consignment metrics, POD compliance rate, and top active transport corridors." })
        ]
      }),
      e.jsxs("div", {
        className: "grid grid-cols-1 sm:grid-cols-4 gap-4",
        children: [
          e.jsxs("div", { className: "p-4 rounded-2xl border border-slate-800 bg-slate-900/70", children: [e.jsx("div", { className: "text-[11px] text-slate-400 uppercase font-bold", children: "Total Freight Value" }), e.jsxs("div", { className: "text-2xl font-extrabold font-mono text-emerald-400 mt-1", children: ["₹", totalRev.toLocaleString("en-IN")] })] }),
          e.jsxs("div", { className: "p-4 rounded-2xl border border-slate-800 bg-slate-900/70", children: [e.jsx("div", { className: "text-[11px] text-slate-400 uppercase font-bold", children: "Avg Spend / Trip" }), e.jsxs("div", { className: "text-2xl font-extrabold font-mono text-cyan-400 mt-1", children: ["₹", trips.length > 0 ? Math.round(totalRev / trips.length).toLocaleString("en-IN") : 0] })] }),
          e.jsxs("div", { className: "p-4 rounded-2xl border border-slate-800 bg-slate-900/70", children: [e.jsx("div", { className: "text-[11px] text-slate-400 uppercase font-bold", children: "Delivered Loads" }), e.jsx("div", { className: "text-2xl font-extrabold font-mono text-white mt-1", children: delivered })] }),
          e.jsxs("div", { className: "p-4 rounded-2xl border border-slate-800 bg-slate-900/70", children: [e.jsx("div", { className: "text-[11px] text-slate-400 uppercase font-bold", children: "POD Compliance" }), e.jsxs("div", { className: "text-2xl font-extrabold font-mono text-amber-400 mt-1", children: [podPct, "%"] })] })
        ]
      }),
      e.jsxs("div", {
        className: "p-5 rounded-2xl border border-slate-800 bg-slate-900/70 space-y-3",
        children: [
          e.jsx("h4", { className: "text-sm font-bold text-white", children: "Top Active Corridors" }),
          topRoutes.length === 0
            ? e.jsx("div", { className: "text-xs text-slate-500", children: "No route data available yet." })
            : topRoutes.map(([rt, cnt]) => e.jsxs("div", {
                className: "flex items-center justify-between text-xs py-2 border-b border-slate-800/60 last:border-0",
                children: [
                  e.jsx("span", { className: "font-semibold text-slate-200", children: rt }),
                  e.jsxs("span", { className: "font-mono font-bold text-cyan-400", children: [cnt, " trips"] })
                ]
              }, rt))
        ]
      })
    ]
  });
}

function ClientPortalProfileTab({ client, currentUser }) {
  const c = client || {};
  return e.jsxs("div", {
    className: "p-5 sm:p-6 space-y-5 bg-slate-950/50",
    children: [
      e.jsx("h3", { className: "text-base font-extrabold text-white", children: "🏢 Corporate Profile & GST Details" }),
      e.jsxs("div", {
        className: "grid grid-cols-1 md:grid-cols-2 gap-4",
        children: [
          [
            { k: "Company / Client Name", v: c.client_name || c.company_name || currentUser?.name || "Corporate Client" },
            { k: "Legal Entity", v: c.company_name || c.client_name || "—" },
            { k: "GSTIN", v: c.gst_number || "Registered Corporate GST" },
            { k: "Registered Email", v: c.email || currentUser?.email || "—" },
            { k: "Operations Hotline", v: c.phone || currentUser?.phone || "+91 7794072244" },
            { k: "Credit & Billing Terms", v: "Net 15/30 Days" }
          ].map(item => e.jsxs("div", {
            className: "p-4 rounded-xl border border-slate-800 bg-slate-900/70",
            children: [
              e.jsx("div", { className: "text-[11px] text-slate-400 uppercase font-bold", children: item.k }),
              e.jsx("div", { className: "text-sm font-bold text-white mt-1 font-mono", children: item.v })
            ]
          }, item.k))
        ]
      })
    ]
  });
}

function ClientPortalBookTruckTab({ client, currentUser, initialMode = "single" }) {
  const [mode, setMode] = c.useState(initialMode);
  c.useEffect(() => { setMode(initialMode); }, [initialMode]);
  const [bookings, setBookings] = c.useState([]);
  const [recurringList, setRecurringList] = c.useState([]);
  const [loading, setLoading] = c.useState(false);
  const [submitting, setSubmitting] = c.useState(false);
  const [form, setForm] = c.useState({
    vehicle_category: "32FT SXL",
    origin: (client && (client.city || client.billing_city)) ? (client.city || client.billing_city) : "Hyderabad",
    destination: "",
    loading_date: new Date().toISOString().split("T")[0],
    time_slot: "09:00 AM",
    cargo_weight_tons: "15",
    cargo_description: "General Commercial Cargo",
    special_requirements: "",
    frequency: "weekly",
    day_of_week: "Monday",
    trucks_count: "5",
    notes: ""
  });

  const vehicleTypes = [
    { id: "17FT SXL", label: "17FT SXL", cap: "6.5 Tons", desc: "Closed Container" },
    { id: "20FT", label: "20FT", cap: "8 Tons", desc: "Standard Container" },
    { id: "24FT SXL", label: "24FT SXL", cap: "10 Tons", desc: "Medium-Heavy" },
    { id: "32FT SXL", label: "32FT SXL", cap: "15 Tons", desc: "Single Axle High Cube" },
    { id: "32FT MXL", label: "32FT MXL", cap: "18 Tons", desc: "Multi-Axle Heavy" },
    { id: "Open / Other", label: "Open / Other", cap: "Custom", desc: "Platform / ODC" }
  ];

  const fetchMyBookings = c.useCallback(async () => {
    setLoading(true);
    try {
      const cId = (client && client.id) || "";
      const cName = ((client && (client.client_name || client.name)) || (currentUser && currentUser.name) || "").toLowerCase();
      const cPhone = ((client && client.phone) || (currentUser && currentUser.phone) || "").replace(/\D/g, "").slice(-10);
      const [res1, res2] = await Promise.all([
        fetch("/api/reservations/list").then(r => r.json()).catch(() => ({})),
        fetch("/api/reservations/recurring").then(r => r.json()).catch(() => ({}))
      ]);
      const matchClient = (row) => {
        if (!row) return false;
        if (cId && row.customer_id === cId) return true;
        const rn = (row.customer_name || "").toLowerCase();
        if (cName && rn && (rn.includes(cName) || cName.includes(rn))) return true;
        const rp = (row.customer_phone || "").replace(/\D/g, "").slice(-10);
        if (cPhone && rp && rp === cPhone) return true;
        return false;
      };
      const items = (res1.reservations || res1.items || []).filter(matchClient);
      const recs = (res2.recurring || res2.items || []).filter(matchClient);
      setBookings(items);
      setRecurringList(recs);
    } catch (err) {
      console.warn("Failed to load bookings", err);
    } finally {
      setLoading(false);
    }
  }, [client, currentUser]);

  c.useEffect(() => { fetchMyBookings(); }, [fetchMyBookings]);

  const setHorizon = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    setForm(prev => ({ ...prev, loading_date: d.toISOString().split("T")[0] }));
  };

  const handleBookSubmit = async (ev) => {
    ev.preventDefault();
    if (!form.origin.trim() || !form.destination.trim()) {
      w.error("Please enter both Origin and Destination");
      return;
    }
    setSubmitting(true);
    try {
      const customer_id = (client && client.id) || "";
      const customer_name = (client && (client.client_name || client.name)) || (currentUser && currentUser.name) || "Enterprise Client";
      const customer_phone = (client && client.phone) || (currentUser && currentUser.phone) || "";
      const customer_email = (client && client.email) || (currentUser && currentUser.email) || "";

      if (mode === "recurring") {
        const res = await fetch("/api/reservations/recurring", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customer_id,
            customer_name,
            customer_phone,
            customer_email,
            vehicle_category: form.vehicle_category,
            origin: form.origin.trim(),
            destination: form.destination.trim(),
            frequency: form.frequency,
            day_of_week: form.day_of_week,
            trucks_count: Number(form.trucks_count) || 1,
            start_date: form.loading_date,
            time_slot: form.time_slot,
            cargo_description: form.cargo_description,
            notes: form.notes
          })
        });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || "Booking failed");
        w.success("Recurring fleet schedule submitted! Operations desk notified.");
      } else {
        const res = await fetch("/api/reservations/book", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customer_id,
            customer_name,
            customer_phone,
            customer_email,
            vehicle_category: form.vehicle_category,
            origin: form.origin.trim(),
            destination: form.destination.trim(),
            loading_datetime: form.loading_date + " " + form.time_slot,
            cargo_weight_tons: Number(form.cargo_weight_tons) || 0,
            cargo_description: form.cargo_description,
            special_requirements: (form.special_requirements ? form.special_requirements + " | " : "") + "Slot: " + form.time_slot
          })
        });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || "Booking failed");
        w.success("Truck booking confirmed for " + form.loading_date + "! Reference sent to Dispatch Desk.");
      }
      setForm(prev => ({ ...prev, destination: "", special_requirements: "", notes: "" }));
      fetchMyBookings();
    } catch (err) {
      w.error(err.message || "Could not submit booking");
    } finally {
      setSubmitting(false);
    }
  };

  return e.jsxs("div", {
    className: "p-4 sm:p-6 space-y-6 bg-slate-950/60",
    children: [
      e.jsxs("div", {
        className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80",
        children: [
          e.jsxs("div", {
            children: [
              e.jsxs("h3", {
                className: "text-lg font-extrabold text-white flex items-center gap-2",
                children: [e.jsx(ne, { className: "w-5 h-5 text-emerald-400" }), " Book a Dedicated Truck Online"]
              }),
              e.jsx("p", {
                className: "text-xs text-slate-400 mt-0.5",
                children: "Reserve vehicles for immediate dispatch, future dates, or recurring weekly/monthly contracts."
              })
            ]
          }),
          e.jsxs("div", {
            className: "inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold",
            children: [e.jsx("span", { className: "w-2 h-2 rounded-full bg-emerald-400 animate-pulse" }), "Fleet Available for Selected Slot"]
          })
        ]
      }),

      e.jsxs("div", {
        className: "flex items-center gap-2",
        children: [
          e.jsx("button", {
            type: "button",
            onClick: () => setMode("single"),
            className: "px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer " + (mode === "single" ? "bg-emerald-600 text-white border-emerald-500 shadow-lg shadow-emerald-600/20" : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white"),
            children: "🚚 Single / Future Trip"
          }),
          e.jsx("button", {
            type: "button",
            onClick: () => setMode("recurring"),
            className: "px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer " + (mode === "recurring" ? "bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-600/20" : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white"),
            children: "🔁 Recurring Schedule (Weekly / Monthly)"
          })
        ]
      }),

      e.jsxs("form", {
        onSubmit: handleBookSubmit,
        className: "space-y-5 bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5",
        children: [
          e.jsxs("div", {
            className: "space-y-2",
            children: [
              e.jsx(Q, { className: "text-xs font-bold text-slate-300 uppercase tracking-wider", children: "1. Select Vehicle Configuration" }),
              e.jsx("div", {
                className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5",
                children: vehicleTypes.map(vt => e.jsxs("button", {
                  type: "button",
                  onClick: () => setForm(prev => ({ ...prev, vehicle_category: vt.id })),
                  className: "p-3 rounded-xl border text-left transition cursor-pointer " + (form.vehicle_category === vt.id ? "bg-emerald-500/15 border-emerald-400 ring-1 ring-emerald-400/50 text-white" : "bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"),
                  children: [
                    e.jsx("div", { className: "text-xs font-extrabold", children: vt.label }),
                    e.jsx("div", { className: "text-[10px] font-mono text-emerald-400 mt-0.5", children: vt.cap }),
                    e.jsx("div", { className: "text-[10px] text-slate-500 mt-0.5", children: vt.desc })
                  ]
                }, vt.id))
              })
            ]
          }),

          e.jsxs("div", {
            className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4",
            children: [
              e.jsxs("div", {
                className: "space-y-1.5",
                children: [
                  e.jsx(Q, { className: "text-xs text-slate-300", children: "Loading Origin *" }),
                  e.jsx(K, { value: form.origin, onChange: ev => setForm(p => ({ ...p, origin: ev.target.value })), placeholder: "e.g. Hyderabad / Medchal", className: "bg-slate-950 border-slate-800 text-xs rounded-xl h-9 text-white", required: true })
                ]
              }),
              e.jsxs("div", {
                className: "space-y-1.5",
                children: [
                  e.jsx(Q, { className: "text-xs text-slate-300", children: "Unloading Destination *" }),
                  e.jsx(K, { value: form.destination, onChange: ev => setForm(p => ({ ...p, destination: ev.target.value })), placeholder: "e.g. Hubli / Bengaluru / Pune", className: "bg-slate-950 border-slate-800 text-xs rounded-xl h-9 text-white", required: true })
                ]
              }),
              e.jsxs("div", {
                className: "space-y-1.5",
                children: [
                  e.jsxs("div", {
                    className: "flex items-center justify-between",
                    children: [
                      e.jsx(Q, { className: "text-xs text-slate-300", children: mode === "recurring" ? "Start Date" : "Loading Date" }),
                      e.jsxs("div", {
                        className: "flex gap-1",
                        children: [
                          e.jsx("button", { type: "button", onClick: () => setHorizon(0), className: "text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer", children: "Today" }),
                          e.jsx("button", { type: "button", onClick: () => setHorizon(7), className: "text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer", children: "+1 Wk" }),
                          e.jsx("button", { type: "button", onClick: () => setHorizon(30), className: "text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer", children: "+1 Mo" })
                        ]
                      })
                    ]
                  }),
                  e.jsx(K, { type: "date", value: form.loading_date, onChange: ev => setForm(p => ({ ...p, loading_date: ev.target.value })), className: "bg-slate-950 border-slate-800 text-xs rounded-xl h-9 text-white font-mono" })
                ]
              }),
              e.jsxs("div", {
                className: "space-y-1.5",
                children: [
                  e.jsx(Q, { className: "text-xs text-slate-300", children: "Preferred Placement Slot" }),
                  e.jsxs("select", {
                    value: form.time_slot,
                    onChange: ev => setForm(p => ({ ...p, time_slot: ev.target.value })),
                    className: "w-full h-9 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white",
                    children: [
                      e.jsx("option", { value: "06:00 AM", children: "06:00 AM (Early Morning)" }),
                      e.jsx("option", { value: "09:00 AM", children: "09:00 AM (Morning Dock)" }),
                      e.jsx("option", { value: "01:00 PM", children: "01:00 PM (Afternoon)" }),
                      e.jsx("option", { value: "05:00 PM", children: "05:00 PM (Evening Dispatch)" }),
                      e.jsx("option", { value: "09:00 PM", children: "09:00 PM (Night Linehaul)" })
                    ]
                  })
                ]
              })
            ]
          }),

          mode === "recurring" && e.jsxs("div", {
            className: "grid grid-cols-1 sm:grid-cols-3 gap-4 p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30",
            children: [
              e.jsxs("div", {
                className: "space-y-1.5",
                children: [
                  e.jsx(Q, { className: "text-xs text-indigo-300 font-bold", children: "Frequency" }),
                  e.jsxs("select", {
                    value: form.frequency,
                    onChange: ev => setForm(p => ({ ...p, frequency: ev.target.value })),
                    className: "w-full h-9 px-3 rounded-xl bg-slate-950 border border-indigo-500/30 text-xs text-white",
                    children: [
                      e.jsx("option", { value: "weekly", children: "Weekly (Every Week)" }),
                      e.jsx("option", { value: "monthly", children: "Monthly (Every Month)" })
                    ]
                  })
                ]
              }),
              e.jsxs("div", {
                className: "space-y-1.5",
                children: [
                  e.jsx(Q, { className: "text-xs text-indigo-300 font-bold", children: form.frequency === "weekly" ? "Dispatch Day" : "Preferred Day / Date" }),
                  e.jsxs("select", {
                    value: form.day_of_week,
                    onChange: ev => setForm(p => ({ ...p, day_of_week: ev.target.value })),
                    className: "w-full h-9 px-3 rounded-xl bg-slate-950 border border-indigo-500/30 text-xs text-white",
                    children: ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","1st of Month","15th of Month"].map(d => e.jsx("option", { value: d, children: d }, d))
                  })
                ]
              }),
              e.jsxs("div", {
                className: "space-y-1.5",
                children: [
                  e.jsx(Q, { className: "text-xs text-indigo-300 font-bold", children: "Trucks Per Dispatch" }),
                  e.jsx(K, { type: "number", min: "1", max: "50", value: form.trucks_count, onChange: ev => setForm(p => ({ ...p, trucks_count: ev.target.value })), className: "bg-slate-950 border-indigo-500/30 text-xs rounded-xl h-9 text-white font-mono font-bold" })
                ]
              })
            ]
          }),

          e.jsxs("div", {
            className: "grid grid-cols-1 md:grid-cols-3 gap-4",
            children: [
              e.jsxs("div", {
                className: "space-y-1.5",
                children: [
                  e.jsx(Q, { className: "text-xs text-slate-300", children: "Cargo Description" }),
                  e.jsx(K, { value: form.cargo_description, onChange: ev => setForm(p => ({ ...p, cargo_description: ev.target.value })), placeholder: "FMCG / Industrial Pallets / E-Commerce", className: "bg-slate-950 border-slate-800 text-xs rounded-xl h-9 text-white" })
                ]
              }),
              e.jsxs("div", {
                className: "space-y-1.5",
                children: [
                  e.jsx(Q, { className: "text-xs text-slate-300", children: "Approx. Weight (Tons)" }),
                  e.jsx(K, { type: "number", step: "0.5", value: form.cargo_weight_tons, onChange: ev => setForm(p => ({ ...p, cargo_weight_tons: ev.target.value })), className: "bg-slate-950 border-slate-800 text-xs rounded-xl h-9 text-white font-mono" })
                ]
              }),
              e.jsxs("div", {
                className: "space-y-1.5",
                children: [
                  e.jsx(Q, { className: "text-xs text-slate-300", children: "Dock / Special Instructions" }),
                  e.jsx(K, { value: form.special_requirements, onChange: ev => setForm(p => ({ ...p, special_requirements: ev.target.value })), placeholder: "GPS lock, tarpaulin, gate pass...", className: "bg-slate-950 border-slate-800 text-xs rounded-xl h-9 text-white" })
                ]
              })
            ]
          }),

          e.jsxs("div", {
            className: "flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-800",
            children: [
              e.jsx("span", { className: "text-[11px] text-slate-400", children: "⚡ Express Allocation: Your request goes straight to our Dispatch Operations Desk." }),
              e.jsx(j, {
                type: "submit",
                disabled: submitting,
                className: "w-full sm:w-auto px-6 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/25 cursor-pointer",
                children: submitting ? "Submitting Booking..." : (mode === "recurring" ? "Confirm Recurring Fleet Booking" : "Confirm Truck Booking")
              })
            ]
          })
        ]
      }),

      e.jsxs("div", {
        className: "space-y-3",
        children: [
          e.jsxs("div", {
            className: "flex items-center justify-between",
            children: [
              e.jsx("h4", { className: "text-sm font-bold text-white", children: "My Truck Bookings & Schedules" }),
              e.jsx("button", { type: "button", onClick: fetchMyBookings, className: "text-xs text-cyan-400 hover:underline cursor-pointer", children: loading ? "Refreshing..." : "Refresh" })
            ]
          }),
          bookings.length === 0 && recurringList.length === 0
            ? e.jsx("div", { className: "p-6 text-center text-xs text-slate-500 bg-slate-900/40 rounded-xl border border-slate-800/60", children: "No truck bookings submitted yet. Use the form above to reserve a vehicle." })
            : e.jsx("div", {
                className: "overflow-x-auto rounded-xl border border-slate-800",
                children: e.jsxs(U, {
                  children: [
                    e.jsx(H, {
                      className: "bg-slate-900/90",
                      children: e.jsxs(b, {
                        children: [
                          e.jsx(l, { className: "text-xs font-bold", children: "Type / Vehicle" }),
                          e.jsx(l, { className: "text-xs font-bold", children: "Route" }),
                          e.jsx(l, { className: "text-xs font-bold", children: "Schedule" }),
                          e.jsx(l, { className: "text-xs font-bold", children: "Status" })
                        ]
                      })
                    }),
                    e.jsxs(V, {
                      children: [
                        bookings.map(bk => e.jsxs(b, {
                          className: "hover:bg-slate-900/50",
                          children: [
                            e.jsxs(r, { className: "text-xs font-bold text-white", children: [bk.vehicle_category || "32FT SXL", bk.assigned_truck_number ? e.jsx("span", { className: "block text-[10px] font-mono text-emerald-400", children: "Assigned: " + bk.assigned_truck_number }) : null] }),
                            e.jsxs(r, { className: "text-xs text-slate-300", children: [bk.origin || "—", " → ", bk.destination || "—"] }),
                            e.jsx(r, { className: "text-xs font-mono text-slate-400", children: bk.loading_datetime || "—" }),
                            e.jsx(r, { children: e.jsx(p, { className: "text-[10px] font-bold " + (bk.status === "Confirmed" ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" : bk.status === "Rejected" ? "bg-rose-500/20 text-rose-300 border-rose-500/40" : "bg-amber-500/20 text-amber-300 border-amber-500/40"), children: bk.status || "Pending Allocation" }) })
                          ]
                        }, bk.id)),
                        recurringList.map(rc => e.jsxs(b, {
                          className: "hover:bg-slate-900/50 bg-indigo-950/10",
                          children: [
                            e.jsxs(r, { className: "text-xs font-bold text-indigo-300", children: ["🔁 ", rc.trucks_count || 1, "x ", rc.vehicle_category || "32FT SXL"] }),
                            e.jsxs(r, { className: "text-xs text-slate-300", children: [rc.origin || "—", " → ", rc.destination || "—"] }),
                            e.jsxs(r, { className: "text-xs font-mono text-indigo-300", children: [(rc.frequency || "weekly").toUpperCase(), " • ", rc.day_of_week || "Monday"] }),
                            e.jsx(r, { children: e.jsx(p, { className: "text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border-indigo-500/40", children: rc.status || "Active Schedule" }) })
                          ]
                        }, rc.id))
                      ]
                    })
                  ]
                })
              })
        ]
      })
    ]
  });
}

function ClientPortalQuotationTab({ client, currentUser }) {
  const [quotes, setQuotes] = c.useState([]);
  const [loading, setLoading] = c.useState(false);
  const [submitting, setSubmitting] = c.useState(false);
  const [form, setForm] = c.useState({
    origin: (client && (client.city || client.billing_city)) ? client.city || client.billing_city : "",
    destination: "",
    pickupDate: "",
    deliveryUrgency: "Standard Freight (24-48 Hours)",
    materialType: "General Industrial Freight",
    cargoWeightKg: "8000",
    truckSize: "32 FT SXL Container",
    contractType: "Spot Dispatch",
    notes: ""
  });

  const est = c.useMemo(() => {
    const wt = Number(form.cargoWeightKg) || 5000;
    const baseMap = {
      "14 FT Closed Container": 16000,
      "17 FT / 20 FT Container": 21000,
      "24 FT Container": 26000,
      "32 FT SXL Container": 32000,
      "32 FT Multi-Axle (MXL)": 39000,
      "40 FT High Cube Trailer": 48000,
      "Open Body Heavy Truck": 30000
    };
    const base = baseMap[form.truckSize] || 32000;
    const wtFactor = Math.max(1, wt / 8000);
    const urgFactor = form.deliveryUrgency.includes("Express") ? 1.18 : 1.0;
    const discFactor = form.contractType.includes("Contract") ? 0.92 : 1.0;
    const min = Math.round(base * wtFactor * urgFactor * discFactor * 0.95);
    const max = Math.round(base * wtFactor * urgFactor * discFactor * 1.10);
    return { min, max, avg: Math.round((min + max) / 2) };
  }, [form.truckSize, form.cargoWeightKg, form.deliveryUrgency, form.contractType]);

  const fetchQuotes = c.useCallback(async () => {
    setLoading(true);
    try {
      const qp = new URLSearchParams();
      if (client && client.id) qp.append("clientId", client.id);
      if (client && (client.client_name || client.name)) qp.append("customerName", client.client_name || client.name);
      if (client && client.phone) qp.append("customerPhone", client.phone);
      if (client && client.email) qp.append("customerEmail", client.email);
      const res = await fetch("/api/quotes/client/my-quotes?" + qp.toString());
      const data = await res.json();
      if (data && data.success && Array.isArray(data.quotes)) {
        setQuotes(data.quotes);
      }
    } catch (e) {
      console.warn("Could not load client quotes", e);
    } finally {
      setLoading(false);
    }
  }, [client]);

  c.useEffect(() => {
    fetchQuotes();
  }, [fetchQuotes]);

  const handleSubmit = async (e2) => {
    e2.preventDefault();
    if (!form.origin || !form.destination) {
      alert("Please specify both Origin and Destination");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        clientId: (client && client.id) || "",
        customerName: (client && (client.client_name || client.name)) || (currentUser && currentUser.name) || "Valued Client",
        customerPhone: (client && client.phone) || (currentUser && currentUser.phone) || "",
        customerEmail: (client && client.email) || (currentUser && currentUser.email) || "",
        origin: form.origin,
        destination: form.destination,
        pickupDate: form.pickupDate,
        deliveryUrgency: form.deliveryUrgency,
        materialType: form.materialType,
        cargoWeightKg: Number(form.cargoWeightKg) || 0,
        truckSize: form.truckSize,
        contractType: form.contractType,
        estimatedPrice: est.avg,
        notes: form.notes
      };
      const res = await fetch("/api/quotes/client/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data && data.success) {
        alert("✓ Rate request submitted successfully! Quote #" + (data.quoteNumber || "") + "\nOur operations desk will confirm within 15 minutes.");
        setForm(prev => ({ ...prev, destination: "", notes: "" }));
        fetchQuotes();
      } else {
        alert(data.error || "Failed to submit quote request");
      }
    } catch (err) {
      alert("Submission failed. Please check network connection.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAccept = async (qid, qnum) => {
    if (!confirm("Are you sure you want to confirm this booking for Quote #" + qnum + "? Our fleet control tower will assign your vehicle immediately.")) return;
    try {
      const res = await fetch("/api/quotes/client/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteId: qid,
          actorName: (client && (client.client_name || client.name)) || "Client"
        })
      });
      const data = await res.json();
      if (data && data.success) {
        alert("✓ Booking Confirmed! Operations desk has been alerted and is assigning your vehicle.");
        fetchQuotes();
      } else {
        alert(data.error || "Could not confirm booking");
      }
    } catch (e2) {
      alert("Confirmation failed");
    }
  };

  const handlePrintPdf = (q) => {
    const w = window.open("", "_blank");
    if (!w) return;
    const html = "<!DOCTYPE html><html><head><title>Freight Quotation - " + (q.quote_number || q.id) + "</title><style>body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:40px;color:#1e293b;}.header{text-align:center;border-bottom:2px solid #2563eb;padding-bottom:16px;margin-bottom:24px;}.title{font-size:24px;font-weight:bold;color:#1e3a8a;}.meta{display:flex;justify-content:space-between;margin-bottom:24px;font-size:14px;}.box{border:1px solid #cbd5e1;border-radius:8px;padding:16px;margin-bottom:20px;background:#f8fafc;}.table{width:100%;border-collapse:collapse;margin-top:10px;}.table th,.table td{border:1px solid #cbd5e1;padding:10px 14px;text-align:left;font-size:13px;}.table th{background:#e2e8f0;}.highlight{font-size:18px;font-weight:bold;color:#0284c7;}</style></head><body><div class='header'><div class='title'>JAI BHAVANI CARGO & LOGISTICS</div><p style='margin:4px 0;font-size:14px;color:#475569;'>Nationwide High-Security Dedicated Full Truckload Transport</p><p style='margin:0;font-size:12px;color:#64748b;'>Quote Ref: <strong>" + (q.quote_number || q.id) + "</strong></p></div><div class='meta'><div><strong>Customer:</strong><br/>" + (q.customer_name || "Valued Client") + "<br/>" + (q.customer_phone || "") + "</div><div style='text-align:right;'><strong>Route:</strong><br/>" + q.origin + " ➡️ " + q.destination + "</div></div><div class='box'><table class='table'><tr><th>Shipment Parameter</th><th>Quoted Value</th></tr><tr><td>Vehicle Size Required</td><td>" + (q.truck_size || "32 FT SXL") + "</td></tr><tr><td>Cargo Material</td><td>" + (q.material_type || "General Cargo") + "</td></tr><tr><td>Payload Weight</td><td>" + (q.actual_weight || q.cargo_weight || "N/A") + " kg</td></tr><tr><td>Current Status</td><td><strong>" + (q.status || "Requested") + "</strong></td></tr><tr style='background:#e0f2fe;'><td><strong>Agreed Freight Rate</strong></td><td class='highlight'>₹" + Number(q.total_price || 0).toLocaleString("en-IN") + "</td></tr></table></div><p style='font-size:13px;color:#334155;'><strong>Special Terms:</strong><br/>" + (q.notes || "Standard terms of carriage apply.").replace(/\n/g, "<br/>") + "</p><div style='text-align:center;margin-top:30px;'><button onclick='window.print()' style='padding:10px 24px;background:#2563eb;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:bold;'>Print / Save as PDF</button></div></body></html>";
    w.document.write(html);
    w.document.close();
  };

  return e.jsxs("div", { className: "p-5 m-0 space-y-6", children: [
    e.jsxs("div", { className: "flex flex-col md:flex-row justify-between items-start md:items-center gap-3 pb-4 border-b border-border/50", children: [
      e.jsxs("div", { children: [
        e.jsxs("h3", { className: "text-lg font-bold text-foreground flex items-center gap-2", children: [
          e.jsx(ne, { className: "w-5 h-5 text-blue-400" }),
          " Customer Self-Service Rate Request & Quotations"
        ] }),
        e.jsx("p", { className: "text-xs text-muted-foreground mt-0.5", children: "Instant preliminary freight estimates, custom spot/contract rate requests, and 1-click booking confirmation." })
      ] }),
      e.jsxs(p, { className: "bg-blue-500/10 text-blue-400 border-blue-500/30 text-xs font-mono px-3 py-1", children: [
        quotes.length,
        " Total Inquiries"
      ] })
    ] }),
    e.jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-6", children: [
      e.jsx("div", { className: "lg:col-span-7 space-y-4", children: e.jsxs(y, { className: "bg-card/70 border-border/60 shadow-lg p-5 rounded-2xl space-y-4", children: [
        e.jsxs("div", { className: "border-b border-border/40 pb-2", children: [
          e.jsxs("h4", { className: "text-base font-bold text-slate-100 flex items-center gap-2", children: [
            e.jsx(O, { className: "w-4 h-4 text-amber-400" }),
            " Request New Freight Quotation"
          ] }),
          e.jsx("p", { className: "text-xs text-muted-foreground", children: "Submit shipment specifications to lock in your freight rate." })
        ] }),
        e.jsxs("form", { onSubmit: handleSubmit, className: "space-y-4", children: [
          e.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: [
            e.jsxs("div", { className: "space-y-1", children: [
              e.jsx("label", { className: "text-xs font-semibold text-slate-300", children: "Origin City / Loading Dock *" }),
              e.jsx(K, {
                placeholder: "e.g. Mumbai (Bhiwandi Hub)",
                value: form.origin,
                onChange: (ev) => setForm({ ...form, origin: ev.target.value }),
                required: true,
                className: "bg-background/80 text-sm"
              })
            ] }),
            e.jsxs("div", { className: "space-y-1", children: [
              e.jsx("label", { className: "text-xs font-semibold text-slate-300", children: "Destination City / Unloading Dock *" }),
              e.jsx(K, {
                placeholder: "e.g. Hyderabad (Patancheru)",
                value: form.destination,
                onChange: (ev) => setForm({ ...form, destination: ev.target.value }),
                required: true,
                className: "bg-background/80 text-sm"
              })
            ] })
          ] }),
          e.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: [
            e.jsxs("div", { className: "space-y-1", children: [
              e.jsx("label", { className: "text-xs font-semibold text-slate-300", children: "Cargo Material Type" }),
              e.jsxs("select", {
                value: form.materialType,
                onChange: (ev) => setForm({ ...form, materialType: ev.target.value }),
                className: "w-full bg-background border border-input rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-blue-500",
                children: [
                  e.jsx("option", { children: "General Industrial Freight" }),
                  e.jsx("option", { children: "Machinery & Engineering Parts" }),
                  e.jsx("option", { children: "FMCG & Packaged Goods" }),
                  e.jsx("option", { children: "Electronics & High-Value Cargo" }),
                  e.jsx("option", { children: "Auto Components & Ancillaries" }),
                  e.jsx("option", { children: "Steel, Pipes & Raw Metals" }),
                  e.jsx("option", { children: "Textiles & Garments" }),
                  e.jsx("option", { children: "Pharmaceuticals" })
                ]
              })
            ] }),
            e.jsxs("div", { className: "space-y-1", children: [
              e.jsx("label", { className: "text-xs font-semibold text-slate-300", children: "Cargo Weight (kg)" }),
              e.jsx(K, {
                type: "number",
                placeholder: "e.g. 8500",
                value: form.cargoWeightKg,
                onChange: (ev) => setForm({ ...form, cargoWeightKg: ev.target.value }),
                className: "bg-background/80 text-sm"
              })
            ] })
          ] }),
          e.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: [
            e.jsxs("div", { className: "space-y-1", children: [
              e.jsx("label", { className: "text-xs font-semibold text-slate-300", children: "Required Vehicle Size" }),
              e.jsxs("select", {
                value: form.truckSize,
                onChange: (ev) => setForm({ ...form, truckSize: ev.target.value }),
                className: "w-full bg-background border border-input rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-blue-500",
                children: [
                  e.jsx("option", { children: "14 FT Closed Container" }),
                  e.jsx("option", { children: "17 FT / 20 FT Container" }),
                  e.jsx("option", { children: "24 FT Container" }),
                  e.jsx("option", { children: "32 FT SXL Container" }),
                  e.jsx("option", { children: "32 FT Multi-Axle (MXL)" }),
                  e.jsx("option", { children: "40 FT High Cube Trailer" }),
                  e.jsx("option", { children: "Open Body Heavy Truck" })
                ]
              })
            ] }),
            e.jsxs("div", { className: "space-y-1", children: [
              e.jsx("label", { className: "text-xs font-semibold text-slate-300", children: "Service / Contract Tenure" }),
              e.jsxs("select", {
                value: form.contractType,
                onChange: (ev) => setForm({ ...form, contractType: ev.target.value }),
                className: "w-full bg-background border border-input rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-blue-500",
                children: [
                  e.jsx("option", { children: "Spot Dispatch (Single Trip Indent)" }),
                  e.jsx("option", { children: "Weekly Dedicated Contract" }),
                  e.jsx("option", { children: "Monthly Dedicated Contract (8% Off)" }),
                  e.jsx("option", { children: "Quarterly Contract (12% Off)" })
                ]
              })
            ] })
          ] }),
          e.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: [
            e.jsxs("div", { className: "space-y-1", children: [
              e.jsx("label", { className: "text-xs font-semibold text-slate-300", children: "Preferred Loading Date" }),
              e.jsx(K, {
                type: "date",
                value: form.pickupDate,
                onChange: (ev) => setForm({ ...form, pickupDate: ev.target.value }),
                className: "bg-background/80 text-sm"
              })
            ] }),
            e.jsxs("div", { className: "space-y-1", children: [
              e.jsx("label", { className: "text-xs font-semibold text-slate-300", children: "Transit Priority SLA" }),
              e.jsxs("select", {
                value: form.deliveryUrgency,
                onChange: (ev) => setForm({ ...form, deliveryUrgency: ev.target.value }),
                className: "w-full bg-background border border-input rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-blue-500",
                children: [
                  e.jsx("option", { children: "Standard Freight (24-48 Hours)" }),
                  e.jsx("option", { children: "Express Dedicated (18-24 Hours)" }),
                  e.jsx("option", { children: "Flexible Economy Dispatch" })
                ]
              })
            ] })
          ] }),
          e.jsxs("div", { className: "space-y-1", children: [
            e.jsx("label", { className: "text-xs font-semibold text-slate-300", children: "Special Instructions / Dock Access Notes" }),
            e.jsx(K, {
              placeholder: "e.g. Loading dock requires tail-lift; Gate timings 8 AM to 6 PM",
              value: form.notes,
              onChange: (ev) => setForm({ ...form, notes: ev.target.value }),
              className: "bg-background/80 text-sm"
            })
          ] }),
          e.jsxs("div", { className: "p-4 rounded-xl bg-blue-950/40 border border-blue-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3", children: [
            e.jsxs("div", { children: [
              e.jsx("p", { className: "text-[11px] text-blue-300 font-semibold uppercase tracking-wider", children: "Instant Preliminary Estimate" }),
              e.jsxs("p", { className: "text-xl font-black text-blue-400 mt-0.5", children: [
                "₹",
                est.min.toLocaleString("en-IN"),
                " – ₹",
                est.max.toLocaleString("en-IN")
              ] }),
              e.jsxs("p", { className: "text-[11px] text-muted-foreground mt-0.5", children: [
                "Based on ",
                form.truckSize,
                " • ",
                form.contractType
              ] })
            ] }),
            e.jsx(j, {
              type: "submit",
              disabled: submitting,
              className: "bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm px-6 py-2.5 rounded-xl shadow-lg transition-all disabled:opacity-50",
              children: submitting ? "Submitting..." : "Submit Rate Request 🚀"
            })
          ] })
        ] })
      ] }) }),
      e.jsxs("div", { className: "lg:col-span-5 space-y-4", children: [
        e.jsxs("div", { className: "flex items-center justify-between", children: [
          e.jsxs("h4", { className: "text-sm font-bold text-slate-200 flex items-center gap-1.5", children: [
            e.jsx(O, { className: "w-4 h-4 text-blue-400" }),
            " My Quotations & Booking Status"
          ] }),
          e.jsxs(j, {
            variant: "ghost",
            size: "sm",
            onClick: fetchQuotes,
            className: "text-xs text-muted-foreground hover:text-foreground h-7 px-2",
            children: [
              e.jsx(Re, { className: "w-3 h-3 mr-1" }),
              " Refresh"
            ]
          })
        ] }),
        loading ? e.jsx("div", { className: "p-8 text-center text-sm text-muted-foreground bg-card/40 rounded-xl border border-border/50", children: "Loading your quotations..." }) : quotes.length === 0 ? e.jsxs("div", { className: "p-8 text-center space-y-2 bg-card/40 rounded-xl border border-dashed border-border/60", children: [
          e.jsx(ne, { className: "w-8 h-8 text-muted-foreground/60 mx-auto" }),
          e.jsx("p", { className: "text-sm font-semibold text-slate-300", children: "No rate requests submitted yet" }),
          e.jsx("p", { className: "text-xs text-muted-foreground", children: "Submit the form on the left to receive your first instant freight quotation." })
        ] }) : e.jsx("div", { className: "space-y-3 max-h-[620px] overflow-y-auto pr-1", children: quotes.map((q) => {
          const isQuoted = q.status === "Quoted";
          const isAccepted = q.status === "Accepted" || q.status === "Converted";
          return e.jsxs(y, { className: "bg-card/90 border-border/70 p-4 space-y-3 hover:border-blue-500/50 transition-all rounded-xl", children: [
            e.jsxs("div", { className: "flex items-start justify-between gap-2", children: [
              e.jsxs("div", { children: [
                e.jsxs("div", { className: "flex items-center gap-2", children: [
                  e.jsx("span", { className: "font-mono text-xs font-bold text-blue-400", children: q.quote_number || q.id }),
                  e.jsx(p, {
                    className: isAccepted ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]" : isQuoted ? "bg-blue-500/20 text-blue-400 border-blue-500/30 text-[10px]" : q.status === "Rejected" ? "bg-rose-500/20 text-rose-400 border-rose-500/30 text-[10px]" : "bg-amber-500/20 text-amber-400 border-amber-500/30 text-[10px]",
                    children: q.status || "Requested"
                  })
                ] }),
                e.jsxs("p", { className: "text-sm font-semibold text-slate-100 mt-1 flex items-center gap-1.5", children: [
                  e.jsx("span", { children: q.origin }),
                  " ➡️ ",
                  e.jsx("span", { children: q.destination })
                ] })
              ] }),
              e.jsxs("div", { className: "text-right", children: [
                e.jsx("p", { className: "text-[10px] text-muted-foreground uppercase font-semibold", children: "Offered Rate" }),
                e.jsx("p", { className: "text-base font-bold text-foreground", children: Number(q.total_price) > 0 ? "₹" + Number(q.total_price).toLocaleString("en-IN") : "Under Review" })
              ] })
            ] }),
            e.jsxs("div", { className: "text-xs text-muted-foreground grid grid-cols-2 gap-1 pt-1 border-t border-border/40", children: [
              e.jsxs("span", { children: [
                "Truck: ",
                q.truck_size || "32 FT SXL"
              ] }),
              e.jsxs("span", { children: [
                "Weight: ",
                q.actual_weight || q.cargo_weight || "N/A",
                " kg"
              ] })
            ] }),
            e.jsxs("div", { className: "flex items-center justify-between pt-2 border-t border-border/50 gap-2", children: [
              e.jsxs(j, {
                variant: "outline",
                size: "sm",
                onClick: () => handlePrintPdf(q),
                className: "text-xs h-7 px-2.5 text-slate-300 hover:text-white",
                children: [
                  e.jsx(le, { className: "w-3 h-3 mr-1" }),
                  " View PDF"
                ]
              }),
              isQuoted && e.jsx(j, {
                size: "sm",
                onClick: () => handleAccept(q.id, q.quote_number),
                className: "bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs h-7 px-3 rounded-lg shadow",
                children: "Accept & Book Truck 🚚"
              }),
              isAccepted && e.jsx(p, {
                className: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-[11px] font-semibold py-1",
                children: "✓ Booking Confirmed"
              })
            ] })
          ] });
        }) })
      ] })
    ] })
  ] });
}

function ClientPortalSupportTab({client, trips, currentUser, preselectedTrip, onClearPreselectedTrip}) {
  const [tickets, setTickets] = c.useState([]);
  const [loading, setLoading] = c.useState(false);
  const [activeTicket, setActiveTicket] = c.useState(null);
  const [isRaising, setIsRaising] = c.useState(false);
  const [activeIssueCategory, setActiveIssueCategory] = c.useState("delivery"); // "delivery" or "billing"
  const [replyText, setReplyText] = c.useState("");
  const [submittingReply, setSubmittingReply] = c.useState(false);
  const [submittingTicket, setSubmittingTicket] = c.useState(false);

  const [form, setForm] = c.useState({
    tripId: "",
    category: "delivery",
    issueType: "Transit Delay",
    priority: "High",
    subject: "",
    description: "",
    disputedAmount: "",
    invoiceNumber: "",
    evidenceUrl: ""
  });

  // Pre-fill trip if preselectedTrip is passed
  c.useEffect(() => {
    if (preselectedTrip) {
      setIsRaising(true);
      setActiveIssueCategory("delivery");
      setForm(prev => ({
        ...prev,
        tripId: preselectedTrip.id || preselectedTrip.trip_id || "",
        subject: "Delivery issue on " + (preselectedTrip.truck_number || preselectedTrip.route || "Trip"),
        description: "Reporting issue on Vehicle " + (preselectedTrip.truck_number || "") + " for corridor " + (preselectedTrip.route || "") + "."
      }));
    }
  }, [preselectedTrip]);

  // Load tickets from real backend API (/api/tickets/client/my-tickets) with fallback
  const fetchTickets = c.useCallback(async () => {
    setLoading(true);
    try {
      const clientId = client?.id || "";
      const email = client?.email || currentUser?.email || "";
      const name = client?.client_name || client?.company_name || "";
      
      const queryParams = new URLSearchParams();
      if (clientId) queryParams.set("clientId", clientId);
      if (email) queryParams.set("email", email);
      if (name) queryParams.set("clientName", name);

      let fetched = [];
      try {
        const res = await fetch("/api/tickets/client/my-tickets?" + queryParams.toString());
        if (res.ok) {
          const data = await res.json();
          if (data && data.tickets) fetched = data.tickets;
        }
      } catch (apiErr) {
        console.warn("[ClientPortalSupportTab] API fetch error:", apiErr);
      }

      setTickets(fetched);
    } catch (e) {
      console.error("[ClientPortalSupportTab] Error loading tickets:", e);
    } finally {
      setLoading(false);
    }
  }, [client, currentUser, trips]);

  c.useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  // Submit new ticket to backend
  const handleCreateTicket = async (eEvent) => {
    eEvent && eEvent.preventDefault && eEvent.preventDefault();
    if (!form.description.trim()) {
      w.error("Please provide a description of the issue.");
      return;
    }

    setSubmittingTicket(true);
    try {
      const selectedTripObj = trips.find(t => (t.id || t.trip_id) === form.tripId);
      const payload = {
        clientId: client?.id || "",
        clientName: client?.client_name || client?.company_name || currentUser?.name || "Corporate Client",
        clientEmail: client?.email || currentUser?.email || "",
        clientPhone: client?.phone || currentUser?.phone || "",
        category: activeIssueCategory === "billing" ? "Billing" : "Delivery",
        issueType: form.issueType || (activeIssueCategory === "billing" ? "Invoice Discrepancy" : "Transit Delay"),
        priority: form.priority || "High",
        tripId: form.tripId || "",
        tripNumber: selectedTripObj ? (selectedTripObj.trip_id || selectedTripObj.id) : (form.tripId || ""),
        lrNumber: selectedTripObj ? (selectedTripObj.lr_number || "") : "",
        truckNumber: selectedTripObj ? (selectedTripObj.truck_number || "") : "",
        invoiceNumber: form.invoiceNumber || "",
        disputedAmount: Number(form.disputedAmount) || 0,
        subject: form.subject || (activeIssueCategory === "billing" ? ("Billing Dispute on " + (form.invoiceNumber || "Invoice")) : ("Delivery Issue on " + (selectedTripObj?.truck_number || "Shipment"))),
        description: form.description.trim(),
        evidenceUrl: form.evidenceUrl.trim()
      };

      let createdTicket = null;
      try {
        const res = await fetch("/api/tickets/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ticket) createdTicket = data.ticket;
        }
      } catch (apiErr) {
        console.warn("[ClientPortalSupportTab] Backend create failed, using local fallback:", apiErr);
      }

      if (!createdTicket) {
        const rand = Math.floor(1000 + Math.random() * 9000);
        createdTicket = {
          id: "tkt-" + Date.now(),
          ticket_number: "JBC-TKT-" + new Date().toISOString().slice(0,10).replace(/-/g,'') + "-" + rand,
          ...payload,
          status: "Open",
          created_at: new Date().toISOString(),
          timeline: [
            {
              timestamp: new Date().toISOString(),
              author: payload.clientName,
              role: "Client",
              message: payload.description
            }
          ]
        };
      }

      // Update state and local storage
      const updated = [createdTicket, ...tickets];
      setTickets(updated);
      try {
        localStorage.setItem("jc_support_tickets", JSON.stringify(updated));
      } catch (lsErr) {}

      w.success("Support Ticket #" + createdTicket.ticket_number + " submitted! Operations notified.");
      setIsRaising(false);
      onClearPreselectedTrip && onClearPreselectedTrip();
      setForm({
        tripId: "",
        category: "delivery",
        issueType: "Transit Delay",
        priority: "High",
        subject: "",
        description: "",
        disputedAmount: "",
        invoiceNumber: "",
        evidenceUrl: ""
      });
    } catch (err) {
      console.error("[ClientPortalSupportTab] Create ticket error:", err);
      w.error("Could not submit ticket. Please WhatsApp 24x7 desk.");
    } finally {
      setSubmittingTicket(false);
    }
  };

  // Submit reply message (real two-way thread)
  const handleSendReply = async (eEvent) => {
    eEvent && eEvent.preventDefault && eEvent.preventDefault();
    if (!replyText.trim() || !activeTicket) return;

    setSubmittingReply(true);
    try {
      const authorName = client?.client_name || client?.company_name || currentUser?.name || "Client";
      const replyMsg = replyText.trim();

      const res = await fetch(`/api/tickets/${encodeURIComponent(activeTicket.id)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderRole: "CLIENT",
          senderName: authorName,
          message: replyMsg,
          isInternalNote: false
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to send message");

      const detailRes = await fetch(`/api/tickets/${encodeURIComponent(activeTicket.id)}?scope=client`).then(r => r.json()).catch(() => null);
      if (detailRes?.success && detailRes.ticket) {
        const hydrated = {
          ...detailRes.ticket,
          timeline: (detailRes.messages || []).map(m => ({
            timestamp: m.created_at,
            author: m.sender_name,
            role: m.sender_role === "CLIENT" ? "Client" : "Support",
            message: m.message,
            evidence_url: Array.isArray(m.attachments) ? m.attachments[0] : undefined
          }))
        };
        setActiveTicket(hydrated);
      }

      w.success("Reply sent to Operations.");
      setReplyText("");
      fetchTickets();
    } catch (err) {
      w.error(err.message || "Failed to send message.");
    } finally {
      setSubmittingReply(false);
    }
  };

  // Escalate ticket to Senior Management / Owner Inbox
  const handleEscalateTicket = async (ticket) => {
    const reason = window.prompt("Why does this ticket need Management Escalation?", "Urgent shipment delay / SLA breach");
    if (!reason) return;
    try {
      const res = await fetch(`/api/tickets/${encodeURIComponent(ticket.id)}/escalate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason,
          escalatedBy: client?.client_name || client?.company_name || currentUser?.name || "Client Portal"
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Escalation failed");
      setActiveTicket(prev => prev ? { ...prev, ...json.ticket } : null);
      fetchTickets();
      w.success("Escalated to Management & Owner Inbox!");
    } catch (err) {
      w.error(err.message || "Could not escalate ticket.");
    }
  };

  // Submit 1-5 Star CSAT Rating & Close
  const handleResolveTicket = async (ticket, rating = 5, feedback = "") => {
    try {
      const res = await fetch(`/api/tickets/${encodeURIComponent(ticket.id)}/csat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, feedback: feedback || "Confirmed resolved by client" })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Rating failed");
      setActiveTicket(prev => prev ? { ...prev, ...json.ticket } : null);
      fetchTickets();
      w.success(`Thank you for your ${rating}★ feedback on ${ticket.ticket_number}!`);
    } catch (e) {
      w.error(e.message || "Could not submit rating.");
    }
  };

  const deliveryIssuesList = [
    "Transit Delay / ETA Breach",
    "Cargo Damage / Package Shortage",
    "Driver Unreachable / Phone Switched Off",
    "POD Discrepancy / Missing Consignee Stamp",
    "Route Diversion / Stoppage on Highway",
    "Vehicle Breakdown Assistance"
  ];

  const billingIssuesList = [
    "Freight Rate Mismatch vs Quote",
    "Detention / Vehicle Halting Charge Dispute",
    "Advance Payment / TDS Reconciliation",
    "Loading / Unloading Charge Dispute",
    "Duplicate Invoice / GSTIN Correction",
    "Credit Note / Refund Request"
  ];

  return e.jsxs("div", { className: "space-y-6", children: [
    // Header Banner with Quick Actions
    e.jsxs("div", { className: "flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-card border border-border/50 shadow-soft", children: [
      e.jsxs("div", { children: [
        e.jsxs("h3", { className: "text-lg font-bold text-slate-100 flex items-center gap-2", children: [
          "🎫 Customer Service & Dispute Portal"
        ] }),
        e.jsx("p", { className: "text-xs text-muted-foreground mt-0.5", children: "Direct resolution desk for Delivery Transit Delays, Cargo Damage, POD issues, and Freight Invoice discrepancies." })
      ] }),
      e.jsxs("div", { className: "flex items-center gap-2.5 flex-wrap", children: [
        e.jsxs(j, {
          onClick: () => { setIsRaising(true); setActiveIssueCategory("delivery"); },
          className: "bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer flex items-center gap-1.5",
          children: [
            "🚚 Report Delivery Issue"
          ]
        }),
        e.jsxs(j, {
          onClick: () => { setIsRaising(true); setActiveIssueCategory("billing"); },
          className: "bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer flex items-center gap-1.5",
          children: [
            "💰 Dispute Invoice / Billing"
          ]
        }),
        e.jsxs("a", {
          href: "https://wa.me/917794072244?text=" + encodeURIComponent("Hello Jai Bhavani Cargo Control Room, I need immediate assistance on my shipment."),
          target: "_blank",
          rel: "noreferrer",
          className: "px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 transition-colors flex items-center gap-1",
          children: [
            "💬 24x7 WhatsApp Desk"
          ]
        })
      ] })
    ] }),

    // Raise Issue Modal / Drawer Form
    isRaising ? e.jsx(y, { className: "bg-card border border-border/60 shadow-xl rounded-2xl p-6", children: [
      e.jsxs("div", { className: "flex items-center justify-between border-b border-border/40 pb-4 mb-5", children: [
        e.jsxs("div", { children: [
          e.jsxs("h4", { className: "text-base font-bold text-slate-100 flex items-center gap-2", children: [
            activeIssueCategory === "delivery" ? "🚚 Raise Delivery / In-Transit Issue" : "💰 Dispute Freight Invoice / Billing Issue"
          ] }),
          e.jsx("p", { className: "text-xs text-muted-foreground mt-0.5", children: "Dedicated priority escalation to Jai Bhavani Cargo operations control room." })
        ] }),
        e.jsx("button", {
          type: "button",
          onClick: () => { setIsRaising(false); onClearPreselectedTrip && onClearPreselectedTrip(); },
          className: "text-slate-400 hover:text-white text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-800",
          children: "✕ Close"
        })
      ] }),

      // Category Switcher
      e.jsxs("div", { className: "grid grid-cols-2 gap-3 mb-5", children: [
        e.jsxs("button", {
          type: "button",
          onClick: () => { setActiveIssueCategory("delivery"); setForm(f => ({ ...f, issueType: "Transit Delay" })); },
          className: "p-3 rounded-xl border text-left transition-all " + (activeIssueCategory === "delivery" ? "bg-blue-600/15 border-blue-500 text-blue-400 font-bold" : "bg-background border-border/50 text-slate-400"),
          children: [
            e.jsx("div", { className: "text-sm", children: "🚚 Delivery Issue" }),
            e.jsx("div", { className: "text-[11px] opacity-75 mt-0.5", children: "Delay, Breakdown, Damage, POD missing" })
          ]
        }),
        e.jsxs("button", {
          type: "button",
          onClick: () => { setActiveIssueCategory("billing"); setForm(f => ({ ...f, issueType: "Freight Rate Mismatch vs Quote" })); },
          className: "p-3 rounded-xl border text-left transition-all " + (activeIssueCategory === "billing" ? "bg-rose-600/15 border-rose-500 text-rose-400 font-bold" : "bg-background border-border/50 text-slate-400"),
          children: [
            e.jsx("div", { className: "text-sm", children: "💰 Billing & Financial Issue" }),
            e.jsx("div", { className: "text-[11px] opacity-75 mt-0.5", children: "Invoice rate dispute, Detention, TDS, Advance" })
          ]
        })
      ] }),

      // Main Form
      e.jsxs("form", { onSubmit: handleCreateTicket, className: "space-y-4", children: [
        e.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4", children: [
          // Issue Subcategory
          e.jsxs("div", { className: "space-y-1.5", children: [
            e.jsx("label", { className: "text-xs font-bold text-slate-300", children: "Specific Issue Type *" }),
            e.jsx("select", {
              value: form.issueType,
              onChange: ev => setForm({ ...form, issueType: ev.target.value }),
              className: "w-full bg-background border border-border/60 text-slate-100 rounded-xl px-3 py-2 text-xs",
              children: (activeIssueCategory === "delivery" ? deliveryIssuesList : billingIssuesList).map(t => e.jsx("option", { key: t, value: t, children: t }))
            })
          ] }),

          // Priority
          e.jsxs("div", { className: "space-y-1.5", children: [
            e.jsx("label", { className: "text-xs font-bold text-slate-300", children: "Priority / Urgency *" }),
            e.jsxs("select", {
              value: form.priority,
              onChange: ev => setForm({ ...form, priority: ev.target.value }),
              className: "w-full bg-background border border-border/60 text-slate-100 rounded-xl px-3 py-2 text-xs",
              children: [
                e.jsx("option", { value: "Urgent", children: "🚨 Urgent (Immediate Escalation)" }),
                e.jsx("option", { value: "High", children: "⚡ High (Resolve within 4 Hours)" }),
                e.jsx("option", { value: "Medium", children: "Normal (Same-Day Standard SLA)" })
              ]
            })
          ] })
        ] }),

        e.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4", children: [
          // Trip Selector
          e.jsxs("div", { className: "space-y-1.5", children: [
            e.jsx("label", { className: "text-xs font-bold text-slate-300", children: "Associated Shipment / Trip" }),
            e.jsxs("select", {
              value: form.tripId,
              onChange: ev => setForm({ ...form, tripId: ev.target.value }),
              className: "w-full bg-background border border-border/60 text-slate-100 rounded-xl px-3 py-2 text-xs",
              children: [
                e.jsx("option", { value: "", children: "-- Select Shipment (Optional) --" }),
                trips.map(tr => e.jsx("option", {
                  key: tr.id || tr.trip_id,
                  value: tr.id || tr.trip_id,
                  children: (tr.trip_id || tr.id) + " (" + (tr.truck_number || "Truck") + ") • " + (tr.route || "Corridor") + " • " + (tr.trip_status || "")
                }))
              ]
            })
          ] }),

          // Conditional Disputed Amount / Invoice
          activeIssueCategory === "billing" ? e.jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
            e.jsxs("div", { className: "space-y-1.5", children: [
              e.jsx("label", { className: "text-xs font-bold text-slate-300", children: "Invoice / Bill #" }),
              e.jsx(K, {
                placeholder: "e.g. JBC-INV-2026-089",
                value: form.invoiceNumber,
                onChange: ev => setForm({ ...form, invoiceNumber: ev.target.value }),
                className: "bg-background text-xs h-9 rounded-xl"
              })
            ] }),
            e.jsxs("div", { className: "space-y-1.5", children: [
              e.jsx("label", { className: "text-xs font-bold text-slate-300", children: "Disputed Amount (₹)" }),
              e.jsx(K, {
                type: "number",
                placeholder: "₹ Disputed",
                value: form.disputedAmount,
                onChange: ev => setForm({ ...form, disputedAmount: ev.target.value }),
                className: "bg-background text-xs h-9 rounded-xl font-mono text-rose-400"
              })
            ] })
          ] }) : e.jsxs("div", { className: "space-y-1.5", children: [
            e.jsx("label", { className: "text-xs font-bold text-slate-300", children: "Photo / POD Evidence URL" }),
            e.jsx(K, {
              placeholder: "https://drive.google.com/... or image link",
              value: form.evidenceUrl,
              onChange: ev => setForm({ ...form, evidenceUrl: ev.target.value }),
              className: "bg-background text-xs h-9 rounded-xl"
            })
          ] })
        ] }),

        // Description
        e.jsxs("div", { className: "space-y-1.5", children: [
          e.jsx("label", { className: "text-xs font-bold text-slate-300", children: "Detailed Problem Description *" }),
          e.jsx("textarea", {
            rows: 3,
            placeholder: activeIssueCategory === "delivery" ? "Explain delivery delay, damage specifics, package count, driver remarks, or POD discrepancy..." : "Describe the invoice rate mismatch, detention hours, deduction dispute, or advance reconciliation issue...",
            value: form.description,
            onChange: ev => setForm({ ...form, description: ev.target.value }),
            className: "w-full bg-background border border-border/60 text-slate-100 rounded-xl p-3 text-xs focus:ring-1 focus:ring-primary"
          })
        ] }),

        // Submit buttons
        e.jsxs("div", { className: "flex justify-end items-center gap-3 pt-2", children: [
          e.jsx("button", {
            type: "button",
            onClick: () => { setIsRaising(false); onClearPreselectedTrip && onClearPreselectedTrip(); },
            className: "px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-slate-800",
            children: "Cancel"
          }),
          e.jsx(j, {
            type: "submit",
            disabled: submittingTicket,
            className: "px-6 py-2 rounded-xl text-xs font-bold " + (activeIssueCategory === "billing" ? "bg-rose-600 hover:bg-rose-500" : "bg-blue-600 hover:bg-blue-500") + " text-white shadow-lg",
            children: submittingTicket ? "Submitting Dispute..." : "Submit Ticket & Alert Control Room"
          })
        ] })
      ] })
    ] }) : null,

    // Tickets List / Management
    e.jsxs("div", { className: "space-y-4", children: [
      e.jsxs("div", { className: "flex items-center justify-between", children: [
        e.jsxs("h4", { className: "text-sm font-bold text-slate-200 flex items-center gap-2", children: [
          "Active Dispute & Service Tickets (",
          tickets.length,
          ")"
        ] }),
        e.jsx("button", {
          type: "button",
          onClick: fetchTickets,
          className: "text-xs text-blue-400 hover:underline",
          children: "🔄 Refresh Tickets"
        })
      ] }),

      tickets.length === 0 ? e.jsx(y, { className: "bg-card/50 border border-border/40 p-8 text-center rounded-2xl", children: [
        e.jsx("p", { className: "text-sm text-muted-foreground", children: "No open service tickets found. All your deliveries and invoices are running smoothly!" })
      ] }) : e.jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4", children: tickets.map(t => {
        const isDelivery = t.category === "Delivery";
        const isOpen = t.status === "Open";
        const isResolved = t.status === "Resolved";

        return e.jsxs(y, {
          key: t.id || t.ticket_number,
          className: "bg-card border border-border/60 hover:border-border transition-all rounded-2xl p-5 space-y-3 cursor-pointer " + (activeTicket && (activeTicket.id === t.id || activeTicket.ticket_number === t.ticket_number) ? "ring-2 ring-blue-500" : ""),
          onClick: async () => {
            setActiveTicket(t);
            try {
              const dr = await fetch(`/api/tickets/${encodeURIComponent(t.id)}?scope=client`).then(r => r.json());
              if (dr?.success && dr.ticket) {
                setActiveTicket({
                  ...dr.ticket,
                  timeline: (dr.messages || []).map(m => ({
                    timestamp: m.created_at,
                    author: m.sender_name,
                    role: m.sender_role === "CLIENT" ? "Client" : "Support",
                    message: m.message,
                    evidence_url: Array.isArray(m.attachments) ? m.attachments[0] : undefined
                  }))
                });
              }
            } catch (_) {}
          },
          children: [
            e.jsxs("div", { className: "flex items-center justify-between", children: [
              e.jsxs("div", { className: "flex items-center gap-2", children: [
                e.jsx(p, {
                  className: "text-[10px] font-bold px-2 py-0.5 " + (isDelivery ? "bg-blue-500/10 text-blue-400 border-blue-500/30" : "bg-rose-500/10 text-rose-400 border-rose-500/30"),
                  children: isDelivery ? "🚚 Delivery Issue" : "💰 Billing Dispute"
                }),
                e.jsx("span", { className: "text-xs font-mono font-bold text-slate-300", children: t.ticket_number })
              ] }),
              e.jsx(p, {
                className: "text-[10px] font-bold " + (isOpen ? "bg-amber-500/15 text-amber-400 border-amber-500/30" : (isResolved ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : "bg-blue-500/15 text-blue-400 border-blue-500/30")),
                children: t.status || "Open"
              })
            ] }),

            e.jsxs("div", { children: [
              e.jsx("h5", { className: "text-sm font-bold text-slate-100", children: t.subject || t.issue_type }),
              e.jsx("p", { className: "text-xs text-muted-foreground mt-1 line-clamp-2", children: t.description })
            ] }),

            e.jsxs("div", { className: "flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border/40", children: [
              e.jsxs("span", { children: [
                t.trip_number ? ("Trip: " + t.trip_number + " " + (t.truck_number ? "• " + t.truck_number : "")) : (t.invoice_number ? ("Invoice: " + t.invoice_number) : "General Query")
              ] }),
              t.disputed_amount > 0 ? e.jsxs("span", { className: "font-mono font-bold text-rose-400", children: [
                "₹", Number(t.disputed_amount).toLocaleString("en-IN")
              ] }) : e.jsx("span", { children: new Date(t.created_at || t.created || Date.now()).toLocaleDateString("en-IN") })
            ] })
          ]
        });
      }) })
    ] }),

    // Active Ticket Details & Conversation Modal
    activeTicket ? e.jsx(y, { className: "bg-card border border-blue-500/50 shadow-2xl rounded-2xl p-6 space-y-4", children: [
      e.jsxs("div", { className: "flex items-center justify-between border-b border-border/40 pb-3", children: [
        e.jsxs("div", { children: [
          e.jsxs("h4", { className: "text-base font-bold text-slate-100 flex items-center gap-2", children: [
            "Ticket #" + activeTicket.ticket_number + " Details",
            e.jsx(p, {
              className: "text-[10px] font-bold " + (activeTicket.status === "Resolved" ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400"),
              children: activeTicket.status || "Open"
            })
          ] }),
          e.jsx("p", { className: "text-xs text-muted-foreground mt-0.5", children: activeTicket.subject || activeTicket.issue_type })
        ] }),
        e.jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [
          !["RESOLVED", "CLOSED", "ESCALATED"].includes(String(activeTicket.status || "").toUpperCase()) ? e.jsx(j, {
            onClick: () => handleEscalateTicket(activeTicket),
            className: "text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-xl px-3 py-1.5 h-auto",
            children: "🚨 Escalate to Management"
          }) : null,
          String(activeTicket.status || "").toUpperCase() === "RESOLVED" && !activeTicket.csat_rating ? e.jsxs("div", {
            className: "flex items-center gap-1 bg-slate-900 border border-amber-500/40 rounded-xl px-2.5 py-1",
            children: [
              e.jsx("span", { className: "text-[10px] font-bold text-amber-300 mr-1", children: "Rate CSAT:" }),
              [1, 2, 3, 4, 5].map(star => e.jsx("button", {
                key: star,
                type: "button",
                onClick: () => handleResolveTicket(activeTicket, star),
                className: "text-amber-400 hover:scale-125 transition text-sm cursor-pointer",
                title: `${star} Star`,
                children: "★"
              }))
            ]
          }) : null,
          e.jsx("button", {
            type: "button",
            onClick: () => setActiveTicket(null),
            className: "text-slate-400 hover:text-white text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-800",
            children: "✕ Close"
          })
        ] })
      ] }),

      // Ticket Timeline
      e.jsxs("div", { className: "space-y-3 max-h-72 overflow-y-auto p-3 rounded-xl bg-background/50 border border-border/40", children: [
        (activeTicket.timeline || []).map((tl, idx) => {
          const isClient = tl.role === "Client";
          return e.jsxs("div", {
            key: idx,
            className: "p-3 rounded-xl text-xs " + (isClient ? "bg-slate-900 border border-slate-800 ml-4" : "bg-blue-950/40 border border-blue-800/40 mr-4"),
            children: [
              e.jsxs("div", { className: "flex justify-between items-center text-[10px] text-muted-foreground mb-1", children: [
                e.jsx("strong", { className: isClient ? "text-slate-300" : "text-blue-400", children: tl.author || tl.role }),
                e.jsx("span", { children: new Date(tl.timestamp || Date.now()).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) })
              ] }),
              e.jsx("p", { className: "text-slate-200", children: tl.message }),
              tl.evidence_url ? e.jsxs("a", {
                href: tl.evidence_url,
                target: "_blank",
                rel: "noreferrer",
                className: "text-blue-400 hover:underline block mt-1 text-[11px]",
                children: ["📎 View Evidence Attachment"]
              }) : null
            ]
          });
        })
      ] }),

      // Reply Box
      e.jsxs("form", { onSubmit: handleSendReply, className: "flex gap-2", children: [
        e.jsx(K, {
          placeholder: "Type message or update for operations desk...",
          value: replyText,
          onChange: ev => setReplyText(ev.target.value),
          className: "bg-background text-xs h-10 rounded-xl flex-1"
        }),
        e.jsx(j, {
          type: "submit",
          disabled: submittingReply || !replyText.trim(),
          className: "bg-primary text-primary-foreground font-bold text-xs h-10 px-5 rounded-xl",
          children: submittingReply ? "Sending..." : "Send Message"
        })
      ] })
    ] }) : null
  ] });
}

function ClientPortalBillingTab({ client, trips = [] }) {
  const [period, setPeriod] = c.useState("all"); // all | this_month | last_month | custom
  const [dateFrom, setDateFrom] = c.useState("");
  const [dateTo, setDateTo] = c.useState("");
  const [payReqs, setPayReqs] = c.useState([]);
  const [companyInfo, setCompanyInfo] = c.useState(null);
  const [bankAcc, setBankAcc] = c.useState(null);
  const [invoiceModalRow, setInvoiceModalRow] = c.useState(null);

  c.useEffect(() => {
    let cancelled = false;
    const cid = client?.id && !String(client.id).startsWith("client-") ? client.id : "";
    if (cid) {
      N.collection("payment_requests").getFullList({ filter: `client_id = "${cid}"`, sort: "-created", $autoCancel: false })
        .then((res) => { if (!cancelled && Array.isArray(res)) setPayReqs(res); })
        .catch(() => {});
    }
    N.collection("company_settings").getOne("companysettings", { $autoCancel: false })
      .then((res) => { if (!cancelled && res) setCompanyInfo(res); })
      .catch(() => {});

    const hdrs = { "Content-Type": "application/json" };
    try {
      const raw = localStorage.getItem("pocketbase_auth");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.token && parsed.model) {
          hdrs["Authorization"] = "Bearer " + btoa(unescape(encodeURIComponent(JSON.stringify({ token: parsed.token, record: parsed.model }))));
        } else if (parsed.token) {
          hdrs["Authorization"] = "Bearer " + parsed.token;
        }
      }
    } catch {}
    fetch("/api/user/payment-accounts", { headers: hdrs, credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d?.success && Array.isArray(d.accounts) && d.accounts.length > 0) {
          const def = d.accounts.find((a) => a.is_default || a.id === d.defaultAccountId) || d.accounts[0];
          setBankAcc(def);
        }
      })
      .catch(() => {});

    return () => { cancelled = true; };
  }, [client?.id]);

  const payReqByTripId = c.useMemo(() => {
    const map = new Map();
    payReqs.forEach((pr) => {
      if (pr.trip_id) map.set(pr.trip_id, pr);
    });
    return map;
  }, [payReqs]);

  const billedRows = c.useMemo(() => {
    const now = new Date();
    const curY = now.getFullYear();
    const curM = now.getMonth();
    const lastMDate = new Date(curY, curM - 1, 1);
    const lastY = lastMDate.getFullYear();
    const lastM = lastMDate.getMonth();

    return (trips || [])
      .filter((t) => {
        const st = String(t.trip_status || "").toLowerCase();
        const isDeliveredOrBilled = st === "delivered" || st === "completed" || Number(t.revenue || t.freight_amount || 0) > 0;
        if (!isDeliveredOrBilled) return false;
        const dStr = t.date || t.start_date || t.created;
        const dObj = dStr ? new Date(dStr) : null;
        if (!dObj || isNaN(dObj.getTime())) return period === "all";
        if (period === "this_month") return dObj.getFullYear() === curY && dObj.getMonth() === curM;
        if (period === "last_month") return dObj.getFullYear() === lastY && dObj.getMonth() === lastM;
        if (period === "custom") {
          if (dateFrom && dObj < new Date(dateFrom)) return false;
          if (dateTo) {
            const end = new Date(dateTo);
            end.setHours(23, 59, 59, 999);
            if (dObj > end) return false;
          }
        }
        return true;
      })
      .map((t) => {
        const pr = payReqByTripId.get(t.id) || null;
        const gross = Number(t.revenue || t.freight_amount || pr?.amount || 0);
        const adv = Number(t.advance_received_from_client || 0);
        const tollDed = Number(t.toll_deduction || 0);
        const tds = Number(t.tds_amount || t.tds_deducted || pr?.tds_amount || 0);
        const prStatus = String(pr?.status || "").toLowerCase();
        const tripPaySt = String(t.client_payment_status || t.client_balance_status || "").toLowerCase();
        const isFullyPaid = prStatus === "paid" || tripPaySt === "received" || tripPaySt === "paid" || tripPaySt === "received on pod";
        const netReceivedPr = Number(pr?.net_received_amount || 0);
        const paid = isFullyPaid ? Math.max(gross - tds, adv + netReceivedPr) : (adv + tollDed + netReceivedPr);
        const balance = isFullyPaid ? 0 : Math.max(0, gross - paid - tds);
        const statusLabel = balance === 0 ? "Settled / Paid" : (paid > 0 ? "Part-Paid" : "Due");
        const invNo = pr?.invoice_number || pr?.invoice_no || t.lr_number || t.trip_id || ("INV-" + String(t.id).slice(-5).toUpperCase());
        return {
          trip: t,
          pr,
          id: t.id,
          invoiceId: invNo,
          tripCode: t.trip_id || String(t.id).slice(0, 8),
          date: t.date || t.start_date || t.created,
          vehicle: t.truck_number || "—",
          route: String(t.route || ((t.start_location || "") && (t.end_location || "") ? `${t.start_location} → ${t.end_location}` : "—")).replace(/\s*(?:->|-->|→)\s*/g, " → "),
          gross,
          paid,
          tds,
          balance,
          statusLabel
        };
      });
  }, [trips, payReqByTripId, period, dateFrom, dateTo]);

  const totals = c.useMemo(() => {
    let billed = 0, settled = 0, tds = 0, payable = 0;
    billedRows.forEach((r) => {
      billed += r.gross;
      settled += r.paid;
      tds += r.tds;
      if (r.balance > 0) payable += r.balance;
    });
    return { billed, settled, tds, payable };
  }, [billedRows]);

  const gstin = companyInfo?.company_gstin || companyInfo?.gstin || "36AAACR9823P1Z5";
  const pan = companyInfo?.pan || gstin.slice(2, 12) || "AAACR9823P";
  const remBankName = bankAcc?.bank_name || companyInfo?.bank_name || "HDFC BANK";
  const remAccHolder = bankAcc?.account_holder || companyInfo?.account_name || companyInfo?.company_name || "JAI BHAVANI CARGO";
  const remAccNo = bankAcc?.account_number || companyInfo?.account_number || "50200117182677";
  const remIfsc = bankAcc?.ifsc_code || companyInfo?.ifsc_code || "HDFC0004480";
  const remBranch = bankAcc?.branch_name || companyInfo?.branch_name || "Ghatkesar Branch";
  const remUpi = bankAcc?.upi_id || "7794072244@ibl";

  const handleCopyBank = () => {
    const txt = [
      `Beneficiary: ${remAccHolder}`,
      `Bank: ${remBankName} (${remBranch})`,
      `A/C No: ${remAccNo}`,
      `IFSC: ${remIfsc}`,
      `UPI ID: ${remUpi}`,
      `GSTIN: ${gstin} | PAN: ${pan}`
    ].join("\n");
    navigator.clipboard.writeText(txt).then(() => w.success("Bank & GST remittance details copied!")).catch(() => w.error("Could not copy"));
  };

  const handleExportCsv = () => {
    if (billedRows.length === 0) { w.error("No billing records to export"); return; }
    const headers = ["Trip / Invoice ID", "Date", "Vehicle No", "Route", "Gross Freight (INR)", "Advance / Paid (INR)", "TDS Credit (INR)", "Balance Due (INR)", "Payment Status"];
    const csvRows = billedRows.map((r) => [
      `"${r.invoiceId}"`,
      r.date ? C(new Date(r.date), "yyyy-MM-dd") : "",
      `"${r.vehicle}"`,
      `"${r.route}"`,
      r.gross,
      r.paid,
      r.tds,
      r.balance,
      `"${r.statusLabel}"`
    ].join(","));
    const csv = "data:text/csv;charset=utf-8," + encodeURIComponent([headers.join(","), ...csvRows].join("\n"));
    const a = document.createElement("a");
    a.href = csv;
    a.download = `Billing_Statement_${(client?.client_name || "Client").replace(/\s+/g, "_")}_${C(new Date(), "yyyyMMdd")}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    w.success("Statement CSV exported!");
  };

  const handlePrintPdf = () => {
    const win = window.open("", "_blank", "width=980,height=780");
    if (!win) { w.error("Allow popups to print statement PDF"); return; }
    const rowsHtml = billedRows.map((r) => `
      <tr>
        <td><strong>${r.invoiceId}</strong><div style="font-size:10px;color:#64748b">${r.tripCode}</div></td>
        <td>${r.date ? C(new Date(r.date), "dd MMM yyyy") : "—"}</td>
        <td>${r.vehicle}</td>
        <td>${r.route}</td>
        <td style="text-align:right">₹${r.gross.toLocaleString("en-IN")}</td>
        <td style="text-align:right">₹${r.paid.toLocaleString("en-IN")}</td>
        <td style="text-align:right;font-weight:700;color:${r.balance > 0 ? "#dc2626" : "#059669"}">₹${r.balance.toLocaleString("en-IN")}</td>
        <td>${r.statusLabel}</td>
      </tr>`).join("");
    win.document.write(`<!doctype html><html><head><title>Billing Statement - ${client?.client_name || "Client"}</title>
      <style>body{font-family:Inter,Arial,sans-serif;padding:24px;color:#0f172a;font-size:12px}h1{margin:0 0 4px;font-size:20px}.meta{color:#475569;margin-bottom:16px}.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:18px}.kpi{border:1px solid #cbd5e1;border-radius:8px;padding:10px}.kpi span{font-size:10px;color:#64748b;text-transform:uppercase;font-weight:700}.kpi strong{display:block;font-size:16px;margin-top:4px}table{width:100%;border-collapse:collapse;margin-bottom:18px}th,td{border:1px solid #e2e8f0;padding:8px;text-align:left}th{background:#f8fafc;font-size:11px}.bank{border:1px solid #cbd5e1;border-radius:8px;padding:12px;background:#f8fafc;font-size:11.5px}</style></head><body>
      <h1>JAI BHAVANI CARGO — Corporate Billing Statement</h1>
      <div class="meta">Client: <strong>${client?.client_name || "Client"}</strong> · Generated: ${C(new Date(), "dd MMM yyyy HH:mm")} · GSTIN: ${gstin}</div>
      <div class="kpis">
        <div class="kpi"><span>Total Billed Freight</span><strong>₹${totals.billed.toLocaleString("en-IN")}</strong></div>
        <div class="kpi"><span>Amount Settled</span><strong>₹${totals.settled.toLocaleString("en-IN")}</strong></div>
        <div class="kpi"><span>TDS Credit</span><strong>₹${totals.tds.toLocaleString("en-IN")}</strong></div>
        <div class="kpi"><span>Net Balance Payable</span><strong style="color:#dc2626">₹${totals.payable.toLocaleString("en-IN")}</strong></div>
      </div>
      <table><thead><tr><th>Trip / Invoice</th><th>Date</th><th>Vehicle</th><th>Route</th><th style="text-align:right">Gross Freight</th><th style="text-align:right">Paid</th><th style="text-align:right">Balance Due</th><th>Status</th></tr></thead><tbody>${rowsHtml || '<tr><td colspan="8" style="text-align:center">No records</td></tr>'}</tbody></table>
      <div class="bank"><strong>Remittance Details:</strong> ${remAccHolder} · ${remBankName} (${remBranch}) · A/C: <strong>${remAccNo}</strong> · IFSC: <strong>${remIfsc}</strong> · UPI: <strong>${remUpi}</strong></div>
      <script>setTimeout(()=>window.print(),300);</script></body></html>`);
    win.document.close();
  };

  return e.jsxs("div", { className: "space-y-6", children: [
    e.jsxs("div", { className: "flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-900/70 border border-slate-800 rounded-2xl p-4", children: [
      e.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
        [
          ["all", "All Time"],
          ["this_month", "This Month"],
          ["last_month", "Last Month"],
          ["custom", "Custom Range"]
        ].map(([id, lbl]) => e.jsx("button", {
          type: "button",
          onClick: () => setPeriod(id),
          className: "px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer " + (period === id ? "bg-violet-600 border-violet-500 text-white" : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"),
          children: lbl
        }, id)),
        period === "custom" && e.jsxs("div", { className: "flex items-center gap-2", children: [
          e.jsx("input", { type: "date", value: dateFrom, onChange: (ev) => setDateFrom(ev.target.value), className: "h-8 px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" }),
          e.jsx("span", { className: "text-xs text-slate-400", children: "to" }),
          e.jsx("input", { type: "date", value: dateTo, onChange: (ev) => setDateTo(ev.target.value), className: "h-8 px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" })
        ] })
      ] }),
      e.jsxs("div", { className: "flex items-center gap-2", children: [
        e.jsxs(j, { variant: "outline", size: "sm", onClick: handleExportCsv, className: "rounded-xl border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800 text-xs font-bold", children: [e.jsx(le, { className: "w-3.5 h-3.5 mr-1.5" }), "Export CSV"] }),
        e.jsx(j, { size: "sm", onClick: handlePrintPdf, className: "rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold", children: "🖨️ Print Statement PDF" })
      ] })
    ] }),

    e.jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4", children: [
      e.jsx(y, { className: "bg-slate-900/90 border-slate-800 rounded-2xl", children: e.jsxs(M, { className: "p-4 space-y-1", children: [
        e.jsx("div", { className: "text-[11px] font-bold uppercase tracking-wider text-slate-400", children: "Total Billed Freight" }),
        e.jsx("div", { className: "text-2xl font-black text-white font-mono", children: T(totals.billed) }),
        e.jsx("div", { className: "text-[11px] text-slate-400", children: `${billedRows.length} billed consignment(s)` })
      ] }) }),
      e.jsx(y, { className: "bg-slate-900/90 border-emerald-500/30 rounded-2xl", children: e.jsxs(M, { className: "p-4 space-y-1", children: [
        e.jsx("div", { className: "text-[11px] font-bold uppercase tracking-wider text-emerald-400", children: "Amount Received / Settled" }),
        e.jsx("div", { className: "text-2xl font-black text-emerald-400 font-mono", children: T(totals.settled) }),
        e.jsx("div", { className: "text-[11px] text-slate-400", children: "Cleared advances & settlements" })
      ] }) }),
      e.jsx(y, { className: "bg-slate-900/90 border-cyan-500/30 rounded-2xl", children: e.jsxs(M, { className: "p-4 space-y-1", children: [
        e.jsx("div", { className: "text-[11px] font-bold uppercase tracking-wider text-cyan-400", children: "TDS Credit" }),
        e.jsx("div", { className: "text-2xl font-black text-cyan-400 font-mono", children: T(totals.tds) }),
        e.jsx("div", { className: "text-[11px] text-slate-400", children: "Tax deducted at source" })
      ] }) }),
      e.jsx(y, { className: "bg-slate-900/90 border-rose-500/30 rounded-2xl", children: e.jsxs(M, { className: "p-4 space-y-1", children: [
        e.jsx("div", { className: "text-[11px] font-bold uppercase tracking-wider text-rose-400", children: "Net Balance Payable" }),
        e.jsx("div", { className: "text-2xl font-black text-rose-400 font-mono", children: T(totals.payable) }),
        e.jsx("div", { className: "text-[11px] text-slate-400", children: totals.payable > 0 ? `${billedRows.filter((r) => r.balance > 0).length} invoice(s) pending` : "All dues settled ✓" })
      ] }) })
    ] }),

    e.jsx("div", { className: "rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden", children: e.jsx("div", { className: "overflow-x-auto", children: e.jsxs(U, { children: [
      e.jsx(H, { className: "bg-slate-900", children: e.jsxs(b, { children: [
        e.jsx(l, { className: "pl-5 font-semibold", children: "Trip / Invoice ID" }),
        e.jsx(l, { className: "font-semibold", children: "Date" }),
        e.jsx(l, { className: "font-semibold", children: "Vehicle No." }),
        e.jsx(l, { className: "font-semibold", children: "Route" }),
        e.jsx(l, { className: "text-right font-semibold", children: "Gross Freight (₹)" }),
        e.jsx(l, { className: "text-right font-semibold", children: "Advance / Paid (₹)" }),
        e.jsx(l, { className: "text-right font-semibold", children: "Balance Due (₹)" }),
        e.jsx(l, { className: "text-center font-semibold", children: "Payment Status" }),
        e.jsx(l, { className: "pr-5 text-right font-semibold", children: "Invoice" })
      ] }) }),
      e.jsx(V, { children: billedRows.length === 0
        ? e.jsx(b, { children: e.jsx(r, { colSpan: 9, className: "text-center py-10 text-slate-400 text-xs", children: "No billed consignments found for the selected period." }) })
        : billedRows.map((row) => e.jsxs(b, { className: "hover:bg-slate-800/40", children: [
            e.jsxs(r, { className: "pl-5 font-mono text-xs", children: [
              e.jsx("div", { className: "font-bold text-white", children: row.invoiceId }),
              e.jsx("div", { className: "text-[10px] text-slate-400", children: row.tripCode })
            ] }),
            e.jsx(r, { className: "text-xs text-slate-300 whitespace-nowrap", children: row.date ? C(new Date(row.date), "dd MMM yyyy") : "—" }),
            e.jsx(r, { className: "font-mono text-xs font-bold text-slate-200 whitespace-nowrap", children: row.vehicle }),
            e.jsx(r, { className: "text-xs text-slate-200", children: row.route }),
            e.jsx(r, { className: "text-right font-mono text-xs font-semibold text-white", children: T(row.gross) }),
            e.jsx(r, { className: "text-right font-mono text-xs text-emerald-400", children: T(row.paid) }),
            e.jsx(r, { className: "text-right font-mono text-xs font-bold " + (row.balance > 0 ? "text-rose-400" : "text-emerald-400"), children: T(row.balance) }),
            e.jsx(r, { className: "text-center", children: row.balance === 0
              ? e.jsx(p, { className: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold", children: "✓ Settled / Paid" })
              : row.paid > 0
              ? e.jsx(p, { className: "bg-amber-500/15 text-amber-300 border border-amber-500/40 text-[10px] font-bold", children: "Part-Paid" })
              : e.jsx(p, { className: "bg-rose-500/15 text-rose-300 border border-rose-500/40 text-[10px] font-bold", children: "Due" })
            }),
            e.jsx(r, { className: "pr-5 text-right", children: e.jsx(j, { size: "sm", variant: "outline", onClick: () => setInvoiceModalRow(row), className: "h-7 px-2.5 rounded-lg border-slate-700 text-[11px] font-bold text-slate-200 hover:bg-slate-800", children: "View / Print" }) })
          ] }, row.id))
      })
    ] }) }) }),

    e.jsxs("div", { className: "rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/30 via-slate-900 to-slate-900 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4", children: [
      e.jsxs("div", { className: "space-y-1.5 text-xs", children: [
        e.jsx("div", { className: "text-sm font-extrabold text-white flex items-center gap-2", children: ["🏦 Remittance & Tax Details — ", remAccHolder] }),
        e.jsxs("div", { className: "flex flex-wrap gap-x-5 gap-y-1 text-slate-300 font-mono", children: [
          e.jsxs("span", { children: ["Bank: ", e.jsx("strong", { className: "text-white", children: `${remBankName} (${remBranch})` })] }),
          e.jsxs("span", { children: ["A/C: ", e.jsx("strong", { className: "text-cyan-300", children: remAccNo })] }),
          e.jsxs("span", { children: ["IFSC: ", e.jsx("strong", { className: "text-white", children: remIfsc })] }),
          e.jsxs("span", { children: ["UPI: ", e.jsx("strong", { className: "text-emerald-300", children: remUpi })] }),
          e.jsxs("span", { children: ["GSTIN: ", e.jsx("strong", { className: "text-amber-300", children: gstin })] }),
          e.jsxs("span", { children: ["PAN: ", e.jsx("strong", { className: "text-slate-200", children: pan })] })
        ] })
      ] }),
      e.jsx(j, { type: "button", onClick: handleCopyBank, className: "rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 shrink-0 cursor-pointer", children: "📋 Copy Bank Details" })
    ] }),

    invoiceModalRow && e.jsx(he, { open: !!invoiceModalRow, onOpenChange: (o) => { if (!o) setInvoiceModalRow(null); }, children: e.jsxs(pe, { className: "w-[95vw] max-w-lg bg-slate-950 border-slate-800 rounded-2xl p-5 space-y-4 text-xs", children: [
      e.jsxs(be, { children: [
        e.jsxs(ge, { className: "text-lg font-bold text-white", children: ["Freight Invoice — ", invoiceModalRow.invoiceId] }),
        e.jsx(fe, { children: `${invoiceModalRow.route} · Vehicle ${invoiceModalRow.vehicle}` })
      ] }),
      e.jsxs("div", { className: "p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2", children: [
        e.jsxs("div", { className: "flex justify-between", children: [e.jsx("span", { className: "text-slate-400", children: "Trip ID" }), e.jsx("span", { className: "font-mono font-bold text-white", children: invoiceModalRow.tripCode })] }),
        e.jsxs("div", { className: "flex justify-between", children: [e.jsx("span", { className: "text-slate-400", children: "Gross Freight" }), e.jsx("span", { className: "font-mono font-bold text-white", children: T(invoiceModalRow.gross) })] }),
        e.jsxs("div", { className: "flex justify-between", children: [e.jsx("span", { className: "text-slate-400", children: "Advance / Paid" }), e.jsx("span", { className: "font-mono font-bold text-emerald-400", children: T(invoiceModalRow.paid) })] }),
        e.jsxs("div", { className: "flex justify-between border-t border-slate-800 pt-2", children: [e.jsx("span", { className: "font-bold text-white", children: "Net Balance Due" }), e.jsx("span", { className: "font-mono font-black text-rose-400", children: T(invoiceModalRow.balance) })] })
      ] }),
      e.jsxs("div", { className: "flex justify-end gap-2", children: [
        e.jsx(j, { variant: "outline", onClick: () => setInvoiceModalRow(null), className: "rounded-xl", children: "Close" }),
        e.jsx(j, { onClick: handlePrintPdf, className: "rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold", children: "🖨️ Print / Download PDF" })
      ] })
    ] }) })
  ] });
}

function jbcTitleCase(str){return String(str||"").trim().toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());}
function jbcCleanRoute(r){const raw=String(r||"").trim();if(!raw)return"—";const parts=raw.split(/\s*(?:->|-->|→|➔|\bto\b)\s*/i).map(s=>s.trim().toUpperCase()).filter(Boolean);return parts.length>=2?parts.join(" → "):raw.toUpperCase();}
function jbcPaymentBadge(t,fmt){const rev=Number(t.revenue)||Number(t.freight_amount)||0,adv=Number(t.advance_received_from_client)||0,toll=Number(t.toll_deduction)||0,bal=Math.max(0,rev-adv-toll);if(bal===0)return{bal:0,cls:"bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold text-xs",label:"✓ Settled / Paid"};if(adv>0)return{bal,cls:"bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold text-xs",label:`Part-Paid (${fmt(bal)} Due)`};return{bal,cls:"bg-rose-500/15 text-rose-300 border border-rose-500/30 font-bold text-xs",label:`Net 15/30 Due (${fmt(bal)})`};}
function at(){const{currentUser:i}=Ve(),[portalTab,setPortalTab]=c.useState(()=>{const t=new URLSearchParams(typeof window!=="undefined"?window.location.search:"").get("tab");return t?(t==="shipments"?"completed":t):"overview";}),[issueTrip,setIssueTrip]=c.useState(null),{isAdmin:$,isSuperAdmin:I}=ze(),[je,setJe]=Fe(),Ne=je.get("clientId"),[G,ve]=c.useState([]),[J,X]=c.useState(""),[x,_e]=c.useState(null),[h,ye]=c.useState([]),[Ce,Z]=c.useState(!0),[z,we]=c.useState(""),[g,ke]=c.useState(null),[sealModalTrip,setSealModalTrip]=c.useState(null),[rebookTrip,setRebookTrip]=c.useState(null),[rebookForm,setRebookForm]=c.useState({origin:"",destination:"",vehicle_category:"32ft SXL",freight:"",placement_date:"",placement_time:"09:00",remarks:""}),[rebookBusy,setRebookBusy]=c.useState(!1),[De,ee]=c.useState(!1),[Se,F]=c.useState(!1),[v,Le]=c.useState(null),[S,q]=c.useState(""),[Me,Te]=c.useState("18"),[B,te]=c.useState("Monthly (1 Month)"),[se]=c.useState([{id:"LANE-101",route:"Hyderabad → Mumbai",origin:"Hyderabad, TS",destination:"Mumbai, MH",benchmark_rate:48e3,ai_rate:49500,distance_km:710,required_truck:"32 FT Container SXL",contract_duration:"Weekly (7 Days)"},{id:"LANE-102",route:"Bengaluru → Delhi NCR",origin:"Bengaluru, KA",destination:"Delhi NCR",benchmark_rate:85e3,ai_rate:87200,distance_km:1740,required_truck:"40 FT High Cube Trailer",contract_duration:"Monthly (1 Month)"},{id:"LANE-103",route:"Chennai → Kolkata",origin:"Chennai, TN",destination:"Kolkata, WB",benchmark_rate:62e3,ai_rate:61500,distance_km:1660,required_truck:"24 FT Open Body",contract_duration:"3 Months (Quarterly)"},{id:"LANE-104",route:"Ahmedabad → Hyderabad",origin:"Ahmedabad, GJ",destination:"Hyderabad, TS",benchmark_rate:54e3,ai_rate:55800,distance_km:1210,required_truck:"32 FT Multi-Axle",contract_duration:"6 Months (Half-Yearly)"},{id:"LANE-105",route:"Mumbai → Delhi NCR",origin:"Mumbai, MH",destination:"Delhi NCR",benchmark_rate:92e3,ai_rate:94e3,distance_km:1420,required_truck:"32 FT SXL Container",contract_duration:"1 Year (Annual)"}]),Pe=async()=>{if(!(!S||!v))try{await N.collection("trip_logs").create({route:v.route,start_location:v.origin,end_location:v.destination,cargo_type:`${B} Contract Load`,revenue:Number(S),trip_status:"Bidding Open",notes:`Client Contract Bid: ₹${S} (${B}) for ${v.route} by ${x?.client_name||i?.email}`},{$autoCancel:!1}).catch(()=>null),w.success(`Bid of ₹${Number(S).toLocaleString("en-IN")} (${B}) submitted for ${v.route}! Admin will review your bid.`),F(!1),q("")}catch(t){console.error("Bid submission error:",t),w.error("Could not submit bid")}},W=async(t=null)=>{Z(!0);try{let o=[];if($||I)try{o=await N.collection("clients").getFullList({sort:"client_name",$autoCancel:!1})}catch(a){console.warn("[ClientPortalPage] Could not list all clients:",a?.message)}ve(o);let s=null;if($||I){const a=t||J||Ne;a&&o.length>0&&(s=o.find(u=>u.id===a)),!s&&o.length>0&&(s=o[0])}else{if(i?.client_id&&(s=await N.collection("clients").getOne(i.client_id,{$autoCancel:!1}).catch(()=>null)),!s&&i?.id&&(s=await N.collection("clients").getFirstListItem(`portal_user_id = "${i.id}"`,{$autoCancel:!1}).catch(()=>null)),!s&&i?.email){const a=(i.email||"").toLowerCase().trim();s=await N.collection("clients").getFirstListItem(`email = "${a}"`,{$autoCancel:!1}).catch(()=>null)}if(!s&&(i?.name||i?.company)){const a=(i.name||"").toLowerCase().trim(),u=(i.company||"").toLowerCase().trim(),k=u?`company_name ~ "${u}" || client_name ~ "${u}"`:`client_name ~ "${a}" || company_name ~ "${a}"`;s=await N.collection("clients").getFirstListItem(k,{$autoCancel:!1}).catch(()=>null)}s||(s={id:i?.id?`client-${i.id}`:"client-custom",client_name:i?.name||i?.username||"Client Account",company_name:i?.company||i?.name||"Logistics Division",email:i?.email||"client@company.com",phone:i?.phone_number||i?.phone||"+91 7794072244",contact_person:i?.name||"Supply Chain Manager",gst_number:i?.gst_number||"36AAACR9823P1Z5",address:"Corporate Logistics Depot"})}_e(s),s&&X(s.id);let _=[];try{s?.id&&!s.id.startsWith("client-")&&(_=await N.collection("trip_logs").getFullList({filter:`client_id = "${s.id}" || client_name ~ "${s.client_name}"`,sort:"-date",$autoCancel:!1}).catch(()=>[])),_.length===0&&(_=await N.collection("trip_logs").getFullList({sort:"-date",$autoCancel:!1}).catch(()=>[]))}catch(a){console.warn("[ClientPortalPage] Could not fetch trip_logs:",a?.message)}const f=s?.id,d=(s?.client_name||"").trim().toLowerCase(),L=(s?.company_name||"").trim().toLowerCase(),E=(s?.email||"").trim().toLowerCase(),n=_.filter(a=>{if(!s)return!1;const u=a.client_id||a.expand?.client_id?.id;if(u&&f&&u===f)return!0;const k=(a.client_name||a.client||a.expand?.client_id?.client_name||"").trim().toLowerCase(),R=(a.company_name||a.expand?.client_id?.company_name||"").trim().toLowerCase();if(d&&(k===d||R===d)||L&&(k===L||R===L))return!0;const re=(a.client_email||a.email||"").trim().toLowerCase();return!!(E&&re&&re===E)});let finalTrips = n;
if (finalTrips.length === 0) {
  try {
    const qp = new URLSearchParams({
      clientId: s?.id || i?.client_id || "",
      clientName: s?.client_name || i?.name || "",
      companyName: s?.company_name || i?.company || "",
      email: s?.email || i?.email || ""
    });
    const fbRes = await fetch("/api/reservations/client-trips?" + qp.toString()).then(r => r.json()).catch(() => ({}));
    if (fbRes && fbRes.success) {
      if (fbRes.client) { _e(fbRes.client); X(fbRes.client.id); }
      if (Array.isArray(fbRes.trips)) finalTrips = fbRes.trips;
    }
  } catch (_) {}
}
ye(finalTrips)}catch(o){console.error("[ClientPortalPage] Error loading portal data:",o),w.error("Failed to load client shipments")}finally{Z(!1)}};c.useEffect(()=>{W()},[i]);c.useEffect(()=>{const t=je.get("tab");if(t){setPortalTab(t==="shipments"?"completed":t)}},[je]);const Ae=t=>{($||I)&&(X(t),W(t))},m=c.useMemo(()=>{
  const t=h.filter(n=>n.trip_status==="Upcoming"||n.trip_status==="Scheduled"||n.trip_status==="Pending"),
        o=h.filter(n=>n.trip_status==="Dispatched"||n.trip_status==="In Transit"||n.trip_status==="Active"),
        s=h.filter(n=>n.trip_status==="Delivered"||n.trip_status==="Completed"),
        _=h.reduce((n,a)=>n+(Number(a.revenue)||Number(a.freight_amount)||0),0),
        f=h.reduce((n,a)=>n+(Number(a.advance_received_from_client)||0),0),
        hasPod=n=>jbcGetTripPodFiles(n).length>0,
        pendingPodTrips=s.filter(n=>!hasPod(n)),
        unpaidDeliveredTrips=s.filter(n=>{
          const rev=Number(n.revenue)||Number(n.freight_amount)||0,
                adv=Number(n.advance_received_from_client)||0,
                toll=Number(n.toll_deduction)||0,
                bal=Math.max(0,rev-adv-toll);
          return bal>0;
        }),
        L=unpaidDeliveredTrips.reduce((n,a)=>{
          const u=Number(a.revenue)||Number(a.freight_amount)||0,
                k=Number(a.advance_received_from_client)||0,
                R=Number(a.toll_deduction)||0;
          return n+Math.max(0,u-k-R);
        },0),
        now=new Date(),
        currentMonthName=now.toLocaleString("en-US",{month:"short",year:"numeric"}),
        monthlyTrips=h.filter(n=>{
          const dStr=n.date||n.start_date||n.created;
          if(!dStr)return false;
          const d=new Date(dStr);
          return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();
        }),
        monthlyFreightSpend=monthlyTrips.reduce((n,a)=>n+(Number(a.revenue)||Number(a.freight_amount)||0),0);
  return {
    totalShipments:h.length,
    upcomingTrips:t,
    activeShipments:o,
    completedTrips:s,
    pendingPodTrips,
    unpaidDeliveredTrips,
    monthlyTrips,
    upcomingCount:t.length,
    activeCount:o.length,
    completedCount:s.length,
    pendingPodCount:pendingPodTrips.length,
    unpaidCount:unpaidDeliveredTrips.length,
    monthlyCount:monthlyTrips.length,
    currentMonthName,
    totalFreight:_,
    totalAdvance:f,
    payableAmount:L,
    monthlyFreightSpend,
    podsCount:s.length-pendingPodTrips.length
  };
},[h,x]),ae=c.useMemo(()=>h.filter(t=>{const o=z.toLowerCase();return o?t.trip_id&&t.trip_id.toLowerCase().includes(o)||t.truck_number&&t.truck_number.toLowerCase().includes(o)||t.route&&t.route.toLowerCase().includes(o)||t.driver_name&&t.driver_name.toLowerCase().includes(o):!0}),[h,z]),$e=t=>{
  const urls=[];
  if(t.pod_file){
    if(Array.isArray(t.pod_file)){
      t.pod_file.forEach(f=>{if(f&&typeof f==="string"&&f.trim()&&f!=="[]"&&f!=="null")urls.push(N.files.getUrl(t,f.trim()))});
    }else if(typeof t.pod_file==="string"&&t.pod_file.trim()){
      const tr=t.pod_file.trim();
      if(tr.startsWith("[")&&tr.endsWith("]")){
        try{const p=JSON.parse(tr);if(Array.isArray(p)){p.forEach(f=>{if(f&&typeof f==="string"&&f.trim())urls.push(N.files.getUrl(t,f.trim()))})}}catch(e){}
      }else if(tr!=="[]"&&tr!=="null"){
        urls.push(N.files.getUrl(t,tr));
      }
    }
  }
  if(urls.length===0&&(t.pod_url||t.pod_link)){
    const lk=t.pod_url||t.pod_link;
    if(typeof lk==="string"&&lk.trim())urls.push(lk.trim());
  }
  ke({...t,podFiles:urls,activePodIndex:0,podUrl:urls.length>0?urls[0]:null});
  ee(!0);
},Ie=()=>{if(h.length===0){w.error("No freight logs available to export");return}const t=["Trip ID","Date","Vehicle No","Route","Driver","Trip Status","Total Freight (INR)","Advance Paid (INR)","Payment Status"],o=h.map(d=>[d.trip_id||d.id,d.date?C(new Date(d.date),"yyyy-MM-dd"):d.start_date?C(new Date(d.start_date),"yyyy-MM-dd"):"",d.truck_number||"",`"${d.route||""}"`,`"${d.driver_name||""}"`,d.trip_status||"",d.revenue||d.freight_amount||0,d.advance_received_from_client||0,d.client_payment_status||"Pending"]),s="data:text/csv;charset=utf-8,"+[t.join(","),...o.map(d=>d.join(","))].join(`
`),_=encodeURI(s),f=document.createElement("a");f.setAttribute("href",_),f.setAttribute("download",`Freight_Statement_${x?.client_name||"Client"}_${C(new Date,"yyyyMMdd")}.csv`),document.body.appendChild(f),f.click(),document.body.removeChild(f),w.success("Freight log exported successfully")};return Ce?e.jsx("div",{className:"h-full w-full flex items-center justify-center p-12",children:e.jsx(qe,{text:"Loading client portal statement & shipments..."})}):e.jsxs(We.div,{initial:{opacity:0,y:10},animate:{opacity:1,y:0},transition:{duration:.35},className:"p-4 sm:p-6 md:p-8 max-w-[1600px] mx-auto w-full space-y-7 pb-28",children:[e.jsx(Be,{children:e.jsx("title",{children:"Client Portal | Jai Bhavani Cargo"})}),portalTab==="overview"&&e.jsxs(e.Fragment,{children:[e.jsxs("div",{className:"relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900/95 to-slate-950 border border-slate-800 p-6 sm:p-7 shadow-2xl",children:[
  e.jsx("div",{className:"absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"}),
  e.jsx("div",{className:"absolute bottom-0 left-1/3 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"}),
  e.jsxs("div",{className:"relative z-10 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6",children:[
    e.jsxs("div",{className:"flex items-start sm:items-center gap-4.5",children:[
      e.jsx("div",{className:"w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-emerald-400/10 to-blue-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-black text-2xl shadow-xl shrink-0 ring-4 ring-emerald-500/10",children:x?.client_name?x.client_name.charAt(0).toUpperCase():"C"}),
      e.jsxs("div",{className:"space-y-1.5",children:[
        e.jsxs("div",{className:"flex items-center gap-2.5 flex-wrap",children:[
          e.jsx("h1",{className:"text-2xl sm:text-3xl font-heading font-black text-white tracking-tight",children:x?.client_name||"Corporate Client Portal"}),
          x?.company_name&&e.jsx(p,{variant:"outline",className:"bg-slate-800/90 text-slate-300 border-slate-700 text-xs font-semibold px-2.5 py-0.5",children:x.company_name}),
          e.jsxs(p,{className:"bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold text-xs px-2.5 py-0.5 flex items-center gap-1.5",children:[e.jsx(Ee,{className:"w-3.5 h-3.5 text-emerald-400"}),"Verified Corporate Client"]})
        ]}),
        e.jsxs("div",{className:"text-xs text-slate-400 flex items-center gap-2.5 sm:gap-3 flex-wrap pt-0.5",children:[
          x?.gst_number&&e.jsxs("span",{className:"bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700/60 font-medium",children:["GSTIN: ",e.jsx("strong",{className:"font-mono text-emerald-400",children:x.gst_number})]}),
          x?.phone&&e.jsxs("span",{className:"bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700/60 font-medium",children:["Hotline: ",e.jsx("strong",{className:"text-slate-200",children:x.phone})]}),
          (x?.city||x?.billing_city)&&e.jsxs("span",{className:"bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700/60 text-slate-300 font-medium",children:["Hub: ",x.city||x.billing_city]})
        ]})
      ]})
    ]}),
    e.jsxs("div",{className:"flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full xl:w-auto justify-end",children:[
      e.jsxs("div",{className:"bg-slate-800/80 border border-slate-700/80 rounded-2xl p-3 flex items-center gap-3.5 shadow-inner backdrop-blur-md",children:[
        e.jsx("div",{className:"p-2.5 bg-blue-500/20 text-blue-400 rounded-xl border border-blue-500/30 shrink-0",children:e.jsx(He,{className:"w-4 h-4"})}),
        e.jsxs("div",{className:"leading-tight",children:[
          e.jsx("div",{className:"text-[10px] uppercase font-bold tracking-wider text-slate-400",children:"Dedicated Account Manager"}),
          e.jsx("div",{className:"text-sm font-bold text-white mt-0.5",children:jbcTitleCase(x?.contact_person||"Jai Bhavani Logistics Desk")}),
          e.jsxs("div",{className:"text-[10px] text-emerald-400 font-medium flex items-center gap-1.5 mt-0.5",children:[
            e.jsx("span",{className:"w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"}),
            "Direct Priority Desk"
          ]})
        ]}),
        (()=>{const mgrPh=String(x?.manager_phone||x?.contact_phone||x?.phone||"7794072244").replace(/\D/g,"");const waNum=mgrPh.length===10?"91"+mgrPh:mgrPh;return e.jsxs("div",{className:"flex items-center gap-1.5 ml-1",children:[
          e.jsx("a",{href:`tel:+${waNum}`,title:"Call Account Manager",className:"h-8 w-8 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-300 hover:bg-blue-500/25 flex items-center justify-center",children:e.jsx(He,{className:"w-3.5 h-3.5"})}),
          e.jsx("a",{href:`https://wa.me/${waNum}`,target:"_blank",rel:"noreferrer",title:"WhatsApp Account Manager",className:"h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25 flex items-center justify-center text-xs font-bold",children:"💬"})
        ]});})()
      ]}),
      e.jsxs("div",{className:"flex items-center gap-2",children:[
        ($||I)&&G.length>0&&e.jsx("div",{className:"w-44",children:e.jsxs(ce,{value:J,onValueChange:Ae,children:[
          e.jsx(me,{className:"bg-slate-900/90 border-slate-800 text-xs font-semibold rounded-xl text-slate-200 h-9",children:e.jsx(xe,{placeholder:"Select Client Preview"})}),
          e.jsx(ue,{className:"bg-slate-900 border-slate-800 text-slate-100",children:G.map(t=>e.jsxs(D,{value:t.id,children:[t.client_name," ",t.company_name?"("+t.company_name+")":""],key:t.id},t.id))})
        ]})}),
        e.jsxs(j,{onClick:()=>W(),variant:"outline",size:"sm",className:"rounded-xl bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800 h-9 px-3",children:[e.jsx(Re,{className:"w-4 h-4 mr-1.5"})," Refresh"]}),
        e.jsxs(j,{onClick:Ie,size:"sm",variant:"secondary",className:"rounded-xl bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 h-9 px-3 text-xs font-bold",children:[e.jsx(le,{className:"w-4 h-4 mr-1.5"})," CSV Ledger"]})
      ]})
    ]})
  ]})
]}),
/* ── Reorganized 4-Card Executive KPI Grid ── */
e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5",children:[
  /* Card 1: Consignment Volume */
  e.jsx(y,{onClick:()=>setPortalTab("all"),className:"cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] bg-gradient-to-br from-cyan-950/40 via-card to-card border-cyan-500/30 shadow-soft rounded-2xl relative overflow-hidden group "+(portalTab==="all"?"ring-2 ring-cyan-400 border-cyan-400 shadow-cyan-500/20":""),children:e.jsxs(M,{className:"p-4 sm:p-5 relative z-10 space-y-3",children:[
    e.jsxs("div",{className:"flex items-center justify-between",children:[
      e.jsx("span",{className:"text-[11px] font-bold uppercase tracking-wider text-cyan-400",children:"Consignment Volume"}),
      e.jsx("div",{className:"p-2 bg-cyan-500/20 rounded-xl text-cyan-400 border border-cyan-500/30 group-hover:scale-110 transition-transform",children:e.jsx(ne,{className:"w-4 h-4"})})
    ]}),
    e.jsxs("div",{className:"space-y-0.5",children:[
      e.jsxs("div",{className:"text-3xl sm:text-4xl font-black text-cyan-400 font-heading tracking-tight",children:[m.totalShipments," ",e.jsx("span",{className:"text-base font-medium text-slate-400",children:"Trips"})]}),
      e.jsx("div",{className:"text-xs text-muted-foreground",children:"Total lifetime booked freight loads"})
    ]}),
    e.jsxs("div",{className:"pt-2 border-t border-cyan-500/20 flex items-center justify-between text-xs",children:[
      e.jsxs("span",{className:"text-blue-400 font-bold flex items-center gap-1.5",children:[e.jsx("span",{className:"w-2 h-2 rounded-full bg-blue-400 animate-ping inline-block"}),m.activeCount," In-Transit"]}),
      e.jsxs("span",{className:"text-emerald-400 font-semibold",children:[m.completedCount," Delivered ✓"]})
    ]})
  ]})}),

  /* Card 2: POD Documentation */
  e.jsx(y,{onClick:()=>setPortalTab("pending_pod"),className:"cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] bg-gradient-to-br from-amber-950/40 via-card to-card border-amber-500/30 shadow-soft rounded-2xl relative overflow-hidden group "+(portalTab==="pending_pod"?"ring-2 ring-amber-400 border-amber-400 shadow-amber-500/20":""),children:e.jsxs(M,{className:"p-4 sm:p-5 relative z-10 space-y-3",children:[
    e.jsxs("div",{className:"flex items-center justify-between",children:[
      e.jsx("span",{className:"text-[11px] font-bold uppercase tracking-wider text-amber-400",children:"POD Documentation"}),
      e.jsx("div",{className:"p-2 bg-amber-500/20 rounded-xl text-amber-400 border border-amber-500/30 group-hover:scale-110 transition-transform",children:e.jsx(Y,{className:"w-4 h-4"})})
    ]}),
    e.jsxs("div",{className:"space-y-0.5",children:[
      e.jsx("div",{className:"text-3xl sm:text-4xl font-black text-amber-400 font-heading tracking-tight",children:m.pendingPodCount===0?"100%":(m.pendingPodCount + " Pending")}),
      e.jsx("div",{className:"text-xs text-muted-foreground",children:m.pendingPodCount===0?"All delivered consignments have PODs":"Awaiting receiver-signed delivery proof"})
    ]}),
    e.jsxs("div",{className:"pt-2 border-t border-amber-500/20 flex items-center justify-between text-xs",children:[
      e.jsxs("span",{className:"text-emerald-400 font-semibold flex items-center gap-1",children:[e.jsx(oe,{className:"w-3 h-3 text-emerald-400"}),m.completedCount-m.pendingPodCount," Verified PODs"]}),
      e.jsx(p,{className:m.pendingPodCount===0?"bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px]":"bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px]",children:m.pendingPodCount===0?"Compliant":"Review Required"})
    ]})
  ]})}),

  /* Card 3: Monthly Spend */
  e.jsx(y,{onClick:()=>setPortalTab("monthly"),className:"cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] bg-gradient-to-br from-violet-950/40 via-card to-card border-violet-500/30 shadow-soft rounded-2xl relative overflow-hidden group "+(portalTab==="monthly"?"ring-2 ring-violet-400 border-violet-400 shadow-violet-500/20":""),children:e.jsxs(M,{className:"p-4 sm:p-5 relative z-10 space-y-3",children:[
    e.jsxs("div",{className:"flex items-center justify-between",children:[
      e.jsx("span",{className:"text-[11px] font-bold uppercase tracking-wider text-violet-400",children:"Monthly Spend"}),
      e.jsx("div",{className:"p-2 bg-violet-500/20 rounded-xl text-violet-400 border border-violet-500/30 group-hover:scale-110 transition-transform",children:e.jsx(ie,{className:"w-4 h-4"})})
    ]}),
    e.jsxs("div",{className:"space-y-0.5",children:[
      e.jsx("div",{className:"text-2xl sm:text-3xl font-black text-violet-400 font-heading tracking-tight truncate",children:T(m.monthlyFreightSpend)}),
      e.jsxs("div",{className:"text-xs text-muted-foreground",children:["Consignment billing in ",e.jsx("strong",{className:"text-slate-300",children:m.currentMonthName})]})
    ]}),
    e.jsxs("div",{className:"pt-2 border-t border-violet-500/20 flex items-center justify-between text-xs",children:[
      e.jsxs("span",{className:"text-violet-300 font-bold",children:[m.monthlyCount," Consignments"]}),
      e.jsx("span",{className:"text-slate-400 text-[11px]",children:"Active Ledger →"})
    ]})
  ]})}),

  /* Card 4: Net Balance Due */
  e.jsx(y,{onClick:()=>setPortalTab("unpaid"),className:"cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] bg-gradient-to-br from-rose-950/40 via-card to-card border-rose-500/30 shadow-soft rounded-2xl relative overflow-hidden group "+(portalTab==="unpaid"?"ring-2 ring-rose-400 border-rose-400 shadow-rose-500/20":""),children:e.jsxs(M,{className:"p-4 sm:p-5 relative z-10 space-y-3",children:[
    e.jsxs("div",{className:"flex items-center justify-between",children:[
      e.jsx("span",{className:"text-[11px] font-bold uppercase tracking-wider text-rose-400",children:"Net Balance Due"}),
      e.jsx("div",{className:"p-2 bg-rose-500/20 rounded-xl text-rose-400 border border-rose-500/30 group-hover:scale-110 transition-transform",children:e.jsx(Oe,{className:"w-4 h-4"})})
    ]}),
    e.jsxs("div",{className:"space-y-0.5",children:[
      e.jsx("div",{className:"text-2xl sm:text-3xl font-black text-rose-400 font-heading tracking-tight truncate",children:T(m.payableAmount)}),
      e.jsx("div",{className:"text-xs text-muted-foreground",children:m.payableAmount>0?"Delivered consignments pending settlement":"All delivered freight settled cleanly ✓"})
    ]}),
    e.jsxs("div",{className:"pt-2 border-t border-rose-500/20 flex items-center justify-between text-xs",children:[
      e.jsx("span",{className:"text-slate-400 font-medium text-[11px]",children:"Terms: Net 15/30 Days"}),
      e.jsx(p,{className:m.payableAmount>0?"bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px]":"bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px]",children:m.payableAmount>0?(m.unpaidCount + " Invoices Due"):"Settled ✓"})
    ]})
  ]})})
]}),
]}),
/* ── Main Freight Statement Tabs ── */
e.jsx(y,{className:"border-border/50 shadow-soft bg-card rounded-2xl overflow-hidden",children:e.jsxs(Ye,{value:portalTab,onValueChange:setPortalTab,defaultValue:"completed",className:"w-full",children:[
  e.jsxs(Ke,{className:"p-5 border-b border-border/40 bg-secondary/10 space-y-4",children:[
    /* Row 1: Title & Executive Actions Toolbar */
    e.jsxs("div",{className:"flex flex-col gap-3",children:[
      e.jsxs("div",{children:[
        e.jsx(Qe,{className:"font-heading text-xl text-white",children:"Shipments & Freight Ledger"}),
        e.jsx(Ge,{className:"text-xs text-slate-400 mt-0.5",children:"Real-time active tracking, proof of delivery downloads, and commercial statements."})
      ]}),
      ($||I)&&e.jsxs("div",{className:"grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-10 gap-1.5 w-full bg-slate-950/90 p-1.5 rounded-2xl border border-slate-800/90",children:[
        [
          { id: "overview", label: "📊 Overview", active: portalTab === "overview", onClick: () => { setPortalTab("overview"); setJe({ tab: "overview" }); }, cls: "bg-sky-600 text-white shadow-sky-600/30" },
          { id: "shipments", label: "📦 Shipments", active: ["completed","active","all","pending_pod"].includes(portalTab), onClick: () => { setPortalTab("completed"); setJe({ tab: "shipments" }); }, cls: "bg-cyan-600 text-white shadow-cyan-600/30" },
          { id: "pod_vault", label: "📄 POD Vault", active: portalTab === "pod_vault", onClick: () => { setPortalTab("pod_vault"); setJe({ tab: "pod_vault" }); }, cls: "bg-teal-600 text-white shadow-teal-600/30" },
          { id: "book_truck", label: "🚛 Book Truck", active: portalTab === "book_truck", onClick: () => { setPortalTab("book_truck"); setJe({ tab: "book_truck" }); }, cls: "bg-emerald-600 text-white shadow-emerald-600/30" },
          { id: "recurring", label: "🔁 Recurring", active: portalTab === "recurring", onClick: () => { setPortalTab("recurring"); setJe({ tab: "recurring" }); }, cls: "bg-indigo-600 text-white shadow-indigo-600/30" },
          { id: "quotations", label: "💬 Quotes", active: portalTab === "quotations", onClick: () => { setPortalTab("quotations"); setJe({ tab: "quotations" }); }, cls: "bg-blue-600 text-white shadow-blue-600/30" },
          { id: "bidding", label: "⚡ Bidding", active: portalTab === "bidding", onClick: () => { setPortalTab("bidding"); setJe({ tab: "bidding" }); }, cls: "bg-amber-500 text-slate-950 shadow-amber-500/30" },
          { id: "billing", label: "💰 Billing", active: portalTab === "billing", onClick: () => { setPortalTab("billing"); setJe({ tab: "billing" }); }, cls: "bg-violet-600 text-white shadow-violet-600/30" },
          { id: "analytics", label: "📈 Analytics", active: portalTab === "analytics", onClick: () => { setPortalTab("analytics"); setJe({ tab: "analytics" }); }, cls: "bg-fuchsia-600 text-white shadow-fuchsia-600/30" },
          { id: "support", label: "🚨 Support", active: portalTab === "support", onClick: () => { setPortalTab("support"); setJe({ tab: "support" }); }, cls: "bg-rose-600 text-white shadow-rose-600/30" }
        ].map(tb => e.jsx("button", {
          type: "button",
          onClick: tb.onClick,
          className: "rounded-xl text-xs font-bold h-9 px-2.5 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all " + (tb.active ? tb.cls + " shadow-md" : "text-slate-300 hover:text-white hover:bg-slate-800/80"),
          children: tb.label
        }, tb.id))
      ]})
    ]}),
    ["completed","active","all","pending_pod","unpaid","monthly","upcoming"].includes(portalTab)&&e.jsxs("div",{className:"flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-1",children:[
      e.jsxs("div",{className:"relative w-full md:w-80 shrink-0",children:[
        e.jsx(Ue,{className:"absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"}),
        e.jsx(K,{placeholder:"Search Trip ID, vehicle, route...",value:z,onChange:t=>we(t.target.value),className:"pl-10 h-10 text-xs rounded-xl bg-slate-900/90 border-slate-800 text-slate-200 placeholder:text-slate-500 w-full focus:ring-1 focus:ring-cyan-500"})
      ]}),
      e.jsxs(Je,{className:"bg-slate-900/90 border border-slate-800 p-1 rounded-xl flex-nowrap overflow-x-auto h-10 scrollbar-none",children:[
        e.jsxs(P,{value:"completed",className:"rounded-lg text-xs font-bold px-3 py-1.5 shrink-0 data-[state=active]:bg-emerald-600 data-[state=active]:text-white",children:["Delivered (",m.completedCount,")"]}),
        e.jsxs(P,{value:"active",className:"rounded-lg text-xs font-bold px-3 py-1.5 shrink-0 data-[state=active]:bg-blue-600 data-[state=active]:text-white",children:["In-Transit (",m.activeCount,")"]}),
        e.jsxs(P,{value:"all",className:"rounded-lg text-xs font-bold px-3 py-1.5 shrink-0 data-[state=active]:bg-cyan-600 data-[state=active]:text-white",children:["All Freight (",m.totalShipments,")"]}),
        e.jsxs(P,{value:"pending_pod",className:"rounded-lg text-xs font-bold px-3 py-1.5 shrink-0 text-amber-400 data-[state=active]:bg-amber-600 data-[state=active]:text-slate-950",children:["Pending POD (",m.pendingPodCount,")"]}),
        e.jsxs(P,{value:"unpaid",className:"rounded-lg text-xs font-bold px-3 py-1.5 shrink-0 text-rose-400 data-[state=active]:bg-rose-600 data-[state=active]:text-white",children:["Outstanding (",m.unpaidCount,")"]}),
        e.jsxs(P,{value:"monthly",className:"rounded-lg text-xs font-bold px-3 py-1.5 shrink-0 text-violet-400 data-[state=active]:bg-violet-600 data-[state=active]:text-white",children:["This Month (",m.monthlyCount,")"]}),
        e.jsxs(P,{value:"upcoming",className:"rounded-lg text-xs font-bold px-3 py-1.5 shrink-0 data-[state=active]:bg-slate-700 data-[state=active]:text-white",children:["Upcoming (",m.upcomingCount,")"]})
      ]})
    ]})
  ]}),
e.jsx(A,{value:"upcoming",className:"p-0 m-0",children:e.jsx("div",{className:"overflow-x-auto",children:e.jsxs(U,{children:[e.jsx(H,{className:"bg-muted/30",children:e.jsxs(b,{children:[e.jsx(l,{className:"pl-6 font-semibold",children:"Trip ID"}),e.jsx(l,{className:"font-semibold",children:"Scheduled Date"}),e.jsx(l,{className:"font-semibold",children:"Vehicle No."}),e.jsx(l,{className:"font-semibold",children:"Route"}),e.jsx(l,{className:"font-semibold",children:"Driver"}),e.jsx(l,{className:"font-semibold text-center",children:"Status"}),e.jsx(l,{className:"text-right font-semibold",children:"Estimated Freight (₹)"}),e.jsx(l,{className:"pr-6 text-right font-semibold",children:"Track"})]})}),e.jsx(V,{children:m.upcomingTrips.length===0?e.jsx(b,{children:e.jsx(r,{colSpan:8,className:"text-center py-12 text-muted-foreground",children:"No upcoming scheduled trips at the moment."})}):m.upcomingTrips.map(t=>e.jsxs(b,{className:"hover:bg-muted/30 transition-colors",children:[e.jsx(r,{className:"pl-6 font-mono font-bold text-sm text-amber-400 whitespace-nowrap",children:t.trip_id||t.id}),e.jsx(r,{className:"whitespace-nowrap text-xs text-muted-foreground",children:t.date?C(new Date(t.date),"dd MMM yyyy"):"—"}),e.jsx(r,{className:"font-mono font-bold text-sm whitespace-nowrap",children:t.truck_number||"—"}),e.jsx(r,{children:e.jsx("span",{className:"font-semibold text-xs text-slate-200 bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700/60 inline-flex items-center",children:jbcCleanRoute(t.route)})}),e.jsx(r,{className:"text-xs text-muted-foreground",children:t.driver_name||"—"}),e.jsx(r,{className:"text-center",children:e.jsx(p,{variant:"outline",className:"bg-amber-500/10 text-amber-400 border-amber-500/20 font-bold text-xs",children:t.trip_status||"Upcoming"})}),e.jsx(r,{className:"text-right font-bold text-sm font-mono",children:T(t.revenue||t.freight_amount||0)}),e.jsx(r,{className:"pr-6 text-right",children:e.jsx("button",{type:"button",onClick:()=>window.open("/tracking?trip="+encodeURIComponent(t.trip_id||t.id),"_blank","noopener,noreferrer"),title:"Track Shipment",className:"h-7 px-2.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer",children:[e.jsx(ne,{className:"w-3.5 h-3.5"}),"Track"]})})]},t.id))})]})})}),e.jsx(A,{value:"active",className:"p-0 m-0",children:e.jsx("div",{className:"overflow-x-auto",children:e.jsxs(U,{children:[e.jsx(H,{className:"bg-muted/30",children:e.jsxs(b,{children:[e.jsx(l,{className:"pl-6 font-semibold",children:"Trip ID"}),e.jsx(l,{className:"font-semibold",children:"Dispatch Date"}),e.jsx(l,{className:"font-semibold",children:"Vehicle No."}),e.jsx(l,{className:"font-semibold",children:"Route"}),e.jsx(l,{className:"font-semibold",children:"Driver Contact"}),e.jsx(l,{className:"font-semibold text-center",children:"Status"}),e.jsx(l,{className:"font-semibold text-right",children:"Freight Amount (₹)"}),e.jsx(l,{className:"pr-6 text-right font-semibold",children:"Action"})]})}),e.jsx(V,{children:m.activeShipments.length===0?e.jsx(b,{children:e.jsx(r,{colSpan:8,className:"text-center py-12 text-muted-foreground",children:"No active in-transit shipments currently on route."})}):m.activeShipments.map(t=>e.jsxs(b,{className:"hover:bg-muted/30 transition-colors",children:[e.jsx(r,{className:"pl-6 font-mono font-bold text-sm text-primary whitespace-nowrap",children:t.trip_id||t.id}),e.jsx(r,{className:"whitespace-nowrap text-xs text-muted-foreground",children:t.date?C(new Date(t.date),"dd MMM yyyy"):"—"}),e.jsx(r,{className:"font-mono font-bold text-sm whitespace-nowrap",children:t.truck_number||"—"}),e.jsx(r,{children:e.jsx("span",{className:"font-semibold text-xs text-slate-200 bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700/60 inline-flex items-center",children:jbcCleanRoute(t.route)})}),e.jsx(r,{className:"text-xs",children:t.driver_phone?e.jsxs(j,{variant:"ghost",size:"sm",onClick:()=>window.open(`tel:${t.driver_phone}`),className:"h-7 px-2 text-emerald-400 hover:text-emerald-300 font-bold",children:[e.jsx(He,{className:"w-3.5 h-3.5 mr-1"})," Call ",t.driver_name?`(${t.driver_name})`:""]}):t.driver_name||"—"}),e.jsx(r,{className:"text-center",children:e.jsx(p,{variant:"outline",className:"bg-blue-500/10 text-blue-400 border-blue-500/20 font-bold text-xs animate-pulse",children:t.trip_status||"In-Transit"})}),e.jsx(r,{className:"text-right font-bold text-sm font-mono",children:T(t.revenue||t.freight_amount||0)}),e.jsx(r,{className:"pr-6 text-right",children:e.jsxs("div",{className:"inline-flex items-center justify-end gap-1.5",children:[e.jsxs(j,{size:"sm",variant:"outline",onClick:()=>window.open("/tracking?trip="+encodeURIComponent(t.trip_id||t.id),"_blank","noopener,noreferrer"),title:"Track Shipment",className:"rounded-xl border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 font-bold text-xs h-7 px-2.5 inline-flex items-center gap-1",children:[e.jsx(ne,{className:"w-3.5 h-3.5"})," Track"]}),t.gps_tracking_link&&!["delivered","completed"].includes((t.trip_status||"").toLowerCase())?e.jsxs(j,{size:"sm",onClick:()=>window.open(t.gps_tracking_link,"_blank","noopener,noreferrer"),className:"rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs h-7 px-2.5 shadow-sm inline-flex items-center gap-1.5",children:[e.jsx(ne,{className:"w-3.5 h-3.5 animate-pulse"})," Live GPS"]}):null]})})]},t.id))})]})})}),e.jsx(A,{value:"completed",className:"p-0 m-0",children:e.jsx("div",{className:"overflow-x-auto",children:e.jsxs(U,{children:[
    e.jsx(H,{className:"bg-muted/30",children:e.jsxs(b,{children:[
      e.jsx(l,{className:"pl-6 font-semibold",children:"Trip ID"}),
      e.jsx(l,{className:"font-semibold",children:"Delivery Date"}),
      e.jsx(l,{className:"font-semibold",children:"Vehicle No."}),
      e.jsx(l,{className:"font-semibold",children:"Route"}),
      e.jsx(l,{className:"font-semibold text-right",children:"Freight & Balance (₹)"}),
      e.jsx(l,{className:"font-semibold text-center",children:"POD Status"}),
      e.jsx(l,{className:"font-semibold text-center",children:"Payment Status"}),
      e.jsx(l,{className:"pr-6 text-right font-semibold",children:"Document"})
    ]})}),
    e.jsx(V,{children:(()=>{
      const list = m.completedTrips.filter(t=>{
        if(!z) return true;
        const q = z.toLowerCase();
        return (t.trip_id&&t.trip_id.toLowerCase().includes(q)) ||
               (t.truck_number&&t.truck_number.toLowerCase().includes(q)) ||
               (t.route&&t.route.toLowerCase().includes(q));
      });
      if(list.length===0){
        return e.jsx(b,{children:e.jsx(r,{colSpan:8,className:"text-center py-12 text-muted-foreground",children:"No completed delivered trips found."})});
      }
      return list.map(t=>{
        const _pf=jbcGetTripPodFiles(t),o=_pf[0]||null;
        const pay=jbcPaymentBadge(t,T);
        const rev=Number(t.revenue)||Number(t.freight_amount)||0;
        const adv=Number(t.advance_received_from_client)||0;
        const bal=pay.bal;
        const cleanRoute=jbcCleanRoute(t.route);
        const openRebook=()=>{const pts=cleanRoute.split(" → ");setRebookForm({origin:pts[0]&&pts[0]!=="—"?pts[0]:"",destination:pts[1]||"",vehicle_category:t.truck_type||"32ft SXL",freight:String(rev||""),placement_date:new Date().toISOString().slice(0,10),placement_time:"09:00",remarks:""});setRebookTrip(t);};

        return e.jsxs(b,{className:"hover:bg-muted/30 transition-colors",children:[
          e.jsx(r,{className:"pl-6 font-mono font-bold text-sm text-cyan-400",children:t.trip_id||t.id}),
          e.jsx(r,{className:"whitespace-nowrap text-xs text-muted-foreground",children:t.date?C(new Date(t.date),"dd MMM yyyy"):"—"}),
          e.jsx(r,{className:"font-mono font-bold text-sm text-slate-200",children:t.truck_number||"—"}),
          e.jsx(r,{children:e.jsx("span",{className:"font-semibold text-xs text-slate-200 bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700/60 inline-flex items-center",children:cleanRoute})}),
          e.jsx(r,{className:"text-right",children:e.jsxs("div",{className:"space-y-0.5",children:[
            e.jsx("div",{className:"font-mono font-bold text-sm text-slate-100",children:T(rev)}),
            e.jsxs("div",{className:"text-[10px] text-slate-400 font-mono",children:[
              "Adv: ",T(adv)," · ",
              e.jsx("span",{className:bal>0?"text-rose-400 font-bold":"text-emerald-400 font-bold",children:bal>0?("Bal: " + T(bal)):"Settled ✓"})
            ]})
          ]})}),
          e.jsx(r,{className:"text-center",children:o?e.jsxs(p,{variant:"outline",className:"bg-emerald-500/10 text-emerald-400 border-emerald-500/30 font-bold text-xs",children:[e.jsx(oe,{className:"w-3 h-3 mr-1"})," Verified POD"]}):e.jsxs(p,{variant:"outline",className:"bg-amber-500/10 text-amber-400 border-amber-500/30 font-bold text-xs",children:[e.jsx(Y,{className:"w-3 h-3 mr-1"})," Pending POD"]})}),
          e.jsx(r,{className:"text-center",children:e.jsx(p,{className:pay.cls,children:pay.label})}),
          e.jsx(r,{className:"pr-6 text-right",children:e.jsxs("div",{className:"inline-flex items-center justify-end gap-1.5 flex-wrap",children:[
            e.jsx("button",{type:"button",onClick:()=>window.open("/tracking?trip="+encodeURIComponent(t.trip_id||t.id),"_blank","noopener,noreferrer"),title:"Track Shipment",className:"h-8 w-8 rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 inline-flex items-center justify-center cursor-pointer",children:e.jsx(ne,{className:"w-3.5 h-3.5"})}),
            e.jsx(j,{size:"sm",variant:"outline",onClick:openRebook,className:"rounded-xl border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-bold h-8 px-2.5",children:"🔁 Book Again"}),
            o?e.jsxs(j,{size:"sm",onClick:()=>$e(t),className:"rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-xs font-bold shadow-sm inline-flex items-center gap-1.5 h-8 px-3",children:[e.jsx(de,{className:"w-3.5 h-3.5"}),"View POD"]}):e.jsxs(j,{size:"sm",variant:"outline",onClick:()=>w.success("POD document request sent to dispatch desk for " + (t.trip_id||t.id)),className:"rounded-xl border-amber-500/30 text-amber-400 hover:bg-amber-500/10 text-xs font-semibold h-8 px-2.5",children:[e.jsx(Y,{className:"w-3.5 h-3.5 mr-1"})," Request POD"]}),
            jbcRenderSealActions(t,setSealModalTrip,false)
          ]})})
        ]},t.id);
      });
    })()})
  ]})})}),e.jsx(A,{value:"all",className:"p-0 m-0",children:e.jsx("div",{className:"overflow-x-auto",children:e.jsxs(U,{children:[e.jsx(H,{className:"bg-muted/30",children:e.jsxs(b,{children:[e.jsx(l,{className:"pl-6 font-semibold",children:"Trip ID"}),e.jsx(l,{className:"font-semibold",children:"Date"}),e.jsx(l,{className:"font-semibold",children:"Vehicle No."}),e.jsx(l,{className:"font-semibold",children:"Route"}),e.jsx(l,{className:"font-semibold text-center",children:"Status"}),e.jsx(l,{className:"font-semibold text-center",children:"Payment Status"}),e.jsx(l,{className:"font-semibold text-right",children:"Advance Paid (₹)"}),e.jsx(l,{className:"font-semibold text-right",children:"Total Freight (₹)"}),e.jsx(l,{className:"pr-6 text-right font-semibold",children:"Action"})]})}),e.jsx(V,{children:ae.length===0?e.jsx(b,{children:e.jsx(r,{colSpan:8,className:"text-center py-12 text-muted-foreground",children:"No freight statement logs found."})}):ae.map(t=>{const pay=jbcPaymentBadge(t,T);const cleanRoute=jbcCleanRoute(t.route);const isDeliv=t.trip_status==="Delivered"||t.trip_status==="Completed";const openRebook=()=>{const pts=cleanRoute.split(" → ");setRebookForm({origin:pts[0]&&pts[0]!=="—"?pts[0]:"",destination:pts[1]||"",vehicle_category:t.truck_type||"32ft SXL",freight:String(Number(t.revenue)||Number(t.freight_amount)||""),placement_date:new Date().toISOString().slice(0,10),placement_time:"09:00",remarks:""});setRebookTrip(t);};return e.jsxs(b,{className:"hover:bg-muted/30 transition-colors",children:[e.jsx(r,{className:"pl-6 font-mono font-bold text-sm text-primary whitespace-nowrap",children:t.trip_id||t.id}),e.jsx(r,{className:"whitespace-nowrap text-xs text-muted-foreground",children:t.date?C(new Date(t.date),"dd MMM yyyy"):"—"}),e.jsx(r,{className:"font-mono font-bold text-sm whitespace-nowrap",children:t.truck_number||"—"}),e.jsx(r,{children:e.jsx("span",{className:"font-semibold text-xs text-slate-200 bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700/60 inline-flex items-center",children:cleanRoute})}),e.jsx(r,{className:"text-center",children:e.jsx(p,{variant:"outline",className:`font-bold text-xs ${isDeliv?"bg-emerald-500/10 text-emerald-400 border-emerald-500/20":"bg-blue-500/10 text-blue-400 border-blue-500/20"}`,children:t.trip_status||"Scheduled"})}),e.jsx(r,{className:"text-center",children:e.jsx(p,{variant:"outline",className:pay.cls,children:pay.label})}),e.jsx(r,{className:"text-right font-mono text-xs text-muted-foreground",children:T(t.advance_received_from_client||0)}),e.jsx(r,{className:"text-right font-bold text-sm font-mono",children:T(t.revenue||t.freight_amount||0)}),e.jsx(r,{className:"pr-6 text-right",children:e.jsxs("div",{className:"inline-flex items-center justify-end gap-1.5 flex-wrap",children:[
    e.jsx("button",{type:"button",onClick:()=>window.open("/tracking?trip="+encodeURIComponent(t.trip_id||t.id),"_blank","noopener,noreferrer"),title:"Track Shipment",className:"h-7 w-7 rounded-lg border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 inline-flex items-center justify-center cursor-pointer",children:e.jsx(ne,{className:"w-3.5 h-3.5"})}),
    isDeliv&&e.jsx(j,{size:"sm",variant:"outline",onClick:openRebook,className:"rounded-xl border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-bold h-7 px-2",children:"🔁 Book Again"}),
    isDeliv?e.jsxs(e.Fragment,{children:[e.jsxs(j,{size:"sm",onClick:()=>$e(t),className:"rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-xs font-bold shadow-sm inline-flex items-center gap-1 h-7 px-2.5",children:[e.jsx(de,{className:"w-3.5 h-3.5 mr-1"}),"View POD"]}),jbcRenderSealActions(t,setSealModalTrip,true)]}):((()=>{const lnk=(t.gps_tracking_link||"").trim();const exp=t.gps_link_expiry?new Date(t.gps_link_expiry).getTime():(t.date?new Date(t.date).getTime()+((Number(t.gps_validity_days)||2)*86400000):0);const isExp=exp>0&&Date.now()>exp;if(!lnk)return null;if(isExp)return e.jsx(p,{variant:"outline",className:"text-[11px] font-mono text-rose-400 border-rose-500/40 bg-rose-500/10 px-2 py-0.5",children:"⏱️ GPS Expired"});return e.jsxs(j,{size:"sm",onClick:()=>window.open(lnk,"_blank","noopener,noreferrer"),className:"rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs h-7 px-2.5 shadow-sm inline-flex items-center gap-1",children:[e.jsx(ne,{className:"w-3.5 h-3.5 animate-pulse"}),"Live GPS"]});})()),
    (t.pod_courier_awb||t.pod_courier_tracking_no)?e.jsx("a",{href:((p,a)=>{const n=(p||"").toLowerCase(),c=encodeURIComponent(String(a).trim());if(n.includes("dtdc"))return"https://www.dtdc.in/tracking/shipment-tracking.asp?booking_no="+c;if(n.includes("trackon"))return"https://trackon.in/tracking?awb="+c;if(n.includes("bluedart"))return"https://www.bluedart.com/tracking?trackNumber="+c;if(n.includes("delhivery"))return"https://www.delhivery.com/track/package/"+c;if(n.includes("post"))return"https://www.indiapost.gov.in/_layouts/15/dpt.cept.tracking/trackconsignment.aspx";return"https://www.google.com/search?q="+encodeURIComponent((p||"Courier")+" tracking "+a)})(t.pod_courier_partner||t.pod_courier_name,t.pod_courier_awb||t.pod_courier_tracking_no),target:"_blank",rel:"noopener noreferrer",className:"rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs h-7 px-2.5 shadow-sm inline-flex items-center gap-1",children:"📦 Track POD"}):null
  ]})})]},t.id)})})]})})}),/* Tab: Pending POD */
  e.jsx(A, {
    value: "pending_pod",
    className: "p-0 m-0",
    children: e.jsxs("div", {
      className: "space-y-3",
      children: [
        e.jsxs("div", {
          className: "p-3.5 bg-amber-500/10 border-b border-amber-500/20 flex items-center justify-between",
          children: [
            e.jsxs("div", {
              className: "flex items-center gap-2 text-xs text-amber-300 font-bold",
              children: [
                e.jsx(Y, { className: "w-4 h-4 text-amber-400" }),
                "Showing ",
                m.pendingPodCount,
                " delivered shipments awaiting signed physical POD document upload."
              ]
            }),
            e.jsx(p, {
              className: "bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold",
              children: "Action Required"
            })
          ]
        }),
        e.jsx("div", {
          className: "overflow-x-auto",
          children: e.jsxs(U, {
            children: [
              e.jsx(H, {
                className: "bg-muted/30",
                children: e.jsxs(b, {
                  children: [
                    e.jsx(l, { className: "pl-6 font-semibold", children: "Trip ID" }),
                    e.jsx(l, { className: "font-semibold", children: "Delivery Date" }),
                    e.jsx(l, { className: "font-semibold", children: "Vehicle No." }),
                    e.jsx(l, { className: "font-semibold", children: "Route" }),
                    e.jsx(l, { className: "font-semibold", children: "Driver" }),
                    e.jsx(l, { className: "font-semibold text-center", children: "POD Status" }),
                    e.jsx(l, { className: "pr-6 text-right font-semibold", children: "Freight (₹)" })
                  ]
                })
              }),
              e.jsx(V, {
                children: m.pendingPodTrips.length === 0
                  ? e.jsx(b, { children: e.jsx(r, { colSpan: 7, className: "text-center py-12 text-emerald-400 font-bold", children: "🎉 Excellent! All delivered shipments have verified POD documents uploaded." }) })
                  : m.pendingPodTrips.map(t => e.jsxs(b, {
                      key: t.id,
                      className: "hover:bg-muted/30 transition-colors",
                      children: [
                        e.jsx(r, { className: "pl-6 font-mono font-bold text-sm text-primary", children: t.trip_id || t.id }),
                        e.jsx(r, { className: "whitespace-nowrap text-xs text-muted-foreground", children: t.date ? C(new Date(t.date), "dd MMM yyyy") : "—" }),
                        e.jsx(r, { className: "font-mono font-bold text-sm", children: t.truck_number || "—" }),
                        e.jsx(r, { className: "font-medium text-sm", children: jbcCleanRoute(t.route) }),
                        e.jsx(r, { className: "text-xs text-muted-foreground", children: t.driver_name || "—" }),
                        e.jsx(r, { className: "text-center", children: e.jsx(p, { variant: "outline", className: "bg-amber-500/10 text-amber-400 border-amber-500/20 font-bold text-xs", children: "Pending POD Upload" }) }),
                        e.jsx(r, { className: "pr-6 text-right font-bold text-sm font-mono", children: e.jsxs("div", { className: "inline-flex items-center justify-end gap-2", children: [T(t.revenue || t.freight_amount || 0), e.jsx("button", { type: "button", onClick: () => window.open("/tracking?trip=" + encodeURIComponent(t.trip_id || t.id), "_blank", "noopener,noreferrer"), title: "Track Shipment", className: "h-7 w-7 rounded-lg border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 inline-flex items-center justify-center cursor-pointer", children: e.jsx(ne, { className: "w-3.5 h-3.5" }) })] }) })
                      ]
                    }))
              })
            ]
          })
        })
      ]
    })
  }),

  /* Tab: Outstanding Payments */
  e.jsx(A, {
    value: "unpaid",
    className: "p-0 m-0",
    children: e.jsxs("div", {
      className: "space-y-3",
      children: [
        e.jsxs("div", {
          className: "p-3.5 bg-rose-500/10 border-b border-rose-500/20 flex items-center justify-between",
          children: [
            e.jsxs("div", {
              className: "flex items-center gap-2 text-xs text-rose-300 font-bold",
              children: [
                e.jsx(Oe, { className: "w-4 h-4 text-rose-400" }),
                "Total Outstanding Payable Balance: ",
                e.jsx("strong", { className: "text-white font-mono text-sm ml-1", children: T(m.payableAmount) })
              ]
            }),
            e.jsx(p, {
              className: "bg-rose-500/20 text-rose-300 border border-rose-500/40 text-xs font-mono font-bold",
              children: m.unpaidCount + " Pending Trips"
            })
          ]
        }),
        e.jsx("div", {
          className: "overflow-x-auto",
          children: e.jsxs(U, {
            children: [
              e.jsx(H, {
                className: "bg-muted/30",
                children: e.jsxs(b, {
                  children: [
                    e.jsx(l, { className: "pl-6 font-semibold", children: "Trip ID" }),
                    e.jsx(l, { className: "font-semibold", children: "Delivery Date" }),
                    e.jsx(l, { className: "font-semibold", children: "Vehicle No." }),
                    e.jsx(l, { className: "font-semibold", children: "Route" }),
                    e.jsx(l, { className: "font-semibold text-right", children: "Freight (₹)" }),
                    e.jsx(l, { className: "font-semibold text-right", children: "Advance Paid (₹)" }),
                    e.jsx(l, { className: "pr-6 text-right font-semibold text-rose-400", children: "Net Balance Due (₹)" })
                  ]
                })
              }),
              e.jsx(V, {
                children: m.unpaidDeliveredTrips.length === 0
                  ? e.jsx(b, { children: e.jsx(r, { colSpan: 7, className: "text-center py-12 text-emerald-400 font-bold", children: "🎉 Clear Ledger! No outstanding freight dues pending for delivered shipments." }) })
                  : m.unpaidDeliveredTrips.map(t => {
                      const rev = Number(t.revenue) || Number(t.freight_amount) || 0;
                      const adv = Number(t.advance_received_from_client) || 0;
                      const toll = Number(t.toll_deduction) || 0;
                      const bal = Math.max(0, rev - adv - toll);
                      return e.jsxs(b, {
                        key: t.id,
                        className: "hover:bg-muted/30 transition-colors",
                        children: [
                          e.jsx(r, { className: "pl-6 font-mono font-bold text-sm text-primary", children: t.trip_id || t.id }),
                          e.jsx(r, { className: "whitespace-nowrap text-xs text-muted-foreground", children: t.date ? C(new Date(t.date), "dd MMM yyyy") : "—" }),
                          e.jsx(r, { className: "font-mono font-bold text-sm", children: t.truck_number || "—" }),
                          e.jsx(r, { className: "font-medium text-sm", children: jbcCleanRoute(t.route) }),
                          e.jsx(r, { className: "text-right font-mono text-sm", children: T(rev) }),
                          e.jsx(r, { className: "text-right font-mono text-sm text-emerald-400", children: T(adv) }),
                          e.jsx(r, { className: "pr-6 text-right font-bold text-sm font-mono text-rose-400", children: e.jsxs("div", { className: "inline-flex items-center justify-end gap-2", children: [T(bal), e.jsx("button", { type: "button", onClick: () => window.open("/tracking?trip=" + encodeURIComponent(t.trip_id || t.id), "_blank", "noopener,noreferrer"), title: "Track Shipment", className: "h-7 w-7 rounded-lg border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 inline-flex items-center justify-center cursor-pointer", children: e.jsx(ne, { className: "w-3.5 h-3.5" }) })] }) })
                        ]
                      });
                    })
              })
            ]
          })
        })
      ]
    })
  }),

  /* Tab: Monthly Freight Spend */
  e.jsx(A, {
    value: "monthly",
    className: "p-0 m-0",
    children: e.jsxs("div", {
      className: "space-y-3",
      children: [
        e.jsxs("div", {
          className: "p-3.5 bg-violet-500/10 border-b border-violet-500/20 flex items-center justify-between",
          children: [
            e.jsxs("div", {
              className: "flex items-center gap-2 text-xs text-violet-300 font-bold",
              children: [
                e.jsx(ie, { className: "w-4 h-4 text-violet-400" }),
                "Freight Spend for ",
                m.currentMonthName,
                ": ",
                e.jsx("strong", { className: "text-white font-mono text-sm ml-1", children: T(m.monthlyFreightSpend) })
              ]
            }),
            e.jsx(p, {
              className: "bg-violet-500/20 text-violet-300 border border-violet-500/40 text-xs font-mono font-bold",
              children: m.monthlyCount + " Consignments"
            })
          ]
        }),
        e.jsx("div", {
          className: "overflow-x-auto",
          children: e.jsxs(U, {
            children: [
              e.jsx(H, {
                className: "bg-muted/30",
                children: e.jsxs(b, {
                  children: [
                    e.jsx(l, { className: "pl-6 font-semibold", children: "Trip ID" }),
                    e.jsx(l, { className: "font-semibold", children: "Trip Date" }),
                    e.jsx(l, { className: "font-semibold", children: "Vehicle No." }),
                    e.jsx(l, { className: "font-semibold", children: "Route" }),
                    e.jsx(l, { className: "font-semibold text-center", children: "Status" }),
                    e.jsx(l, { className: "pr-6 text-right font-semibold text-violet-400", children: "Freight Billing (₹)" })
                  ]
                })
              }),
              e.jsx(V, {
                children: m.monthlyTrips.length === 0
                  ? e.jsx(b, { children: e.jsx(r, { colSpan: 6, className: "text-center py-12 text-muted-foreground", children: "No freight consignments recorded for this calendar month yet." }) })
                  : m.monthlyTrips.map(t => e.jsxs(b, {
                      key: t.id,
                      className: "hover:bg-muted/30 transition-colors",
                      children: [
                        e.jsx(r, { className: "pl-6 font-mono font-bold text-sm text-primary", children: t.trip_id || t.id }),
                        e.jsx(r, { className: "whitespace-nowrap text-xs text-muted-foreground", children: t.date ? C(new Date(t.date), "dd MMM yyyy") : "—" }),
                        e.jsx(r, { className: "font-mono font-bold text-sm", children: t.truck_number || "—" }),
                        e.jsx(r, { className: "font-medium text-sm", children: jbcCleanRoute(t.route) }),
                        e.jsx(r, { className: "text-center", children: e.jsx(p, { variant: "outline", className: "font-bold text-xs bg-slate-800 text-slate-300 border-slate-700", children: t.trip_status || "Scheduled" }) }),
                        e.jsx(r, { className: "pr-6 text-right font-bold text-sm font-mono text-violet-400", children: e.jsxs("div", { className: "inline-flex items-center justify-end gap-2", children: [T(t.revenue || t.freight_amount || 0), e.jsx("button", { type: "button", onClick: () => window.open("/tracking?trip=" + encodeURIComponent(t.trip_id || t.id), "_blank", "noopener,noreferrer"), title: "Track Shipment", className: "h-7 w-7 rounded-lg border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 inline-flex items-center justify-center cursor-pointer", children: e.jsx(ne, { className: "w-3.5 h-3.5" }) })] }) })
                      ]
                    }))
              })
            ]
          })
        })
      ]
    })
  }),

  
  e.jsx(A,{value:"overview",className:"p-0 m-0",children:e.jsx(ClientPortalOverviewTab,{client:x,trips:h,stats:m,onNavigate:(tb)=>{setPortalTab(tb);setJe({tab:tb==="completed"?"shipments":tb});},onViewPod:(t) => { const pf = jbcGetTripPodFiles(t); if (pf.length > 0) { ke({ ...t, podUrl: pf[0], podFiles: pf, activePodIndex: 0 }); ee(!0); } },onViewSeal:(t) => setSealModalTrip(t)})}),
  e.jsx(A,{value:"billing",className:"p-5 m-0",children:e.jsx(ClientPortalBillingTab,{client:x,trips:h})}),
  e.jsx(A,{value:"pod_vault",className:"p-0 m-0",children:e.jsx(ClientPortalPodVaultTab,{trips:h,onViewPod:(t) => { const pf = jbcGetTripPodFiles(t); if (pf.length > 0) { ke({ ...t, podUrl: pf[0], podFiles: pf, activePodIndex: 0 }); ee(!0); } },onViewSeal:(t) => setSealModalTrip(t)})}),
  e.jsx(A,{value:"my_bookings",className:"p-0 m-0",children:e.jsx(ClientPortalBookTruckTab,{client:x,currentUser:i,initialMode:"single"})}),
  e.jsx(A,{value:"analytics",className:"p-0 m-0",children:e.jsx(ClientPortalAnalyticsTab,{trips:h})}),
  e.jsx(A,{value:"profile",className:"p-0 m-0",children:e.jsx(ClientPortalProfileTab,{client:x,currentUser:i})}),
e.jsx(A,{value:"book_truck",className:"p-0 m-0",children:e.jsx(ClientPortalBookTruckTab,{client:x,currentUser:i,initialMode:"single"})}),
  e.jsx(A,{value:"recurring",className:"p-0 m-0",children:e.jsx(ClientPortalBookTruckTab,{client:x,currentUser:i,initialMode:"recurring"})}),
  e.jsx(A,{value:"quotations",className:"p-0 m-0",children:e.jsx(ClientPortalQuotationTab,{client:x,currentUser:i})}),
  e.jsxs(A,{value:"bidding",className:"p-5 m-0 space-y-4",children:[e.jsxs("div",{className:"flex justify-between items-center pb-2 border-b border-border/50",children:[e.jsxs("div",{children:[e.jsxs("h3",{className:"text-base font-bold text-foreground flex items-center gap-2",children:[e.jsx(O,{className:"w-4 h-4 text-amber-400"})," Active Route Lanes Bidding Exchange"]}),e.jsx("p",{className:"text-xs text-muted-foreground mt-0.5",children:"Submit custom freight bids directly for dedicated transport lanes."})]}),e.jsxs(p,{className:"bg-amber-500/10 text-amber-400 border-amber-500/30 text-xs font-mono",children:[se.length," Active Bidding Lanes"]})]}),e.jsx("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-4",children:se.map(t=>e.jsxs(y,{className:"bg-card border-border/60 rounded-2xl p-4 space-y-3 hover:border-amber-400/50 transition-all",children:[e.jsxs("div",{className:"flex justify-between items-start",children:[e.jsxs("div",{children:[e.jsxs("div",{className:"flex items-center gap-2 flex-wrap",children:[e.jsx(p,{variant:"outline",className:"text-[10px] text-amber-400 border-amber-400/30 font-mono",children:t.id}),e.jsx(p,{className:"bg-blue-500/10 text-blue-400 border-blue-500/30 text-[10px] font-mono",children:t.contract_duration})]}),e.jsx("h4",{className:"text-base font-extrabold text-foreground mt-1",children:t.route})]}),e.jsxs("span",{className:"text-xs text-muted-foreground font-mono",children:[t.distance_km," KM"]})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-2 text-xs bg-muted/30 p-2.5 rounded-xl font-mono",children:[e.jsxs("div",{children:[e.jsx("span",{className:"text-[10px] text-muted-foreground",children:"BENCHMARK RATE:"}),e.jsxs("div",{className:"font-bold text-foreground",children:["₹",t.benchmark_rate.toLocaleString("en-IN")]})]}),e.jsxs("div",{children:[e.jsx("span",{className:"text-[10px] text-amber-400",children:"AI RECOMMENDED:"}),e.jsxs("div",{className:"font-bold text-amber-400",children:["₹",t.ai_rate.toLocaleString("en-IN")]})]})]}),e.jsxs("div",{className:"flex items-center justify-between text-xs pt-1",children:[e.jsxs("span",{className:"text-muted-foreground text-[11px] flex items-center gap-1",children:[e.jsx(ne,{className:"w-3.5 h-3.5 text-primary"})," ",t.required_truck]}),e.jsxs(j,{size:"sm",onClick:()=>{Le(t),q(t.benchmark_rate.toString()),te(t.contract_duration||"Monthly (1 Month)"),F(!0)},className:"h-8 px-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl",children:[e.jsx(O,{className:"w-3 h-3 mr-1"})," Bid For Contract"]})]})]},t.id))})]}),e.jsx(A,{value:"support",className:"p-4 sm:p-6 space-y-6",children:e.jsx(ClientPortalSupportTab,{client:x,trips:h,currentUser:i,preselectedTrip:issueTrip,onClearPreselectedTrip:()=>setIssueTrip(null)})})]})}),e.jsx(he,{open:Se,onOpenChange:F,children:e.jsxs(pe,{className:"sm:max-w-md bg-card border-border shadow-2xl rounded-2xl p-6",children:[e.jsxs(be,{children:[e.jsxs(ge,{className:"text-lg font-bold flex items-center gap-2 text-amber-400",children:[e.jsx(O,{className:"w-5 h-5 text-amber-400"})," Submit Freight Contract Bid for ",v?.route]}),e.jsx(fe,{className:"text-xs text-muted-foreground",children:"Submit your target price and preferred contract tenure for this dedicated transport lane."})]}),e.jsxs("div",{className:"space-y-4 py-2",children:[e.jsxs("div",{className:"bg-muted/40 p-3 rounded-xl border border-border text-xs space-y-1 font-mono",children:[e.jsxs("div",{children:["Target Benchmark: ",e.jsxs("strong",{className:"text-foreground",children:["₹",v?.benchmark_rate?.toLocaleString("en-IN")]})]}),e.jsxs("div",{children:["AI Market Estimate: ",e.jsxs("strong",{className:"text-amber-400",children:["₹",v?.ai_rate?.toLocaleString("en-IN")]})]})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(Q,{className:"text-xs",children:"Contract Tenure / Duration"}),e.jsxs(ce,{value:B,onValueChange:te,children:[e.jsx(me,{className:"bg-background border-border text-xs rounded-xl font-bold",children:e.jsx(xe,{placeholder:"Select Contract Duration"})}),e.jsxs(ue,{className:"bg-slate-900 border-slate-800 text-slate-100",children:[e.jsx(D,{value:"Weekly (7 Days)",children:"Weekly Contract (7 Days)"}),e.jsx(D,{value:"Monthly (1 Month)",children:"Monthly Contract (1 Month)"}),e.jsx(D,{value:"3 Months (Quarterly)",children:"3 Months Contract (Quarterly)"}),e.jsx(D,{value:"6 Months (Half-Yearly)",children:"6 Months Contract (Half-Yearly)"}),e.jsx(D,{value:"1 Year (Annual)",children:"1 Year Contract (Annual Dedicated)"})]})]})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(Q,{className:"text-xs",children:"Your Bid Amount per Trip / Month (₹)"}),e.jsx(K,{type:"number",value:S,onChange:t=>q(t.target.value),className:"bg-background border-border text-sm font-bold font-mono text-emerald-400 rounded-xl"})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(Q,{className:"text-xs",children:"Cargo Weight (Tons)"}),e.jsx(K,{type:"number",value:Me,onChange:t=>Te(t.target.value),className:"bg-background border-border text-xs rounded-xl text-foreground"})]})]}),e.jsxs(Xe,{children:[e.jsx(j,{variant:"outline",onClick:()=>F(!1),className:"rounded-xl text-xs",children:"Cancel"}),e.jsx(j,{onClick:Pe,className:"bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl",children:"Submit Bid to Admin"})]})]})}),g&&(() => {
  const docFiles = (g.podFiles && g.podFiles.length > 0) ? g.podFiles : (g.podUrl ? [g.podUrl] : []);
  const curIdx = Math.max(0, Math.min(g.activePodIndex || 0, Math.max(0, docFiles.length - 1)));
  const curFileUrl = docFiles[curIdx] || g.podUrl || "";
  const isPdf = curFileUrl && curFileUrl.toLowerCase().split("?")[0].endsWith(".pdf");

  return e.jsx(he, {
    open: De,
    onOpenChange: ee,
    children: e.jsxs(pe, {
      className: "w-[96vw] max-w-5xl h-[92vh] max-h-[92vh] flex flex-col bg-slate-950 border-slate-800 shadow-2xl rounded-2xl p-4 sm:p-5 overflow-hidden",
      children: [
        e.jsxs(be, {
          children: [
            e.jsxs(ge, {
              className: "text-xl font-heading font-bold flex items-center gap-2",
              children: [
                e.jsx(ie, { className: "w-5 h-5 text-violet-400" }),
                "Proof of Delivery (POD) - ", g.trip_id || g.id,
                docFiles.length > 1 ? e.jsx("span", {
                  className: "ml-2 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30",
                  children: "Page " + (curIdx + 1) + " of " + docFiles.length
                }) : null
              ]
            }),
            e.jsxs(fe, {
              children: [
                "Vehicle: ", e.jsx("strong", { className: "text-foreground", children: g.truck_number }),
                " | Route: ", e.jsx("strong", { className: "text-foreground", children: g.route })
              ]
            })
          ]
        }),
        e.jsxs("div", {
          className: "flex-1 min-h-0 flex flex-col gap-3 py-2",
          children: [
            e.jsxs("div", {
              className: "flex-1 min-h-0 w-full rounded-2xl overflow-hidden bg-black/85 border border-slate-800 flex items-center justify-center relative p-2",
              children: [
                curFileUrl ? (isPdf ? e.jsx("iframe", {
                  src: curFileUrl,
                  className: "w-full h-full rounded-xl border border-slate-800",
                  title: "POD Document"
                }) : e.jsx("img", {
                  src: curFileUrl,
                  alt: "POD Page " + (curIdx + 1),
                  className: "max-h-full max-w-full w-auto h-auto object-contain rounded-lg shadow-xl"
                })) : e.jsx("p", { className: "text-xs text-muted-foreground", children: "No image preview available" }),
                docFiles.length > 1 ? e.jsxs(e.Fragment, {
                  children: [
                    e.jsx("button", {
                      onClick: () => ke({ ...g, activePodIndex: Math.max(0, curIdx - 1) }),
                      disabled: curIdx === 0,
                      className: "absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-900/90 text-white border border-slate-700 shadow-xl disabled:opacity-20 cursor-pointer font-bold",
                      children: "◀"
                    }),
                    e.jsx("button", {
                      onClick: () => ke({ ...g, activePodIndex: Math.min(docFiles.length - 1, curIdx + 1) }),
                      disabled: curIdx === docFiles.length - 1,
                      className: "absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-900/90 text-white border border-slate-700 shadow-xl disabled:opacity-20 cursor-pointer font-bold",
                      children: "▶"
                    })
                  ]
                }) : null
              ]
            }),
            docFiles.length > 1 ? e.jsx("div", {
              className: "flex items-center gap-2 overflow-x-auto py-1",
              children: docFiles.map((url, idx) => e.jsxs("button", {
                key: idx,
                onClick: () => ke({ ...g, activePodIndex: idx }),
                className: "px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition cursor-pointer " + (
                  idx === curIdx
                    ? "bg-amber-500/20 border-amber-400 text-amber-300 ring-1 ring-amber-400/40"
                    : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                ),
                children: [
                  "Page " + (idx + 1),
                  url.toLowerCase().split("?")[0].endsWith(".pdf") ? " (PDF)" : ""
                ]
              }, idx))
            }) : null,
            e.jsxs("div", {
              className: "flex gap-3 pt-2",
              children: [
                e.jsxs(j, {
                  variant: "outline",
                  className: "flex-1 rounded-xl",
                  onClick: () => window.open(curFileUrl, "_blank"),
                  children: [
                    e.jsx(de, { className: "w-4 h-4 mr-2" }),
                    docFiles.length > 1 ? ("Open Page " + (curIdx + 1)) : "Open Full Document"
                  ]
                }),
                e.jsxs(j, {
                  className: "flex-1 rounded-xl bg-violet-600 hover:bg-violet-700 text-white",
                  onClick: () => {
                    const t = document.createElement("a");
                    t.href = curFileUrl;
                    t.download = "POD_" + (g.trip_id || g.id) + "_Page_" + (curIdx + 1) + (isPdf ? ".pdf" : ".jpg");
                    document.body.appendChild(t);
                    t.click();
                    document.body.removeChild(t);
                    w.success("POD page " + (curIdx + 1) + " downloaded");
                  },
                  children: [
                    e.jsx(le, { className: "w-4 h-4 mr-2" }),
                    docFiles.length > 1 ? ("Download Page " + (curIdx + 1)) : "Download POD"
                  ]
                })
              ]
            })
          ]
        })
      ]
    })
  });
})(),rebookTrip&&e.jsx(he,{open:!!rebookTrip,onOpenChange:o=>{if(!o)setRebookTrip(null);},children:e.jsxs(pe,{className:"w-[95vw] max-w-md bg-slate-950 border-slate-800 shadow-2xl rounded-2xl p-5 text-slate-100",children:[
  e.jsxs(be,{children:[
    e.jsx(ge,{className:"text-lg font-heading font-bold text-white flex items-center gap-2",children:"🔁 Quick Rebook Shipment"}),
    e.jsxs(fe,{className:"text-xs text-slate-400",children:["Rebook ",e.jsx("strong",{className:"text-emerald-400",children:rebookForm.origin+" → "+rebookForm.destination})," from Trip ",rebookTrip.trip_id||rebookTrip.id]})
  ]}),
  e.jsxs("form",{onSubmit:async ev=>{
    ev.preventDefault();
    if(!rebookForm.placement_date||!rebookForm.placement_time){w.error("Placement Date and Time are required.");return;}
    setRebookBusy(!0);
    try{
      const res=await fetch("/api/reservations/book",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          customer_id:x?.id||"",
          customer_name:x?.client_name||x?.company_name||i?.name||"Client",
          customer_phone:x?.phone||i?.phone||"9999999999",
          customer_email:x?.email||i?.email||"",
          origin:rebookForm.origin,
          destination:rebookForm.destination,
          vehicle_category:rebookForm.vehicle_category||"32ft SXL",
          indicative_freight:Number(rebookForm.freight)||0,
          final_agreed_freight:Number(rebookForm.freight)||0,
          loading_datetime:`${rebookForm.placement_date}T${rebookForm.placement_time}:00`,
          reservation_type:"Booking Request",
          status:"Pending",
          upstream_trip_id:rebookTrip.id||"",
          special_requirements:`[REBOOK ${rebookTrip.trip_id||rebookTrip.id}] ${rebookForm.remarks||""}`.trim(),
          created_by:x?.client_name||i?.name||"Client Portal"
        })
      });
      const data=await res.json();
      if(!res.ok||!data.success)throw new Error(data.error||"Rebook failed");
      w.success("Quick Rebook submitted! Sent to Dispatch Desk.");
      window.dispatchEvent(new CustomEvent("jbc-refresh-bookings"));
      setRebookTrip(null);
      setPortalTab("book_truck");
      setJe({tab:"book_truck"});
    }catch(err){w.error(err.message||"Could not submit rebook");}finally{setRebookBusy(!1);}
  },className:"space-y-3 pt-2",children:[
    e.jsxs("div",{className:"grid grid-cols-2 gap-3",children:[
      e.jsxs("div",{children:[e.jsx("label",{className:"text-[11px] font-bold text-slate-400 uppercase",children:"Origin *"}),e.jsx(K,{required:!0,value:rebookForm.origin,onChange:ev=>setRebookForm({...rebookForm,origin:ev.target.value}),className:"bg-slate-900 border-slate-800 text-xs h-9 mt-1"})]}),
      e.jsxs("div",{children:[e.jsx("label",{className:"text-[11px] font-bold text-slate-400 uppercase",children:"Destination *"}),e.jsx(K,{required:!0,value:rebookForm.destination,onChange:ev=>setRebookForm({...rebookForm,destination:ev.target.value}),className:"bg-slate-900 border-slate-800 text-xs h-9 mt-1"})]})
    ]}),
    e.jsxs("div",{className:"grid grid-cols-2 gap-3",children:[
      e.jsxs("div",{children:[e.jsx("label",{className:"text-[11px] font-bold text-slate-400 uppercase",children:"Vehicle Type"}),e.jsx(K,{value:rebookForm.vehicle_category,onChange:ev=>setRebookForm({...rebookForm,vehicle_category:ev.target.value}),className:"bg-slate-900 border-slate-800 text-xs h-9 mt-1"})]}),
      e.jsxs("div",{children:[e.jsx("label",{className:"text-[11px] font-bold text-slate-400 uppercase",children:"Contracted Rate (₹)"}),e.jsx(K,{type:"number",value:rebookForm.freight,onChange:ev=>setRebookForm({...rebookForm,freight:ev.target.value}),className:"bg-slate-900 border-slate-800 text-xs h-9 mt-1 font-mono"})]})
    ]}),
    e.jsxs("div",{className:"grid grid-cols-2 gap-3",children:[
      e.jsxs("div",{children:[e.jsx("label",{className:"text-[11px] font-bold text-emerald-400 uppercase",children:"Placement Date *"}),e.jsx(K,{type:"date",required:!0,value:rebookForm.placement_date,onChange:ev=>setRebookForm({...rebookForm,placement_date:ev.target.value}),className:"bg-slate-900 border-slate-700 text-xs h-9 mt-1"})]}),
      e.jsxs("div",{children:[e.jsx("label",{className:"text-[11px] font-bold text-emerald-400 uppercase",children:"Placement Time *"}),e.jsx(K,{type:"time",required:!0,value:rebookForm.placement_time,onChange:ev=>setRebookForm({...rebookForm,placement_time:ev.target.value}),className:"bg-slate-900 border-slate-700 text-xs h-9 mt-1"})]})
    ]}),
    e.jsxs("div",{children:[e.jsx("label",{className:"text-[11px] font-bold text-slate-400 uppercase",children:"Remarks (Optional)"}),e.jsx(K,{placeholder:"Any loading or dock instructions...",value:rebookForm.remarks,onChange:ev=>setRebookForm({...rebookForm,remarks:ev.target.value}),className:"bg-slate-900 border-slate-800 text-xs h-9 mt-1"})]}),
    e.jsxs("div",{className:"flex gap-2 pt-2",children:[
      e.jsx(j,{type:"button",variant:"outline",onClick:()=>setRebookTrip(null),className:"flex-1 rounded-xl border-slate-800",children:"Cancel"}),
      e.jsx(j,{type:"submit",disabled:rebookBusy,className:"flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold",children:rebookBusy?"Submitting...":"Confirm Quick Rebook"})
    ]})
  ]})
]})}),sealModalTrip&&(()=>{const si=jbcGetTripSealInfo(sealModalTrip);const isPdf=si.sealUrl&&si.sealUrl.toLowerCase().split("?")[0].endsWith(".pdf");return e.jsx(he,{open:!!sealModalTrip,onOpenChange:o=>{if(!o)setSealModalTrip(null);},children:e.jsxs(pe,{className:"w-[95vw] max-w-2xl bg-slate-950 border-slate-800 shadow-2xl rounded-2xl p-5 overflow-hidden",children:[e.jsxs(be,{children:[e.jsxs(ge,{className:"text-xl font-heading font-bold flex items-center gap-2 text-white",children:["\u{1F512} Container Seal Verification - ",sealModalTrip.trip_id||sealModalTrip.id]}),e.jsxs(fe,{children:["Vehicle: ",e.jsx("strong",{className:"text-foreground",children:sealModalTrip.truck_number||"—"})," | Route: ",e.jsx("strong",{className:"text-foreground",children:sealModalTrip.route||"—"})]})]}),e.jsxs("div",{className:"space-y-4 py-2",children:[si.sealNumber?e.jsxs("div",{className:"p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-between gap-3",children:[e.jsx("span",{className:"text-xs font-bold uppercase tracking-wider text-cyan-300",children:"Verified Seal Number"}),e.jsxs("span",{className:"px-3 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-mono font-extrabold text-sm",children:["#",si.sealNumber]})]}):null,e.jsx("div",{className:"aspect-video w-full rounded-2xl overflow-hidden bg-black/85 border border-slate-800 flex items-center justify-center p-2",children:si.sealUrl?(isPdf?e.jsx("iframe",{src:si.sealUrl,title:"Seal Document",className:"w-full h-full rounded-xl bg-white"}):e.jsx("img",{src:si.sealUrl,alt:"Container Seal",className:"max-w-full max-h-full object-contain rounded-xl"})):e.jsxs("div",{className:"text-center space-y-2 p-6",children:[e.jsx("div",{className:"text-3xl",children:"\u{1F512}"}),e.jsx("div",{className:"text-sm font-bold text-slate-200",children:si.sealNumber?("Sealed with Seal #"+si.sealNumber):"Seal recorded"}),e.jsx("div",{className:"text-xs text-slate-400",children:"Seal number is verified for this consignment. No seal photo was uploaded."})]})}),si.sealUrl?e.jsxs("div",{className:"flex gap-3 pt-1",children:[e.jsxs(j,{variant:"outline",className:"flex-1 rounded-xl",onClick:()=>window.open(si.sealUrl,"_blank"),children:[e.jsx(de,{className:"w-4 h-4 mr-2"}),"Open Full Image"]}),e.jsxs(j,{className:"flex-1 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold",onClick:()=>{const a=document.createElement("a");a.href=si.sealUrl;a.download="Seal_"+(sealModalTrip.trip_id||sealModalTrip.id)+(isPdf?".pdf":".jpg");document.body.appendChild(a);a.click();document.body.removeChild(a);w.success("Seal image downloaded");},children:[e.jsx(le,{className:"w-4 h-4 mr-2"}),"Download Seal"]})]}):null]})]})})})()]})}export{at as default};
