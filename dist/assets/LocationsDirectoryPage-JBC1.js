import { r as d } from "./vendor-react-Bs5V2qFE.js";

const h = d.createElement;

const CATEGORIES = [
  { id: "ALL", label: "All Places", color: "#94a3b8" },
  { id: "WAREHOUSE", label: "Warehouse", color: "#6366f1" },
  { id: "HUB", label: "Hub", color: "#f59e0b" },
  { id: "FUEL_PUMP", label: "Fuel Pump", color: "#06b6d4" },
  { id: "SERVICE_CENTER", label: "Service Center", color: "#f43f5e" },
  { id: "CLIENT_SITE", label: "Client Site", color: "#10b981" }
];

const CAT_META = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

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

function createPinElement(category, label = "") {
  const meta = CAT_META[category] || CAT_META.WAREHOUSE;
  const el = document.createElement("div");
  el.style.cssText = "cursor:pointer;display:flex;flex-direction:column;align-items:center;transform:translateY(-4px);";
  el.innerHTML =
    `<div style="filter:drop-shadow(0 4px 8px rgba(0,0,0,0.5));">` +
    `<svg width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">` +
    `<path d="M16 0C7.163 0 0 7.163 0 16C0 27.25 16 40 16 40C16 40 32 27.25 32 16C32 7.163 24.837 0 16 0Z" fill="${meta.color}"/>` +
    `<circle cx="16" cy="15" r="6.5" fill="#0b1120"/>` +
    `<circle cx="16" cy="15" r="3" fill="#ffffff"/>` +
    `</svg></div>` +
    (label ? `<span style="margin-top:2px;padding:1px 6px;border-radius:6px;background:rgba(15,23,42,0.92);border:1px solid rgba(148,163,184,0.3);color:#f8fafc;font-size:10px;font-weight:700;white-space:nowrap;max-width:130px;overflow:hidden;text-overflow:ellipsis;">${label.replace(/</g, "&lt;")}</span>` : "");
  return el;
}

let gmapsLoader = null;
function loadGoogleMapsFull() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.google?.maps?.Map) {
    return Promise.resolve(window.google.maps);
  }
  if (gmapsLoader) return gmapsLoader;
  gmapsLoader = fetch("/api/maps/config")
    .then((r) => r.json())
    .then(async (cfg) => {
      if (!cfg?.enabled || !cfg?.browserKey) return null;
      if (!window.google?.maps?.Map) {
        await new Promise((res, rej) => {
          const sc = document.createElement("script");
          sc.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(cfg.browserKey)}&libraries=places,marker,geometry&v=weekly`;
          sc.async = true;
          sc.defer = true;
          sc.onload = res;
          sc.onerror = () => rej(new Error("Google Maps JS load failed"));
          document.head.appendChild(sc);
        });
      }
      if (window.google?.maps?.importLibrary) {
        await Promise.allSettled([
          window.google.maps.importLibrary("maps"),
          window.google.maps.importLibrary("places"),
          window.google.maps.importLibrary("marker"),
          window.google.maps.importLibrary("geometry")
        ]);
      }
      return window.google?.maps || null;
    })
    .catch(() => {
      gmapsLoader = null;
      return null;
    });
  return gmapsLoader;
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
  const markersRef = d.useRef([]);
  const tempMarkerRef = d.useRef(null);
  const sessionTokenRef = d.useRef(null);
  const debounceRef = d.useRef(null);

  const [locations, setLocations] = d.useState([]);
  const [loading, setLoading] = d.useState(true);
  const [categoryFilter, setCategoryFilter] = d.useState("ALL");
  const [selectedLoc, setSelectedLoc] = d.useState(null);
  const [tempPlace, setTempPlace] = d.useState(null); // Google Place searched before saving
  const [dropPinMode, setDropPinMode] = d.useState(false);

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
    setLoading(true);
    try {
      const res = await fetch("/api/locations");
      const json = await res.json();
      if (res.ok && json.success) {
        setLocations(Array.isArray(json.data) ? json.data : []);
      }
    } catch (_) {}
    setLoading(false);
  };

  d.useEffect(() => {
    fetchLocations();
  }, []);

  const [mapReady, setMapReady] = d.useState(false);

  // Initialize Google Map
  d.useEffect(() => {
    let cancelled = false;
    loadGoogleMapsFull().then((gmaps) => {
      if (cancelled || !gmaps || !gmaps.Map || !mapContainerRef.current || mapInstanceRef.current) return;
      const map = new gmaps.Map(mapContainerRef.current, {
        center: { lat: 17.385, lng: 78.4867 },
        zoom: 6,
        mapTypeControl: true,
        streetViewControl: true,
        fullscreenControl: true,
        styles: [
          { elementType: "geometry", stylers: [{ color: "#0f172a" }] },
          { elementType: "labels.text.stroke", stylers: [{ color: "#0f172a" }] },
          { elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
          { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#1d4ed8" }] },
          { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: "#1e293b" }] },
          { featureType: "water", elementType: "geometry", stylers: [{ color: "#020617" }] }
        ]
      });

      map.addListener("rightclick", (ev) => {
        if (!ev?.latLng) return;
        handlePinDrop(ev.latLng.lat(), ev.latLng.lng());
      });

      mapInstanceRef.current = map;
      setMapReady(true);
      setTimeout(() => {
        try { gmaps.event.trigger(map, "resize"); map.setCenter({ lat: 17.385, lng: 78.4867 }); } catch (_) {}
      }, 150);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Click listener for "Drop Pin on Map" mode
  d.useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !window.google?.maps) return;
    if (!dropPinMode) return;
    const listener = map.addListener("click", (ev) => {
      if (!ev?.latLng) return;
      setDropPinMode(false);
      handlePinDrop(ev.latLng.lat(), ev.latLng.lng());
    });
    return () => {
      window.google.maps.event.removeListener(listener);
    };
  }, [dropPinMode]);

  const reverseGeocodeAndOpenForm = async (lat, lng, preset = {}) => {
    let addr = preset.address || "";
    let city = preset.city || "";
    let state = preset.state || "";
    let pincode = preset.pincode || "";
    try {
      if (window.google?.maps?.Geocoder) {
        const geocoder = new window.google.maps.Geocoder();
        const res = await geocoder.geocode({ location: { lat, lng } });
        const top = res?.results?.[0];
        if (top) {
          addr = addr || top.formatted_address || "";
          const parts = extractAddressParts(top.address_components || []);
          city = city || parts.city;
          state = state || parts.state;
          pincode = pincode || parts.pincode;
        }
      }
    } catch (_) {}

    setEditingLocId(null);
    setFormState({
      name: preset.name || "",
      category: preset.category || "WAREHOUSE",
      google_place_id: preset.google_place_id || "",
      lat: Math.round(lat * 1e6) / 1e6,
      lng: Math.round(lng * 1e6) / 1e6,
      address: addr,
      city,
      state,
      pincode,
      contact_name: "",
      contact_phone: "",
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
    const gmaps = window.google?.maps;
    if (map && gmaps) {
      if (tempMarkerRef.current) {
        tempMarkerRef.current.map = null;
        tempMarkerRef.current.setMap?.(null);
      }
      if (gmaps.marker?.AdvancedMarkerElement) {
        const pin = new gmaps.marker.AdvancedMarkerElement({
          map,
          position: { lat, lng },
          gmpDraggable: true,
          title: "New Custom Location (Drag to adjust)"
        });
        pin.addListener("dragend", (ev) => {
          const pos = ev?.latLng || pin.position;
          const nLat = typeof pos.lat === "function" ? pos.lat() : pos.lat;
          const nLng = typeof pos.lng === "function" ? pos.lng() : pos.lng;
          setFormState((prev) => ({ ...prev, lat: Math.round(nLat * 1e6) / 1e6, lng: Math.round(nLng * 1e6) / 1e6 }));
        });
        tempMarkerRef.current = pin;
      } else {
        const pin = new gmaps.Marker({ map, position: { lat, lng }, draggable: true });
        pin.addListener("dragend", (ev) => {
          setFormState((prev) => ({
            ...prev,
            lat: Math.round(ev.latLng.lat() * 1e6) / 1e6,
            lng: Math.round(ev.latLng.lng() * 1e6) / 1e6
          }));
        });
        tempMarkerRef.current = pin;
      }
      map.panTo({ lat, lng });
    }
    await reverseGeocodeAndOpenForm(lat, lng);
  };

  // Render markers whenever locations or categoryFilter changes
  const visibleLocations = d.useMemo(() => {
    if (categoryFilter === "ALL") return locations;
    return locations.filter((l) => l.category === categoryFilter);
  }, [locations, categoryFilter]);

  d.useEffect(() => {
    const map = mapInstanceRef.current;
    const gmaps = window.google?.maps;
    if (!map || !gmaps) return;

    // Clear old markers
    markersRef.current.forEach((m) => {
      if ("map" in m) m.map = null;
      m.setMap?.(null);
    });
    markersRef.current = [];

    const bounds = new gmaps.LatLngBounds();
    visibleLocations.forEach((loc) => {
      const pos = { lat: Number(loc.lat), lng: Number(loc.lng) };
      if (!Number.isFinite(pos.lat) || !Number.isFinite(pos.lng)) return;
      bounds.extend(pos);

      let marker;
      if (false && gmaps.marker?.AdvancedMarkerElement) {
        marker = new gmaps.marker.AdvancedMarkerElement({
          map,
          position: pos,
          content: createPinElement(loc.category, loc.name),
          title: loc.name
        });
        marker.addListener("click", () => {
          setTempPlace(null);
          setSelectedLoc(loc);
          map.panTo(pos);
          if ((map.getZoom() || 6) < 12) map.setZoom(13);
        });
      } else {
        const pinColor = (CAT_META[loc.category]?.color || "#6366f1");
        const svgPin = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40"><path d="M16 0C7.163 0 0 7.163 0 16C0 27.25 16 40 16 40C16 40 32 27.25 32 16C32 7.163 24.837 0 16 0Z" fill="'+pinColor+'"/><circle cx="16" cy="15" r="6" fill="#0b1120"/><circle cx="16" cy="15" r="3" fill="#ffffff"/></svg>';
        marker = new gmaps.Marker({
          map,
          position: pos,
          title: loc.name,
          icon: { url: "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svgPin), scaledSize: new gmaps.Size(32, 40) }
        });
        marker.addListener("click", () => {
          setTempPlace(null);
          setSelectedLoc(loc);
          map.panTo(pos);
          if ((map.getZoom() || 6) < 12) map.setZoom(13);
        });
      }
      markersRef.current.push(marker);
    });

    if (visibleLocations.length > 0 && !bounds.isEmpty() && !selectedLoc) {
      map.fitBounds(bounds, 60);
    }
  }, [visibleLocations, mapReady]);

  // Unified Search (Saved Directory + Google Places New)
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

      let googlePromise = Promise.resolve([]);
      if (trimmed.length >= 3) {
        googlePromise = loadGoogleMapsFull().then(async (gmaps) => {
          const places = gmaps?.places;
          if (!places?.AutocompleteSuggestion) return [];
          if (!sessionTokenRef.current && places.AutocompleteSessionToken) {
            sessionTokenRef.current = new places.AutocompleteSessionToken();
          }
          try {
            const res = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
              input: trimmed,
              includedRegionCodes: ["IN"],
              sessionToken: sessionTokenRef.current
            });
            return Array.isArray(res?.suggestions) ? res.suggestions : [];
          } catch (_) {
            return [];
          }
        });
      }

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
    const map = mapInstanceRef.current;
    if (map) {
      map.panTo({ lat: Number(loc.lat), lng: Number(loc.lng) });
      map.setZoom(14);
    }
  };

  const handleSelectGooglePlace = async (sug) => {
    const pred = sug?.placePrediction;
    if (!pred) return;
    setSearchOpen(false);
    try {
      const gmaps = await loadGoogleMapsFull();
      const place = pred.toPlace();
      await place.fetchFields({ fields: ["id", "displayName", "formattedAddress", "location", "addressComponents"] });
      sessionTokenRef.current = gmaps?.places?.AutocompleteSessionToken
        ? new gmaps.places.AutocompleteSessionToken()
        : null;

      const lat = typeof place.location?.lat === "function" ? place.location.lat() : Number(place.location?.lat || 0);
      const lng = typeof place.location?.lng === "function" ? place.location.lng() : Number(place.location?.lng || 0);
      const parts = extractAddressParts(place.addressComponents || []);
      const gp = {
        google_place_id: place.id || pred.placeId || "",
        name: place.displayName || pred.mainText?.text || "",
        address: place.formattedAddress || pred.text?.text || "",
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
      if (map && lat && lng) {
        if (tempMarkerRef.current) {
          tempMarkerRef.current.map = null;
          tempMarkerRef.current.setMap?.(null);
        }
        if (gmaps?.marker?.AdvancedMarkerElement) {
          tempMarkerRef.current = new gmaps.marker.AdvancedMarkerElement({ map, position: { lat, lng }, title: gp.name });
        } else if (gmaps?.Marker) {
          tempMarkerRef.current = new gmaps.Marker({ map, position: { lat, lng }, title: gp.name });
        }
        map.panTo({ lat, lng });
        map.setZoom(14);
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
      if (tempMarkerRef.current) {
        tempMarkerRef.current.map = null;
        tempMarkerRef.current.setMap?.(null);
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
      `Status: ${openSt.label} (${openSt.detail})`,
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

  return h(
    "div",
    { className: embedded ? "relative w-full h-[76vh] min-h-[600px] rounded-2xl overflow-hidden border border-slate-800 bg-[#070b14]" : "relative w-full h-[calc(100vh-64px)] min-h-[620px] overflow-hidden bg-[#070b14]" },

    // Full-screen Map Canvas
    h("div", { ref: mapContainerRef, className: "w-full h-full", style: { width: "100%", height: embedded ? "76vh" : "calc(100vh - 64px)", minHeight: "600px" } }),

    // Floating Google Maps-Style Top Search & Category Bar
    h(
      "div",
      { className: "absolute top-3 left-3 right-3 z-20 flex flex-col lg:flex-row lg:items-center gap-2.5 pointer-events-none" },
      h(
        "div",
        { className: "relative w-full lg:w-[420px] pointer-events-auto" },
        h(
          "div",
          { className: "flex items-center bg-[#0d1424]/95 backdrop-blur-md border border-slate-700/80 rounded-2xl shadow-2xl px-3 py-1.5 gap-2" },
          h("span", { className: "text-blue-400 text-sm" }, "🔍"),
          h("input", {
            type: "text",
            value: searchQuery,
            onChange: (ev) => {
              const v = ev.target.value;
              setSearchQuery(v);
              if (debounceRef.current) clearTimeout(debounceRef.current);
              debounceRef.current = setTimeout(() => runUnifiedSearch(v), 300);
            },
            placeholder: "Search saved warehouses or Google Maps places...",
            className: "flex-1 bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none py-1.5"
          }),
          searchQuery &&
            h(
              "button",
              {
                type: "button",
                onClick: () => {
                  setSearchQuery("");
                  setSearchOpen(false);
                },
                className: "text-slate-400 hover:text-white text-xs px-1 cursor-pointer"
              },
              "✕"
            )
        ),

        // Unified Dropdown (Saved Directory first, then Google Places)
        searchOpen &&
          h(
            "div",
            { className: "mt-1.5 w-full rounded-2xl border border-slate-700 bg-[#0d1424]/95 backdrop-blur-md shadow-2xl max-h-72 overflow-y-auto divide-y divide-slate-800/70" },
            searchResults.saved.map((loc) =>
              h(
                "button",
                {
                  key: "saved_" + loc.id,
                  type: "button",
                  onClick: () => handleSelectSaved(loc),
                  className: "w-full text-left px-3.5 py-2.5 hover:bg-slate-800/70 flex items-center justify-between gap-2 cursor-pointer"
                },
                h(
                  "div",
                  { className: "min-w-0" },
                  h("div", { className: "text-xs font-bold text-white truncate" }, loc.name),
                  h("div", { className: "text-[11px] text-slate-400 truncate" }, [loc.city, loc.address].filter(Boolean).join(" · "))
                ),
                h("span", { className: "shrink-0 px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 text-[10px] font-bold" }, "Saved Directory")
              )
            ),
            searchResults.google.map((sug, idx) => {
              const pred = sug.placePrediction;
              return h(
                "button",
                {
                  key: "gp_" + (pred?.placeId || idx),
                  type: "button",
                  onClick: () => handleSelectGooglePlace(sug),
                  className: "w-full text-left px-3.5 py-2.5 hover:bg-slate-800/70 cursor-pointer"
                },
                h("div", { className: "text-xs font-bold text-slate-100 truncate" }, pred?.mainText?.text || pred?.text?.text || ""),
                pred?.secondaryText?.text && h("div", { className: "text-[11px] text-slate-400 truncate" }, pred.secondaryText.text)
              );
            })
          )
      ),

      // Category Chips + Drop Pin Button
      h(
        "div",
        { className: "flex flex-wrap items-center gap-1.5 pointer-events-auto" },
        CATEGORIES.map((c) =>
          h(
            "button",
            {
              key: c.id,
              type: "button",
              onClick: () => setCategoryFilter(c.id),
              className: `px-3 py-1.5 rounded-full text-xs font-semibold border backdrop-blur-md transition cursor-pointer ${
                categoryFilter === c.id
                  ? "bg-blue-600 text-white border-blue-500 shadow-lg"
                  : "bg-[#0d1424]/90 text-slate-300 border-slate-700/80 hover:text-white"
              }`
            },
            c.label
          )
        ),
        h(
          "button",
          {
            type: "button",
            onClick: () => setDropPinMode((v) => !v),
            className: `px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
              dropPinMode
                ? "bg-amber-500 text-slate-950 border-amber-400 animate-pulse"
                : "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500 shadow-lg"
            }`
          },
          dropPinMode ? "Click Anywhere on Map..." : "📍 Drop Pin on Map"
        )
      )
    ),

    // Toast Notice
    toastMsg &&
      h(
        "div",
        { className: "absolute bottom-5 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-xl bg-slate-900/95 border border-slate-700 text-xs font-semibold text-white shadow-2xl" },
        toastMsg
      ),

    // Temporary Google Place Card ("Save to Directory")
    tempPlace &&
      h(
        "div",
        { className: "absolute bottom-5 left-4 z-20 w-80 rounded-2xl bg-[#0d1424]/95 backdrop-blur-md border border-slate-700 p-4 shadow-2xl space-y-2.5" },
        h("div", { className: "flex items-start justify-between gap-2" },
          h("div", null,
            h("div", { className: "text-[10px] font-bold uppercase text-blue-400" }, "Google Place Selected"),
            h("h4", { className: "text-sm font-bold text-white mt-0.5" }, tempPlace.name)
          ),
          h("button", { type: "button", onClick: () => setTempPlace(null), className: "text-slate-400 hover:text-white text-xs cursor-pointer" }, "✕")
        ),
        h("p", { className: "text-xs text-slate-400" }, tempPlace.address),
        h("div", { className: "flex gap-2 pt-1" },
          h(
            "button",
            {
              type: "button",
              onClick: () => reverseGeocodeAndOpenForm(tempPlace.lat, tempPlace.lng, tempPlace),
              className: "flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
            },
            "+ Save to Directory"
          ),
          h(
            "a",
            {
              href: `https://www.google.com/maps/dir/?api=1&destination=${tempPlace.lat},${tempPlace.lng}&travelmode=driving`,
              target: "_blank",
              rel: "noreferrer",
              className: "px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
            },
            "Directions"
          )
        )
      ),

    // Google Maps-Style Slide-Over Info Drawer
    selectedLoc &&
      h(
        "div",
        { className: "absolute top-16 right-3 bottom-3 z-20 w-full max-w-sm rounded-2xl bg-[#0d1424]/95 backdrop-blur-md border border-slate-700/80 shadow-2xl flex flex-col overflow-hidden" },
        h(
          "div",
          { className: "p-4 border-b border-slate-800 flex items-start justify-between gap-2" },
          h(
            "div",
            null,
            h("div", { className: "flex items-center gap-2 flex-wrap" },
              h("span", {
                className: "px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border",
                style: {
                  borderColor: (CAT_META[selectedLoc.category]?.color || "#6366f1") + "66",
                  color: CAT_META[selectedLoc.category]?.color || "#a5b4fc",
                  backgroundColor: (CAT_META[selectedLoc.category]?.color || "#6366f1") + "20"
                }
              }, selectedLoc.category),
              h("span", { className: "text-xs font-bold text-amber-400" }, `★ ${selectedLoc.internal_rating || 4.5}`),
              h("span", {
                className: `px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  openStatus?.isOpen ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"
                }`
              }, `${openStatus?.label} · ${openStatus?.detail}`)
            ),
            h("h3", { className: "text-base font-bold text-white mt-2" }, selectedLoc.name)
          ),
          h("button", { type: "button", onClick: () => setSelectedLoc(null), className: "text-slate-400 hover:text-white text-sm px-1 cursor-pointer" }, "✕")
        ),
        h(
          "div",
          { className: "flex-1 overflow-y-auto p-4 space-y-3 text-xs" },
          selectedLoc.address && h("div", { className: "text-slate-300" }, "📍 ", selectedLoc.address),
          h(
            "div",
            { className: "grid grid-cols-2 gap-2" },
            h("div", { className: "rounded-xl bg-slate-900/90 border border-slate-800 p-2.5" },
              h("div", { className: "text-[10px] text-slate-400 uppercase" }, "Avg Halting Time"),
              h("div", { className: "text-sm font-bold text-amber-300 mt-0.5" }, formatHaltingMins(selectedLoc.avg_halting_mins))
            ),
            h("div", { className: "rounded-xl bg-slate-900/90 border border-slate-800 p-2.5" },
              h("div", { className: "text-[10px] text-slate-400 uppercase" }, "Gate Contact"),
              h("div", { className: "text-xs font-bold text-white mt-0.5 truncate" }, selectedLoc.contact_name || "—"),
              h("div", { className: "text-[11px] text-cyan-400 font-mono" }, selectedLoc.contact_phone || "No phone")
            )
          ),
          selectedLoc.gate_notes &&
            h("div", { className: "rounded-xl bg-slate-900/90 border border-slate-800 p-3 space-y-1" },
              h("div", { className: "text-[10px] font-bold uppercase text-slate-400" }, "Gate & Entry Notes"),
              h("div", { className: "text-slate-200 whitespace-pre-line" }, selectedLoc.gate_notes)
            ),

          // Action Buttons Grid
          h(
            "div",
            { className: "grid grid-cols-2 gap-2 pt-1" },
            selectedLoc.contact_phone
              ? h("a", { href: `tel:${selectedLoc.contact_phone}`, className: "py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-center" }, "📞 Call Gate")
              : h("button", { disabled: true, className: "py-2 rounded-xl bg-slate-800 text-slate-500 font-semibold" }, "No Phone"),
            h("a", {
              href: `https://www.google.com/maps/dir/?api=1&destination=${selectedLoc.lat},${selectedLoc.lng}&travelmode=driving`,
              target: "_blank",
              rel: "noreferrer",
              className: "py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-center"
            }, "🧭 Directions"),
            h("button", {
              type: "button",
              onClick: () => handleUseInRoute(selectedLoc),
              className: "py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer"
            }, "🛣️ Use in Route"),
            h("a", {
              href: `https://wa.me/?text=${encodeURIComponent(buildShareText(selectedLoc))}`,
              target: "_blank",
              rel: "noreferrer",
              className: "py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-center"
            }, "💬 WhatsApp Pin")
          ),
          h(
            "div",
            { className: "flex gap-2" },
            h("button", {
              type: "button",
              onClick: async () => {
                const txt = buildShareText(selectedLoc);
                if (navigator.share) {
                  try { await navigator.share({ title: selectedLoc.name, text: txt }); return; } catch (_) {}
                }
                try { await navigator.clipboard.writeText(txt); showNotice("Copied Google Maps pin & details!"); } catch (_) {}
              },
              className: "flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-slate-700 cursor-pointer"
            }, "📋 Share / Copy Pin"),
            h("button", {
              type: "button",
              onClick: () => {
                setEditingLocId(selectedLoc.id);
                setFormState({ ...selectedLoc, operating_hours: selectedLoc.operating_hours || DEFAULT_HOURS });
                setFormOpen(true);
              },
              className: "px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold border border-slate-700 cursor-pointer"
            }, "Edit"),
            h("button", {
              type: "button",
              onClick: () => handleDeleteLoc(selectedLoc),
              className: "px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 font-semibold border border-rose-500/30 cursor-pointer"
            }, "Delete")
          )
        )
      ),

    // Add / Edit Custom Location Modal
    formOpen &&
      h(
        "div",
        { className: "fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" },
        h(
          "form",
          {
            onSubmit: handleSaveForm,
            className: "bg-[#0d1424] border border-slate-700 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-3 text-xs text-slate-200 shadow-2xl"
          },
          h("div", { className: "flex items-center justify-between border-b border-slate-800 pb-2.5" },
            h("h3", { className: "text-base font-bold text-white" }, editingLocId ? "Edit Custom Location" : "Save to Locations Directory"),
            h("button", { type: "button", onClick: () => setFormOpen(false), className: "text-slate-400 hover:text-white text-sm cursor-pointer" }, "✕")
          ),
          h("div", { className: "grid grid-cols-2 gap-3" },
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Facility Name*"),
              h("input", { required: true, value: formState.name, onChange: (ev) => setFormState({ ...formState, name: ev.target.value }), className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-white" })
            ),
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Category*"),
              h("select", { value: formState.category, onChange: (ev) => setFormState({ ...formState, category: ev.target.value }), className: "w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-white" },
                CATEGORIES.filter((c) => c.id !== "ALL").map((c) => h("option", { key: c.id, value: c.id }, c.label))
              )
            )
          ),
          h("div", { className: "grid grid-cols-3 gap-2" },
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "City"),
              h("input", { value: formState.city, onChange: (ev) => setFormState({ ...formState, city: ev.target.value }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white" })
            ),
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "State"),
              h("input", { value: formState.state, onChange: (ev) => setFormState({ ...formState, state: ev.target.value }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white" })
            ),
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Pincode"),
              h("input", { value: formState.pincode, onChange: (ev) => setFormState({ ...formState, pincode: ev.target.value }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white" })
            )
          ),
          h("div", null,
            h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Full Address"),
            h("input", { value: formState.address, onChange: (ev) => setFormState({ ...formState, address: ev.target.value }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white" })
          ),
          h("div", { className: "grid grid-cols-2 gap-3" },
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Gate Contact Name"),
              h("input", { value: formState.contact_name, onChange: (ev) => setFormState({ ...formState, contact_name: ev.target.value }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white" })
            ),
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Contact Phone"),
              h("input", { value: formState.contact_phone, onChange: (ev) => setFormState({ ...formState, contact_phone: ev.target.value }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white" })
            )
          ),
          h("div", { className: "grid grid-cols-2 gap-3" },
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Avg Halting (mins)"),
              h("input", { type: "number", min: 0, value: formState.avg_halting_mins, onChange: (ev) => setFormState({ ...formState, avg_halting_mins: Number(ev.target.value) }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white" })
            ),
            h("div", null,
              h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Rating (1.0 - 5.0)"),
              h("input", { type: "number", step: "0.1", min: 1, max: 5, value: formState.internal_rating, onChange: (ev) => setFormState({ ...formState, internal_rating: Number(ev.target.value) }), className: "w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white" })
            )
          ),
          h("div", null,
            h("label", { className: "block text-[11px] text-slate-400 mb-1" }, "Gate Notes / Entry & Night Restrictions"),
            h("textarea", { rows: 2, value: formState.gate_notes, onChange: (ev) => setFormState({ ...formState, gate_notes: ev.target.value }), className: "w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white" })
          ),
          h("div", { className: "flex justify-end gap-2 pt-2 border-t border-slate-800" },
            h("button", { type: "button", onClick: () => setFormOpen(false), className: "px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold cursor-pointer" }, "Cancel"),
            h("button", { type: "submit", disabled: saving, className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer disabled:opacity-50" }, saving ? "Saving..." : "Save Location")
          )
        )
      )
  );
}

export { LocationsDirectoryPage as default };
