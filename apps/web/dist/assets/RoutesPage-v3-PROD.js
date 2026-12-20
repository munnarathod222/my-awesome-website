import TripOverviewCalculator from"./TripOverviewCalculator-v2-CLEAN.js?v=20261220_tripcalc2";
const PricingEngineLazy=h.lazy(()=>import("./QuotesManagerPage-6LqGA_3o.js?v=20261216_brain1").then(m=>({default:m.PricingEngine})));import{parseRouteMeta,CORRIDOR_VEHICLE_TIERS}from"./RoutePricingBrain.js?v=20261216_brain1";import{r as h,j as e,aw as ae,ai as $e,be as fe,cK as be,aR as Fe,aU as Ze,bs as Qe,cp as de,ag as et,aK as Re,at as Pe,bb as tt,b_ as st,ae as rt,n as W,aq as Y,bT as Te,a2 as Me,cr as I,a6 as at,cA as Ae,by as ot,ap as nt,c1 as lt,c2 as dt,c3 as it}from"./vendor-react-Bs5V2qFE.js";import{C as m,ag as k,w as R,B as L,n as ct,s as xt,v as De,x as Le,O as A,l as g,I as Se,S as ie,e as ce,g as xe,h as me,i as P,o as Ke,y as ue,z as pe,A as G,E as x,F as he,G as c,t as F,p as ge}from"./index-F7L3R9.js";
import{D as JbcDialog,a as JbcDialogContent}from"./index-F7L3R9.js";import{A as mt,a as ut,b as pt,c as ht,d as gt,e as ft,f as bt,g as jt}from"./alert-dialog-BoC_xsw5.js";import{R as Nt}from"./RouteModal-v2-AUTH.js?v=20261216_brain1";import{f as U,getDirectGoogleMapsUrl}from"./locationUtils-CJF9iFYv.js";import"./vendor-radix-BQCqNqg0.js";import"./vendor-pdf-DtmgLs_2.js";
const JBC_SHORT_CODES = {
  hyderabad: "HYD", bengaluru: "BLR", bangalore: "BLR", mumbai: "BOM",
  delhi: "DEL", "new delhi": "DEL", chennai: "MAA", kolkata: "CCU",
  pune: "PNQ", ahmedabad: "AMD", jaipur: "JAI", surat: "STV", nagpur: "NAG",
  vijayawada: "VGA", visakhapatnam: "VTZ", hubli: "HBX", hubballi: "HBX",
  gulbarga: "GBR", kalaburagi: "GBR", indore: "IDR", bhopal: "BHO",
  lucknow: "LKO", kanpur: "KNU", patna: "PAT", coimbatore: "CJB",
  kochi: "COK", vadodara: "BDQ", nashik: "ISK", aurangabad: "IXU",
  raipur: "RPR", bhubaneswar: "BBI", guwahati: "GAU"
};
function jbcDeriveShortCode(cityName) {
  const clean = String(cityName || "").trim();
  if (!clean) return "LOC";
  const mapped = JBC_SHORT_CODES[clean.toLowerCase()];
  if (mapped) return mapped;
  const letters = clean.replace(/[^a-zA-Z]/g, "").toUpperCase();
  return (letters.slice(0, 3) || "LOC").padEnd(3, "X");
}
let jbcPlacesLibPromise = null;
function jbcLoadPlacesLib() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.google?.maps?.places?.AutocompleteSuggestion) return Promise.resolve(window.google.maps.places);
  if (jbcPlacesLibPromise) return jbcPlacesLibPromise;
  jbcPlacesLibPromise = fetch("/api/maps/config")
    .then(r => r.json())
    .then(async cfg => {
      if (!cfg?.enabled || !cfg?.browserKey) return null;
      if (!window.google?.maps) {
        await new Promise((res, rej) => {
          const sc = document.createElement("script");
          sc.src = "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(cfg.browserKey) + "&libraries=places,geometry&v=weekly";
          sc.async = true; sc.defer = true;
          sc.onload = res; sc.onerror = () => rej(new Error("Maps JS load failed"));
          document.head.appendChild(sc);
        });
      }
      if (window.google?.maps?.importLibrary) return await window.google.maps.importLibrary("places");
      return window.google?.maps?.places || null;
    })
    .catch(() => { jbcPlacesLibPromise = null; return null; });
  return jbcPlacesLibPromise;
}
function PlaceAutocompleteInput({ value, textValue = "", onSelect, onTextChange, placeholder = "Search city, industrial hub, logistics park...", required = false }) {
  const [query, setQuery] = h.useState(value?.city || value?.formattedAddress || textValue || "");
  const [suggestions, setSuggestions] = h.useState([]);
  const [open, setOpen] = h.useState(false);
  const [loading, setLoading] = h.useState(false);
  const [activeIdx, setActiveIdx] = h.useState(-1);
  const tokenRef = h.useRef(null);
  const wrapRef = h.useRef(null);
  const debRef = h.useRef(null);

  h.useEffect(() => {
    setQuery(value?.city || value?.formattedAddress || textValue || "");
  }, [value?.placeId, value?.city, textValue]);

  h.useEffect(() => {
    const onDown = ev => { if (wrapRef.current && !wrapRef.current.contains(ev.target)) setOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const ensureToken = async () => {
    const places = await jbcLoadPlacesLib();
    if (!places) return null;
    if (!tokenRef.current && places.AutocompleteSessionToken) {
      tokenRef.current = new places.AutocompleteSessionToken();
    }
    return places;
  };

  const runSearch = async input => {
    const trimmed = String(input || "").trim();
    if (trimmed.length < 2) { setSuggestions([]); setOpen(false); return; }
    setLoading(true);
    try {
      const savedPromise = fetch("/api/locations/search?parent_category=FREIGHT_SITE&q=" + encodeURIComponent(trimmed))
        .then(r => r.json())
        .then(j => (j?.success && Array.isArray(j.data) ? j.data.map(loc => ({
          _isSavedDir: true,
          _savedLoc: loc,
          placePrediction: {
            placeId: loc.google_place_id || ("custom_" + loc.id),
            mainText: { text: loc.name },
            secondaryText: { text: [loc.category, loc.city, loc.address].filter(Boolean).join(" · ") }
          }
        })) : []))
        .catch(() => []);

      let googlePromise = Promise.resolve([]);
      if (trimmed.length >= 3) {
        googlePromise = ensureToken().then(async places => {
          if (!places?.AutocompleteSuggestion) return [];
          const req = {
            input: trimmed,
            includedRegionCodes: ["IN"],
            includedPrimaryTypes: ["locality", "sublocality", "administrative_area_level_3", "establishment", "transit_station"],
            sessionToken: tokenRef.current
          };
          let res;
          try {
            res = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions(req);
          } catch (_) {
            res = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
              input: trimmed, includedRegionCodes: ["IN"], sessionToken: tokenRef.current
            });
          }
          return Array.isArray(res?.suggestions) ? res.suggestions : [];
        }).catch(() => []);
      }

      const [savedList, googleList] = await Promise.all([savedPromise, googlePromise]);
      const combined = [...savedList, ...googleList];
      setSuggestions(combined);
      setActiveIdx(-1);
      setOpen(combined.length > 0);
    } catch (_) {
      setSuggestions([]); setOpen(false);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = ev => {
    const val = ev.target.value;
    setQuery(val);
    if (onTextChange) onTextChange(val);
    if (debRef.current) clearTimeout(debRef.current);
    debRef.current = setTimeout(() => runSearch(val), 300);
  };

  const handlePick = async sug => {
    if (sug?._isSavedDir && sug._savedLoc) {
      const loc = sug._savedLoc;
      setOpen(false);
      const city = loc.city || loc.name;
      const pt = {
        placeId: loc.google_place_id || ("custom_" + loc.id),
        city,
        formattedAddress: loc.address || loc.name,
        shortCode: jbcDeriveShortCode(city),
        lat: Number(loc.lat || 0),
        lng: Number(loc.lng || 0)
      };
      setQuery(loc.name || pt.city);
      if (onSelect) onSelect(pt);
      return;
    }
    const pred = sug?.placePrediction;
    if (!pred) return;
    setOpen(false);
    setLoading(true);
    try {
      const places = await jbcLoadPlacesLib();
      const place = pred.toPlace();
      await place.fetchFields({ fields: ["id", "displayName", "formattedAddress", "location", "addressComponents"] });
      tokenRef.current = places?.AutocompleteSessionToken ? new places.AutocompleteSessionToken() : null;
      const comps = Array.isArray(place.addressComponents) ? place.addressComponents : [];
      const pickComp = tp => comps.find(c => Array.isArray(c.types) && c.types.includes(tp))?.longText || "";
      const city = pickComp("locality") || pickComp("administrative_area_level_3") || pickComp("administrative_area_level_2") || place.displayName || pred.mainText?.text || "";
      const formattedAddress = place.formattedAddress || pred.text?.text || city;
      const lat = typeof place.location?.lat === "function" ? place.location.lat() : Number(place.location?.lat || 0);
      const lng = typeof place.location?.lng === "function" ? place.location.lng() : Number(place.location?.lng || 0);
      const pt = {
        placeId: place.id || pred.placeId || "",
        city: String(city).trim(),
        formattedAddress: String(formattedAddress).trim(),
        shortCode: jbcDeriveShortCode(city),
        lat,
        lng
      };
      setQuery(pt.city || pt.formattedAddress);
      if (onSelect) onSelect(pt);
    } catch (_) {
      const fb = pred.mainText?.text || query;
      const pt = { placeId: pred.placeId || "", city: fb, formattedAddress: pred.text?.text || fb, shortCode: jbcDeriveShortCode(fb), lat: 0, lng: 0 };
      setQuery(pt.city);
      if (onSelect) onSelect(pt);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = ev => {
    if (!open || suggestions.length === 0) return;
    if (ev.key === "ArrowDown") { ev.preventDefault(); setActiveIdx(i => Math.min(suggestions.length - 1, i + 1)); }
    else if (ev.key === "ArrowUp") { ev.preventDefault(); setActiveIdx(i => Math.max(0, i - 1)); }
    else if (ev.key === "Enter" && activeIdx >= 0) { ev.preventDefault(); handlePick(suggestions[activeIdx]); }
    else if (ev.key === "Escape") { setOpen(false); }
  };

  return e.jsxs("div", {
    ref: wrapRef,
    className: "relative",
    children: [
      e.jsx("input", {
        type: "text",
        required,
        value: query,
        onFocus: ensureToken,
        onChange: handleChange,
        onKeyDown: handleKeyDown,
        placeholder,
        autoComplete: "off",
        className: "w-full h-9 px-3 rounded-md border border-slate-700/80 bg-slate-950/80 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      }),
      loading && e.jsx("span", { className: "absolute right-2.5 top-2.5 text-[10px] text-blue-400", children: "..." }),
      open && suggestions.length > 0 && e.jsx("div", {
        className: "absolute z-50 mt-1 w-full rounded-xl border border-slate-700 bg-[#0c1324] shadow-2xl max-h-56 overflow-y-auto",
        children: suggestions.map((sug, idx) => {
          const pred = sug.placePrediction;
          const mainText = pred?.mainText?.text || pred?.text?.text || "";
          const secondaryText = pred?.secondaryText?.text || "";
          return e.jsxs("button", {
            type: "button",
            onMouseDown: ev => { ev.preventDefault(); handlePick(sug); },
            className: "w-full text-left px-3 py-2 text-xs transition border-b border-slate-800/70 last:border-b-0 " + (idx === activeIdx ? "bg-blue-600/20 text-white" : "hover:bg-slate-800/70 text-slate-200"),
            children: [
              e.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                e.jsx("span", { className: "font-bold text-slate-100 truncate", children: mainText }),
                sug._isSavedDir && e.jsx("span", { className: "shrink-0 px-1.5 py-0.5 rounded bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 text-[9px] font-bold uppercase", children: "Saved Directory" })
              ] }),
              secondaryText && e.jsx("div", { className: "text-[11px] text-slate-400 truncate mt-0.5", children: secondaryText })
            ]
          }, pred?.placeId || idx);
        })
      })
    ]
  });
}


function jbcDecodePolyline(str) {
  if (!str) return [];
  let index = 0, lat = 0, lng = 0, coords = [];
  while (index < str.length) {
    let b, shift = 0, result = 0;
    do { b = str.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lat += (result & 1) ? ~(result >> 1) : (result >> 1);
    shift = 0; result = 0;
    do { b = str.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lng += (result & 1) ? ~(result >> 1) : (result >> 1);
    coords.push([lat / 1e5, lng / 1e5]);
  }
  return coords;
}
let jbcLeafletModalPromise = null;
function jbcLoadLeafletModal() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.L && window.L.map) return Promise.resolve(window.L);
  if (jbcLeafletModalPromise) return jbcLeafletModalPromise;
  jbcLeafletModalPromise = new Promise((res, rej) => {
    if (!document.getElementById("jbc-leaflet-css")) {
      const l = document.createElement("link");
      l.id = "jbc-leaflet-css"; l.rel = "stylesheet"; l.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(l);
    }
    const sc = document.createElement("script");
    sc.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"; sc.async = true;
    sc.onload = () => res(window.L || null); sc.onerror = rej;
    document.head.appendChild(sc);
  }).catch(() => { jbcLeafletModalPromise = null; return null; });
  return jbcLeafletModalPromise;
}
function RouteMapPreview({ originPoint, destinationPoint, viaPoints = [], overviewPolyline = "" }) {
  const mapRef = h.useRef(null);
  const instRef = h.useRef(null);
  const hasRoute = Boolean(overviewPolyline || (originPoint?.lat && destinationPoint?.lat));

  h.useEffect(() => {
    if (!hasRoute || !mapRef.current) return;
    let cancelled = false;
    jbcLoadLeafletModal().then(L => {
      if (cancelled || !L || !mapRef.current) return;
      if (instRef.current) { try { instRef.current.remove(); } catch (_) {} instRef.current = null; }
      const map = L.map(mapRef.current, { center: [17.385, 78.4867], zoom: 6, zoomControl: true });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(map);
      const pts = [];
      if (overviewPolyline) {
        const path = jbcDecodePolyline(overviewPolyline);
        if (path.length > 0) {
          L.polyline(path, { color: "#38bdf8", weight: 4, opacity: 0.95 }).addTo(map);
          path.forEach(p => pts.push(p));
        }
      }
      const addPin = (lat, lng, lbl, col) => {
        const icon = L.divIcon({
          className: "jbc-m-pin",
          html: '<div style="width:22px;height:22px;border-radius:999px;background:'+col+';color:#fff;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2px solid #0f172a;box-shadow:0 2px 6px rgba(0,0,0,.5);transform:translate(-50%,-50%);">'+lbl+'</div>',
          iconSize: [0, 0]
        });
        L.marker([lat, lng], { icon }).addTo(map);
        pts.push([lat, lng]);
      };
      if (originPoint?.lat && originPoint?.lng) addPin(Number(originPoint.lat), Number(originPoint.lng), "A", "#10b981");
      (viaPoints || []).forEach((vp, i) => { if (vp?.lat && vp?.lng) addPin(Number(vp.lat), Number(vp.lng), String(i + 1), "#f59e0b"); });
      if (destinationPoint?.lat && destinationPoint?.lng) addPin(Number(destinationPoint.lat), Number(destinationPoint.lng), "B", "#ef4444");
      if (pts.length > 0) map.fitBounds(pts, { padding: [24, 24] });
      instRef.current = map;
      setTimeout(() => { try { map.invalidateSize(); } catch (_) {} }, 120);
    });
    return () => { cancelled = true; if (instRef.current) { try { instRef.current.remove(); } catch (_) {} instRef.current = null; } };
  }, [hasRoute, overviewPolyline, originPoint?.lat, originPoint?.lng, destinationPoint?.lat, destinationPoint?.lng, JSON.stringify((viaPoints || []).map(v => v?.placeId || v?.city || ""))]);

  if (!hasRoute) return null;
  return e.jsx("div", {
    className: "rounded-xl border border-slate-700/80 overflow-hidden bg-slate-950",
    children: e.jsx("div", { ref: mapRef, className: "w-full h-44", style: { width: "100%", height: "176px" } })
  });
}
function vt(i=[],C=[]){
  const f=Array.isArray(C)?C:[],l={};
  (Array.isArray(i)?i:[]).forEach(r=>{
    const N=r.id,p=r.route_name||`${r.origin_village||r.start_location||""} - ${r.destination_village||r.end_location||""}`,w=r.route_code||"CORRIDOR";
    l[N]={id:r.id,routeName:p,routeCode:w,distanceKm:parseFloat(r.distance_km||r.distance)||0,standardRate:parseFloat(r.amount_per_trip)||0,standardToll:parseFloat(r.fastag_charge)||0,stopsCount:Array.isArray(r.stops)?r.stops.length:0,stops:Array.isArray(r.stops)?r.stops:[],tripCount:0,totalRevenue:0,totalFuelCost:0,totalTollCost:0,totalDriverBata:0,totalExpenses:0,netProfit:0,profitMarginPercent:0,avgTransitHours:0,tollVariances:[],isRoundTrip:!!(r.is_round_trip_rate||r.is_round_trip||p.includes("/"))};
  });
  f.forEach(r=>{
    let N=r.route_id;
    const rawRoute=(r.route||"").trim();
    if(!N||!l[N]){
      const p=(r.origin_village||r.start_location||"").trim().toLowerCase(),w=(r.destination_village||r.end_location||"").trim().toLowerCase();
      const normR=rawRoute.toLowerCase().replace(/\s+/g," ");
      const S=(Array.isArray(i)?i:[]).find(v=>{
        const y=(v.origin_village||v.start_location||"").trim().toLowerCase(),T=(v.destination_village||v.end_location||"").trim().toLowerCase();
        const vn=(v.route_name||"").trim().toLowerCase();
        if(normR&&vn&&(vn===normR||normR.includes(vn)||vn.includes(normR)))return!0;
        return p&&w&&((y===p&&T===w)||(y===w&&T===p));
      });
      if(S)N=S.id;
      else if(rawRoute){
        N="dyn_"+rawRoute.toLowerCase().replace(/[^a-z0-9]+/g,"_");
        if(!l[N])l[N]={id:N,routeName:rawRoute,routeCode:rawRoute.slice(0,12).toUpperCase(),distanceKm:parseFloat(r.kms||r.distance||0)||0,standardRate:0,standardToll:0,stopsCount:0,stops:[],tripCount:0,totalRevenue:0,totalFuelCost:0,totalTollCost:0,totalDriverBata:0,totalExpenses:0,netProfit:0,profitMarginPercent:0,avgTransitHours:0,tollVariances:[],isRoundTrip:rawRoute.includes("/")};
      }
    }
    if(N&&l[N]){
      const p=l[N];p.tripCount+=1;
      const w=parseFloat(r.revenue||r.freight_amount||r.amount_per_trip)||0;
      const S=parseFloat(r.fuel_expenses||r.diesel_cost||r.fuel_cost)||0;
      const v=parseFloat(r.toll_expenses||r.fastag_charge||r.toll_deduction||r.toll_amount)||0;
      const y=parseFloat(r.driver_bata||r.bata||r.advance_paid_to_driver)||0;
      const T=parseFloat(r.other_expenses||r.misc_expenses||r.vendor_payout)||0;
      const Z=Math.max(S+v+y+T,parseFloat(r.total_trip_expense)||0);
      const V=w-Z;
      p.totalRevenue+=w;p.totalFuelCost+=S;p.totalTollCost+=v;p.totalDriverBata+=y;p.totalExpenses+=Z;p.netProfit+=V;
      if(p.standardToll>0&&v>0){const Q=v-p.standardToll;Math.abs(Q)>50&&p.tollVariances.push({tripId:r.trip_id||r.id||r.lr_number,truckNo:r.truck_number||"Fleet",actualToll:v,expectedToll:p.standardToll,variance:Q});}
    }
  });
  let u=0,D=0,H=0;const q=[];
  const O=Object.values(l).filter(r=>r.tripCount>0||r.standardRate>0).map(r=>(r.totalRevenue>0?r.profitMarginPercent=r.netProfit/r.totalRevenue*100:r.profitMarginPercent=0,u+=r.totalRevenue,D+=r.netProfit,H+=r.tripCount,r.tollVariances.length>0&&r.tollVariances.forEach(N=>{q.push({corridorName:r.routeName,corridorCode:r.routeCode,...N})}),r.profitMarginPercent>=30?(r.tier="gold",r.tierLabel="🥇 Gold Profit Corridor"):r.profitMarginPercent>=15?(r.tier="standard",r.tierLabel="⚡ Standard Corridor"):(r.tier="risk",r.tierLabel="⚠️ Low Margin Corridor"),r));
  return O.sort((r,N)=>N.netProfit-r.netProfit),{corridors:O,totalRevenue:u,totalProfit:D,totalTripCount:H,overallMarginPercent:u>0?D/u*100:0,varianceAlerts:q}
}function wt({routes:i=[],tripLogs:C=[]}){const f=h.useMemo(()=>vt(i,C),[i,C]);return e.jsxs("div",{className:"space-y-6",children:[e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",children:[e.jsxs(m,{className:"bg-slate-900/90 border-slate-800 p-4 rounded-2xl shadow-lg relative overflow-hidden",children:[e.jsx("div",{className:"absolute top-0 right-0 p-3 opacity-10 text-emerald-400",children:e.jsx(ae,{className:"w-16 h-16"})}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("span",{className:"text-[11px] font-bold text-slate-400 uppercase tracking-widest block",children:"TOTAL CORRIDOR REVENUE"}),e.jsx("div",{className:"text-2xl font-black font-mono text-emerald-400",children:k(f.totalRevenue)}),e.jsxs("p",{className:"text-xs text-slate-400 font-medium pt-1",children:["Executed across ",e.jsx("span",{className:"text-white font-bold",children:f.totalTripCount})," trips"]})]})]}),e.jsxs(m,{className:"bg-slate-900/90 border-slate-800 p-4 rounded-2xl shadow-lg relative overflow-hidden",children:[e.jsx("div",{className:"absolute top-0 right-0 p-3 opacity-10 text-sky-400",children:e.jsx($e,{className:"w-16 h-16"})}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("span",{className:"text-[11px] font-bold text-slate-400 uppercase tracking-widest block",children:"NET PROFIT MARGIN"}),e.jsxs("div",{className:"text-2xl font-black font-mono text-sky-400",children:[f.overallMarginPercent.toFixed(1),"%"]}),e.jsxs("p",{className:"text-xs text-slate-400 font-medium pt-1",children:["Net Profit: ",e.jsx("span",{className:"text-emerald-400 font-bold",children:k(f.totalProfit)})]})]})]}),e.jsxs(m,{className:"bg-slate-900/90 border-slate-800 p-4 rounded-2xl shadow-lg relative overflow-hidden",children:[e.jsx("div",{className:"absolute top-0 right-0 p-3 opacity-10 text-amber-400",children:e.jsx(fe,{className:"w-16 h-16"})}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("span",{className:"text-[11px] font-bold text-slate-400 uppercase tracking-widest block",children:"EXPENSE VARIANCE ALERTS"}),e.jsx("div",{className:"text-2xl font-black font-mono text-amber-400",children:f.varianceAlerts.length}),e.jsx("p",{className:"text-xs text-slate-400 font-medium pt-1",children:"FASTag toll & fuel budget overruns"})]})]}),e.jsxs(m,{className:"bg-slate-900/90 border-slate-800 p-4 rounded-2xl shadow-lg relative overflow-hidden",children:[e.jsx("div",{className:"absolute top-0 right-0 p-3 opacity-10 text-purple-400",children:e.jsx(be,{className:"w-16 h-16"})}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("span",{className:"text-[11px] font-bold text-slate-400 uppercase tracking-widest block",children:"ACTIVE ROUTE CORRIDORS"}),e.jsx("div",{className:"text-2xl font-black font-mono text-purple-400",children:i.length}),e.jsx("p",{className:"text-xs text-slate-400 font-medium pt-1",children:"Paired Up & Down freight corridors"})]})]})]}),e.jsxs("div",{className:"grid grid-cols-1 lg:grid-cols-3 gap-6",children:[e.jsxs(m,{className:"lg:col-span-2 bg-slate-900/90 border-slate-800 p-5 rounded-3xl shadow-xl space-y-4",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs("div",{className:"flex items-center gap-2.5",children:[e.jsx("div",{className:"p-2 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400",children:e.jsx(Fe,{className:"w-5 h-5"})}),e.jsxs("div",{children:[e.jsx("h3",{className:"text-sm font-extrabold uppercase tracking-wider text-white",children:"Corridor Profitability Leaderboard"}),e.jsx("p",{className:"text-xs text-slate-400",children:"Ranked by Net Margin & Total Profit Generated"})]})]}),e.jsx(R,{variant:"outline",className:"font-mono text-xs text-emerald-400 border-emerald-500/30 bg-emerald-500/10",children:"LIVE DATABASE RANKINGS"})]}),e.jsx("div",{className:"space-y-3",children:f.corridors.length===0?e.jsx("div",{className:"p-6 text-center text-slate-400 text-xs bg-slate-950/60 rounded-2xl border border-slate-800",children:"No route corridors logged yet."}):f.corridors.map((l,u)=>e.jsxs("div",{className:"bg-slate-950/80 border border-slate-800 hover:border-slate-700 p-4 rounded-2xl space-y-3 transition-all shadow-md",children:[e.jsxs("div",{className:"flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-900 pb-2.5",children:[e.jsxs("div",{className:"flex items-center gap-2.5",children:[e.jsxs("div",{className:`w-7 h-7 rounded-lg font-black text-xs flex items-center justify-center font-mono shrink-0 ${u===0?"bg-amber-400 text-slate-950 shadow-md shadow-amber-400/30":u===1?"bg-slate-300 text-slate-950":u===2?"bg-amber-700 text-white":"bg-slate-800 text-slate-300"}`,children:["#",u+1]}),e.jsxs("div",{children:[e.jsxs("div",{className:"font-extrabold text-sm text-white flex items-center gap-2",children:[e.jsx("span",{children:l.routeName}),e.jsx("span",{className:"font-mono text-[10px] text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20",children:l.routeCode})]}),e.jsxs("div",{className:"text-xs text-slate-400 mt-0.5",children:[l.distanceKm," KM • ",l.stopsCount," Intermediate Dock",l.stopsCount!==1?"s":""]})]})]}),e.jsx(R,{className:`font-extrabold text-xs px-3 py-1 rounded-xl w-fit ${l.tier==="gold"?"bg-emerald-500/20 text-emerald-400 border border-emerald-500/40":l.tier==="standard"?"bg-sky-500/20 text-sky-400 border border-sky-500/40":"bg-rose-500/20 text-rose-400 border border-rose-500/40"}`,children:l.tierLabel})]}),e.jsxs("div",{className:"grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1 bg-slate-900/60 p-3 rounded-xl border border-slate-800/60",children:[e.jsxs("div",{children:[e.jsx("span",{className:"text-[10px] text-slate-400 uppercase font-bold block",children:"Standard Rate"}),e.jsx("span",{className:"font-mono font-bold text-white",children:k(l.standardRate)})]}),e.jsxs("div",{children:[e.jsx("span",{className:"text-[10px] text-slate-400 uppercase font-bold block",children:"Total Revenue"}),e.jsx("span",{className:"font-mono font-bold text-emerald-400",children:k(l.totalRevenue)})]}),e.jsxs("div",{children:[e.jsx("span",{className:"text-[10px] text-slate-400 uppercase font-bold block",children:"Net Profit"}),e.jsx("span",{className:"font-mono font-bold text-sky-400",children:k(l.netProfit)})]}),e.jsxs("div",{children:[e.jsx("span",{className:"text-[10px] text-slate-400 uppercase font-bold block",children:"Margin %"}),e.jsxs("span",{className:"font-mono font-black text-amber-400",children:[l.profitMarginPercent.toFixed(1),"%"]})]})]})]},l.id))})]}),e.jsxs("div",{className:"space-y-6",children:[e.jsxs(m,{className:"bg-slate-900/90 border-slate-800 p-5 rounded-3xl shadow-xl space-y-4",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx(fe,{className:"w-5 h-5 text-amber-400"}),e.jsx("h3",{className:"text-xs font-extrabold uppercase tracking-wider text-white",children:"Expense Variance Alerts"})]}),e.jsxs(R,{variant:"outline",className:"text-[10px] font-mono text-amber-400 border-amber-500/30",children:[f.varianceAlerts.length," Flagged"]})]}),e.jsx("div",{className:"space-y-2.5 max-h-[360px] overflow-y-auto pr-1",children:f.varianceAlerts.length===0?e.jsx("div",{className:"p-4 text-center text-slate-400 text-xs bg-slate-950/60 rounded-2xl border border-slate-800",children:"✅ All trip tolls & fuel expenses match Route Master benchmarks perfectly!"}):f.varianceAlerts.map((l,u)=>e.jsxs("div",{className:"bg-slate-950 border border-slate-800/90 p-3 rounded-2xl space-y-1.5 shadow-sm",children:[e.jsxs("div",{className:"flex items-center justify-between text-xs",children:[e.jsx("span",{className:"font-extrabold text-white",children:l.corridorCode}),e.jsxs("span",{className:"font-mono text-[10px] text-slate-400",children:["Trip: ",l.tripId]})]}),e.jsxs("div",{className:"text-[11px] text-slate-300 font-mono flex items-center justify-between",children:[e.jsxs("span",{children:["Truck: ",e.jsx("strong",{className:"text-amber-400",children:l.truckNo})]}),e.jsxs("span",{className:"text-rose-400 font-bold",children:["Variance: +₹",Math.abs(l.variance)]})]}),e.jsxs("div",{className:"text-[10px] text-slate-400 font-mono",children:["Actual Toll: ₹",l.actualToll," (Standard Expected: ₹",l.expectedToll,")"]})]},u))})]}),e.jsxs(m,{className:"bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-900 border border-indigo-500/30 p-5 rounded-3xl shadow-xl space-y-3",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx(Ze,{className:"w-5 h-5 text-indigo-400"}),e.jsx("h3",{className:"text-xs font-extrabold uppercase tracking-wider text-indigo-300",children:"Route Intelligence Summary"})]}),e.jsx("p",{className:"text-xs text-slate-300 leading-relaxed",children:"All route tariffs, intermediate stops (`WARK`, `WARG`), and FASTag toll budgets are synced live between Route Master and live Trip Logs."})]})]})]})]})}const isRouteArchived=(r)=>{if(!r)return!1;if(r.is_archived===!0)return!0;const d=String(r.description||"").trim();if(/\[ARCHIVED\]/i.test(d))return!0;if(d.startsWith("{")&&d.endsWith("}")){try{return!!JSON.parse(d).is_archived}catch{}}return!1};const cleanRouteDesc=(desc)=>{const d=String(desc||"").trim();if(!d)return"";if(d.startsWith("{")&&d.endsWith("}")){try{const m=JSON.parse(d);return m.notes||""}catch{}}return d.replace(/\[ARCHIVED\]\s*/gi,"").replace(/\[PAIR:[^\]]+\]\s*/gi,"").replace(/\[UNPAIRED\]\s*/gi,"").trim()};const extractPairId=(desc)=>{const m=String(desc||"").match(/\[PAIR:([^\]]+)\]/i);return m?m[1].trim():""};const isUnpairedExplicit=(desc)=>/\[UNPAIRED\]/i.test(String(desc||""));const Ee=(i,C)=>{const f=(i.description||"").toLowerCase();if(f.includes("up leg"))return!0;if(f.includes("down leg"))return!1;if(C){const D=(C.description||"").toLowerCase();if(D.includes("up leg"))return!1;if(D.includes("down leg"))return!0}const l=(i.route_code||"").toUpperCase(),u=(C?.route_code||"").toUpperCase();return l.startsWith("MHYD")||l.startsWith("TUKKUGUDA")?!0:u.startsWith("MHYD")||u.startsWith("TUKKUGUDA")?!1:C&&i.created&&C.created?new Date(i.created)<new Date(C.created):l<u};function At(){const[i,C]=h.useState([]),[f,l]=h.useState([]),[realExpenses,setRealExpenses]=h.useState([]),[routeKindFilter,setRouteKindFilter]=h.useState("all"),[u,D]=h.useState(!0),[H,q]=h.useState(""),[O,r]=h.useState("all"),[N,p]=h.useState("all"),[w,S]=h.useState("grid"),[v,y]=h.useState(null),[T,Z]=h.useState("profit_desc"),[V,Q]=h.useState(""),[Ue,ee]=h.useState(!1),[Oe,te]=h.useState(null),[se,oe]=h.useState(null),[re,je]=h.useState(!1),[showArchived,setShowArchived]=h.useState(!1),[usageCounts,setUsageCounts]=h.useState({}),[K,Ie]=h.useState({key:"route_name",direction:"asc"}),ne=async()=>{D(!0);try{const[t,s,uc,expList]=await Promise.all([ge.collection("routes").getFullList({sort:"-created",$autoCancel:!1}),ge.collection("trip_logs").getFullList({sort:"-date",$autoCancel:!1}).catch(()=>[]),fetch("/api/routes/usage-counts").then(x=>x.json()).catch(()=>({})),ge.collection("expenses").getFullList({$autoCancel:!1}).catch(()=>[])]);C(t),l(s),setRealExpenses(expList||[]);if(uc&&uc.success&&uc.counts)setUsageCounts(uc.counts)}catch(t){console.error("Failed to fetch routes:",t),F.error("Failed to load routes")}finally{D(!1)}};h.useEffect(()=>{ne()},[]);const J=t=>{let s="asc";K.key===t&&K.direction==="asc"&&(s="desc"),Ie({key:t,direction:s})},Ne=()=>{te({allRoutes:i,isNew:!0}),ee(!0)},ve=t=>{if(t.is_combined_round_trip&&t.up_route&&t.down_route){te({...t,allRoutes:i}),ee(!0);return}te({...t,is_combined_round_trip:!1,allRoutes:i}),ee(!0)},we=t=>{oe(t)},handleArchiveToggle=async(t)=>{if(!t)return;const ids=t.is_combined_round_trip?[t.up_route?.id,t.down_route?.id].filter(Boolean):[t.id];const arch=isRouteArchived(t.up_route||t);const action=arch?"unarchive":"archive";je(!0);try{for(const rid of ids){const res=await fetch(`/api/routes/${encodeURIComponent(rid)}/${action}`,{method:"POST"});if(!res.ok)throw new Error("Failed to update archive status")}F.success(arch?"Route restored to active directory":"Route archived (historical Trip Logs kept intact)");oe(null);ne()}catch(err){console.error(err);F.error("Failed to update archive status")}finally{je(!1)}},handleUnpair=async(t,eBtn)=>{eBtn&&eBtn.stopPropagation();const upId=t.up_route?.id||t.id,downId=t.down_route?.id;if(!upId)return;try{const res=await fetch(`/api/routes/${encodeURIComponent(upId)}/unpair`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({partnerId:downId})});if(!res.ok)throw new Error("Unpair failed");F.success("Unpaired Up & Down legs into independent routes");ne()}catch(err){console.error(err);F.error("Failed to unpair routes")}},Ge=async()=>{if(!se)return;je(!0);try{const ids=se.is_combined_round_trip?[se.up_route?.id,se.down_route?.id].filter(Boolean):[se.id];let totalPreserved=0;for(const rid of ids){const res=await fetch(`/api/routes/${encodeURIComponent(rid)}/safe`,{method:"DELETE"});const d=await res.json().catch(()=>({}));if(!res.ok||!d.success)throw new Error(d.error||"Failed to delete route");totalPreserved+=Number(d.preservedTrips||0)}F.success(totalPreserved>0?`Route deleted safely. ${totalPreserved} historical trip(s) preserved.`:"Route deleted successfully");oe(null);ne()}catch(t){console.error("Failed to delete route:",t),F.error(t.message||"Failed to delete route")}finally{je(!1)}},ye=(t,s)=>{s.stopPropagation(),navigator.clipboard.writeText(t.route_code||""),y(t.id),F.success(`Copied route code: ${t.route_code}`),setTimeout(()=>y(null),2e3)},He=t=>{if(!t)return{start:"N/A",end:"N/A"};const s=t.split(/(?:\s+to\s+|\s*-\s*|\s*➔\s*|\s*->\s*)/i);return s.length>=2?{start:s[0].trim(),end:s[s.length-1].trim()}:{start:t,end:""}},Ve=t=>t?t<100?{border:"border-t-sky-500 dark:border-t-sky-400",badge:"bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",text:"Short (<100 km)"}:t<=300?{border:"border-t-amber-500 dark:border-t-amber-400",badge:"bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",text:"Medium (100-300 km)"}:{border:"border-t-indigo-500 dark:border-t-indigo-400",badge:"bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",text:"Long (>300 km)"}:{border:"border-t-slate-400 dark:border-t-slate-600",badge:"bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20",text:"Unknown Distance"},activeRoutes=i.filter(t=>!isRouteArchived(t)),archivedCount=i.length-activeRoutes.length,z=activeRoutes.length,ze=activeRoutes.reduce((t,s)=>t+(s.distance_km||0),0),Be=z?Math.round(ze/z):0,We=z?Math.round(activeRoutes.reduce((t,s)=>t+(s.amount_per_trip||0),0)/z):0,Ye=z?Math.max(...activeRoutes.map(t=>t.distance_km||0)):0,E=[...i.filter(t=>{if(showArchived?!isRouteArchived(t):isRouteArchived(t))return!1;const s=(t.route_name||"").toLowerCase().includes(H.toLowerCase())||(t.route_code||"").toLowerCase().includes(H.toLowerCase())||(t.start_location||"").toLowerCase().includes(H.toLowerCase())||(t.end_location||"").toLowerCase().includes(H.toLowerCase());let o=!0;O==="short"?o=(t.distance_km||0)<100:O==="medium"?o=(t.distance_km||0)>=100&&(t.distance_km||0)<=300:O==="long"&&(o=(t.distance_km||0)>300);let a=!0;const d=t.amount_per_trip||0;const _meta=parseRouteMeta(t);const kindOk=routeKindFilter==="all"||(routeKindFilter==="market_corridor"?_meta.is_public_corridor:!_meta.is_public_corridor);return N==="budget"?a=d<1e4:N==="standard"?a=d>=1e4&&d<=25e3:N==="premium"&&(a=d>25e3),s&&o&&a&&kindOk})].sort((t,s)=>{let o=t[K.key],a=s[K.key];return typeof o=="string"&&(o=o.toLowerCase()),typeof a=="string"&&(a=a.toLowerCase()),o<a?K.direction==="asc"?-1:1:o>a?K.direction==="asc"?1:-1:0}),_e=h.useMemo(()=>{if(!E||E.length===0)return[];const normSegs=code=>String(code||"").toUpperCase().split(/(?:->|➔|-|\bTO\b)/i).map(x=>x.trim()).filter(Boolean);const t=new Set,s=[];for(let o=0;o<E.length;o++){const a=E[o];if(t.has(a.id))continue;if(isUnpairedExplicit(a.description)){t.add(a.id),s.push(a);continue}let d=null;const aPairId=extractPairId(a.description),le=(a.route_code||"").trim().toUpperCase(),aSegs=normSegs(le),aStart=(a.start_location||"").trim().toLowerCase(),aEnd=(a.end_location||"").trim().toLowerCase();for(let _=0;_<E.length;_++){if(o===_)continue;const n=E[_];if(t.has(n.id)||isUnpairedExplicit(n.description))continue;const nPairId=extractPairId(n.description),Ce=(n.route_code||"").trim().toUpperCase(),nSegs=normSegs(Ce),nStart=(n.start_location||"").trim().toLowerCase(),nEnd=(n.end_location||"").trim().toLowerCase();const explicitPair=(aPairId&&aPairId===n.id)||(nPairId&&nPairId===a.id);const codeLink=(a.down_route_code&&Ce&&a.down_route_code.trim().toUpperCase()===Ce)||(n.down_route_code&&le&&n.down_route_code.trim().toUpperCase()===le);const mhydWark=(le.includes("MHYD")&&le.includes("WARK")&&Ce.includes("WARK")&&Ce.includes("MHYD"));const exactRevCode=aSegs.length>=2&&nSegs.length>=2&&aSegs[0]===nSegs[nSegs.length-1]&&aSegs[aSegs.length-1]===nSegs[0];const exactRevCity=Boolean(aStart&&aEnd&&nStart&&nEnd&&aStart===nEnd&&aEnd===nStart);if(explicitPair||codeLink||mhydWark||exactRevCode||exactRevCity){d=n;break}}if(d){t.add(a.id),t.add(d.id);const _=Ee(a,d),n=_?a:d,j=_?d:a,upFare=Number(n.amount_per_trip)||0,downFare=Number(j.amount_per_trip)||0,totalFare=upFare+downFare,upDist=Number(n.distance_km)||0,downDist=Number(j.distance_km)||0,totalDist=upDist+downDist,totalToll=(Number(n.fastag_charge)||0)+(Number(j.fastag_charge)||0);s.push({id:`combined-${n.id}-${j.id}`,is_combined_round_trip:!0,up_route:n,down_route:j,stops:n.stops||[],up_stops:n.stops||[],down_stops:j.stops||[],route_code:n.route_code,down_route_code:j.route_code,route_name:`${n.route_name||"Up Leg"} / ${j.route_name||"Down Leg"}`,start_location:n.start_location||"",end_location:n.end_location||"",down_start_location:j.start_location||"",down_end_location:j.end_location||"",distance_km:upDist||downDist,up_distance_km:upDist,down_distance_km:downDist,total_round_trip_km:totalDist,amount_per_trip:upFare,down_amount_per_trip:downFare,round_trip_amount:totalFare,fastag_charge:totalToll,description:cleanRouteDesc(n.description)||cleanRouteDesc(j.description)||"Up & Down Contract Pair",is_round_trip:!0,is_round_trip_rate:!0})}else t.add(a.id),s.push(a)}return s},[E]),ke=h.useMemo(()=>{const expByTrip={};(Array.isArray(realExpenses)?realExpenses:[]).forEach(ex=>{const tid=ex.trip_id||ex.trip_ref;if(tid)expByTrip[tid]=(expByTrip[tid]||0)+(Number(ex.amount)||0);});const t={};(Array.isArray(i)?i:[]).forEach(s=>{const o=(s.route_name||"").trim().toLowerCase();t[o]={id:s.id,routeName:s.route_name,routeCode:s.route_code||"R-GEN",distanceKm:Number(s.distance_km)||0,standardRate:Number(s.amount_per_trip)||0,tripsCount:0,totalRevenue:0,totalDieselCost:0,totalTollCost:0,totalDriverAdvance:0,totalExpenses:0}}),(Array.isArray(f)?f:[]).forEach(s=>{if(!s.route&&!s.route_id)return;const o=(s.route||"").trim().toLowerCase();let a=s.route_id?Object.values(t).find(x=>x.id===s.route_id):null;if(!a&&o)a=t[o];if(!a&&o){const M=Object.keys(t).find(B=>B.includes(o)||o.includes(B));M&&(a=t[M])}if(!a&&o){t[o]={id:`trip-route-${s.id}`,routeName:s.route,routeCode:"TRIP-RT",distanceKm:Number(s.distance_km||s.kms)||0,standardRate:Number(s.revenue)||0,tripsCount:0,totalRevenue:0,totalDieselCost:0,totalTollCost:0,totalDriverAdvance:0,totalExpenses:0};a=t[o]}if(!a)return;a.tripsCount+=1;const d=Number(s.revenue)||Number(s.freight_amount)||0,_=Number(s.diesel_amount||s.fuel_expenses||s.fuel_cost)||0,n=Number(s.toll_deduction||s.toll_expenses||s.fastag_charge||s.toll_amount)||0,j=Number(s.driver_advance||s.driver_bata||s.bata)||0,linkedExp=expByTrip[s.id]||expByTrip[s.trip_id]||0,rowExp=Math.max(_+n+j,Number(s.total_trip_expense)||0,linkedExp);a.totalRevenue+=d,a.totalDieselCost+=_,a.totalTollCost+=n,a.totalDriverAdvance+=j,a.totalExpenses+=rowExp});return Object.values(t).filter(s=>s.tripsCount>0).map(s=>{const o=s.tripsCount,a=s.totalRevenue,d=s.totalExpenses,_=a-d,n=a>0?Number((_/a*100).toFixed(1)):0,j=s.distanceKm>0&&o>0?Number((a/(o*s.distanceKm)).toFixed(2)):0,M=o>0?Math.round(_/o):0;return{...s,tripsCount:o,revenue:a,expenses:d,netProfit:_,profitMargin:n,revenuePerKm:j,profitPerTrip:M}})},[i,f,realExpenses]),$=h.useMemo(()=>{let t=[...ke];if(V){const s=V.toLowerCase();t=t.filter(o=>o.routeName.toLowerCase().includes(s)||o.routeCode.toLowerCase().includes(s))}return t.sort((s,o)=>T==="profit_desc"?o.netProfit-s.netProfit:T==="profit_asc"?s.netProfit-o.netProfit:T==="margin_desc"?o.profitMargin-s.profitMargin:T==="trips_desc"?o.tripsCount-s.tripsCount:T==="rev_km_desc"?o.revenuePerKm-s.revenuePerKm:o.netProfit-s.netProfit),t.map((s,o)=>({...s,rank:o+1}))},[ke,T,V]),b=h.useMemo(()=>{if($.length===0)return{topProfit:null,topMargin:null,topPerKm:null,leastProfitable:null};const t=[...$].sort((a,d)=>d.netProfit-a.netProfit),s=[...$].sort((a,d)=>d.profitMargin-a.profitMargin),o=[...$].sort((a,d)=>d.revenuePerKm-a.revenuePerKm);return{topProfit:t[0],topMargin:s[0],topPerKm:o[0],leastProfitable:t[t.length-1]}},[$]),X=({columnKey:t})=>K.key!==t?e.jsx(lt,{className:"w-3.5 h-3.5 ml-1 opacity-40"}):K.direction==="asc"?e.jsx(dt,{className:"w-3.5 h-3.5 ml-1 text-primary"}):e.jsx(it,{className:"w-3.5 h-3.5 ml-1 text-primary"});return e.jsxs(e.Fragment,{children:[e.jsx(Qe,{children:e.jsx("title",{children:"Route Master - Jai Bhavani Cargo"})}),e.jsxs("div",{className:"w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8",children:[e.jsxs("div",{className:"flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-card to-card/50 p-6 rounded-2xl border border-border/60 shadow-sm relative overflow-hidden",children:[e.jsx("div",{className:"absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -z-10"}),e.jsxs("div",{className:"space-y-1",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("span",{className:"p-2 bg-primary/10 text-primary rounded-xl",children:e.jsx(de,{className:"w-6 h-6"})}),e.jsx("h1",{className:"text-3xl font-bold tracking-tight font-heading text-foreground",children:"Route Master"})]}),e.jsx("p",{className:"text-muted-foreground",children:"Manage and optimize standard fleet routes, pricing models, and templates."})]}),e.jsxs(L,{onClick:Ne,className:"shadow-md rounded-xl px-5 hover:scale-[1.02] active:scale-95 transition-all",children:[e.jsx(et,{className:"w-4 h-4 mr-2"})," Add Route Template"]})]}),e.jsxs(ct,{defaultValue:typeof window!=="undefined"&&new URLSearchParams(window.location.search).get("tab")||"directory",className:"w-full space-y-6",children:[e.jsx("div",{className:"flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border/50 pb-4",children:e.jsxs(xt,{className:"bg-card border border-border/60 p-1 rounded-2xl flex-wrap h-auto gap-1",children:[e.jsxs(De,{value:"directory",className:"rounded-xl px-4 py-2 font-bold text-xs flex items-center gap-2",children:[e.jsx(de,{className:"w-4 h-4 text-primary"})," Routes & Market Corridors"]}),e.jsxs(De,{value:"slabs",className:"rounded-xl px-4 py-2 font-bold text-xs flex items-center gap-2 border border-emerald-500/30 text-emerald-400 bg-emerald-500/5 hover:bg-emerald-500/10 transition-colors shadow-sm",children:[e.jsx("span",{className:"text-base"},"📊")," Distance & Vehicle Rate Slabs"]}),e.jsxs(De,{value:"leaderboard",className:"rounded-xl px-4 py-2 font-bold text-xs flex items-center gap-2 border border-amber-500/30 text-amber-400",children:[e.jsx(Fe,{className:"w-4 h-4 text-amber-400"})," Profitability Leaderboard"]}),e.jsxs(De,{value:"trip-overview",className:"rounded-xl px-4 py-2 font-bold text-xs flex items-center gap-2 border border-blue-500/30 text-blue-400 bg-blue-500/5 hover:bg-blue-500/10 transition-colors shadow-sm",children:[e.jsx("span",{className:"text-base"},"📈")," Trip Cost & Margin Simulator"]})]})}),e.jsxs(Le,{value:"directory",className:"space-y-8 m-0 p-0",children:[e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6",children:[e.jsx(m,{className:"border border-border/50 bg-card/60 backdrop-blur-md shadow-sm hover:shadow-md transition-all duration-300 group",children:e.jsxs(A,{className:"p-6 flex items-center justify-between",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground",children:"Total Routes"}),e.jsx("h3",{className:"text-3xl font-bold tracking-tight text-foreground",children:u?e.jsx(g,{className:"h-9 w-16"}):z})]}),e.jsx("div",{className:"p-3 bg-primary/5 text-primary rounded-2xl group-hover:scale-110 transition-transform duration-300",children:e.jsx(de,{className:"w-6 h-6"})})]})}),e.jsx(m,{className:"border border-border/50 bg-card/60 backdrop-blur-md shadow-sm hover:shadow-md transition-all duration-300 group",children:e.jsxs(A,{className:"p-6 flex items-center justify-between",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground",children:"Average Distance"}),e.jsx("h3",{className:"text-3xl font-bold tracking-tight text-foreground",children:u?e.jsx(g,{className:"h-9 w-20"}):`${Be} km`})]}),e.jsx("div",{className:"p-3 bg-amber-500/5 text-amber-500 rounded-2xl group-hover:scale-110 transition-transform duration-300",children:e.jsx(be,{className:"w-6 h-6"})})]})}),e.jsx(m,{className:"border border-border/50 bg-card/60 backdrop-blur-md shadow-sm hover:shadow-md transition-all duration-300 group",children:e.jsxs(A,{className:"p-6 flex items-center justify-between",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground",children:"Average Trip Fare"}),e.jsx("h3",{className:"text-3xl font-bold tracking-tight text-foreground",children:u?e.jsx(g,{className:"h-9 w-24"}):k(We)})]}),e.jsx("div",{className:"p-3 bg-emerald-500/5 text-emerald-500 rounded-2xl group-hover:scale-110 transition-transform duration-300",children:e.jsx(ae,{className:"w-6 h-6"})})]})}),e.jsx(m,{className:"border border-border/50 bg-card/60 backdrop-blur-md shadow-sm hover:shadow-md transition-all duration-300 group",children:e.jsxs(A,{className:"p-6 flex items-center justify-between",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground",children:"Longest Route"}),e.jsx("h3",{className:"text-3xl font-bold tracking-tight text-foreground",children:u?e.jsx(g,{className:"h-9 w-20"}):`${Ye} km`})]}),e.jsx("div",{className:"p-3 bg-indigo-500/5 text-indigo-500 rounded-2xl group-hover:scale-110 transition-transform duration-300",children:e.jsx(Re,{className:"w-6 h-6"})})]})})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[{id:"all",label:"All Routes & Corridors"},{id:"custom_frequent",label:"🏢 Custom Frequent Routes (Trip Templates)"},{id:"market_corridor",label:"🌐 Market Corridors (Walk-In & Client Rates)"}].map(rk=>e.jsx("button",{type:"button",onClick:()=>setRouteKindFilter(rk.id),className:`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${routeKindFilter===rk.id?"bg-indigo-600 text-white border-indigo-500 shadow-sm":"bg-card/60 text-muted-foreground border-border/60 hover:text-foreground"}`,children:rk.label},rk.id))}),e.jsxs("div",{className:"bg-card/40 backdrop-blur-sm p-4 rounded-2xl border border-border/50 flex flex-col md:flex-row md:items-center justify-between gap-4",children:[e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1",children:[e.jsxs("div",{className:"relative",children:[e.jsx(Pe,{className:"absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"}),e.jsx(Se,{placeholder:"Search route code/name...",className:"pl-9 bg-background/50 border-border/65 rounded-xl h-10 shadow-none focus-visible:ring-primary/30 text-foreground",value:H,onChange:t=>q(t.target.value)})]}),e.jsxs(ie,{value:O,onValueChange:r,children:[e.jsx(ce,{className:"bg-background/50 border-border/65 rounded-xl h-10 shadow-none focus:ring-primary/30 text-foreground",children:e.jsx(xe,{placeholder:"Filter by Distance"})}),e.jsxs(me,{className:"rounded-xl",children:[e.jsx(P,{value:"all",children:"All Distances"}),e.jsx(P,{value:"short",children:"Short (< 100 km)"}),e.jsx(P,{value:"medium",children:"Medium (100 - 300 km)"}),e.jsx(P,{value:"long",children:"Long (> 300 km)"})]})]}),e.jsxs(ie,{value:N,onValueChange:p,children:[e.jsx(ce,{className:"bg-background/50 border-border/65 rounded-xl h-10 shadow-none focus:ring-primary/30 text-foreground",children:e.jsx(xe,{placeholder:"Filter by Price"})}),e.jsxs(me,{className:"rounded-xl",children:[e.jsx(P,{value:"all",children:"All Pricing"}),e.jsx(P,{value:"budget",children:"Budget (< ₹10,000)"}),e.jsx(P,{value:"standard",children:"Standard (₹10,000 - ₹25,000)"}),e.jsx(P,{value:"premium",children:"Premium (> ₹25,000)"})]})]})]}),e.jsxs("div",{className:"hidden md:flex items-center gap-2 border border-border/60 p-1 rounded-xl bg-background/40 self-end md:self-auto shrink-0 shadow-inner",children:[e.jsxs(L,{variant:w==="grid"?"secondary":"ghost",size:"sm",className:`rounded-lg h-8 px-3 ${w==="grid"?"shadow-sm text-foreground bg-card":"text-muted-foreground"}`,onClick:()=>S("grid"),children:[e.jsx(tt,{className:"w-4 h-4 mr-1.5"})," Card Grid"]}),e.jsxs(L,{variant:w==="table"?"secondary":"ghost",size:"sm",className:`rounded-lg h-8 px-3 ${w==="table"?"shadow-sm text-foreground bg-card":"text-muted-foreground"}`,onClick:()=>S("table"),children:[e.jsx(st,{className:"w-4 h-4 mr-1.5"})," Table View"]})]}),e.jsxs(L,{variant:showArchived?"secondary":"ghost",size:"sm",className:`rounded-xl h-10 px-3 border ${showArchived?"border-amber-500/40 bg-amber-500/10 text-amber-400":"border-border/60 text-muted-foreground"}`,onClick:()=>setShowArchived(x=>!x),children:[showArchived?"Viewing Archived":"Archived",archivedCount>0?` (${archivedCount})`:""]})]}),w==="analytics"?e.jsx(wt,{routes:i,tripLogs:f}):u?w==="grid"?e.jsx("div",{className:"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6",children:Array.from({length:6}).map((t,s)=>e.jsxs(m,{className:"h-64 border border-border/50 bg-card/60 backdrop-blur-md",children:[e.jsxs(Ke,{className:"pb-3",children:[e.jsx(g,{className:"h-6 w-24 mb-2"}),e.jsx(g,{className:"h-5 w-48"})]}),e.jsxs(A,{className:"space-y-4",children:[e.jsx(g,{className:"h-10 w-full"}),e.jsx(g,{className:"h-8 w-2/3"})]})]},s))}):e.jsx(m,{className:"border border-border/50 bg-card/60 backdrop-blur-md overflow-hidden",children:e.jsxs(ue,{children:[e.jsx(pe,{className:"bg-muted/30",children:e.jsxs(G,{children:[e.jsx(x,{children:e.jsx(g,{className:"h-4 w-16"})}),e.jsx(x,{children:e.jsx(g,{className:"h-4 w-32"})}),e.jsx(x,{className:"text-right",children:e.jsx(g,{className:"h-4 w-12 ml-auto"})}),e.jsx(x,{className:"text-right",children:e.jsx(g,{className:"h-4 w-16 ml-auto"})}),e.jsx(x,{className:"hidden md:table-cell",children:e.jsx(g,{className:"h-4 w-24"})}),e.jsx(x,{className:"text-right",children:e.jsx(g,{className:"h-4 w-16 ml-auto"})})]})}),e.jsx(he,{children:Array.from({length:6}).map((t,s)=>e.jsxs(G,{children:[e.jsx(c,{children:e.jsx(g,{className:"h-5 w-16"})}),e.jsx(c,{children:e.jsx(g,{className:"h-5 w-32"})}),e.jsx(c,{className:"text-right",children:e.jsx(g,{className:"h-5 w-12 ml-auto"})}),e.jsx(c,{className:"text-right",children:e.jsx(g,{className:"h-5 w-16 ml-auto"})}),e.jsx(c,{className:"hidden md:table-cell",children:e.jsx(g,{className:"h-5 w-full"})}),e.jsx(c,{className:"text-right",children:e.jsx(g,{className:"h-8 w-16 ml-auto"})})]},s))})]})}):E.length===0?e.jsx(m,{className:"border-2 border-dashed border-border/60 bg-card/10 p-16 text-center max-w-xl mx-auto rounded-3xl backdrop-blur-sm",children:e.jsxs("div",{className:"flex flex-col items-center justify-center space-y-4",children:[e.jsx("div",{className:"p-4 bg-muted rounded-full",children:e.jsx(rt,{className:"w-10 h-10 text-muted-foreground/60"})}),e.jsx("h3",{className:"text-xl font-bold font-heading text-foreground",children:"No Routes Found"}),e.jsx("p",{className:"text-muted-foreground text-sm max-w-sm",children:"We couldn't find any routes matching your current search and filter criteria. Adjust the toggles or create a new template."}),e.jsxs("div",{className:"flex items-center gap-2 pt-2",children:[e.jsx(L,{variant:"outline",size:"sm",onClick:()=>{q(""),r("all"),p("all")},className:"rounded-xl text-foreground",children:"Clear Filters"}),i.length===0&&e.jsx(L,{size:"sm",onClick:Ne,className:"rounded-xl shadow-sm",children:"Create Route Template"})]})]})}):e.jsxs(e.Fragment,{children:[e.jsx("div",{className:`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-300 ${w==="table"?"md:hidden":""}`,children:_e.map(t=>{const{start:s,end:o}=He(t.route_name),a=Ve(t.distance_km),_isRT=Boolean(t.is_round_trip||t.is_round_trip_rate||t.is_split_round_trip||t.is_combined_round_trip||t.down_route_code),d=parseFloat(t.amount_per_trip)||0,_=_isRT?(t.is_round_trip_rate?d:(t.round_trip_amount||d*2)):null;let _st=t.stops;if(typeof _st==="string"){try{_st=JSON.parse(_st)}catch{_st=[]}}if(!Array.isArray(_st))_st=[];const _ld=_st.find(x=>(x.type==="loading_dock"||x.stop_type==="loading_dock")&&x.map_link)||_st.find(x=>x.map_link)||_st[0],_dd=[..._st].reverse().find(x=>(x.type==="delivery_dock"||x.stop_type==="delivery_dock")&&x.map_link)||_st[_st.length-1],_origL=t.start_location_map_link||_ld?.map_link||"",_destL=t.end_location_map_link||_dd?.map_link||"",_primL=t.google_map_link||_destL||_origL||"",_origUrl=_origL?getDirectGoogleMapsUrl({google_maps_url:_origL,lat:t.origin_lat,lng:t.origin_lng,place_id:t.origin_place_id},s||t.start_location):(s||t.start_location?getDirectGoogleMapsUrl({lat:t.origin_lat,lng:t.origin_lng,place_id:t.origin_place_id},s||t.start_location):""),_destUrl=_destL?getDirectGoogleMapsUrl({google_maps_url:_destL,lat:t.destination_lat,lng:t.destination_lng,place_id:t.destination_place_id},o||t.end_location):(o||t.end_location?getDirectGoogleMapsUrl({lat:t.destination_lat,lng:t.destination_lng,place_id:t.destination_place_id},o||t.end_location):""),_primUrl=_primL?getDirectGoogleMapsUrl({google_maps_url:_primL}):"";return e.jsxs(m,{className:`border border-border/50 bg-card/60 backdrop-blur-md shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden flex flex-col justify-between group border-t-4 ${a.border}`,children:[e.jsxs(Ke,{className:"pb-2",children:[e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[t.is_round_trip?e.jsxs("div",{className:"flex flex-wrap gap-1.5 items-center",children:[e.jsxs("span",{onClick:n=>{n.stopPropagation(),navigator.clipboard.writeText(t.route_code||""),y(`${t.id}-up`),F.success(`Copied Up Leg: ${t.route_code}`),setTimeout(()=>y(null),2e3)},title:"Copy Up Leg Code",className:"font-mono text-[10px] font-bold px-1.5 py-0.5 bg-sky-500/10 text-sky-600 dark:text-sky-400 rounded-lg border border-sky-500/20 hover:bg-sky-500/25 transition-all cursor-pointer flex items-center gap-1",children:["UP: ",t.route_code,v===`${t.id}-up`?e.jsx(W,{className:"w-2.5 h-2.5 text-emerald-500"}):e.jsx(Y,{className:"w-2.5 h-2.5 text-sky-500 opacity-60"})]}),t.down_route_code&&e.jsxs("span",{onClick:n=>{n.stopPropagation(),navigator.clipboard.writeText(t.down_route_code||""),y(`${t.id}-down`),F.success(`Copied Down Leg: ${t.down_route_code}`),setTimeout(()=>y(null),2e3)},title:"Copy Down Leg Code",className:"font-mono text-[10px] font-bold px-1.5 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg border border-amber-500/20 hover:bg-amber-500/25 transition-all cursor-pointer flex items-center gap-1",children:["DN: ",t.down_route_code,v===`${t.id}-down`?e.jsx(W,{className:"w-2.5 h-2.5 text-emerald-500"}):e.jsx(Y,{className:"w-2.5 h-2.5 text-amber-500 opacity-60"})]})]}):e.jsx("div",{className:"flex items-center gap-1.5",children:e.jsxs("span",{onClick:n=>ye(t,n),title:"Copy Route Code",className:"font-mono text-xs font-semibold px-2 py-0.5 bg-secondary/30 text-secondary-foreground rounded-lg border border-secondary/40 hover:bg-primary/10 hover:border-primary/20 hover:text-primary transition-all cursor-pointer flex items-center gap-1",children:[t.route_code,v===t.id?e.jsx(W,{className:"w-3 h-3 text-emerald-500"}):e.jsx(Y,{className:"w-3 h-3 text-muted-foreground opacity-60"})]})}),e.jsxs("div",{className:"flex items-center gap-1 opacity-90 hover:opacity-100 transition-opacity duration-200 shrink-0",children:[t.is_combined_round_trip&&e.jsx(L,{variant:"ghost",size:"sm",onClick:n=>handleUnpair(t,n),title:"Unpair Up & Down legs into separate routes",className:"h-7 px-2 rounded-lg text-[10px] font-semibold text-amber-400 hover:text-amber-300 hover:bg-amber-500/10",children:"Unpair"}),e.jsx(L,{variant:"ghost",size:"icon",onClick:()=>ve(t),title:"Edit Route",className:"h-7 w-7 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10",children:e.jsx(Te,{className:"w-3.5 h-3.5"})}),e.jsx(L,{variant:"ghost",size:"icon",onClick:n=>{n.stopPropagation(),handleArchiveToggle(t)},title:isRouteArchived(t.up_route||t)?"Restore Route":"Archive Route (Keep Trip Logs Safe)",className:"h-7 w-7 rounded-lg text-muted-foreground hover:text-amber-400 hover:bg-amber-500/10",children:isRouteArchived(t.up_route||t)?"↺":"📦"}),e.jsx(L,{variant:"ghost",size:"icon",onClick:()=>we(t),title:"Delete Route",className:"h-7 w-7 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10",children:e.jsx(Me,{className:"w-3.5 h-3.5"})})]})]}),e.jsxs("div",{className:"flex gap-1.5 flex-wrap mt-2",children:[(()=>{const rm=parseRouteMeta(t.up_route||t);return e.jsxs(e.Fragment,{children:[rm.is_public_corridor?e.jsx("span",{className:"text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",children:"🌐 Market Corridor"}):rm.is_frequent?e.jsx("span",{className:"text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30",children:"⭐ Frequent Trip"}):null,e.jsx("span",{className:`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border w-fit ${a.badge}`,children:a.text})]})})(),(()=>{const tripCnt=t.is_combined_round_trip?(usageCounts[t.up_route?.id]||0)+(usageCounts[t.down_route?.id]||0):(usageCounts[t.id]||0);return tripCnt>0?e.jsxs("span",{className:"text-[10px] font-bold tracking-wider px-2 py-0.5 bg-sky-500/10 text-sky-400 rounded-full border border-sky-500/20",children:[tripCnt," Trip",tripCnt>1?"s":""]}):null})(),_primUrl&&e.jsxs("a",{href:_primUrl,target:"_blank",rel:"noopener noreferrer",onClick:n=>n.stopPropagation(),className:"text-[10px] font-bold tracking-wider px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full border border-emerald-500/20 hover:bg-emerald-500/25 transition-all flex items-center gap-1 cursor-pointer",children:[e.jsx(I,{className:"w-2.5 h-2.5"})," Map Link"]}),t.stops&&Array.isArray(t.stops)&&t.stops.length>0&&e.jsxs("span",{title:t.stops.map(n=>n.stop_name).join(" ➔ "),className:"text-[10px] font-bold tracking-wider px-2 py-0.5 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-full border border-indigo-500/20 flex items-center gap-1",children:[e.jsx(be,{className:"w-2.5 h-2.5"})," ",t.stops.length," Stop",t.stops.length>1?"s":""]}),t.fastag_charge>0&&e.jsxs("span",{className:"text-[10px] font-bold tracking-wider px-2 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-full border border-amber-500/20 flex items-center gap-1",children:["Toll: ₹",t.fastag_charge.toLocaleString("en-IN")]})]})]}),e.jsxs(A,{className:"py-2 flex-1 flex flex-col justify-center",children:[t.is_round_trip?e.jsxs("div",{className:"space-y-3 my-2",children:[e.jsxs("div",{className:"flex items-center justify-between px-2 py-1.5 bg-secondary/5 rounded-lg border border-border/40",children:[e.jsxs("div",{className:"text-left w-[40%]",children:[e.jsx("div",{className:"text-[9px] text-muted-foreground uppercase font-bold tracking-wider",children:"Up Origin"}),e.jsxs("a",{href:_origUrl,target:"_blank",rel:"noopener noreferrer",onClick:n=>n.stopPropagation(),className:"font-semibold text-xs truncate text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1",title:`Open ${t.start_location} in Google Maps`,children:[t.start_location," ",e.jsx(I,{className:"w-2.5 h-2.5 shrink-0"})]})]}),e.jsx("div",{className:"flex-1 flex flex-col items-center justify-center px-1 relative",children:e.jsx("div",{className:"w-full border-t border-dashed border-border/80 relative flex items-center justify-center",children:e.jsx("span",{className:"text-[8px] bg-background border px-1 rounded absolute -top-2.5 font-bold text-sky-600 dark:text-sky-400 scale-95 uppercase tracking-wide",children:"UP"})})}),e.jsxs("div",{className:"text-right w-[40%]",children:[e.jsx("div",{className:"text-[9px] text-muted-foreground uppercase font-bold tracking-wider",children:"Up Dest"}),e.jsxs("a",{href:_destUrl,target:"_blank",rel:"noopener noreferrer",onClick:n=>n.stopPropagation(),className:"font-semibold text-xs truncate text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1 justify-end",title:`Open ${t.end_location} in Google Maps`,children:[e.jsx(I,{className:"w-2.5 h-2.5 shrink-0"})," ",t.end_location]})]})]}),e.jsxs("div",{className:"flex items-center justify-between px-2 py-1.5 bg-secondary/5 rounded-lg border border-border/40",children:[e.jsxs("div",{className:"text-left w-[40%]",children:[e.jsx("div",{className:"text-[9px] text-muted-foreground uppercase font-bold tracking-wider",children:"Down Origin"}),e.jsxs("a",{href:(t.down_start_location_map_link?U(t.down_start_location_map_link):_destUrl||U("",t.down_start_location)),target:"_blank",rel:"noopener noreferrer",onClick:n=>n.stopPropagation(),className:"font-semibold text-xs truncate text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1",title:`Open ${t.down_start_location} in Google Maps`,children:[t.down_start_location," ",e.jsx(I,{className:"w-2.5 h-2.5 shrink-0"})]})]}),e.jsx("div",{className:"flex-1 flex flex-col items-center justify-center px-1 relative",children:e.jsx("div",{className:"w-full border-t border-dashed border-border/80 relative flex items-center justify-center",children:e.jsx("span",{className:"text-[8px] bg-background border px-1 rounded absolute -top-2.5 font-bold text-amber-600 dark:text-amber-400 scale-95 uppercase tracking-wide",children:"DOWN"})})}),e.jsxs("div",{className:"text-right w-[40%]",children:[e.jsx("div",{className:"text-[9px] text-muted-foreground uppercase font-bold tracking-wider",children:"Down Dest"}),e.jsxs("a",{href:(t.down_end_location_map_link?U(t.down_end_location_map_link):_origUrl||U("",t.down_end_location)),target:"_blank",rel:"noopener noreferrer",onClick:n=>n.stopPropagation(),className:"font-semibold text-xs truncate text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 justify-end",title:`Open ${t.down_end_location} in Google Maps`,children:[e.jsx(I,{className:"w-2.5 h-2.5 shrink-0"})," ",t.down_end_location]})]})]})]}):e.jsxs("div",{className:"flex items-center justify-between my-4 relative px-2",children:[e.jsxs("div",{className:"text-left w-[40%]",children:[e.jsx("div",{className:"text-[10px] text-muted-foreground uppercase font-bold tracking-wider",children:"Origin"}),e.jsxs("a",{href:_origUrl,target:"_blank",rel:"noopener noreferrer",onClick:n=>n.stopPropagation(),className:"font-semibold text-sm truncate text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1",title:`Open ${s} GPS in Google Maps`,children:[s," ",e.jsx(I,{className:"w-2.5 h-2.5 shrink-0"})]})]}),e.jsx("div",{className:"flex-1 flex flex-col items-center justify-center px-2 relative",children:e.jsx("div",{className:"w-full border-t-2 border-dashed border-border/80 relative flex items-center justify-center",children:e.jsx("div",{className:"absolute bg-background dark:bg-card p-1 rounded-full border border-border shadow-sm group-hover:scale-110 transition-transform duration-300",children:e.jsx(at,{className:"w-3.5 h-3.5 text-primary group-hover:animate-pulse"})})})}),e.jsxs("div",{className:"text-right w-[40%]",children:[e.jsx("div",{className:"text-[10px] text-muted-foreground uppercase font-bold tracking-wider",children:"Destination"}),e.jsxs("a",{href:_destUrl,target:"_blank",rel:"noopener noreferrer",onClick:n=>n.stopPropagation(),className:"font-semibold text-sm truncate text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 justify-end",title:`Open ${o||"N/A"} GPS in Google Maps`,children:[e.jsx(I,{className:"w-2.5 h-2.5 shrink-0"})," ",o||"N/A"]})]})]}),cleanRouteDesc(t.description)&&e.jsx("p",{className:"text-xs text-muted-foreground/90 bg-muted/30 p-2 rounded-lg border border-border/30 line-clamp-2 mt-2 leading-relaxed",title:cleanRouteDesc(t.description),children:cleanRouteDesc(t.description)})]}),e.jsxs("div",{className:"border-t border-border/40 px-4 py-3 bg-muted/20 grid grid-cols-3 gap-2 divide-x divide-border/30 rounded-b-2xl",children:[e.jsxs("div",{className:"flex items-center gap-1.5 justify-center",children:[e.jsx(Re,{className:"w-3.5 h-3.5 text-muted-foreground shrink-0"}),e.jsxs("div",{className:"text-center sm:text-left",children:[e.jsx("span",{className:"text-[9px] text-muted-foreground block leading-tight font-medium",children:t.is_round_trip?"Up / Total KM":"Distance"}),e.jsx("span",{className:"font-bold text-xs tracking-tight text-foreground",children:t.is_round_trip?`${t.up_distance_km||t.distance_km||0} / ${t.total_round_trip_km||(t.distance_km||0)*2} km`:t.distance_km?`${t.distance_km} km`:"-"})]})]}),_isRT?e.jsxs(e.Fragment,{children:[e.jsxs("div",{className:"flex items-center gap-1.5 justify-center pl-1.5",children:[e.jsx(ae,{className:"w-3.5 h-3.5 text-muted-foreground shrink-0"}),e.jsxs("div",{className:"text-center sm:text-left",children:[e.jsx("span",{className:"text-[9px] text-muted-foreground block leading-tight font-medium",children:t.down_amount_per_trip!==undefined?"Up / Down":"Leg Rate"}),e.jsx("span",{className:"font-bold text-xs tracking-tight text-foreground",children:t.down_amount_per_trip!==undefined?`${k(d)} / ${k(t.down_amount_per_trip)}`:k(d)})]})]}),e.jsxs("div",{className:"flex items-center gap-1.5 justify-center pl-1.5",children:[e.jsx(ae,{className:"w-3.5 h-3.5 text-primary shrink-0"}),e.jsxs("div",{className:"text-center sm:text-left",children:[e.jsx("span",{className:"text-[9px] text-primary block leading-tight font-medium",children:"Round Trip"}),e.jsx("span",{className:"font-bold text-xs tracking-tight text-primary dark:text-primary-foreground",children:k(t.round_trip_amount||_)})]})]})]}):e.jsxs(e.Fragment,{children:[e.jsxs("div",{className:"flex items-center gap-1.5 justify-center pl-1.5",children:[e.jsx(at,{className:"w-3.5 h-3.5 text-muted-foreground shrink-0"}),e.jsxs("div",{className:"text-center sm:text-left",children:[e.jsx("span",{className:"text-[9px] text-muted-foreground block leading-tight font-medium",children:"Trip Type"}),e.jsx("span",{className:"font-semibold text-xs tracking-tight text-foreground",children:"One-Way"})]})]}),e.jsxs("div",{className:"flex items-center gap-1.5 justify-center pl-1.5",children:[e.jsx(ae,{className:"w-3.5 h-3.5 text-emerald-500 shrink-0"}),e.jsxs("div",{className:"text-center sm:text-left",children:[e.jsx("span",{className:"text-[9px] text-emerald-500 block leading-tight font-medium",children:"Trip Fare"}),e.jsx("span",{className:"font-bold text-xs tracking-tight text-emerald-400",children:k(d)})]})]})]})]})]},t.id)})}),w==="table"&&e.jsx(m,{className:"hidden md:block border border-border/50 bg-card/60 backdrop-blur-md shadow-sm rounded-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300",children:e.jsx("div",{className:"overflow-x-auto",children:e.jsxs(ue,{children:[e.jsx(pe,{className:"bg-muted/40",children:e.jsxs(G,{children:[e.jsx(x,{onClick:()=>J("route_code"),className:"cursor-pointer w-[140px] hover:bg-muted/60 transition-colors",children:e.jsxs("div",{className:"flex items-center font-heading text-xs uppercase font-bold tracking-wider py-1 text-foreground",children:["Route Code ",e.jsx(X,{columnKey:"route_code"})]})}),e.jsx(x,{onClick:()=>J("route_name"),className:"cursor-pointer hover:bg-muted/60 transition-colors",children:e.jsxs("div",{className:"flex items-center font-heading text-xs uppercase font-bold tracking-wider py-1 text-foreground",children:["Route Name ",e.jsx(X,{columnKey:"route_name"})]})}),e.jsx(x,{onClick:()=>J("distance_km"),className:"cursor-pointer text-right hover:bg-muted/60 transition-colors w-[150px]",children:e.jsxs("div",{className:"flex items-center justify-end font-heading text-xs uppercase font-bold tracking-wider py-1 text-foreground",children:["Distance (KM) ",e.jsx(X,{columnKey:"distance_km"})]})}),e.jsx(x,{onClick:()=>J("fastag_charge"),className:"cursor-pointer text-right hover:bg-muted/60 transition-colors w-[130px]",children:e.jsxs("div",{className:"flex items-center justify-end font-heading text-xs uppercase font-bold tracking-wider py-1 text-foreground",children:["Toll (₹) ",e.jsx(X,{columnKey:"fastag_charge"})]})}),e.jsx(x,{onClick:()=>J("amount_per_trip"),className:"cursor-pointer text-right hover:bg-muted/60 transition-colors w-[130px]",children:e.jsxs("div",{className:"flex items-center justify-end font-heading text-xs uppercase font-bold tracking-wider py-1 text-foreground",children:["Leg Rate ",e.jsx(X,{columnKey:"amount_per_trip"})]})}),e.jsx(x,{className:"text-right w-[130px]",children:e.jsx("div",{className:"flex items-center justify-end font-heading text-xs uppercase font-bold tracking-wider py-1 text-foreground",children:"Round Trip"})}),e.jsx(x,{className:"hidden md:table-cell w-[20%] font-heading text-xs uppercase font-bold tracking-wider text-foreground",children:"Description"}),e.jsx(x,{className:"text-right pr-6 font-heading text-xs uppercase font-bold tracking-wider w-[120px] text-foreground",children:"Actions"})]})}),e.jsx(he,{children:_e.map(t=>{const _isRT=Boolean(t.is_round_trip||t.is_round_trip_rate||t.is_split_round_trip||t.is_combined_round_trip||t.down_route_code),s=parseFloat(t.amount_per_trip)||0,o=_isRT?(t.is_round_trip_rate?s:(t.round_trip_amount||s*2)):null;return e.jsxs(G,{className:"hover:bg-muted/20 transition-colors",children:[e.jsx(c,{className:"py-3",children:t.is_round_trip?e.jsxs("div",{className:"flex flex-col gap-1",children:[e.jsxs("span",{onClick:a=>{a.stopPropagation(),navigator.clipboard.writeText(t.route_code||""),y(`${t.id}-up`),F.success(`Copied Up Leg: ${t.route_code}`),setTimeout(()=>y(null),2e3)},title:"Click to copy Up Leg Code",className:"font-mono text-[10px] font-bold px-1.5 py-0.5 bg-sky-500/10 text-sky-600 dark:text-sky-400 rounded border border-sky-500/20 hover:bg-sky-500/20 transition-all cursor-pointer flex items-center gap-1 w-fit",children:["UP: ",t.route_code,v===`${t.id}-up`?e.jsx(W,{className:"w-2.5 h-2.5 text-emerald-500"}):e.jsx(Y,{className:"w-2.5 h-2.5 text-sky-500 opacity-50"})]}),t.down_route_code&&e.jsxs("span",{onClick:a=>{a.stopPropagation(),navigator.clipboard.writeText(t.down_route_code||""),y(`${t.id}-down`),F.success(`Copied Down Leg: ${t.down_route_code}`),setTimeout(()=>y(null),2e3)},title:"Click to copy Down Leg Code",className:"font-mono text-[10px] font-bold px-1.5 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded border border-amber-500/20 hover:bg-amber-500/20 transition-all cursor-pointer flex items-center gap-1 w-fit",children:["DN: ",t.down_route_code,v===`${t.id}-down`?e.jsx(W,{className:"w-2.5 h-2.5 text-emerald-500"}):e.jsx(Y,{className:"w-2.5 h-2.5 text-amber-500 opacity-50"})]})]}):e.jsxs("span",{onClick:a=>ye(t,a),title:"Click to copy route code",className:"font-mono text-xs font-semibold px-2.5 py-1 bg-secondary/30 text-secondary-foreground rounded-lg border border-secondary/40 hover:bg-primary/10 hover:border-primary/20 hover:text-primary transition-all cursor-pointer flex items-center justify-between gap-1 w-fit",children:[t.route_code,v===t.id?e.jsx(W,{className:"w-3 h-3 text-emerald-500"}):e.jsx(Y,{className:"w-3 h-3 text-muted-foreground opacity-50"})]})}),e.jsx(c,{className:"font-medium text-sm text-foreground py-3",children:t.route_name}),e.jsx(c,{className:"text-right font-medium text-sm text-muted-foreground py-3",children:t.distance_km?`${t.distance_km} km`:"-"}),e.jsx(c,{className:"text-right font-medium text-sm text-muted-foreground py-3 font-mono",children:t.fastag_charge?`₹${t.fastag_charge.toLocaleString("en-IN")}`:"-"}),e.jsx(c,{className:"text-right font-medium text-sm text-foreground py-3",children:k(s)}),e.jsx(c,{className:"text-right font-bold text-sm py-3",children:_isRT?e.jsx("span",{className:"text-primary",children:k(o)}):e.jsx("span",{className:"text-muted-foreground text-xs font-normal",children:"One-Way"})}),e.jsx(c,{className:"hidden md:table-cell text-xs text-muted-foreground truncate max-w-[220px] py-3",title:t.description,children:t.description||"-"}),e.jsx(c,{className:"text-right pr-6 py-3",children:e.jsxs("div",{className:"flex items-center justify-end gap-1",children:[e.jsx(L,{variant:"ghost",size:"icon",onClick:()=>ve(t),className:"h-8 w-8 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/5",title:"Edit Route",children:e.jsx(Te,{className:"w-4 h-4"})}),e.jsx(L,{variant:"ghost",size:"icon",onClick:()=>we(t),className:"h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/5",title:"Delete Route",children:e.jsx(Me,{className:"w-4 h-4"})})]})})]},t.id)})})]})})})]})]}),e.jsxs(Le,{value:"leaderboard",className:"space-y-6 m-0 p-0",children:[e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",children:[e.jsx(m,{className:"bg-gradient-to-br from-amber-950/40 via-card to-card border-amber-500/40 shadow-soft rounded-2xl relative overflow-hidden",children:e.jsxs(A,{className:"p-5 relative z-10",children:[e.jsxs("div",{className:"flex items-center justify-between mb-3",children:[e.jsxs("span",{className:"text-[11px] font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5",children:[e.jsx(Ae,{className:"w-4 h-4 text-amber-400"})," #1 Most Profitable Route"]}),e.jsx(R,{className:"bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold",children:"🥇 Gold Champion"})]}),e.jsx("div",{className:"text-xl font-black text-foreground font-heading truncate",title:b.topProfit?.routeName,children:b.topProfit?.routeName||"Hyderabad → Mumbai"}),e.jsx("div",{className:"text-2xl font-black text-emerald-400 font-heading mt-2",children:k(b.topProfit?.netProfit||0)}),e.jsxs("div",{className:"text-xs text-muted-foreground mt-1 flex items-center justify-between font-mono",children:[e.jsxs("span",{children:["Margin: ",e.jsxs("strong",{className:"text-emerald-400",children:[b.topProfit?.profitMargin||0,"%"]})]}),e.jsxs("span",{children:["Trips: ",e.jsx("strong",{className:"text-foreground",children:b.topProfit?.tripsCount||0})]})]})]})}),e.jsx(m,{className:"bg-gradient-to-br from-emerald-950/40 via-card to-card border-emerald-500/40 shadow-soft rounded-2xl relative overflow-hidden",children:e.jsxs(A,{className:"p-5 relative z-10",children:[e.jsxs("div",{className:"flex items-center justify-between mb-3",children:[e.jsxs("span",{className:"text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5",children:[e.jsx($e,{className:"w-4 h-4 text-emerald-400"})," Highest Margin %"]}),e.jsx(R,{className:"bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold",children:"📈 Max Efficiency"})]}),e.jsx("div",{className:"text-xl font-black text-foreground font-heading truncate",title:b.topMargin?.routeName,children:b.topMargin?.routeName||"Secunderabad → JNPT"}),e.jsxs("div",{className:"text-2xl font-black text-emerald-400 font-heading mt-2",children:[b.topMargin?.profitMargin||0,"% Margin"]}),e.jsxs("div",{className:"text-xs text-muted-foreground mt-1 font-mono",children:["Net Profit: ",e.jsx("strong",{className:"text-foreground",children:k(b.topMargin?.netProfit||0)})]})]})}),e.jsx(m,{className:"bg-gradient-to-br from-blue-950/40 via-card to-card border-blue-500/40 shadow-soft rounded-2xl relative overflow-hidden",children:e.jsxs(A,{className:"p-5 relative z-10",children:[e.jsxs("div",{className:"flex items-center justify-between mb-3",children:[e.jsxs("span",{className:"text-[11px] font-extrabold uppercase tracking-wider text-blue-400 flex items-center gap-1.5",children:[e.jsx(ot,{className:"w-4 h-4 text-blue-400"})," Best Rate per KM"]}),e.jsx(R,{className:"bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-bold",children:"⚡ Rate Leader"})]}),e.jsx("div",{className:"text-xl font-black text-foreground font-heading truncate",title:b.topPerKm?.routeName,children:b.topPerKm?.routeName||"Bengaluru → Delhi"}),e.jsxs("div",{className:"text-2xl font-black text-blue-400 font-heading mt-2",children:["₹",b.topPerKm?.revenuePerKm||0," / KM"]}),e.jsxs("div",{className:"text-xs text-muted-foreground mt-1 font-mono",children:["Distance: ",e.jsxs("strong",{className:"text-foreground",children:[b.topPerKm?.distanceKm||0," KM"]})]})]})}),e.jsx(m,{className:"bg-gradient-to-br from-rose-950/40 via-card to-card border-rose-500/40 shadow-soft rounded-2xl relative overflow-hidden",children:e.jsxs(A,{className:"p-5 relative z-10",children:[e.jsxs("div",{className:"flex items-center justify-between mb-3",children:[e.jsxs("span",{className:"text-[11px] font-extrabold uppercase tracking-wider text-rose-400 flex items-center gap-1.5",children:[e.jsx(fe,{className:"w-4 h-4 text-rose-400"})," Least Profitable Route"]}),e.jsx(R,{className:"bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold",children:"⚠️ Needs Review"})]}),e.jsx("div",{className:"text-xl font-black text-foreground font-heading truncate",title:b.leastProfitable?.routeName,children:b.leastProfitable?.routeName||"Ahmedabad → Hyderabad"}),e.jsx("div",{className:"text-2xl font-black text-rose-400 font-heading mt-2",children:k(b.leastProfitable?.netProfit||0)}),e.jsxs("div",{className:"text-xs text-muted-foreground mt-1 font-mono",children:["Margin: ",e.jsxs("strong",{className:"text-rose-400",children:[b.leastProfitable?.profitMargin||0,"%"]})]})]})})]}),e.jsx(m,{className:"border border-border/50 bg-card p-4 rounded-2xl shadow-soft",children:e.jsxs("div",{className:"flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4",children:[e.jsx("div",{className:"flex items-center gap-3 flex-1 w-full sm:w-auto",children:e.jsxs("div",{className:"relative flex-1 max-w-md",children:[e.jsx(Pe,{className:"absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"}),e.jsx(Se,{placeholder:"Search leaderboard routes...",value:V,onChange:t=>Q(t.target.value),className:"pl-9 bg-background border-border text-xs rounded-xl h-9"})]})}),e.jsxs("div",{className:"flex items-center gap-3 w-full sm:w-auto justify-end",children:[e.jsx("span",{className:"text-xs text-muted-foreground font-semibold shrink-0",children:"Sort Leaderboard:"}),e.jsxs(ie,{value:T,onValueChange:Z,children:[e.jsx(ce,{className:"w-56 bg-background border-border text-xs rounded-xl font-bold",children:e.jsx(xe,{placeholder:"Sort Leaderboard"})}),e.jsxs(me,{className:"bg-slate-900 border-slate-800 text-slate-100",children:[e.jsx(P,{value:"profit_desc",children:"🏆 Net Profit (Most Profitable #1)"}),e.jsx(P,{value:"profit_asc",children:"📉 Net Profit (Least Profitable First)"}),e.jsx(P,{value:"margin_desc",children:"📈 Profit Margin % (Highest First)"}),e.jsx(P,{value:"rev_km_desc",children:"⚡ Revenue per KM (Highest First)"}),e.jsx(P,{value:"trips_desc",children:"🚚 Trips Executed (Highest First)"})]})]})]})]})}),e.jsx(m,{className:"border border-border/50 bg-card shadow-soft rounded-2xl overflow-hidden",children:e.jsx("div",{className:"overflow-x-auto",children:e.jsxs(ue,{children:[e.jsx(pe,{className:"bg-muted/30",children:e.jsxs(G,{children:[e.jsx(x,{className:"font-extrabold text-xs text-center w-16",children:"RANK"}),e.jsx(x,{className:"font-extrabold text-xs",children:"ROUTE & CORRIDOR"}),e.jsx(x,{className:"font-extrabold text-xs text-center",children:"DISTANCE"}),e.jsx(x,{className:"font-extrabold text-xs text-center",children:"TRIPS COMPLETED"}),e.jsx(x,{className:"font-extrabold text-xs text-right",children:"TOTAL REVENUE (₹)"}),e.jsx(x,{className:"font-extrabold text-xs text-right",children:"TOTAL EXPENSES (₹)"}),e.jsx(x,{className:"font-extrabold text-xs text-right",children:"NET PROFIT (₹)"}),e.jsx(x,{className:"font-extrabold text-xs text-center",children:"MARGIN %"}),e.jsx(x,{className:"font-extrabold text-xs text-center",children:"PROFITABILITY TIER"})]})}),e.jsx(he,{children:$.length===0?e.jsx(G,{children:e.jsx(c,{colSpan:9,className:"text-center py-12 text-muted-foreground",children:"No routes match your query"})}):$.map(t=>{const s=t.rank===1,o=t.rank===2,a=t.rank===3,d=t.rank===$.length;return e.jsxs(G,{className:`hover:bg-muted/20 transition-colors ${s?"bg-amber-500/5":d?"bg-rose-500/5":""}`,children:[e.jsx(c,{className:"text-center font-mono font-black text-sm",children:s?e.jsx(R,{className:"bg-amber-500 text-slate-950 font-black text-xs px-2 shadow-sm",children:"🥇 #1"}):o?e.jsx(R,{className:"bg-slate-300 text-slate-950 font-black text-xs px-2 shadow-sm",children:"🥈 #2"}):a?e.jsx(R,{className:"bg-amber-700 text-white font-black text-xs px-2 shadow-sm",children:"🥉 #3"}):e.jsxs("span",{className:"text-muted-foreground font-bold",children:["#",t.rank]})}),e.jsx(c,{children:e.jsxs("div",{className:"space-y-0.5",children:[e.jsxs("div",{className:"font-bold text-sm text-foreground flex items-center gap-2",children:[t.routeName,s&&e.jsx(Ae,{className:"w-3.5 h-3.5 text-amber-400"})]}),e.jsxs("div",{className:"text-xs text-muted-foreground font-mono",children:["Code: ",e.jsx("span",{className:"text-primary font-semibold",children:t.routeCode})," | ₹",t.revenuePerKm,"/KM"]})]})}),e.jsx(c,{className:"text-center text-xs font-mono font-medium",children:t.distanceKm?`${t.distanceKm} KM`:"-"}),e.jsxs(c,{className:"text-center text-xs font-bold font-mono text-primary",children:[t.tripsCount," Trips"]}),e.jsx(c,{className:"text-right text-xs font-bold font-mono text-foreground",children:k(t.revenue)}),e.jsx(c,{className:"text-right text-xs font-mono text-muted-foreground",children:k(t.expenses)}),e.jsx(c,{className:"text-right text-xs font-black font-mono text-emerald-400",children:k(t.netProfit)}),e.jsx(c,{className:"text-center",children:e.jsxs(R,{variant:"outline",className:`font-mono font-bold text-xs ${t.profitMargin>=35?"bg-emerald-500/10 text-emerald-400 border-emerald-500/30":t.profitMargin>=20?"bg-blue-500/10 text-blue-400 border-blue-500/30":"bg-rose-500/10 text-rose-400 border-rose-500/30"}`,children:[t.profitMargin,"%"]})}),e.jsx(c,{className:"text-center",children:t.profitMargin>=35?e.jsx(R,{className:"bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold",children:"High Profit Corridor"}):t.profitMargin>=20?e.jsx(R,{className:"bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-bold",children:"Healthy Margin"}):e.jsx(R,{className:"bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold",children:"Low Margin / Review"})})]},t.id)})})]})})}),e.jsx(m,{className:"bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-950 border border-slate-800 p-5 rounded-2xl shadow-xl",children:e.jsxs("div",{className:"flex items-start gap-3",children:[e.jsx("div",{className:"p-2.5 bg-amber-500/10 rounded-xl text-amber-400 shrink-0",children:e.jsx(nt,{className:"w-5 h-5"})}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("h4",{className:"font-heading font-bold text-sm text-white flex items-center gap-2",children:"AI Route Margin Optimization Recommendations"}),e.jsxs("p",{className:"text-xs text-slate-300 leading-relaxed",children:["Corridor ",e.jsx("strong",{className:"text-amber-400",children:b.leastProfitable?.routeName||"Ahmedabad → Hyderabad"})," has the lowest profit margin (",b.leastProfitable?.profitMargin||18,"%). Consider negotiating return load contracts or reviewing baseline toll deductions to boost net margin above 30%."]})]})]})})]}),e.jsx(Le,{value:"slabs",className:"space-y-6 m-0 p-0",children:e.jsx(h.Suspense,{fallback:e.jsx("div",{className:"py-16 text-center text-xs text-slate-400",children:"Loading Distance & Vehicle Rate Slabs..."}),children:e.jsx(PricingEngineLazy,{})})}),e.jsx(Le,{value:"trip-overview",className:"space-y-6 m-0 p-0",children:e.jsx(TripOverviewCalculator,{})})]}),e.jsx(Nt,{isOpen:Ue,onClose:()=>ee(!1),route:Oe,onSuccess:ne}),e.jsx(mt,{open:!!se,onOpenChange:t=>!t&&!re&&oe(null),children:e.jsxs(ut,{className:"rounded-2xl",children:[e.jsxs(pt,{children:[e.jsx(ht,{className:"font-heading text-foreground",children:"Delete or Archive Route Template"}),e.jsxs(gt,{className:"space-y-2",children:[e.jsxs("p",{children:["Selected route: ",e.jsx("strong",{children:se?.is_combined_round_trip?`${se?.route_code} + ${se?.down_route_code}`:se?.route_code}),"."]}),(()=>{const cnt=se?(se.is_combined_round_trip?(usageCounts[se.up_route?.id]||0)+(usageCounts[se.down_route?.id]||0):(usageCounts[se.id]||0)):0;return cnt>0?e.jsxs("div",{className:"p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs leading-relaxed",children:[e.jsxs("strong",{children:["Used in ",cnt," Trip Log",cnt>1?"s":"","."]})," Archiving hides this route from active selection while keeping all trip links intact. Deleting permanently will snapshot origin, destination, distance, and stops onto those trips first so no trip data is lost."]}):e.jsx("p",{className:"text-xs text-muted-foreground",children:"No historical trip logs are linked to this template. You can archive it for later or delete it permanently."})})()]})]}),e.jsxs(ft,{className:"gap-2",children:[e.jsx(bt,{disabled:re,className:"rounded-xl text-foreground",children:"Cancel"}),e.jsx(L,{variant:"outline",onClick:()=>handleArchiveToggle(se),disabled:re,className:"rounded-xl border-amber-500/40 text-amber-400 hover:bg-amber-500/10",children:isRouteArchived(se?.up_route||se)?"Restore Active":"Archive (Safe)"}),e.jsx(jt,{onClick:Ge,disabled:re,className:"bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-xl",children:re?"Deleting...":"Delete Permanently"})]})]})})]})]})}
function RouteCorridorManagerTab() {
  const [corridors, setCorridors] = h.useState([]);
  const [loading, setLoading] = h.useState(true);
  const [search, setSearch] = h.useState("");
  const [demandFilter, setDemandFilter] = h.useState("all");
  const [distanceFilter, setDistanceFilter] = h.useState("all");
  const [selectedCorridor, setSelectedCorridor] = h.useState(null);
  const [calcVehicle, setCalcVehicle] = h.useState("24ft_container");
  const [calcDieselRate, setCalcDieselRate] = h.useState(92.5);
  const [calcExtraHalts, setCalcExtraHalts] = h.useState(0);
  const [calcTargetMargin, setCalcTargetMargin] = h.useState(22);
  const [isAddOpen, setIsAddOpen] = h.useState(!1);
  const [editingId, setEditingId] = h.useState(null);
  const [dirLocations, setDirLocations] = h.useState([]);
  h.useEffect(() => {
    fetch("/api/locations?parent_category=FREIGHT_SITE")
      .then((r) => r.json())
      .then((d) => {
        if (d && d.success && Array.isArray(d.data)) {
          setDirLocations(d.data.filter((l) => {
            const p = String(l.parent_category || "").toUpperCase();
            const c = String(l.category || "").toUpperCase();
            return p === "FREIGHT_SITE" || (!p && ["WAREHOUSE", "INDUSTRY", "HUB", "CLIENT_SITE"].includes(c));
          }));
        }
      })
      .catch(() => {});
  }, [isAddOpen]);

  const [calcRouteLoading, setCalcRouteLoading] = h.useState(!1);
  const [formData, setFormData] = h.useState({
    corridorCode: "",
    corridorName: "",
    originCity: "",
    destinationCity: "",
    originPoint: null,
    destinationPoint: null,
    viaPoints: [],
    overviewPolyline: "",
    typicalDistanceKm: 500,
    typicalDurationHours: 10,
    typicalToll: 1200,
    typicalFuelLitres: 125,
    typicalFuelRate: 92.5,
    driverBata: 1200,
    maintenanceReserve: 800,
    recommendedQuote: 19500,
    customerDemand: "High",
    returnLoadAvailability: "High (85%)",
    returnLoadProbability: 85,
    delayHistory: "Standard highway transit. Minor congestion near toll plazas.",
    notes: "Direct corridor"
  });

  const fetchCorridors = async () => {
    setLoading(!0);
    try {
      const res = await fetch("/api/corridors?t=" + Date.now());
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.data)) {
          setCorridors(json.data);
          try { localStorage.setItem("jb_route_corridors", JSON.stringify(json.data)); } catch (e) {}
          setLoading(!1);
          return;
        }
      }
    } catch (err) {
      console.warn("Could not fetch remote corridors, checking local cache", err);
    }
    try {
      const cached = localStorage.getItem("jb_route_corridors");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCorridors(parsed);
          setLoading(!1);
          return;
        }
      }
    } catch (e) {}
    setLoading(!1);
  };

  h.useEffect(() => {
    fetchCorridors();
  }, []);

  const calculateCommercialRoute = async (origPt, destPt, vias = []) => {
    const oPayload = origPt?.placeId || origPt?.lat ? origPt : formData.originCity;
    const dPayload = destPt?.placeId || destPt?.lat ? destPt : formData.destinationCity;
    if (!oPayload || !dPayload) {
      F.error("Select Origin and Destination first.");
      return;
    }
    setCalcRouteLoading(!0);
    try {
      const validVias = (vias || []).filter(v => v && (v.placeId || v.lat || v.city || v.formattedAddress));
      const res = await fetch("/api/maps/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origin: oPayload, destination: dPayload, intermediates: validVias })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Route calculation failed");
      }
      const distKm = Math.round(Number(json.distanceKm || 0));
      const durHrs = Number(json.durationHours || Math.max(1, Math.round((distKm / 48) * 2) / 2));
      const tollInr = Math.round(Number(json.estimatedTollInr || 0));
      const fuelLitres = Math.max(10, Math.round(distKm / 4.0));
      const fuelRate = Number(formData.typicalFuelRate || 92.5);
      const driverBata = Math.max(1000, Math.ceil(durHrs / 12) * 800);
      const maintRes = Number(formData.maintenanceReserve || 800);
      const totalCost = Math.round(fuelLitres * fuelRate + tollInr + driverBata + maintRes);
      const recQuote = Math.round((totalCost / 0.78) / 100) * 100;
      const oCity = origPt?.city || formData.originCity;
      const dCity = destPt?.city || formData.destinationCity;
      const oCode = origPt?.shortCode || jbcDeriveShortCode(oCity);
      const dCode = destPt?.shortCode || jbcDeriveShortCode(dCity);
      const viaCodes = validVias.map(v => v.shortCode || jbcDeriveShortCode(v.city)).filter(Boolean);
      const viaCities = validVias.map(v => v.city).filter(Boolean);
      const autoCode = [oCode, ...viaCodes, dCode].filter(Boolean).join("-");
      const autoName = oCity + " → " + dCity + (viaCities.length > 0 ? " (via " + viaCities.join(", ") + ")" : "");

      setFormData(prev => ({
        ...prev,
        corridorCode: autoCode,
        corridorName: autoName,
        originCity: oCity,
        destinationCity: dCity,
        originPoint: origPt || prev.originPoint || (json.originCoords ? { placeId: "", city: oCity, formattedAddress: oCity, shortCode: oCode, lat: json.originCoords.lat, lng: json.originCoords.lng } : null),
        destinationPoint: destPt || prev.destinationPoint || (json.destinationCoords ? { placeId: "", city: dCity, formattedAddress: dCity, shortCode: dCode, lat: json.destinationCoords.lat, lng: json.destinationCoords.lng } : null),
        viaPoints: vias,
        overviewPolyline: json.overviewPolyline || "",
        route_polyline: json.overviewPolyline || "",
        typicalDistanceKm: distKm,
        typicalDurationHours: durHrs,
        typicalToll: tollInr,
        typicalFuelLitres: fuelLitres,
        driverBata,
        recommendedQuote: recQuote
      }));
      F.success("Calculated: " + distKm + " km · " + durHrs + " hrs · Toll ₹" + tollInr.toLocaleString("en-IN"));
    } catch (err) {
      F.error(err?.message || "Failed to calculate truck route");
    } finally {
      setCalcRouteLoading(!1);
    }
  };

  const handleSaveCorridor = async (eForm) => {
    if (eForm) eForm.preventDefault();
    if (!formData.corridorCode || !formData.originCity || !formData.destinationCity) {
      F.error("Please fill corridor code, origin and destination.");
      return;
    }
    const oPt = formData.originPoint;
    const dPt = formData.destinationPoint;
    const vPts = (formData.viaPoints || []).filter(Boolean);
    const poly = formData.route_polyline || formData.overviewPolyline || "";
    const payload = {
      ...formData,
      id: editingId || ("corr_" + Date.now()),
      origin_place_id: oPt?.placeId || "",
      origin_city: oPt?.city || formData.originCity || "",
      origin_address: oPt?.formattedAddress || "",
      origin_lat: Number(oPt?.lat || 0),
      origin_lng: Number(oPt?.lng || 0),
      destination_place_id: dPt?.placeId || "",
      destination_city: dPt?.city || formData.destinationCity || "",
      destination_address: dPt?.formattedAddress || "",
      destination_lat: Number(dPt?.lat || 0),
      destination_lng: Number(dPt?.lng || 0),
      via_stops: vPts,
      route_polyline: poly,
      typicalDistanceKm: Number(formData.typicalDistanceKm) || 100,
      typicalDurationHours: Number(formData.typicalDurationHours) || 5,
      typicalToll: Number(formData.typicalToll) || 0,
      typicalFuelLitres: Number(formData.typicalFuelLitres) || 30,
      typicalFuelRate: Number(formData.typicalFuelRate) || 92.5,
      driverBata: Number(formData.driverBata) || 1000,
      maintenanceReserve: Number(formData.maintenanceReserve) || 600,
      recommendedQuote: Number(formData.recommendedQuote) || 0,
      returnLoadProbability: Number(formData.returnLoadProbability) || 80
    };
    try {
      const res = await fetch("/api/corridors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const savedJson = await res.json().catch(() => null);
        if (savedJson && savedJson.data && savedJson.data.id) payload.id = savedJson.data.id;
        F.success("Route Corridor saved to database!");
      }
    } catch (err) {
      console.warn("Remote save failed, saving locally", err);
    }
    setCorridors(prev => {
      const existing = prev.findIndex(c => c.id === payload.id);
      let updated;
      if (existing >= 0) {
        updated = [...prev];
        updated[existing] = payload;
      } else {
        updated = [payload, ...prev];
      }
      try { localStorage.setItem("jb_route_corridors", JSON.stringify(updated)); } catch (e) {}
      return updated;
    });
    setIsAddOpen(!1);
    setEditingId(null);
  };

  const handleDeleteCorridor = async (id, eBtn) => {
    if (eBtn) eBtn.stopPropagation();
    if (!window.confirm("Delete this route corridor from database?")) return;
    try {
      await fetch("/api/corridors/" + id, { method: "DELETE" });
    } catch (err) {}
    setCorridors(prev => {
      const updated = prev.filter(c => c.id !== id);
      try { localStorage.setItem("jb_route_corridors", JSON.stringify(updated)); } catch (e) {}
      return updated;
    });
    if (selectedCorridor && selectedCorridor.id === id) {
      setSelectedCorridor(null);
    }
    F.success("Route corridor deleted.");
  };

  const handleEditCorridor = (corr, eBtn) => {
    if (eBtn) eBtn.stopPropagation();
    setEditingId(corr.id);
    setFormData({
      corridorCode: corr.corridorCode || "",
      corridorName: corr.corridorName || "",
      originCity: corr.originCity || "",
      destinationCity: corr.destinationCity || "",
      originPoint: corr.originPoint || (corr.origin_place_id ? { placeId: corr.origin_place_id, city: corr.origin_city || corr.originCity || "", formattedAddress: corr.origin_address || "", shortCode: jbcDeriveShortCode(corr.origin_city || corr.originCity), lat: Number(corr.origin_lat || 0), lng: Number(corr.origin_lng || 0) } : null),
      destinationPoint: corr.destinationPoint || (corr.destination_place_id ? { placeId: corr.destination_place_id, city: corr.destination_city || corr.destinationCity || "", formattedAddress: corr.destination_address || "", shortCode: jbcDeriveShortCode(corr.destination_city || corr.destinationCity), lat: Number(corr.destination_lat || 0), lng: Number(corr.destination_lng || 0) } : null),
      viaPoints: Array.isArray(corr.via_stops) ? corr.via_stops : (Array.isArray(corr.viaPoints) ? corr.viaPoints : []),
      overviewPolyline: corr.route_polyline || corr.overviewPolyline || "",
      route_polyline: corr.route_polyline || corr.overviewPolyline || "",
      typicalDistanceKm: corr.typicalDistanceKm || 500,
      typicalDurationHours: corr.typicalDurationHours || 10,
      typicalToll: corr.typicalToll || 1200,
      typicalFuelLitres: corr.typicalFuelLitres || 125,
      typicalFuelRate: corr.typicalFuelRate || 92.5,
      driverBata: corr.driverBata || 1200,
      maintenanceReserve: corr.maintenanceReserve || 800,
      recommendedQuote: corr.recommendedQuote || 19500,
      customerDemand: corr.customerDemand || "High",
      returnLoadAvailability: corr.returnLoadAvailability || "High (85%)",
      returnLoadProbability: corr.returnLoadProbability || 85,
      delayHistory: corr.delayHistory || "",
      notes: corr.notes || ""
    });
    setIsAddOpen(!0);
  };

  const vehicles = [
    { key: "32ft_mxl", label: "32ft Multi-Axle (MXL)", multiplier: 1.30, fuelFactor: 1.25, bataFactor: 1.20, tonCap: "14-18 Ton" },
    { key: "32ft_sxl", label: "32ft Single-Axle (SXL)", multiplier: 1.15, fuelFactor: 1.12, bataFactor: 1.10, tonCap: "7.5-9 Ton" },
    { key: "24ft_container", label: "24ft Container", multiplier: 1.00, fuelFactor: 1.00, bataFactor: 1.00, tonCap: "6-8 Ton" },
    { key: "20ft_truck", label: "20ft Heavy Truck", multiplier: 0.88, fuelFactor: 0.90, bataFactor: 0.90, tonCap: "5-6 Ton" },
    { key: "14ft_eicher", label: "14ft Eicher", multiplier: 0.75, fuelFactor: 0.78, bataFactor: 0.80, tonCap: "3.5-4 Ton" },
    { key: "pickup", label: "Tata Ace / Pickup", multiplier: 0.55, fuelFactor: 0.60, bataFactor: 0.65, tonCap: "1.5-2 Ton" }
  ];

  const currentVeh = vehicles.find(v => v.key === calcVehicle) || vehicles[2];

  const spotCalc = h.useMemo(() => {
    if (!selectedCorridor) return null;
    const dist = Number(selectedCorridor.typicalDistanceKm) || 500;
    const baseFuelLitres = Number(selectedCorridor.typicalFuelLitres) || Math.round(dist / 4);
    const fuelLitres = Math.round(baseFuelLitres * currentVeh.fuelFactor);
    const fuelCost = Math.round(fuelLitres * Number(calcDieselRate));
    const tollCost = Math.round((Number(selectedCorridor.typicalToll) || 0) * (currentVeh.multiplier > 1.1 ? 1.15 : currentVeh.multiplier < 0.8 ? 0.75 : 1));
    const bataCost = Math.round((Number(selectedCorridor.driverBata) || 1200) * currentVeh.bataFactor + (Number(calcExtraHalts) * 800));
    const maintCost = Math.round((Number(selectedCorridor.maintenanceReserve) || 800) * currentVeh.multiplier);

    const costForUs = fuelCost + tollCost + bataCost + maintCost;
    const targetMarginRatio = (Number(calcTargetMargin) || 22) / 100;
    const recQuote = Math.round((costForUs / (1 - targetMarginRatio)) / 100) * 100;
    const floorQuote = Math.round((costForUs * 1.10) / 100) * 100;
    const premiumQuote = Math.round((costForUs * 1.35) / 100) * 100;
    const profit = recQuote - costForUs;
    const actualMarginPct = recQuote > 0 ? Number(((profit / recQuote) * 100).toFixed(1)) : 22.0;

    return {
      dist,
      fuelLitres,
      fuelCost,
      tollCost,
      bataCost,
      maintCost,
      costForUs,
      floorQuote,
      recQuote,
      premiumQuote,
      profit,
      actualMarginPct
    };
  }, [selectedCorridor, currentVeh, calcDieselRate, calcExtraHalts, calcTargetMargin]);

  const handleCopyQuote = (corr, eBtn) => {
    if (eBtn) eBtn.stopPropagation();
    const c = corr || selectedCorridor;
    if (!c) return;
    const calc = (corr && corr.id === selectedCorridor?.id && spotCalc) ? spotCalc : {
      costForUs: c.typicalCost || 16400,
      recQuote: c.recommendedQuote || 20800,
      floorQuote: c.floorQuote || 17800,
      premiumQuote: c.premiumQuote || 23500,
      profit: (c.recommendedQuote || 20800) - (c.typicalCost || 16400),
      actualMarginPct: c.historicalMarginPct || 21.9
    };

    const quoteMsg = "*JAI BHAVANI CARGO - SPOT FREIGHT QUOTATION*\n" +
      "📍 *Route Corridor:* " + c.corridorCode + " (" + (c.corridorName || (c.originCity + " ➔ " + c.destinationCity)) + ")\n" +
      "🚛 *Vehicle:* " + currentVeh.label + " (" + currentVeh.tonCap + ")\n" +
      "📏 *Distance / Transit:* ~" + c.typicalDistanceKm + " km | ~" + c.typicalDurationHours + " hrs\n" +
      "💰 *Recommended Spot Quote:* " + k(calc.recQuote) + "/- (All inclusive)\n" +
      "🛡️ *Floor Minimum Rate:* " + k(calc.floorQuote) + "/-\n" +
      "⚡ *Express / Urgent Rate:* " + k(calc.premiumQuote) + "/-\n" +
      "🔄 *Return Load Probability:* " + (c.returnLoadAvailability || "High") + "\n" +
      "⚠️ *Corridor Traffic Note:* " + (c.delayHistory || "Standard highway transit") + "\n" +
      "📞 *Immediate Dispatch:* Jai Bhavani Cargo Pvt. Ltd. | 24/7 Control Room";

    navigator.clipboard.writeText(quoteMsg).then(() => {
      F.success("Spot quote copied to clipboard! Ready to send on WhatsApp.");
    }).catch(() => {
      F.success("Quote generated: " + k(calc.recQuote));
    });
  };

  const filteredCorridors = h.useMemo(() => {
    return corridors.filter(c => {
      if (search) {
        const s = search.toLowerCase();
        const code = (c.corridorCode || "").toLowerCase();
        const name = (c.corridorName || "").toLowerCase();
        const org = (c.originCity || "").toLowerCase();
        const dst = (c.destinationCity || "").toLowerCase();
        const notes = (c.notes || "").toLowerCase();
        if (!code.includes(s) && !name.includes(s) && !org.includes(s) && !dst.includes(s) && !notes.includes(s)) return false;
      }
      if (demandFilter !== "all" && c.customerDemand !== demandFilter) return false;
      if (distanceFilter === "short" && (Number(c.typicalDistanceKm) || 0) >= 300) return false;
      if (distanceFilter === "medium" && ((Number(c.typicalDistanceKm) || 0) < 300 || (Number(c.typicalDistanceKm) || 0) > 600)) return false;
      if (distanceFilter === "long" && (Number(c.typicalDistanceKm) || 0) <= 600) return false;
      return true;
    });
  }, [corridors, search, demandFilter, distanceFilter]);

  const stats = h.useMemo(() => {
    const total = corridors.length;
    const avgDist = total > 0 ? Math.round(corridors.reduce((a, b) => a + (Number(b.typicalDistanceKm) || 0), 0) / total) : 0;
    const avgMargin = total > 0 ? (corridors.reduce((a, b) => a + (Number(b.historicalMarginPct) || 22), 0) / total).toFixed(1) : "22.5";
    const highReturnCount = corridors.filter(c => (Number(c.returnLoadProbability) || 0) >= 80).length;
    return { total, avgDist, avgMargin, highReturnCount };
  }, [corridors]);

  return e.jsxs("div",{className:"space-y-6",children:[
    // KPI summary cards
    e.jsxs("div",{className:"grid grid-cols-2 sm:grid-cols-4 gap-4",children:[
      e.jsx(m,{className:"border border-border/60 bg-card/60 backdrop-blur-md shadow-sm",children:e.jsxs(A,{className:"p-4 flex items-center gap-3",children:[
        e.jsx("div",{className:"w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 font-bold shrink-0 text-lg",children:"📍"}),
        e.jsxs("div",{children:[
          e.jsx("p",{className:"text-xs font-medium text-muted-foreground",children:"Active Corridors"}),
          e.jsx("h4",{className:"text-xl font-bold tracking-tight text-foreground",children:stats.total})
        ]})
      ]})}),
      e.jsx(m,{className:"border border-border/60 bg-card/60 backdrop-blur-md shadow-sm",children:e.jsxs(A,{className:"p-4 flex items-center gap-3",children:[
        e.jsx("div",{className:"w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold shrink-0 text-lg",children:"📏"}),
        e.jsxs("div",{children:[
          e.jsx("p",{className:"text-xs font-medium text-muted-foreground",children:"Avg Distance"}),
          e.jsx("h4",{className:"text-xl font-bold tracking-tight text-foreground",children:stats.avgDist + " km"})
        ]})
      ]})}),
      e.jsx(m,{className:"border border-border/60 bg-card/60 backdrop-blur-md shadow-sm",children:e.jsxs(A,{className:"p-4 flex items-center gap-3",children:[
        e.jsx("div",{className:"w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400 font-bold shrink-0 text-lg",children:"📈"}),
        e.jsxs("div",{children:[
          e.jsx("p",{className:"text-xs font-medium text-muted-foreground",children:"Avg Corridor Margin"}),
          e.jsx("h4",{className:"text-xl font-bold tracking-tight text-amber-400",children:stats.avgMargin + "%"})
        ]})
      ]})}),
      e.jsx(m,{className:"border border-border/60 bg-card/60 backdrop-blur-md shadow-sm",children:e.jsxs(A,{className:"p-4 flex items-center gap-3",children:[
        e.jsx("div",{className:"w-10 h-10 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-400 font-bold shrink-0 text-lg",children:"🔄"}),
        e.jsxs("div",{children:[
          e.jsx("p",{className:"text-xs font-medium text-muted-foreground",children:"High Return Lanes"}),
          e.jsx("h4",{className:"text-xl font-bold tracking-tight text-teal-400",children:stats.highReturnCount + " Lanes"})
        ]})
      ]})})
    ]}),

    // Interactive Action & Filter Bar
    e.jsxs("div",{className:"bg-card/70 backdrop-blur-md p-4 rounded-2xl border border-border/60 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm",children:[
      e.jsxs("div",{className:"flex flex-wrap items-center gap-3 flex-1",children:[
        e.jsx("div",{className:"relative w-full sm:w-64",children:[
          e.jsx(Se,{placeholder:"Search corridor code or city (e.g. HYD, BLR)...",value:search,onChange:t=>setSearch(t.target.value),className:"bg-background/80 border-border/70 rounded-xl h-10 text-xs shadow-none"})
        ]}),
        e.jsxs(ie,{value:demandFilter,onValueChange:setDemandFilter,children:[
          e.jsx(ce,{className:"w-[150px] bg-background/80 border-border/70 rounded-xl h-10 text-xs",children:e.jsx(xe,{placeholder:"Demand"})}),
          e.jsxs(me,{className:"rounded-xl",children:[
            e.jsx(P,{value:"all",children:"All Demands"}),
            e.jsx(P,{value:"Very High",children:"🔥 Very High"}),
            e.jsx(P,{value:"High",children:"⭐ High"}),
            e.jsx(P,{value:"Medium",children:"Medium"}),
            e.jsx(P,{value:"Seasonal",children:"Seasonal"})
          ]})
        ]}),
        e.jsxs(ie,{value:distanceFilter,onValueChange:setDistanceFilter,children:[
          e.jsx(ce,{className:"w-[160px] bg-background/80 border-border/70 rounded-xl h-10 text-xs",children:e.jsx(xe,{placeholder:"Distance"})}),
          e.jsxs(me,{className:"rounded-xl",children:[
            e.jsx(P,{value:"all",children:"All Distances"}),
            e.jsx(P,{value:"short",children:"Short (<300 km)"}),
            e.jsx(P,{value:"medium",children:"Medium (300-600 km)"}),
            e.jsx(P,{value:"long",children:"Long (>600 km)"})
          ]})
        ]})
      ]}),
      e.jsxs(L,{onClick:()=>{
        setEditingId(null);
        setFormData({
          corridorCode:"",
          corridorName:"",
          originCity:"",
          destinationCity:"",
          originPoint:null,
          destinationPoint:null,
          viaPoints:[],
          overviewPolyline:"",
          typicalDistanceKm:500,
          typicalDurationHours:10,
          typicalToll:1200,
          typicalFuelLitres:125,
          typicalFuelRate:92.5,
          driverBata:1200,
          maintenanceReserve:800,
          recommendedQuote:19500,
          customerDemand:"High",
          returnLoadAvailability:"High (85%)",
          returnLoadProbability:85,
          delayHistory:"Standard highway transit.",
          notes:""
        });
        setIsAddOpen(!0);
      },className:"rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-semibold px-4 shadow-sm shrink-0",children:[
        "+ Add Route Corridor"
      ]})
    ]}),

    // Selected Corridor Spot Calculator Drawer / Banner (Active when corridor clicked)
    selectedCorridor && spotCalc && e.jsxs("div",{className:"bg-gradient-to-br from-emerald-950/30 via-card to-background border-2 border-emerald-500/40 rounded-3xl p-5 sm:p-6 shadow-xl space-y-5 animate-in slide-in-from-top-4",children:[
      e.jsxs("div",{className:"flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4",children:[
        e.jsxs("div",{className:"flex items-center gap-3",children:[
          e.jsx("div",{className:"w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 font-black text-xl flex items-center justify-center shrink-0 border border-emerald-500/30",children:"⚡"}),
          e.jsxs("div",{children:[
            e.jsxs("h3",{className:"text-lg font-bold text-foreground flex items-center gap-2",children:[
              selectedCorridor.corridorCode,
              e.jsx("span",{className:"text-muted-foreground font-normal text-sm",children:"(" + selectedCorridor.corridorName + ")"}),
              e.jsx(R,{variant:"outline",className:"bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-[11px]",children:selectedCorridor.customerDemand + " Demand"})
            ]}),
            e.jsxs("p",{className:"text-xs text-muted-foreground mt-0.5",children:[
              "Distance: ", e.jsx("strong",{className:"text-foreground",children:spotCalc.dist + " km"}),
              " | Typical Duration: ", e.jsx("strong",{className:"text-foreground",children:(selectedCorridor.typicalDurationHours||10) + " hrs"}),
              " | Return-Load: ", e.jsx("span",{className:"text-teal-400 font-semibold",children:selectedCorridor.returnLoadAvailability||"Good"})
            ]})
          ]})
        ]}),
        e.jsxs("div",{className:"flex items-center gap-2 self-end sm:self-auto",children:[
          e.jsxs(L,{size:"sm",onClick:()=>handleCopyQuote(selectedCorridor),className:"rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-sm",children:[
            "📋 Copy Quote to WhatsApp"
          ]}),
          e.jsx(L,{size:"sm",variant:"ghost",onClick:()=>setSelectedCorridor(null),className:"rounded-xl text-muted-foreground hover:text-foreground",children:"✕ Close Calculator"})
        ]})
      ]}),

      // Calculator Controls Row
      e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-3 gap-4 bg-muted/20 p-4 rounded-2xl border border-border/50",children:[
        e.jsxs("div",{className:"space-y-1.5",children:[
          e.jsx("label",{className:"text-xs font-semibold text-muted-foreground uppercase tracking-wider",children:"1. Select Vehicle Type"}),
          e.jsxs(ie,{value:calcVehicle,onValueChange:setCalcVehicle,children:[
            e.jsx(ce,{className:"bg-background border-border/80 rounded-xl h-10 text-xs font-medium",children:e.jsx(xe,{})}),
            e.jsx(me,{className:"rounded-xl",children:vehicles.map(v => e.jsx(P,{value:v.key,children:v.label + " (" + v.tonCap + ")"},v.key))})
          ]})
        ]}),
        e.jsxs("div",{className:"space-y-1.5",children:[
          e.jsx("label",{className:"text-xs font-semibold text-muted-foreground uppercase tracking-wider",children:"2. Diesel Rate (₹/Litre)"}),
          e.jsx(Se,{type:"number",step:"0.5",value:calcDieselRate,onChange:t=>setCalcDieselRate(t.target.value),className:"bg-background border-border/80 rounded-xl h-10 text-xs font-medium"})
        ]}),
        e.jsxs("div",{className:"space-y-1.5",children:[
          e.jsxs("div",{className:"flex justify-between items-center",children:[
            e.jsx("label",{className:"text-xs font-semibold text-muted-foreground uppercase tracking-wider",children:"3. Target Margin %"}),
            e.jsx("span",{className:"text-xs font-bold text-emerald-400",children:calcTargetMargin + "%"})
          ]}),
          e.jsx(Se,{type:"number",min:"10",max:"45",value:calcTargetMargin,onChange:t=>setCalcTargetMargin(t.target.value),className:"bg-background border-border/80 rounded-xl h-10 text-xs font-medium"})
        ]})
      ]}),

      // The Dual Output: What It Costs for Us vs What We Can Quote
      e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-5",children:[
        // Box 1: How much it costs for us
        e.jsxs("div",{className:"bg-card/90 border border-border/80 rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm",children:[
          e.jsxs("div",{className:"flex items-center justify-between border-b border-border/60 pb-2.5",children:[
            e.jsxs("h4",{className:"font-bold text-sm text-foreground flex items-center gap-2",children:[
              e.jsx("span",{className:"w-2.5 h-2.5 rounded-full bg-rose-500"}),
              "HOW MUCH IT COSTS FOR US (Our Trip Cost)"
            ]}),
            e.jsx("span",{className:"text-xs text-muted-foreground",children:"Direct Operating Exp"})
          ]}),
          e.jsxs("div",{className:"space-y-2 text-xs",children:[
            e.jsxs("div",{className:"flex justify-between py-1 border-b border-border/40",children:[
              e.jsxs("span",{className:"text-muted-foreground flex items-center gap-1.5",children:[
                "⛽ Fuel (" + spotCalc.fuelLitres + " Litres @ ₹" + calcDieselRate + "):"
              ]}),
              e.jsx("span",{className:"font-semibold text-foreground",children:k(spotCalc.fuelCost)})
            ]}),
            e.jsxs("div",{className:"flex justify-between py-1 border-b border-border/40",children:[
              e.jsx("span",{className:"text-muted-foreground",children:"🛣️ Fastag & Highway Tolls:"}),
              e.jsx("span",{className:"font-semibold text-foreground",children:k(spotCalc.tollCost)})
            ]}),
            e.jsxs("div",{className:"flex justify-between py-1 border-b border-border/40",children:[
              e.jsx("span",{className:"text-muted-foreground",children:"👨‍✈️ Driver Bata & En-route Allowance:"}),
              e.jsx("span",{className:"font-semibold text-foreground",children:k(spotCalc.bataCost)})
            ]}),
            e.jsxs("div",{className:"flex justify-between py-1 border-b border-border/40",children:[
              e.jsx("span",{className:"text-muted-foreground",children:"🔧 Vehicle Maintenance & Tyres Allowance:"}),
              e.jsx("span",{className:"font-semibold text-foreground",children:k(spotCalc.maintCost)})
            ]}),
            e.jsxs("div",{className:"flex justify-between items-center pt-2 font-bold text-sm text-foreground",children:[
              e.jsx("span",{className:"text-rose-400 font-extrabold uppercase",children:"Total Net Base Cost:"}),
              e.jsx("span",{className:"text-base text-rose-400 font-black",children:k(spotCalc.costForUs)})
            ]})
          ]})
        ]}),

        // Box 2: How much we can quote
        e.jsxs("div",{className:"bg-emerald-950/20 border-2 border-emerald-500/50 rounded-2xl p-4 sm:p-5 space-y-3 shadow-md",children:[
          e.jsxs("div",{className:"flex items-center justify-between border-b border-emerald-500/30 pb-2.5",children:[
            e.jsxs("h4",{className:"font-bold text-sm text-emerald-400 flex items-center gap-2",children:[
              e.jsx("span",{className:"w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"}),
              "HOW MUCH WE CAN QUOTE (Spot Quotation)"
            ]}),
            e.jsx(R,{className:"bg-emerald-500/20 text-emerald-300 border-emerald-500/40 text-xs font-bold",children:spotCalc.actualMarginPct + "% Margin"})
          ]}),
          e.jsxs("div",{className:"grid grid-cols-3 gap-2 py-1",children:[
            // Floor
            e.jsxs("div",{className:"bg-card/70 border border-border/60 rounded-xl p-2.5 text-center space-y-1",children:[
              e.jsx("p",{className:"text-[10px] uppercase font-bold text-muted-foreground",children:"Floor Minimum"}),
              e.jsx("p",{className:"text-sm font-bold text-foreground",children:k(spotCalc.floorQuote)}),
              e.jsx("p",{className:"text-[10px] text-muted-foreground",children:"Breakeven + 10%"})
            ]}),
            // Recommended
            e.jsxs("div",{className:"bg-emerald-500/15 border-2 border-emerald-500/60 rounded-xl p-2.5 text-center space-y-1 shadow-sm",children:[
              e.jsx("p",{className:"text-[10px] uppercase font-black text-emerald-400",children:"⭐ RECOMMENDED"}),
              e.jsx("p",{className:"text-base font-black text-emerald-300",children:k(spotCalc.recQuote)}),
              e.jsx("p",{className:"text-[10px] text-emerald-400/90 font-medium",children:"+" + k(spotCalc.profit) + " Profit"})
            ]}),
            // Premium
            e.jsxs("div",{className:"bg-card/70 border border-border/60 rounded-xl p-2.5 text-center space-y-1",children:[
              e.jsx("p",{className:"text-[10px] uppercase font-bold text-amber-400",children:"⚡ Peak / Express"}),
              e.jsx("p",{className:"text-sm font-bold text-foreground",children:k(spotCalc.premiumQuote)}),
              e.jsx("p",{className:"text-[10px] text-muted-foreground",children:"35% Margin"})
            ]})
          ]}),
          e.jsxs("div",{className:"bg-background/60 rounded-xl p-2.5 text-xs border border-border/50 space-y-1",children:[
            e.jsxs("div",{className:"flex items-center gap-1.5 text-teal-400 font-semibold",children:[
              "🔄 Return-Load Intelligence: ", e.jsx("span",{className:"text-foreground font-normal",children:selectedCorridor.returnLoadAvailability || "Good backhaul available"})
            ]}),
            selectedCorridor.delayHistory && e.jsxs("div",{className:"text-[11px] text-muted-foreground flex items-center gap-1.5",children:[
              "⚠️ Traffic / Toll note: ", e.jsx("span",{className:"text-foreground/90 font-medium",children:selectedCorridor.delayHistory})
            ]})
          ]})
        ]})
      ]})
    ]}),

    // Corridors Grid (Cards)
    e.jsx("div",{className:"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5",children:
      filteredCorridors.length === 0 ? e.jsx("div",{className:"col-span-full py-16 text-center text-muted-foreground bg-card/30 rounded-2xl border border-dashed border-border/60",children:"No route corridors found matching your filter criteria."}) :
      filteredCorridors.map(corr => {
        const isSelected = selectedCorridor && selectedCorridor.id === corr.id;
        const estCost = corr.typicalCost || 16400;
        const recQuote = corr.recommendedQuote || 20800;
        const profit = recQuote - estCost;
        const margin = corr.historicalMarginPct || 21.9;

        return e.jsxs(m,{key:corr.id,onClick:()=>setSelectedCorridor(corr),className:"border cursor-pointer transition-all duration-300 group hover:shadow-lg relative overflow-hidden " + (isSelected ? "border-emerald-500 bg-emerald-950/15 ring-2 ring-emerald-500/20 shadow-md" : "border-border/60 bg-card/70 hover:border-emerald-500/50 hover:bg-card"),children:[
          e.jsxs(Ke,{className:"p-4 pb-2 border-b border-border/40",children:[
            e.jsxs("div",{className:"flex items-start justify-between gap-2",children:[
              e.jsxs("div",{children:[
                e.jsxs("div",{className:"flex items-center gap-2",children:[
                  e.jsx("span",{className:"font-black text-lg text-foreground tracking-tight group-hover:text-emerald-400 transition-colors",children:corr.corridorCode}),
                  e.jsx(R,{variant:"outline",className:"text-[10px] font-bold px-1.5 py-0 border-emerald-500/40 text-emerald-400 bg-emerald-500/10",children:corr.customerDemand + " Demand"})
                ]}),
                e.jsx("h4",{className:"text-xs font-semibold text-muted-foreground mt-0.5",children:corr.corridorName || (corr.originCity + " ➔ " + corr.destinationCity)})
              ]}),
              e.jsxs("div",{className:"flex items-center gap-1",children:[
                e.jsx(L,{size:"icon",variant:"ghost",onClick:(eBtn)=>handleEditCorridor(corr,eBtn),className:"h-7 w-7 text-muted-foreground hover:text-primary",title:"Edit Corridor",children:"✏️"}),
                e.jsx(L,{size:"icon",variant:"ghost",onClick:(eBtn)=>handleDeleteCorridor(corr.id,eBtn),className:"h-7 w-7 text-muted-foreground hover:text-destructive",title:"Delete Corridor",children:"🗑️"})
              ]})
            ]})
          ]}),

          e.jsxs(A,{className:"p-4 space-y-3",children:[
            // Distance & Duration
            e.jsxs("div",{className:"flex items-center justify-between text-xs text-muted-foreground bg-muted/20 px-3 py-2 rounded-xl",children:[
              e.jsxs("span",{className:"flex items-center gap-1",children:["📏 ", e.jsx("strong",{className:"text-foreground",children:corr.typicalDistanceKm + " km"})]}),
              e.jsxs("span",{className:"flex items-center gap-1",children:["⏱️ ", e.jsx("strong",{className:"text-foreground",children:corr.typicalDurationHours + " hrs"})]}),
              e.jsxs("span",{className:"flex items-center gap-1 text-teal-400 font-semibold",children:["🔄 ", corr.returnLoadAvailability || "Good Backhaul"]})
            ]}),

            // Price Comparison (Cost vs Quote)
            e.jsxs("div",{className:"grid grid-cols-2 gap-2 pt-1",children:[
              // It costs for us
              e.jsxs("div",{className:"bg-rose-500/10 border border-rose-500/25 rounded-xl p-2.5",children:[
                e.jsx("p",{className:"text-[10px] font-bold text-rose-400 uppercase tracking-wider",children:"Costs For Us:"}),
                e.jsx("p",{className:"text-base font-black text-rose-400",children:k(estCost)}),
                e.jsxs("p",{className:"text-[10px] text-muted-foreground truncate",children:["Toll: " + k(corr.typicalToll||0) + " | Fuel: " + (corr.typicalFuelLitres||120) + "L"]})
              ]}),
              // We can quote
              e.jsxs("div",{className:"bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-2.5",children:[
                e.jsx("p",{className:"text-[10px] font-bold text-emerald-400 uppercase tracking-wider",children:"We Can Quote:"}),
                e.jsx("p",{className:"text-base font-black text-emerald-400",children:k(recQuote)}),
                e.jsxs("p",{className:"text-[10px] text-emerald-400/90 font-semibold",children:["+" + k(profit) + " (" + margin + "%)"]})
              ]})
            ]}),

            // Delay History
            corr.delayHistory && e.jsxs("div",{className:"text-[11px] text-muted-foreground bg-background/50 p-2 rounded-lg border border-border/40 line-clamp-2",children:[
              e.jsx("strong",{className:"text-foreground/90",children:"Transit note: "}),
              corr.delayHistory
            ]}),

            // Action Buttons
            e.jsxs("div",{className:"flex items-center justify-between gap-2 pt-1",children:[
              e.jsxs(L,{size:"sm",variant:"outline",onClick:()=>setSelectedCorridor(corr),className:"text-xs font-semibold h-8 rounded-lg flex-1 border-border/80 hover:bg-emerald-500/10 hover:text-emerald-400 hover:border-emerald-500/40",children:[
                "⚡ Spot Calculator"
              ]}),
              e.jsxs(L,{size:"sm",onClick:(eBtn)=>handleCopyQuote(corr,eBtn),className:"text-xs font-semibold h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-3 shadow-sm",children:[
                "📋 Copy Quote"
              ]})
            ]})
          ]})
        ]});
      })
    }),

    // Add / Edit Corridor Modal Dialog
    e.jsx(JbcDialog,{open:isAddOpen,onOpenChange:v=>{if(!v){setIsAddOpen(!1);setEditingId(null);}},children:
      e.jsxs(JbcDialogContent,{className:"max-w-2xl w-[95vw] sm:w-full max-h-[92vh] overflow-y-auto bg-[#0d1424] border border-slate-700/80 rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl",children:[
        e.jsxs("div",{className:"flex items-center justify-between border-b border-border/60 pb-3",children:[
          e.jsxs("h3",{className:"text-lg font-bold text-foreground",children:[editingId ? "Edit Route Corridor" : "Add New Route Corridor"]})
        ]}),
        (()=>{
          const oPid=formData.originPoint?.placeId||"";
          const dPid=formData.destinationPoint?.placeId||"";
          const dup=(oPid&&dPid)?corridors.find(c=>c.id!==editingId&&(c.origin_place_id||c.originPoint?.placeId)===oPid&&(c.destination_place_id||c.destinationPoint?.placeId)===dPid):null;
          return dup?e.jsxs("div",{className:"rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-300 font-semibold",children:["⚠️ Duplicate Corridor Detected: ",dup.corridorCode," (",dup.corridorName,") already exists for this Origin & Destination."]}):null;
        })(),
        e.jsxs("form",{onSubmit:handleSaveCorridor,className:"space-y-4",children:[
          e.jsxs("div",{className:"grid grid-cols-2 gap-3",children:[
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx("label",{className:"text-xs font-semibold text-muted-foreground",children:"Corridor Code (e.g. DEL-BOM)*"}),
              e.jsx(Se,{required:!0,value:formData.corridorCode,onChange:t=>setFormData({...formData,corridorCode:t.target.value.toUpperCase()}),placeholder:"HYD-BLR",className:"h-9 text-xs"})
            ]}),
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx("label",{className:"text-xs font-semibold text-muted-foreground",children:"Corridor Name*"}),
              e.jsx(Se,{required:!0,value:formData.corridorName,onChange:t=>setFormData({...formData,corridorName:t.target.value}),placeholder:"Hyderabad ➔ Bengaluru",className:"h-9 text-xs"})
            ]})
          ]}),
          e.jsxs("div",{className:"grid grid-cols-2 gap-3",children:[
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx("label",{className:"text-xs font-semibold text-muted-foreground",children:"Origin City / Hub*"}),
              e.jsx(PlaceAutocompleteInput,{
                required:!0,
                value:formData.originPoint,
                textValue:formData.originCity,
                placeholder:"Search origin city, industrial hub...",
                onTextChange:txt=>setFormData(prev=>({...prev,originCity:txt,originPoint:null})),
                onSelect:pt=>{
                  setFormData(prev=>{
                    const dCity=prev.destinationPoint?.city||prev.destinationCity;
                    const dCode=prev.destinationPoint?.shortCode||(dCity?jbcDeriveShortCode(dCity):"");
                    const next={
                      ...prev,
                      originPoint:pt,
                      originCity:pt.city,
                      corridorCode:dCode?(pt.shortCode+"-"+dCode):prev.corridorCode,
                      corridorName:dCity?(pt.city+" ➔ "+dCity):prev.corridorName
                    };
                    if(prev.destinationPoint)setTimeout(()=>calculateCommercialRoute(pt,prev.destinationPoint,prev.viaPoints),50);
                    return next;
                  });
                }
              }),
              e.jsxs("select",{
                value:"",
                onChange:ev=>{
                  const loc=dirLocations.find(l=>l.id===ev.target.value);
                  if(!loc)return;
                  const cityName=loc.name+(loc.city?(", "+loc.city):"");
                  const pt={city:cityName,shortCode:jbcDeriveShortCode(loc.name),lat:Number(loc.lat),lng:Number(loc.lng),placeId:loc.google_place_id||("loc_"+loc.id),formattedAddress:loc.address||cityName};
                  setFormData(prev=>{
                    const dCity=prev.destinationPoint?.city||prev.destinationCity;
                    const dCode=prev.destinationPoint?.shortCode||(dCity?jbcDeriveShortCode(dCity):"");
                    const next={...prev,originPoint:pt,originCity:pt.city,corridorCode:dCode?(pt.shortCode+"-"+dCode):prev.corridorCode,corridorName:dCity?(pt.city+" ➔ "+dCity):prev.corridorName};
                    if(prev.destinationPoint)setTimeout(()=>calculateCommercialRoute(pt,prev.destinationPoint,prev.viaPoints),50);
                    return next;
                  });
                },
                className:"w-full h-8 px-2.5 rounded-lg border border-cyan-500/30 bg-slate-950 text-[11px] text-cyan-300",
                children:[
                  e.jsx("option",{value:"",children:dirLocations.length>0?"📍 Pick from Locations Directory ("+dirLocations.length+")...":"📍 Locations Directory (0 saved places yet)"}),
                  dirLocations.map(loc=>e.jsx("option",{value:loc.id,children:loc.name+(loc.city?" — "+loc.city:"")+" ["+loc.category+"]"},loc.id))
                ]
              }),
              formData.originPoint?.lat&&formData.originPoint?.lng&&e.jsx("a",{href:`https://www.google.com/maps/search/?api=1&query=${formData.originPoint.lat},${formData.originPoint.lng}`,target:"_blank",rel:"noopener noreferrer",className:"inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 hover:underline pt-0.5",children:"🗺️ View Origin Pin on Google Maps"})
            ]}),
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx("label",{className:"text-xs font-semibold text-muted-foreground",children:"Destination City / Hub*"}),
              e.jsx(PlaceAutocompleteInput,{
                required:!0,
                value:formData.destinationPoint,
                textValue:formData.destinationCity,
                placeholder:"Search destination city, industrial hub...",
                onTextChange:txt=>setFormData(prev=>({...prev,destinationCity:txt,destinationPoint:null})),
                onSelect:pt=>{
                  setFormData(prev=>{
                    const oCity=prev.originPoint?.city||prev.originCity;
                    const oCode=prev.originPoint?.shortCode||(oCity?jbcDeriveShortCode(oCity):"");
                    const next={
                      ...prev,
                      destinationPoint:pt,
                      destinationCity:pt.city,
                      corridorCode:oCode?(oCode+"-"+pt.shortCode):prev.corridorCode,
                      corridorName:oCity?(oCity+" ➔ "+pt.city):prev.corridorName
                    };
                    if(prev.originPoint)setTimeout(()=>calculateCommercialRoute(prev.originPoint,pt,prev.viaPoints),50);
                    return next;
                  });
                }
              }),
              e.jsxs("select",{
                value:"",
                onChange:ev=>{
                  const loc=dirLocations.find(l=>l.id===ev.target.value);
                  if(!loc)return;
                  const cityName=loc.name+(loc.city?(", "+loc.city):"");
                  const pt={city:cityName,shortCode:jbcDeriveShortCode(loc.name),lat:Number(loc.lat),lng:Number(loc.lng),placeId:loc.google_place_id||("loc_"+loc.id),formattedAddress:loc.address||cityName};
                  setFormData(prev=>{
                    const oCity=prev.originPoint?.city||prev.originCity;
                    const oCode=prev.originPoint?.shortCode||(oCity?jbcDeriveShortCode(oCity):"");
                    const next={...prev,destinationPoint:pt,destinationCity:pt.city,corridorCode:oCode?(oCode+"-"+pt.shortCode):prev.corridorCode,corridorName:oCity?(oCity+" ➔ "+pt.city):prev.corridorName};
                    if(prev.originPoint)setTimeout(()=>calculateCommercialRoute(prev.originPoint,pt,prev.viaPoints),50);
                    return next;
                  });
                },
                className:"w-full h-8 px-2.5 rounded-lg border border-cyan-500/30 bg-slate-950 text-[11px] text-cyan-300",
                children:[
                  e.jsx("option",{value:"",children:dirLocations.length>0?"📍 Pick from Locations Directory ("+dirLocations.length+")...":"📍 Locations Directory (0 saved places yet)"}),
                  dirLocations.map(loc=>e.jsx("option",{value:loc.id,children:loc.name+(loc.city?" — "+loc.city:"")+" ["+loc.category+"]"},loc.id))
                ]
              }),
              formData.destinationPoint?.lat&&formData.destinationPoint?.lng&&e.jsx("a",{href:`https://www.google.com/maps/search/?api=1&query=${formData.destinationPoint.lat},${formData.destinationPoint.lng}`,target:"_blank",rel:"noopener noreferrer",className:"inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 hover:underline pt-0.5",children:"🗺️ View Destination Pin on Google Maps"})
            ]})
          ]}),
          e.jsxs("div",{className:"rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2",children:[
            e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[
              e.jsx("span",{className:"text-[11px] font-semibold text-slate-300",children:"Highway Via-Stops (Optional)"}),
              e.jsxs("div",{className:"flex items-center gap-2",children:[
                e.jsx("button",{
                  type:"button",
                  onClick:()=>setFormData(prev=>({...prev,viaPoints:[...(prev.viaPoints||[]),null]})),
                  className:"px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-blue-300 text-[11px] font-semibold border border-slate-700 cursor-pointer",
                  children:"+ Add Via-Stop"
                }),
                e.jsxs("select",{
                  value:"",
                  onChange:ev=>{
                    const loc=dirLocations.find(l=>l.id===ev.target.value);
                    if(!loc)return;
                    const cityName=loc.name+(loc.city?(", "+loc.city):"");
                    const pt={city:cityName,shortCode:jbcDeriveShortCode(loc.name),lat:Number(loc.lat),lng:Number(loc.lng),placeId:loc.google_place_id||("loc_"+loc.id),formattedAddress:loc.address||cityName};
                    setFormData(prev=>{const nextVias=[...(prev.viaPoints||[]),pt];if(prev.originPoint&&prev.destinationPoint)setTimeout(()=>calculateCommercialRoute(prev.originPoint,prev.destinationPoint,nextVias),50);return{...prev,viaPoints:nextVias};});
                  },
                  className:"h-7 px-2 rounded-lg bg-slate-900 border border-cyan-500/30 text-[11px] text-cyan-300 max-w-[190px]",
                  children:[
                    e.jsx("option",{value:"",children:dirLocations.length>0?"+ Directory Via-Stop ("+dirLocations.length+")":"+ Directory Via-Stop (0)"}),
                    dirLocations.map(loc=>e.jsx("option",{value:loc.id,children:loc.name+(loc.city?" ("+loc.city+")":"")},loc.id))
                  ]
                }),
                e.jsx("button",{
                  type:"button",
                  disabled:calcRouteLoading||(!formData.originCity&&!formData.originPoint)||(!formData.destinationCity&&!formData.destinationPoint),
                  onClick:()=>calculateCommercialRoute(formData.originPoint,formData.destinationPoint,formData.viaPoints||[]),
                  className:"px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold disabled:opacity-40 cursor-pointer",
                  children:calcRouteLoading?"Calculating...":"Calculate Truck Route & Tolls"
                })
              ]})
            ]}),
            (formData.viaPoints||[]).map((vp,vIdx)=>e.jsxs("div",{className:"flex items-center gap-2",children:[
              e.jsx("div",{className:"flex-1",children:e.jsx(PlaceAutocompleteInput,{
                value:vp,
                textValue:vp?.city||vp?.formattedAddress||"",
                placeholder:"Search highway via-stop (e.g., Solapur, Kurnool)...",
                onTextChange:txt=>setFormData(prev=>{
                  const nextVias=[...(prev.viaPoints||[])];
                  nextVias[vIdx]=txt?{city:txt,formattedAddress:txt,shortCode:jbcDeriveShortCode(txt)}:null;
                  return {...prev,viaPoints:nextVias};
                }),
                onSelect:pt=>setFormData(prev=>{
                  const nextVias=[...(prev.viaPoints||[])];
                  nextVias[vIdx]=pt;
                  if(prev.originPoint&&prev.destinationPoint)setTimeout(()=>calculateCommercialRoute(prev.originPoint,prev.destinationPoint,nextVias),50);
                  return {...prev,viaPoints:nextVias};
                })
              })}),
              e.jsx("button",{
                type:"button",
                onClick:()=>setFormData(prev=>({...prev,viaPoints:(prev.viaPoints||[]).filter((_,i)=>i!==vIdx)})),
                className:"h-9 w-8 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 text-xs font-bold border border-slate-700 cursor-pointer",
                children:"✕"
              })
            ]},"via_"+vIdx))
          ]}),
          e.jsx(RouteMapPreview,{
            originPoint:formData.originPoint,
            destinationPoint:formData.destinationPoint,
            viaPoints:formData.viaPoints||[],
            overviewPolyline:formData.overviewPolyline||""
          }),
          e.jsxs("div",{className:"grid grid-cols-3 gap-3",children:[
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx("label",{className:"text-xs font-semibold text-muted-foreground",children:"Distance (km)"}),
              e.jsx(Se,{type:"number",value:formData.typicalDistanceKm,onChange:t=>setFormData({...formData,typicalDistanceKm:t.target.value}),className:"h-9 text-xs"})
            ]}),
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx("label",{className:"text-xs font-semibold text-muted-foreground",children:"Duration (hrs)"}),
              e.jsx(Se,{type:"number",step:"0.5",value:formData.typicalDurationHours,onChange:t=>setFormData({...formData,typicalDurationHours:t.target.value}),className:"h-9 text-xs"})
            ]}),
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx("label",{className:"text-xs font-semibold text-muted-foreground",children:"Toll Tax (₹)"}),
              e.jsx(Se,{type:"number",value:formData.typicalToll,onChange:t=>setFormData({...formData,typicalToll:t.target.value}),className:"h-9 text-xs"})
            ]})
          ]}),
          e.jsxs("div",{className:"grid grid-cols-3 gap-3",children:[
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx("label",{className:"text-xs font-semibold text-muted-foreground",children:"Fuel (Litres)"}),
              e.jsx(Se,{type:"number",value:formData.typicalFuelLitres,onChange:t=>setFormData({...formData,typicalFuelLitres:t.target.value}),className:"h-9 text-xs"})
            ]}),
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx("label",{className:"text-xs font-semibold text-muted-foreground",children:"Driver Bata (₹)"}),
              e.jsx(Se,{type:"number",value:formData.driverBata,onChange:t=>setFormData({...formData,driverBata:t.target.value}),className:"h-9 text-xs"})
            ]}),
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx("label",{className:"text-xs font-semibold text-muted-foreground",children:"Target Quote (₹)"}),
              e.jsx(Se,{type:"number",value:formData.recommendedQuote,onChange:t=>setFormData({...formData,recommendedQuote:t.target.value}),className:"h-9 text-xs"})
            ]})
          ]}),
          e.jsxs("div",{className:"grid grid-cols-2 gap-3",children:[
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx("label",{className:"text-xs font-semibold text-muted-foreground",children:"Customer Demand"}),
              e.jsxs(ie,{value:formData.customerDemand,onValueChange:val=>setFormData({...formData,customerDemand:val}),children:[
                e.jsx(ce,{className:"h-9 text-xs",children:e.jsx(xe,{})}),
                e.jsxs(me,{children:[
                  e.jsx(P,{value:"Very High",children:"🔥 Very High"}),
                  e.jsx(P,{value:"High",children:"⭐ High"}),
                  e.jsx(P,{value:"Medium",children:"Medium"}),
                  e.jsx(P,{value:"Seasonal",children:"Seasonal"})
                ]})
              ]})
            ]}),
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx("label",{className:"text-xs font-semibold text-muted-foreground",children:"Return-Load Availability"}),
              e.jsx(Se,{value:formData.returnLoadAvailability,onChange:t=>setFormData({...formData,returnLoadAvailability:t.target.value}),placeholder:"High (88%)",className:"h-9 text-xs"})
            ]})
          ]}),
          e.jsxs("div",{className:"space-y-1",children:[
            e.jsx("label",{className:"text-xs font-semibold text-muted-foreground",children:"Delay History & Route Notes"}),
            e.jsx(Se,{value:formData.delayHistory,onChange:t=>setFormData({...formData,delayHistory:t.target.value}),placeholder:"e.g. NH44 smooth 4-lane. Evening toll rush near outskirts.",className:"h-9 text-xs"})
          ]}),
          e.jsxs("div",{className:"flex justify-end gap-2 pt-2 border-t border-border/60",children:[
            e.jsx(L,{type:"button",variant:"outline",onClick:()=>{setIsAddOpen(!1);setEditingId(null);},className:"rounded-xl text-xs",children:"Cancel"}),
            (()=>{
              const oPid=formData.originPoint?.placeId||"";
              const dPid=formData.destinationPoint?.placeId||"";
              const hasValidPts=Boolean(oPid&&formData.originPoint?.lat&&dPid&&formData.destinationPoint?.lat);
              const dup=(oPid&&dPid)?corridors.some(c=>c.id!==editingId&&(c.origin_place_id||c.originPoint?.placeId)===oPid&&(c.destination_place_id||c.destinationPoint?.placeId)===dPid):!1;
              return e.jsx(L,{type:"submit",disabled:!hasValidPts||calcRouteLoading||dup,title:!hasValidPts?"Select Origin and Destination from Google Places suggestions first":dup?"Duplicate corridor already exists":"",className:"rounded-xl bg-primary text-primary-foreground font-semibold text-xs disabled:opacity-40 disabled:cursor-not-allowed",children:calcRouteLoading?"Calculating...":(editingId?"Update Corridor":"Save Corridor")});
            })()
          ]})
        ]})
      ]})
    })
  ]});
};

export{At as default};