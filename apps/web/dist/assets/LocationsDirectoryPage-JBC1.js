import { r as d } from "./vendor-react-Bs5V2qFE.js";

const h = d.createElement;

const CATEGORIES = [
  { id: "ALL", label: "All Places", color: "#1a73e8" },
  { id: "WAREHOUSE", label: "Warehouses", color: "#4f46e5" },
  { id: "INDUSTRY", label: "Industries", color: "#7c3aed" },
  { id: "HUB", label: "Hubs", color: "#d97706" },
  { id: "FUEL_PUMP", label: "Fuel Pumps", color: "#0891b2" },
  { id: "SERVICE_CENTER", label: "Service Centers", color: "#e11d48" },
  { id: "CLIENT_SITE", label: "Client Sites", color: "#059669" }
];

const CAT_META = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

const CAT_ICON_PATHS = {
  ALL: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  WAREHOUSE: '<path d="M3 10L12 4l9 6v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10z"/><path d="M8 21v-7h8v7M9 11h6"/>',
  INDUSTRY: '<path d="M2 21V9l6 4V9l6 4V6h3v15H2z"/><path d="M17 6l1-3h2l1 3"/><path d="M6 17h2M11 17h2"/>',
  HUB: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  FUEL_PUMP: '<path d="M4 20V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v15M3 20h13M7 7h5v4H7z"/><path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-2-2"/>',
  SERVICE_CENTER: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4l-5.6 5.6a1.5 1.5 0 1 0 2.1 2.1l5.6-5.6a4 4 0 0 0 5.4-5.4l-2.2 2.2-2.1-2.1 2.2-2.2z"/>',
  CLIENT_SITE: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 10h4a1 1 0 0 1 1 1v10M8 7h4M8 11h4M8 15h4M2 21h20"/>'
};

function CategorySvg({ category, size = 14, color = "currentColor" }) {
  const path = CAT_ICON_PATHS[category] || CAT_ICON_PATHS.WAREHOUSE;
  return h("svg", {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    dangerouslySetInnerHTML: { __html: path }
  });
}

const DAYS = [
  { key: "sun", label: "Sun" },
  { key: "mon", label: "Mon" },
  { key: "tue", label: "Tue" },
  { key: "wed", label: "Wed" },
  { key: "thu", label: "Thu" },
  { key: "fri", label: "Fri" },
  { key: "sat", label: "Sat" }
];

const DEFAULT_HOURS = {
  mon: { open: "09:00", close: "19:00", closed: false },
  tue: { open: "09:00", close: "19:00", closed: false },
  wed: { open: "09:00", close: "19:00", closed: false },
  thu: { open: "09:00", close: "19:00", closed: false },
  fri: { open: "09:00", close: "19:00", closed: false },
  sat: { open: "09:00", close: "17:00", closed: false },
  sun: { open: "09:00", close: "17:00", closed: true }
};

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

function formatHaltingMins(mins) {
  const m = Math.max(0, Math.round(Number(mins) || 0));
  if (m === 0) return "0 mins";
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  if (hrs > 0 && rem > 0) return `${hrs} hr${hrs > 1 ? "s" : ""} ${rem} mins`;
  if (hrs > 0) return `${hrs} hr${hrs > 1 ? "s" : ""}`;
  return `${rem} mins`;
}

function computeOpenStatus(operatingHours) {
  const hrs = operatingHours || DEFAULT_HOURS;
  const now = new Date();
  const dayKey = DAYS[now.getDay()].key;
  const today = hrs[dayKey];
  if (!today || today.closed) {
    return { isOpen: false, label: "Closed Today", detail: "Closed on " + DAYS[now.getDay()].label };
  }
  const [oh, om] = String(today.open || "09:00").split(":").map(Number);
  const [ch, cm] = String(today.close || "19:00").split(":").map(Number);
  const curMins = now.getHours() * 60 + now.getMinutes();
  const openMins = (oh || 0) * 60 + (om || 0);
  const closeMins = (ch || 0) * 60 + (cm || 0);
  if (curMins >= openMins && curMins < closeMins) {
    return { isOpen: true, label: "Open Now", detail: `Closes ${today.close}` };
  }
  return { isOpen: false, label: "Closed Now", detail: `Opens ${today.open}` };
}

let leafletPromise = null;
function loadLeaflet() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.L && window.L.map) return Promise.resolve(window.L);
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise((resolve, reject) => {
    if (!document.getElementById("jbc-leaflet-css")) {
      const link = document.createElement("link");
      link.id = "jbc-leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }
    const sc = document.createElement("script");
    sc.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    sc.async = true;
    sc.onload = () => resolve(window.L || null);
    sc.onerror = () => reject(new Error("Leaflet failed to load"));
    document.head.appendChild(sc);
  }).catch(() => {
    leafletPromise = null;
    return null;
  });
  return leafletPromise;
}

let gmapsPlacesPromise = null;
function loadGooglePlacesOptional() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.google?.maps?.places?.AutocompleteSuggestion) return Promise.resolve(window.google.maps.places);
  if (gmapsPlacesPromise) return gmapsPlacesPromise;
  gmapsPlacesPromise = fetch("/api/maps/config")
    .then((r) => r.json())
    .then(async (cfg) => {
      if (!cfg?.enabled || !cfg?.browserKey) return null;
      if (!window.google?.maps) {
        await new Promise((res, rej) => {
          const sc = document.createElement("script");
          sc.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(cfg.browserKey)}&libraries=places&v=weekly`;
          sc.async = true;
          sc.defer = true;
          sc.onload = res;
          sc.onerror = rej;
          document.head.appendChild(sc);
        });
      }
      if (window.google?.maps?.importLibrary) {
        await window.google.maps.importLibrary("places").catch(() => {});
      }
      return window.google?.maps?.places || null;
    })
    .catch(() => {
      gmapsPlacesPromise = null;
      return null;
    });
  return gmapsPlacesPromise;
}

function makeDivPin(L, category, label = "") {
  const meta = CAT_META[category] || CAT_META.WAREHOUSE;
  const iconSvg = CAT_ICON_PATHS[category] || CAT_ICON_PATHS.WAREHOUSE;
  const safeLabel = String(label || "").replace(/</g, "&lt;");
  const html =
    `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);cursor:pointer;">` +
    `<div style="position:relative;width:36px;height:44px;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.35));">` +
    `<svg width="36" height="44" viewBox="0 0 36 44" fill="none">` +
    `<path d="M18 1C8.611 1 1 8.611 1 18c0 12.2 17 25 17 25s17-12.8 17-25C35 8.611 27.389 1 18 1Z" fill="${meta.color}" stroke="#ffffff" stroke-width="2"/>` +
    `<circle cx="18" cy="17.5" r="10.5" fill="#ffffff"/>` +
    `</svg>` +
    `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="${meta.color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;top:10px;left:10.5px;">${iconSvg}</svg>` +
    `</div>` +
    (safeLabel ? `<span style="margin-top:2px;padding:2px 7px;border-radius:8px;background:#ffffff;border:1px solid rgba(15,23,42,0.12);box-shadow:0 2px 6px rgba(0,0,0,0.18);color:#1f2937;font-size:11px;font-weight:700;white-space:nowrap;max-width:140px;overflow:hidden;text-overflow:ellipsis;">${safeLabel}</span>` : "") +
    `</div>`;
  return L.divIcon({
    className: "jbc-custom-pin",
    html,
    iconSize: [0, 0],
    iconAnchor: [0, 0]
  });
}

function extractAddressParts(components = []) {
  const pick = (type) => components.find((c) => Array.isArray(c.types) && c.types.includes(type))?.longText || components.find((c) => Array.isArray(c.types) && c.types.includes(type))?.long_name || "";
  return {
    city: pick("locality") || pick("administrative_area_level_3") || pick("administrative_area_level_2"),
    state: pick("administrative_area_level_1"),
    pincode: pick("postal_code")
  };
}

function LocationsDirectoryPage({ embedded = false, onUseInRoute = null }) {
  const mapContainerRef = d.useRef(null);
  const mapInstanceRef = d.useRef(null);
  const tileLayerRef = d.useRef(null);
  const markersRef = d.useRef([]);
  const heatmapLayersRef = d.useRef([]);
  const tempMarkerRef = d.useRef(null);
  const sessionTokenRef = d.useRef(null);
  const debounceRef = d.useRef(null);

  const [mapReady, setMapReady] = d.useState(false);
  const [mapStyle, setMapStyle] = d.useState("google"); // 'google' | 'street' | 'satellite'
  const [layersMenuOpen, setLayersMenuOpen] = d.useState(false);
  const [sidebarOpen, setSidebarOpen] = d.useState(true);

  const [locations, setLocations] = d.useState([]);
  const [categoryFilter, setCategoryFilter] = d.useState("ALL");
  const [selectedLoc, setSelectedLoc] = d.useState(null);
  const [tempPlace, setTempPlace] = d.useState(null);
  const [dropPinMode, setDropPinMode] = d.useState(false);

  const [heatmapEnabled, setHeatmapEnabled] = d.useState(false);
  const [heatmapDays, setHeatmapDays] = d.useState(90);
  const [heatmapData, setHeatmapData] = d.useState({ corridors: [], heatPoints: [], summary: null });

  const [searchQuery, setSearchQuery] = d.useState("");
  const [searchResults, setSearchResults] = d.useState({ saved: [], google: [] });
  const [searchOpen, setSearchOpen] = d.useState(false);

  const [formOpen, setFormOpen] = d.useState(false);
  const [editingLocId, setEditingLocId] = d.useState(null);
  const [saving, setSaving] = d.useState(false);
  const [toastMsg, setToastMsg] = d.useState("");
  const [formState, setFormState] = d.useState({
    name: "",
    category: "WAREHOUSE",
    google_place_id: "",
    lat: 17.385,
    lng: 78.4867,
    address: "",
    city: "",
    state: "",
    pincode: "",
    contact_name: "",
    contact_phone: "",
    supervisor_name: "",
    supervisor_phone: "",
    avg_halting_mins: 60,
    internal_rating: 4.5,
    gate_notes: "",
    linked_client_id: "",
    operating_hours: DEFAULT_HOURS
  });

  const showNotice = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3500);
  };

  const fetchLocations = async () => {
    try {
      const res = await fetch("/api/locations");
      const json = await res.json();
      if (res.ok && json.success) {
        setLocations(Array.isArray(json.data) ? json.data : []);
      }
    } catch (_) {}
  };

  const fetchHeatmap = async (days = heatmapDays) => {
    try {
      const res = await fetch(`/api/locations/heatmap?days=${encodeURIComponent(days)}`);
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setHeatmapData(json.data);
      }
    } catch (_) {}
  };

  d.useEffect(() => {
    fetchLocations();
    fetchHeatmap(heatmapDays);
  }, []);

  d.useEffect(() => {
    fetchHeatmap(heatmapDays);
  }, [heatmapDays]);

  // Lock outer page scroll on standalone Locations Directory tab
  d.useEffect(() => {
    if (embedded) return;
    const prevBodyOverflow = document.body.style.overflow;
    const mainEl = mapContainerRef.current?.closest("main");
    const prevMainOverflow = mainEl ? mainEl.style.overflowY : "";
    document.body.style.overflow = "hidden";
    if (mainEl) mainEl.style.overflowY = "hidden";
    const onResize = () => {
      try { mapInstanceRef.current?.invalidateSize(); } catch (_) {}
    };
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      if (mainEl) mainEl.style.overflowY = prevMainOverflow;
      window.removeEventListener("resize", onResize);
    };
  }, [embedded]);

  // Initialize Leaflet Map centered on Hyderabad/Telangana logistics hub
  d.useEffect(() => {
    let cancelled = false;
    loadLeaflet().then((L) => {
      if (cancelled || !L || !mapContainerRef.current || mapInstanceRef.current) return;
      const map = L.map(mapContainerRef.current, {
        center: [17.385, 78.4867],
        zoom: 10,
        zoomControl: false
      });
      const layer = L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
        maxZoom: 20,
        attribution: "Map data"
      }).addTo(map);
      tileLayerRef.current = layer;

      map.on("contextmenu", (ev) => {
        if (!ev?.latlng) return;
        handlePinDrop(ev.latlng.lat, ev.latlng.lng);
      });

      mapInstanceRef.current = map;
      setMapReady(true);
      setTimeout(() => { try { map.invalidateSize(); } catch (_) {} }, 150);
    });
    return () => { cancelled = true; };
  }, []);

  // Switch tile layer (Google Maps bright / OSM Street / Google Satellite Hybrid)
  d.useEffect(() => {
    const map = mapInstanceRef.current;
    const L = window.L;
    if (!map || !L) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    const urls = {
      google: "https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}",
      street: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      satellite: "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"
    };
    if (map.getPane("tilePane")) {
      map.getPane("tilePane").style.filter = "";
    }
    tileLayerRef.current = L.tileLayer(urls[mapStyle] || urls.google, { maxZoom: 20 }).addTo(map);
  }, [mapStyle, mapReady]);

  // Drop Pin click mode
  d.useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !dropPinMode) return;
    const onClick = (ev) => {
      if (!ev?.latlng) return;
      setDropPinMode(false);
      handlePinDrop(ev.latlng.lat, ev.latlng.lng);
    };
    map.on("click", onClick);
    return () => { map.off("click", onClick); };
  }, [dropPinMode]);

  const reverseGeocodeAndOpenForm = async (lat, lng, preset = {}) => {
    let addr = preset.address || "";
    let city = preset.city || "";
    let state = preset.state || "";
    let pincode = preset.pincode || "";
    let placeId = preset.google_place_id || "";
    if (!addr) {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`);
        if (res.ok) {
          const j = await res.json();
          addr = j.display_name || "";
          city = j.address?.city || j.address?.town || j.address?.village || j.address?.county || "";
          state = j.address?.state || "";
          pincode = j.address?.postcode || "";
        }
      } catch (_) {}
    }
    setEditingLocId(null);
    setFormState({
      name: preset.name || "",
      category: preset.category || "WAREHOUSE",
      google_place_id: placeId,
      lat: Math.round(lat * 1e6) / 1e6,
      lng: Math.round(lng * 1e6) / 1e6,
      address: addr,
      city,
      state,
      pincode,
      contact_name: "",
      contact_phone: "",
      supervisor_name: "",
      supervisor_phone: "",
      avg_halting_mins: 60,
      internal_rating: 4.5,
      gate_notes: "",
      linked_client_id: "",
      operating_hours: DEFAULT_HOURS
    });
    setFormOpen(true);
  };

  const handlePinDrop = async (lat, lng) => {
    const map = mapInstanceRef.current;
    const L = window.L;
    if (map && L) {
      if (tempMarkerRef.current) map.removeLayer(tempMarkerRef.current);
      const pin = L.marker([lat, lng], {
        draggable: true,
        icon: makeDivPin(L, "WAREHOUSE", "New Pin")
      }).addTo(map);
      pin.on("dragend", () => {
        const pos = pin.getLatLng();
        setFormState((prev) => ({
          ...prev,
          lat: Math.round(pos.lat * 1e6) / 1e6,
          lng: Math.round(pos.lng * 1e6) / 1e6
        }));
      });
      tempMarkerRef.current = pin;
      map.setView([lat, lng], Math.max(map.getZoom(), 13));
    }
    await reverseGeocodeAndOpenForm(lat, lng);
  };

  const visibleLocations = d.useMemo(() => {
    if (categoryFilter === "ALL") return locations;
    return locations.filter((l) => l.category === categoryFilter);
  }, [locations, categoryFilter]);

  const fitAllPins = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const pts = visibleLocations
      .map((l) => [Number(l.lat), Number(l.lng)])
      .filter(([la, ln]) => Number.isFinite(la) && Number.isFinite(ln));
    if (pts.length > 0) {
      map.fitBounds(pts, { padding: [70, 70], maxZoom: 13 });
    } else {
      map.setView([17.385, 78.4867], 10);
    }
  };

  // Render saved location pins
  d.useEffect(() => {
    const map = mapInstanceRef.current;
    const L = window.L;
    if (!map || !L || !mapReady) return;

    markersRef.current.forEach((m) => map.removeLayer(m));
    markersRef.current = [];

    const bounds = [];
    visibleLocations.forEach((loc) => {
      const lat = Number(loc.lat);
      const lng = Number(loc.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      bounds.push([lat, lng]);
      const m = L.marker([lat, lng], { icon: makeDivPin(L, loc.category, loc.name) }).addTo(map);
      m.on("click", () => {
        setTempPlace(null);
        setSelectedLoc(loc);
        map.setView([lat, lng], Math.max(map.getZoom(), 13));
      });
      markersRef.current.push(m);
    });

    if (bounds.length > 0 && !selectedLoc && !heatmapEnabled) {
      map.fitBounds(bounds, { padding: [70, 70], maxZoom: 13 });
    }
  }, [visibleLocations, mapReady]);

  // Render Truck Route Heatmap overlay
  d.useEffect(() => {
    const map = mapInstanceRef.current;
    const L = window.L;
    if (!map || !L || !mapReady) return;

    heatmapLayersRef.current.forEach((lyr) => map.removeLayer(lyr));
    heatmapLayersRef.current = [];

    if (!heatmapEnabled) return;

    const corridors = heatmapData?.corridors || [];
    const heatPoints = heatmapData?.heatPoints || [];
    const maxTrips = corridors[0]?.tripCount || 1;
    const heatBounds = [];

    // 1. Soft thermal aura points
    heatPoints.forEach(([lat, lng, weight]) => {
      const w = Math.max(0.2, Math.min(1, Number(weight) || 0.3));
      const color = w >= 0.75 ? "#ef4444" : w >= 0.5 ? "#f97316" : w >= 0.35 ? "#eab308" : "#22c55e";
      const outer = L.circleMarker([lat, lng], {
        radius: 16 + w * 18,
        stroke: false,
        fillColor: color,
        fillOpacity: 0.14 + w * 0.16,
        interactive: false
      }).addTo(map);
      const inner = L.circleMarker([lat, lng], {
        radius: 7 + w * 8,
        stroke: false,
        fillColor: color,
        fillOpacity: 0.25 + w * 0.2,
        interactive: false
      }).addTo(map);
      heatmapLayersRef.current.push(outer, inner);
    });

    // 2. Frequency-weighted glowing corridor polylines
    corridors.forEach((c) => {
      if (!Array.isArray(c.path) || c.path.length < 2) return;
      c.path.forEach((pt) => heatBounds.push(pt));
      const ratio = Math.max(0.2, c.tripCount / maxTrips);
      const color = ratio >= 0.75 ? "#dc2626" : ratio >= 0.5 ? "#ea580c" : ratio >= 0.3 ? "#d97706" : "#16a34a";

      const glow = L.polyline(c.path, {
        color,
        weight: 8 + ratio * 10,
        opacity: 0.22,
        lineCap: "round",
        interactive: false
      }).addTo(map);

      const line = L.polyline(c.path, {
        color,
        weight: 3 + ratio * 5,
        opacity: 0.9,
        lineCap: "round"
      }).addTo(map);

      line.bindTooltip(
        `<div style="font-family:sans-serif;font-size:12px;"><strong>${String(c.corridorName).replace(/</g, "&lt;")}</strong><br/>${c.tripCount} trips · ${Math.round(c.totalKm).toLocaleString()} km${c.trucks?.length ? `<br/>Trucks: ${c.trucks.slice(0, 4).join(", ")}` : ""}</div>`,
        { sticky: true }
      );
      heatmapLayersRef.current.push(glow, line);
    });

    if (heatBounds.length > 0) {
      map.fitBounds(heatBounds, { padding: [70, 70], maxZoom: 10 });
    }
  }, [heatmapEnabled, heatmapData, mapReady]);

  const runUnifiedSearch = async (q) => {
    const trimmed = String(q || "").trim();
    if (trimmed.length < 2) {
      setSearchResults({ saved: [], google: [] });
      setSearchOpen(false);
      return;
    }
    try {
      const savedPromise = fetch(`/api/locations/search?q=${encodeURIComponent(trimmed)}`)
        .then((r) => r.json())
        .then((j) => (j?.success && Array.isArray(j.data) ? j.data : []))
        .catch(() => []);

      const googlePromise = loadGooglePlacesOptional().then(async (places) => {
        if (!places?.AutocompleteSuggestion) return [];
        try {
          if (!sessionTokenRef.current && places.AutocompleteSessionToken) {
            sessionTokenRef.current = new places.AutocompleteSessionToken();
          }
          const resp = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: trimmed,
            includedRegionCodes: ["in"],
            sessionToken: sessionTokenRef.current || undefined
          });
          return resp?.suggestions || [];
        } catch (_) {
          return [];
        }
      });

      const [saved, google] = await Promise.all([savedPromise, googlePromise]);
      setSearchResults({ saved, google });
      setSearchOpen(saved.length > 0 || google.length > 0);
    } catch (_) {}
  };

  const handleSelectSaved = (loc) => {
    setSearchOpen(false);
    setSearchQuery(loc.name);
    setTempPlace(null);
    setSelectedLoc(loc);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([Number(loc.lat), Number(loc.lng)], 14);
    }
  };

  const handleSelectGooglePlace = async (suggestion) => {
    setSearchOpen(false);
    try {
      const pred = suggestion?.placePrediction;
      const place = pred?.toPlace ? pred.toPlace() : null;
      if (!place) return;
      await place.fetchFields({ fields: ["displayName", "formattedAddress", "location", "id", "addressComponents"] });
      sessionTokenRef.current = null;
      const lat = typeof place.location?.lat === "function" ? place.location.lat() : Number(place.location?.lat);
      const lng = typeof place.location?.lng === "function" ? place.location.lng() : Number(place.location?.lng);
      const parts = extractAddressParts(place.addressComponents || []);
      const gp = {
        google_place_id: place.id || pred.placeId || "",
        name: place.displayName || pred?.mainText?.text || "Selected Place",
        address: place.formattedAddress || "",
        city: parts.city,
        state: parts.state,
        pincode: parts.pincode,
        lat,
        lng
      };
      setSearchQuery(gp.name);
      setSelectedLoc(null);
      setTempPlace(gp);

      const map = mapInstanceRef.current;
      const L = window.L;
      if (map && L && lat && lng) {
        if (tempMarkerRef.current) map.removeLayer(tempMarkerRef.current);
        tempMarkerRef.current = L.marker([lat, lng], { icon: makeDivPin(L, "WAREHOUSE", gp.name) }).addTo(map);
        map.setView([lat, lng], 14);
      }
    } catch (_) {}
  };

  const handleSaveForm = async (ev) => {
    ev.preventDefault();
    setSaving(true);
    try {
      const url = editingLocId ? `/api/locations/${encodeURIComponent(editingLocId)}` : "/api/locations";
      const method = editingLocId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify(formState)
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to save location");
      setFormOpen(false);
      setTempPlace(null);
      if (tempMarkerRef.current && mapInstanceRef.current) {
        mapInstanceRef.current.removeLayer(tempMarkerRef.current);
        tempMarkerRef.current = null;
      }
      await fetchLocations();
      setSelectedLoc(json.data);
      showNotice(editingLocId ? "Location updated!" : "Saved to Locations Directory!");
    } catch (err) {
      showNotice("Error: " + (err.message || "Save failed"));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLoc = async (loc) => {
    if (!window.confirm(`Delete "${loc.name}" from Locations Directory?`)) return;
    try {
      const res = await fetch(`/api/locations/${encodeURIComponent(loc.id)}`, {
        method: "DELETE",
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Delete failed");
      setSelectedLoc(null);
      await fetchLocations();
      showNotice("Location removed.");
    } catch (err) {
      showNotice("Error: " + (err.message || "Delete failed"));
    }
  };

  const buildShareText = (loc) => {
    const openSt = computeOpenStatus(loc.operating_hours);
    const pinUrl = `https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}${loc.google_place_id ? `&query_place_id=${encodeURIComponent(loc.google_place_id)}` : ""}`;
    return [
      `*JAI BHAVANI CARGO — ${loc.name}*`,
      `Category: ${loc.category}`,
      loc.address ? `Address: ${loc.address}` : null,
      loc.contact_name || loc.contact_phone ? `Gate Contact: ${[loc.contact_name, loc.contact_phone].filter(Boolean).join(" · ")}` : null,
      loc.supervisor_name || loc.supervisor_phone ? `Supervisor: ${[loc.supervisor_name, loc.supervisor_phone].filter(Boolean).join(" · ")}` : null,
      `Rating: ★ ${loc.internal_rating || 4.5}/5.0`,
      `Timings: ${openSt.label} (${openSt.detail})`,
      `Avg Halting: ${formatHaltingMins(loc.avg_halting_mins)}`,
      loc.gate_notes ? `Gate Notes: ${loc.gate_notes}` : null,
      `Google Maps Pin: ${pinUrl}`
    ].filter(Boolean).join("\n");
  };

  const handleUseInRoute = (loc) => {
    const pt = {
      placeId: loc.google_place_id || ("custom_" + loc.id),
      city: loc.city || loc.name,
      formattedAddress: loc.address || loc.name,
      shortCode: String(loc.city || loc.name || "LOC").replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 3) || "LOC",
      lat: Number(loc.lat),
      lng: Number(loc.lng)
    };
    if (onUseInRoute) {
      onUseInRoute(pt);
    } else {
      window.location.href = "/routes-master?useLocation=" + encodeURIComponent(JSON.stringify(pt));
    }
  };

  const openStatus = selectedLoc ? computeOpenStatus(selectedLoc.operating_hours) : null;
  const heatSummary = heatmapData?.summary;

  return h(
    "div",
    {
      className: embedded
        ? "relative w-full h-[76vh] min-h-[600px] rounded-2xl overflow-hidden border border-slate-300 bg-[#e5e7eb]"
        : "relative w-full flex-1 h-[calc(100dvh-64px)] overflow-hidden bg-[#e5e7eb]",
      style: embedded ? undefined : { height: "calc(100dvh - 64px)", minHeight: 0 }
    },

    // Full-bleed Bright Google-style Map Canvas
    h("div", {
      ref: mapContainerRef,
      className: `w-full h-full z-0 ${dropPinMode ? "cursor-crosshair" : ""}`,
      style: embedded ? { width: "100%", height: "76vh", minHeight: "600px" } : { width: "100%", height: "100%", minHeight: 0 }
    }),

    // TOP NON-OVERLAPPING FLEX CONTAINER: LEFT SEARCH/SAVED STACK + RIGHT CATEGORY PILLS
    h(
      "div",
      { className: "absolute top-3 left-3 right-3 z-[400] flex flex-col md:flex-row items-start gap-2.5 pointer-events-none" },

      // LEFT GOOGLE-MAPS FLOATING SEARCH + SAVED PLACES + HEATMAP SUMMARY STACK
      h(
        "div",
        { className: "w-full md:w-[330px] shrink-0 flex flex-col gap-2.5 pointer-events-none" },

      // Card 1: Floating White Search Card + Saved Warehouses List
      h(
        "div",
        { className: "pointer-events-auto rounded-2xl bg-white text-slate-900 shadow-[0_2px_14px_rgba(0,0,0,0.2)] border border-slate-200/80 overflow-hidden" },
        h(
          "div",
          { className: "flex items-center px-3.5 py-2 gap-2 border-b border-slate-100" },
          h("span", { className: "text-slate-500 text-sm shrink-0" }, "🔍"),
          h("input", {
            type: "text",
            value: searchQuery,
            onChange: (ev) => {
              const v = ev.target.value;
              setSearchQuery(v);
              if (debounceRef.current) clearTimeout(debounceRef.current);
              debounceRef.current = setTimeout(() => runUnifiedSearch(v), 280);
            },
            placeholder: "Search saved warehouses or Google Maps...",
            className: "flex-1 bg-transparent text-[13px] text-slate-900 placeholder-slate-500 focus:outline-none py-1"
          }),
          searchQuery && h("button", {
            type: "button",
            onClick: () => { setSearchQuery(""); setSearchOpen(false); },
            className: "text-slate-400 hover:text-slate-700 text-xs px-1 cursor-pointer"
          }, "✕"),
          h("button", {
            type: "button",
            title: sidebarOpen ? "Collapse list" : "Show saved locations",
            onClick: () => setSidebarOpen((v) => !v),
            className: "w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center text-[#1a73e8] font-bold text-xs cursor-pointer shrink-0"
          }, sidebarOpen ? "▲" : "▼")
        ),

        // Search autocomplete dropdown OR Saved Warehouses/Facilities list
        searchOpen
          ? h(
              "div",
              { className: "max-h-64 overflow-y-auto divide-y divide-slate-100" },
              searchResults.saved.map((loc) =>
                h(
                  "button",
                  { key: "saved_" + loc.id, type: "button", onClick: () => handleSelectSaved(loc), className: "w-full text-left px-3.5 py-2.5 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer" },
                  h("div", { className: "w-8 h-8 rounded-full flex items-center justify-center shrink-0", style: { backgroundColor: (CAT_META[loc.category]?.color || "#4f46e5") + "18" } },
                    h(CategorySvg, { category: loc.category, size: 15, color: CAT_META[loc.category]?.color || "#4f46e5" })
                  ),
                  h("div", { className: "min-w-0 flex-1" },
                    h("div", { className: "text-xs font-semibold text-slate-900 truncate" }, loc.name),
                    h("div", { className: "text-[11px] text-slate-500 truncate" }, [loc.city, loc.state].filter(Boolean).join(", ") || loc.address)
                  ),
                  h("span", { className: "text-[10px] font-semibold text-[#1a73e8]" }, "Saved")
                )
              ),
              searchResults.google.map((sug, idx) => {
                const pred = sug.placePrediction;
                return h(
                  "button",
                  { key: "gp_" + (pred?.placeId || idx), type: "button", onClick: () => handleSelectGooglePlace(sug), className: "w-full text-left px-3.5 py-2.5 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer" },
                  h("div", { className: "w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-xs shrink-0" }, "📍"),
                  h("div", { className: "min-w-0 flex-1" },
                    h("div", { className: "text-xs font-semibold text-slate-900 truncate" }, pred?.mainText?.text || pred?.text?.text || ""),
                    pred?.secondaryText?.text && h("div", { className: "text-[11px] text-slate-500 truncate" }, pred.secondaryText.text)
                  )
                );
              })
            )
          : sidebarOpen &&
            h(
              "div",
              { className: "max-h-[235px] overflow-y-auto divide-y divide-slate-100" },
              visibleLocations.length === 0
                ? h(
                    "div",
                    { className: "px-4 py-3.5 text-xs text-slate-600 flex items-center justify-between gap-2" },
                    h("span", null, "No saved places in this filter yet."),
                    h("button", {
                      type: "button",
                      onClick: () => setDropPinMode(true),
                      className: "px-2.5 py-1 rounded-full bg-[#e8f0fe] text-[#1967d2] font-semibold text-[11px] hover:bg-[#d2e3fc] cursor-pointer shrink-0"
                    }, "+ Drop Pin")
                  )
                : visibleLocations.map((loc) =>
                    h(
                      "button",
                      {
                        key: loc.id,
                        type: "button",
                        onClick: () => handleSelectSaved(loc),
                        className: `w-full text-left px-3.5 py-2.5 hover:bg-slate-50 flex items-center gap-3 transition cursor-pointer ${selectedLoc?.id === loc.id ? "bg-[#e8f0fe]/60" : ""}`
                      },
                      h(
                        "div",
                        {
                          className: "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                          style: { backgroundColor: (CAT_META[loc.category]?.color || "#4f46e5") + "18" }
                        },
                        h(CategorySvg, { category: loc.category, size: 15, color: CAT_META[loc.category]?.color || "#4f46e5" })
                      ),
                      h(
                        "div",
                        { className: "min-w-0 flex-1" },
                        h("div", { className: "text-[13px] font-medium text-slate-900 truncate" }, loc.name),
                        h("div", { className: "text-[11px] text-slate-500 truncate" }, [loc.city, loc.state].filter(Boolean).join(", ") || CAT_META[loc.category]?.label || loc.category)
                      ),
                      h("span", { className: "text-[11px] text-slate-400 shrink-0" }, "›")
                    )
                  )
            )
      ),

      // Card 2: Compact Fleet & Route Heatmap Summary Card (matches Google Maps "This area" / Quick Actions cards)
      h(
        "div",
        { className: "pointer-events-auto rounded-2xl bg-white text-slate-900 shadow-[0_2px_12px_rgba(0,0,0,0.16)] border border-slate-200/80 p-3 space-y-2" },
        h(
          "div",
          { className: "flex items-center justify-between gap-2" },
          h("div", null,
            h("div", { className: "text-[11px] font-semibold uppercase tracking-wide text-slate-500" }, "Fleet Route Heatmap"),
            h("div", { className: "text-xs font-bold text-slate-900 mt-0.5" },
              heatSummary?.hottestCorridor
                ? `🔥 ${heatSummary.hottestCorridor.name} (${heatSummary.hottestCorridor.tripCount} trips)`
                : `${locations.length} saved facilities · ${heatSummary?.totalTrips || 0} trips mapped`
            )
          ),
          h("button", {
            type: "button",
            onClick: () => setHeatmapEnabled((v) => !v),
            className: `px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer shrink-0 ${heatmapEnabled ? "bg-[#ea580c] text-white shadow" : "bg-[#e8f0fe] text-[#1967d2] hover:bg-[#d2e3fc]"}`
          }, heatmapEnabled ? "Heatmap ON" : "Show Heatmap")
        ),
        heatmapEnabled &&
          h(
            "div",
            { className: "flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 text-[11px]" },
            h("span", { className: "text-slate-600" }, `${heatSummary?.totalCorridors || 0} active routes · ${(heatSummary?.totalKm || 0).toLocaleString()} km`),
            h(
              "div",
              { className: "flex items-center gap-1" },
              [
                { d: 30, l: "30d" },
                { d: 90, l: "90d" },
                { d: 0, l: "All" }
              ].map((opt) =>
                h("button", {
                  key: opt.d,
                  type: "button",
                  onClick: () => setHeatmapDays(opt.d),
                  className: `px-2 py-0.5 rounded-full font-semibold cursor-pointer ${heatmapDays === opt.d ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`
                }, opt.l)
              )
            )
          )
      )
      ),

      // RIGHT TOP HORIZONTAL CATEGORY PILL BAR (NEVER OVERLAPS SEARCH)
      h(
        "div",
        { className: "flex-1 min-w-0 w-full flex items-center gap-1.5 overflow-x-auto pb-1 pointer-events-auto" },
        CATEGORIES.map((c) => {
          const active = categoryFilter === c.id;
          return h(
            "button",
            {
              key: c.id,
              type: "button",
              onClick: () => setCategoryFilter(c.id),
              className: `flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold shadow-[0_1px_6px_rgba(0,0,0,0.16)] border transition whitespace-nowrap cursor-pointer ${active ? "bg-[#e8f0fe] text-[#1967d2] border-[#1a73e8]/40" : "bg-white text-slate-700 border-slate-200/80 hover:bg-slate-50"}`
            },
            h(CategorySvg, { category: c.id, size: 13, color: active ? "#1967d2" : c.color }),
            h("span", null, c.label)
          );
        }),
        h("button", {
          type: "button",
          onClick: () => setHeatmapEnabled((v) => !v),
          className: `flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold shadow-[0_1px_6px_rgba(0,0,0,0.16)] border transition whitespace-nowrap cursor-pointer ${heatmapEnabled ? "bg-[#ea580c] text-white border-[#ea580c]" : "bg-white text-slate-700 border-slate-200/80 hover:bg-slate-50"}`
        }, "🔥 Route Heatmap"),
        h("button", {
          type: "button",
          onClick: () => setDropPinMode((v) => !v),
          className: `flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold shadow-[0_1px_6px_rgba(0,0,0,0.18)] border transition whitespace-nowrap cursor-pointer ${dropPinMode ? "bg-amber-400 text-slate-950 border-amber-500 animate-pulse" : "bg-[#1a73e8] hover:bg-[#1557b0] text-white border-[#1a73e8]"}`
        }, dropPinMode ? "Click Map..." : "📍 Drop Pin")
      )
    ),

    // BOTTOM-LEFT GOOGLE MAPS "LAYERS" THUMBNAIL + POPOVER
    h(
      "div",
      { className: "absolute bottom-4 left-4 z-[400] flex items-end gap-2" },
      h(
        "button",
        {
          type: "button",
          onClick: () => setLayersMenuOpen((v) => !v),
          className: "relative w-[68px] h-[68px] rounded-xl overflow-hidden border-2 border-white shadow-[0_2px_10px_rgba(0,0,0,0.3)] bg-slate-200 cursor-pointer group"
        },
        h("div", {
          className: "w-full h-full",
          style: {
            background: mapStyle === "satellite"
              ? "linear-gradient(135deg,#1e3a2f,#2d4f3c,#172822)"
              : "linear-gradient(135deg,#dbeafe 0%,#dcfce7 50%,#fef9c3 100%)"
          }
        }),
        h("div", { className: "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-1.5 py-1 text-[11px] font-bold text-white text-center" }, "Layers")
      ),
      layersMenuOpen &&
        h(
          "div",
          { className: "rounded-2xl bg-white text-slate-900 shadow-[0_4px_18px_rgba(0,0,0,0.22)] border border-slate-200 p-2.5 space-y-2 w-52" },
          h("div", { className: "text-[11px] font-bold uppercase text-slate-500 px-1" }, "Map Type"),
          h(
            "div",
            { className: "grid grid-cols-3 gap-1.5" },
            [
              { id: "google", label: "Google" },
              { id: "street", label: "OSM" },
              { id: "satellite", label: "Satellite" }
            ].map((m) =>
              h("button", {
                key: m.id,
                type: "button",
                onClick: () => { setMapStyle(m.id); setLayersMenuOpen(false); },
                className: `py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${mapStyle === m.id ? "bg-[#e8f0fe] text-[#1967d2] border-[#1a73e8]" : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"}`
              }, m.label)
            )
          ),
          h("button", {
            type: "button",
            onClick: () => { setHeatmapEnabled((v) => !v); setLayersMenuOpen(false); },
            className: `w-full py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${heatmapEnabled ? "bg-[#fff7ed] text-[#c2410c] border-[#fb923c]" : "bg-slate-50 text-slate-700 border-slate-200"}`
          }, heatmapEnabled ? "✓ Route Heatmap Active" : "Show Route Heatmap")
        )
    ),

    // BOTTOM-RIGHT GOOGLE MAPS ZOOM + FIT PINS + HEATMAP LEGEND
    h(
      "div",
      { className: "absolute bottom-4 right-4 z-[400] flex flex-col items-end gap-2" },
      heatmapEnabled &&
        h(
          "div",
          { className: "rounded-xl bg-white/95 text-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.18)] border border-slate-200 px-3 py-2 text-[11px] flex items-center gap-2" },
          h("span", { className: "font-semibold text-slate-600" }, "Low"),
          h("div", { className: "w-24 h-2.5 rounded-full", style: { background: "linear-gradient(90deg, #22c55e, #eab308, #f97316, #dc2626)" } }),
          h("span", { className: "font-semibold text-slate-800" }, "High Traffic")
        ),
      h("button", {
        type: "button",
        title: "Fit all saved pins",
        onClick: fitAllPins,
        className: "w-9 h-9 rounded-xl bg-white hover:bg-slate-50 text-slate-700 shadow-[0_2px_8px_rgba(0,0,0,0.2)] border border-slate-200 flex items-center justify-center text-sm cursor-pointer"
      }, "⌖"),
      h(
        "div",
        { className: "flex flex-col rounded-xl bg-white shadow-[0_2px_8px_rgba(0,0,0,0.2)] border border-slate-200 overflow-hidden" },
        h("button", {
          type: "button",
          onClick: () => mapInstanceRef.current?.zoomIn(),
          className: "w-9 h-8 hover:bg-slate-100 text-slate-700 font-bold text-base border-b border-slate-200 cursor-pointer"
        }, "+"),
        h("button", {
          type: "button",
          onClick: () => mapInstanceRef.current?.zoomOut(),
          className: "w-9 h-8 hover:bg-slate-100 text-slate-700 font-bold text-base cursor-pointer"
        }, "−")
      )
    ),

    toastMsg && h("div", { className: "absolute bottom-5 left-1/2 -translate-x-1/2 z-[500] px-4 py-2 rounded-xl bg-slate-900 text-xs font-semibold text-white shadow-2xl" }, toastMsg),

    tempPlace &&
      h(
        "div",
        { className: "absolute bottom-24 left-4 z-[400] w-80 rounded-2xl bg-white text-slate-900 border border-slate-200 p-4 shadow-2xl space-y-2.5" },
        h("div", { className: "flex items-start justify-between gap-2" },
          h("div", null,
            h("div", { className: "text-[10px] font-bold uppercase text-[#1a73e8]" }, "Google Place Selected"),
            h("h4", { className: "text-sm font-bold text-slate-900 mt-0.5" }, tempPlace.name)
          ),
          h("button", { type: "button", onClick: () => setTempPlace(null), className: "text-slate-400 hover:text-slate-700 text-xs cursor-pointer" }, "✕")
        ),
        h("p", { className: "text-xs text-slate-600" }, tempPlace.address),
        h("div", { className: "flex gap-2 pt-1" },
          h("button", { type: "button", onClick: () => reverseGeocodeAndOpenForm(tempPlace.lat, tempPlace.lng, tempPlace), className: "flex-1 py-2 rounded-xl bg-[#1a73e8] hover:bg-[#1557b0] text-white text-xs font-bold cursor-pointer" }, "+ Save to Directory"),
          h("a", { href: `https://www.google.com/maps/dir/?api=1&destination=${tempPlace.lat},${tempPlace.lng}&travelmode=driving`, target: "_blank", rel: "noreferrer", className: "px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold" }, "Directions")
        )
      ),

    // Right Floating Details Card when a saved location is clicked
    selectedLoc &&
      h(
        "div",
        { className: "absolute top-16 right-3 bottom-24 z-[400] w-full max-w-sm rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl flex flex-col overflow-hidden" },
        h("div", { className: "p-4 border-b border-slate-100 flex items-start justify-between gap-2" },
          h("div", null,
            h("div", { className: "flex items-center gap-2 flex-wrap" },
              h("span", { className: "px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border", style: { borderColor: (CAT_META[selectedLoc.category]?.color || "#4f46e5") + "55", color: CAT_META[selectedLoc.category]?.color || "#4f46e5", backgroundColor: (CAT_META[selectedLoc.category]?.color || "#4f46e5") + "14" } }, CAT_META[selectedLoc.category]?.label || selectedLoc.category),
              h("span", { className: "text-xs font-bold text-amber-500" }, `★ ${selectedLoc.internal_rating || 4.5} / 5`),
              h("span", { className: `px-2 py-0.5 rounded-full text-[10px] font-bold ${openStatus?.isOpen ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}` }, `${openStatus?.label} · ${openStatus?.detail}`)
            ),
            h("h3", { className: "text-base font-bold text-slate-900 mt-2" }, selectedLoc.name),
            selectedLoc.address && h("p", { className: "text-[11px] text-slate-500 mt-0.5" }, selectedLoc.address)
          ),
          h("button", { type: "button", onClick: () => setSelectedLoc(null), className: "text-slate-400 hover:text-slate-700 text-sm px-1 cursor-pointer" }, "✕")
        ),
        h("div", { className: "flex-1 overflow-y-auto p-4 space-y-3 text-xs" },
          // Google Maps-style Primary Action Strip: Directions, Call, Share, WhatsApp
          h("div", { className: "grid grid-cols-4 gap-1.5" },
            h("a", {
              href: `https://www.google.com/maps/dir/?api=1&destination=${selectedLoc.lat},${selectedLoc.lng}&travelmode=driving`,
              target: "_blank",
              rel: "noreferrer",
              className: "flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-[#1a73e8] hover:bg-[#1557b0] text-white font-bold text-[11px]"
            }, h("span", { className: "text-sm" }, "🧭"), h("span", null, "Directions")),
            selectedLoc.contact_phone || selectedLoc.supervisor_phone
              ? h("a", {
                  href: `tel:${selectedLoc.contact_phone || selectedLoc.supervisor_phone}`,
                  className: "flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px]"
                }, h("span", { className: "text-sm" }, "📞"), h("span", null, "Call"))
              : h("button", {
                  type: "button",
                  onClick: () => { setEditingLocId(selectedLoc.id); setFormState({ ...selectedLoc, operating_hours: selectedLoc.operating_hours || DEFAULT_HOURS }); setFormOpen(true); },
                  className: "flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-slate-100 text-slate-500 font-semibold text-[11px] cursor-pointer"
                }, h("span", { className: "text-sm" }, "📞"), h("span", null, "Add Call")),
            h("button", {
              type: "button",
              onClick: async () => {
                const txt = buildShareText(selectedLoc);
                if (navigator.share) { try { await navigator.share({ title: selectedLoc.name, text: txt }); return; } catch (_) {} }
                try { await navigator.clipboard.writeText(txt); showNotice("Copied Google Maps pin & details!"); } catch (_) {}
              },
              className: "flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] cursor-pointer"
            }, h("span", { className: "text-sm" }, "📋"), h("span", null, "Share")),
            h("a", {
              href: `https://wa.me/?text=${encodeURIComponent(buildShareText(selectedLoc))}`,
              target: "_blank",
              rel: "noreferrer",
              className: "flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-[11px]"
            }, h("span", { className: "text-sm" }, "💬"), h("span", null, "WhatsApp"))
          ),

          // Contacts Grid: Gate Contact + Supervisor Contact
          h("div", { className: "grid grid-cols-2 gap-2" },
            h("div", { className: "rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-1" },
              h("div", { className: "text-[10px] font-bold text-slate-500 uppercase" }, "Gate Contact"),
              h("div", { className: "text-xs font-bold text-slate-900 truncate" }, selectedLoc.contact_name || "Not added"),
              selectedLoc.contact_phone
                ? h("a", { href: `tel:${selectedLoc.contact_phone}`, className: "inline-block text-[11px] text-[#1a73e8] font-mono font-semibold hover:underline" }, `📞 ${selectedLoc.contact_phone}`)
                : h("div", { className: "text-[11px] text-slate-400" }, "No phone")
            ),
            h("div", { className: "rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-1" },
              h("div", { className: "text-[10px] font-bold text-slate-500 uppercase" }, "Supervisor Contact"),
              h("div", { className: "text-xs font-bold text-slate-900 truncate" }, selectedLoc.supervisor_name || "Not added"),
              selectedLoc.supervisor_phone
                ? h("a", { href: `tel:${selectedLoc.supervisor_phone}`, className: "inline-block text-[11px] text-[#1a73e8] font-mono font-semibold hover:underline" }, `📞 ${selectedLoc.supervisor_phone}`)
                : h("div", { className: "text-[11px] text-slate-400" }, "No phone")
            )
          ),

          // Rating, Avg Halting & Timings
          h("div", { className: "grid grid-cols-2 gap-2" },
            h("div", { className: "rounded-xl bg-slate-50 border border-slate-200 p-2.5" },
              h("div", { className: "text-[10px] font-bold text-slate-500 uppercase" }, "Facility Rating"),
              h("div", { className: "text-sm font-bold text-amber-500 mt-0.5" }, `${"★".repeat(Math.round(Number(selectedLoc.internal_rating || 4.5)))} (${selectedLoc.internal_rating || 4.5})`)
            ),
            h("div", { className: "rounded-xl bg-slate-50 border border-slate-200 p-2.5" },
              h("div", { className: "text-[10px] font-bold text-slate-500 uppercase" }, "Avg Halting Time"),
              h("div", { className: "text-sm font-bold text-slate-900 mt-0.5" }, formatHaltingMins(selectedLoc.avg_halting_mins))
            )
          ),

          // Operating Timings
          h("div", { className: "rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5" },
            h("div", { className: "flex items-center justify-between" },
              h("span", { className: "text-[10px] font-bold uppercase text-slate-500" }, "Timings & Hours"),
              h("span", { className: `text-[10px] font-bold ${openStatus?.isOpen ? "text-emerald-600" : "text-rose-600"}` }, `${openStatus?.label} · ${openStatus?.detail}`)
            ),
            h("div", { className: "grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] text-slate-700" },
              DAYS.map((dy) => {
                const slot = (selectedLoc.operating_hours || DEFAULT_HOURS)[dy.key];
                return h("div", { key: dy.key, className: "flex justify-between" },
                  h("span", { className: "font-semibold text-slate-500" }, dy.label),
                  h("span", { className: "font-mono" }, slot?.closed ? "Closed" : `${slot?.open || "09:00"}–${slot?.close || "19:00"}`)
                );
              })
            )
          ),

          selectedLoc.gate_notes &&
            h("div", { className: "rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1" },
              h("div", { className: "text-[10px] font-bold uppercase text-slate-500" }, "Gate Notes & Entry Instructions"),
              h("div", { className: "text-slate-700 whitespace-pre-line" }, selectedLoc.gate_notes)
            ),

          h("div", { className: "flex gap-2 pt-1" },
            h("button", { type: "button", onClick: () => handleUseInRoute(selectedLoc), className: "flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer" }, "🛣️ Use in Route"),
            h("button", { type: "button", onClick: () => { setEditingLocId(selectedLoc.id); setFormState({ ...selectedLoc, supervisor_name: selectedLoc.supervisor_name || "", supervisor_phone: selectedLoc.supervisor_phone || "", operating_hours: selectedLoc.operating_hours || DEFAULT_HOURS }); setFormOpen(true); }, className: "px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-amber-700 font-semibold border border-slate-200 cursor-pointer" }, "Edit"),
            h("button", { type: "button", onClick: () => handleDeleteLoc(selectedLoc), className: "px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold border border-rose-200 cursor-pointer" }, "Delete")
          )
        )
      ),

    // Save / Edit Facility Modal
    formOpen &&
      h(
        "div",
        { className: "fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" },
        h(
          "form",
          { onSubmit: handleSaveForm, className: "bg-white border border-slate-200 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-3 text-xs text-slate-700 shadow-2xl" },
          h("div", { className: "flex items-center justify-between border-b border-slate-100 pb-2.5" },
            h("h3", { className: "text-base font-bold text-slate-900" }, editingLocId ? "Edit Custom Location" : "Save to Locations Directory"),
            h("button", { type: "button", onClick: () => setFormOpen(false), className: "text-slate-400 hover:text-slate-700 text-sm cursor-pointer" }, "✕")
          ),
          h("div", { className: "grid grid-cols-2 gap-3" },
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "Facility Name*"),
              h("input", { required: true, value: formState.name, onChange: (ev) => setFormState({ ...formState, name: ev.target.value }), className: "w-full h-9 px-3 rounded-lg bg-slate-50 border border-slate-300 text-slate-900" })
            ),
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "Category*"),
              h("select", { value: formState.category, onChange: (ev) => setFormState({ ...formState, category: ev.target.value }), className: "w-full h-9 px-3 rounded-lg bg-slate-50 border border-slate-300 text-slate-900" },
                CATEGORIES.filter((c) => c.id !== "ALL").map((c) => h("option", { key: c.id, value: c.id }, c.label))
              )
            )
          ),
          h("div", { className: "grid grid-cols-3 gap-2" },
            h("div", null, h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "City"), h("input", { value: formState.city, onChange: (ev) => setFormState({ ...formState, city: ev.target.value }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-900" })),
            h("div", null, h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "State"), h("input", { value: formState.state, onChange: (ev) => setFormState({ ...formState, state: ev.target.value }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-900" })),
            h("div", null, h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "Pincode"), h("input", { value: formState.pincode, onChange: (ev) => setFormState({ ...formState, pincode: ev.target.value }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-900" }))
          ),
          h("div", null,
            h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "Full Address"),
            h("input", { value: formState.address, onChange: (ev) => setFormState({ ...formState, address: ev.target.value }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-900" })
          ),
          h("div", { className: "grid grid-cols-2 gap-3" },
            h("div", null, h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "Gate Contact Name"), h("input", { value: formState.contact_name, onChange: (ev) => setFormState({ ...formState, contact_name: ev.target.value }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-900" })),
            h("div", null, h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "Gate Phone"), h("input", { value: formState.contact_phone, onChange: (ev) => setFormState({ ...formState, contact_phone: ev.target.value }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-900" }))
          ),
          h("div", { className: "grid grid-cols-2 gap-3" },
            h("div", null, h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "Supervisor Name"), h("input", { value: formState.supervisor_name || "", onChange: (ev) => setFormState({ ...formState, supervisor_name: ev.target.value }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-900" })),
            h("div", null, h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "Supervisor Phone"), h("input", { value: formState.supervisor_phone || "", onChange: (ev) => setFormState({ ...formState, supervisor_phone: ev.target.value }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-900" }))
          ),
          h("div", { className: "grid grid-cols-2 gap-3" },
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "Weekday Open Time"),
              h("input", {
                type: "time",
                value: formState.operating_hours?.mon?.open || "09:00",
                onChange: (ev) => {
                  const val = ev.target.value;
                  const next = { ...(formState.operating_hours || DEFAULT_HOURS) };
                  ["mon", "tue", "wed", "thu", "fri", "sat"].forEach((k) => { next[k] = { ...(next[k] || { close: "19:00", closed: false }), open: val }; });
                  setFormState({ ...formState, operating_hours: next });
                },
                className: "w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-900"
              })
            ),
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "Weekday Close Time"),
              h("input", {
                type: "time",
                value: formState.operating_hours?.mon?.close || "19:00",
                onChange: (ev) => {
                  const val = ev.target.value;
                  const next = { ...(formState.operating_hours || DEFAULT_HOURS) };
                  ["mon", "tue", "wed", "thu", "fri", "sat"].forEach((k) => { next[k] = { ...(next[k] || { open: "09:00", closed: false }), close: val }; });
                  setFormState({ ...formState, operating_hours: next });
                },
                className: "w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-900"
              })
            )
          ),
          h("div", { className: "grid grid-cols-2 gap-3" },
            h("div", null, h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "Avg Halting (mins)"), h("input", { type: "number", min: 0, value: formState.avg_halting_mins, onChange: (ev) => setFormState({ ...formState, avg_halting_mins: Number(ev.target.value) }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-900" })),
            h("div", null, h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "Rating (1.0 - 5.0)"), h("input", { type: "number", step: "0.1", min: 1, max: 5, value: formState.internal_rating, onChange: (ev) => setFormState({ ...formState, internal_rating: Number(ev.target.value) }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-900" }))
          ),
          h("div", null,
            h("label", { className: "block text-[11px] text-slate-500 font-semibold mb-1" }, "Gate Notes / Entry & Night Restrictions"),
            h("textarea", { rows: 2, value: formState.gate_notes, onChange: (ev) => setFormState({ ...formState, gate_notes: ev.target.value }), className: "w-full p-2.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-900" })
          ),
          h("div", { className: "flex justify-end gap-2 pt-2 border-t border-slate-100" },
            h("button", { type: "button", onClick: () => setFormOpen(false), className: "px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer" }, "Cancel"),
            h("button", { type: "submit", disabled: saving, className: "px-4 py-2 rounded-xl bg-[#1a73e8] hover:bg-[#1557b0] text-white font-bold cursor-pointer disabled:opacity-50" }, saving ? "Saving..." : "Save Location")
          )
        )
      )
  );
}

export { LocationsDirectoryPage as default };
