import{r as React}from"./vendor-react-Bs5V2qFE.js";

function buildPinMapsUrl(lat,lng,placeId=""){
  const la=Number(lat),lo=Number(lng);
  if(!Number.isFinite(la)||!Number.isFinite(lo)||(la===0&&lo===0))return"";
  const base=`https://www.google.com/maps/search/?api=1&query=${la.toFixed(6)},${lo.toFixed(6)}`;
  return placeId?`${base}&query_place_id=${encodeURIComponent(String(placeId).trim())}`:base;
}

function normalizeMapUrlString(raw){
  if(!raw||typeof raw!=="string")return"";
  const s=raw.trim().replace(/[\]\)\}>\s.,;'"]+$/,"").trim();
  if(!s)return"";
  if(/^https?:\/\//i.test(s))return s;
  if(/^(maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.com|www\.google\.com\/maps|google\.com\/maps|waze\.com|maps\.apple\.com)/i.test(s)){
    return`https://${s}`;
  }
  return"";
}

function getDirectGoogleMapsUrl(record,fallbackText=""){
  if(!record&&!fallbackText)return"";
  if(typeof record==="string"){
    const direct=normalizeMapUrlString(record);
    if(direct)return direct;
    const coordMatch=record.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if(coordMatch)return buildPinMapsUrl(coordMatch[1],coordMatch[2]);
    const q=(record||fallbackText||"").trim();
    return q?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`:"";
  }
  if(record&&typeof record==="object"){
    const urlFields=[
      record.google_maps_url,
      record.google_map_link,
      record.map_link,
      record.maps_url,
      record.location_url,
      record.map_url,
      record.google_map,
      record.maps_link,
      record.start_location_map_link,
      record.end_location_map_link,
      record.down_start_location_map_link,
      record.down_end_location_map_link
    ];
    for(const f of urlFields){
      const direct=normalizeMapUrlString(f);
      if(direct)return direct;
    }
    const lat=Number(record.lat??record.latitude??record.origin_lat??record.destination_lat);
    const lng=Number(record.lng??record.longitude??record.origin_lng??record.destination_lng);
    const pid=record.place_id||record.placeId||record.origin_place_id||record.destination_place_id||"";
    const pinUrl=buildPinMapsUrl(lat,lng,pid);
    if(pinUrl)return pinUrl;
    const fb=fallbackText||[record.company_name,record.client_name,record.address||record.physical_address,record.city,record.state].filter(Boolean).join(", ");
    if(fb&&fb.trim())return`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fb.trim())}`;
  }
  const q=(fallbackText||"").trim();
  return q?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`:"";
}

function n(r,a=""){
  return getDirectGoogleMapsUrl(r,a);
}

function openDirectGoogleMaps(record,fallbackText=""){
  const url=getDirectGoogleMapsUrl(record,fallbackText);
  if(!url)return"";
  if(typeof navigator<"u"&&/iPhone|iPad|iPod|Android/i.test(navigator.userAgent||"")){
    window.location.href=url;
  }else{
    try{
      const el=document.createElement("a");
      el.href=url;
      el.target="_blank";
      el.rel="noopener noreferrer";
      document.body.appendChild(el);
      el.click();
      document.body.removeChild(el);
    }catch{
      window.open(url,"_blank","noopener,noreferrer");
    }
  }
  return url;
}

function p(r,a=""){
  return openDirectGoogleMaps(r,a);
}

let _pinSdkPromise=null;
function loadMapsSdkForPin(key){
  if(!key)return Promise.resolve(null);
  if(window.google?.maps?.places)return Promise.resolve(window.google.maps);
  if(_pinSdkPromise)return _pinSdkPromise;
  _pinSdkPromise=new Promise((resolve)=>{
    const sc=document.createElement("script");
    sc.src=`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&libraries=places`;
    sc.async=!0;
    sc.defer=!0;
    sc.onload=()=>resolve(window.google?.maps||null);
    sc.onerror=()=>resolve(null);
    document.head.appendChild(sc);
  });
  return _pinSdkPromise;
}

function GoogleMapsPinPickerModal({isOpen,onClose,onConfirm,initialLat,initialLng,initialAddress="",title="Pin Location on Google Maps"}){
  const[searchText,setSearchText]=React.useState(initialAddress||"");
  const[coords,setCoords]=React.useState({
    lat:Number.isFinite(Number(initialLat))&&Number(initialLat)!==0?Number(initialLat):17.385,
    lng:Number.isFinite(Number(initialLng))&&Number(initialLng)!==0?Number(initialLng):78.4867
  });
  const[placeId,setPlaceId]=React.useState("");
  const[resolvedAddr,setResolvedAddr]=React.useState(initialAddress||"");
  const[mapType,setMapType]=React.useState("roadmap");
  const[loadingAddr,setLoadingAddr]=React.useState(!1);
  const[hasKey,setHasKey]=React.useState(!0);
  const mapRef=React.useRef(null);
  const searchRef=React.useRef(null);
  const mapObjRef=React.useRef(null);
  const markerRef=React.useRef(null);

  const reverseLookup=React.useCallback(async(la,lo)=>{
    setLoadingAddr(!0);
    try{
      const r=await fetch(`/hcgi/api/maps/reverse-geocode?lat=${la}&lng=${lo}`).then(x=>x.json());
      if(r?.address)setResolvedAddr(r.address);
      if(r?.placeId)setPlaceId(r.placeId);
    }catch{}finally{setLoadingAddr(!1);}
  },[]);

  React.useEffect(()=>{
    if(!isOpen)return;
    const la=Number.isFinite(Number(initialLat))&&Number(initialLat)!==0?Number(initialLat):17.385;
    const lo=Number.isFinite(Number(initialLng))&&Number(initialLng)!==0?Number(initialLng):78.4867;
    setCoords({lat:la,lng:lo});
    setResolvedAddr(initialAddress||"");
    setSearchText(initialAddress||"");
    setPlaceId("");
    let active=!0;
    fetch("/hcgi/api/maps/config").then(r=>r.json()).then(cfg=>{
      if(!active)return;
      if(!cfg?.browserKey){setHasKey(!1);return;}
      setHasKey(!0);
      loadMapsSdkForPin(cfg.browserKey).then(gmaps=>{
        if(!active||!gmaps||!mapRef.current)return;
        const center={lat:la,lng:lo};
        const m=new gmaps.Map(mapRef.current,{center,zoom:Number(initialLat)?15:6,mapTypeId:mapType,streetViewControl:!1,fullscreenControl:!1});
        mapObjRef.current=m;
        const mk=new gmaps.Marker({position:center,map:m,draggable:!0,title:"Drag to exact gate/dock"});
        markerRef.current=mk;
        m.addListener("click",(ev)=>{
          const nLat=ev.latLng.lat(),nLng=ev.latLng.lng();
          mk.setPosition({lat:nLat,lng:nLng});
          setCoords({lat:nLat,lng:nLng});
          setPlaceId("");
          reverseLookup(nLat,nLng);
        });
        mk.addListener("dragend",(ev)=>{
          const nLat=ev.latLng.lat(),nLng=ev.latLng.lng();
          setCoords({lat:nLat,lng:nLng});
          setPlaceId("");
          reverseLookup(nLat,nLng);
        });
        if(searchRef.current){
          const ac=new gmaps.places.Autocomplete(searchRef.current,{componentRestrictions:{country:"in"},fields:["geometry","formatted_address","name","place_id"]});
          ac.addListener("place_changed",()=>{
            const pl=ac.getPlace();
            if(pl?.geometry?.location){
              const nLat=pl.geometry.location.lat(),nLng=pl.geometry.location.lng();
              m.setCenter({lat:nLat,lng:nLng});
              m.setZoom(16);
              mk.setPosition({lat:nLat,lng:nLng});
              setCoords({lat:nLat,lng:nLng});
              setPlaceId(pl.place_id||"");
              const lbl=pl.formatted_address||pl.name||"";
              setResolvedAddr(lbl);
              setSearchText(lbl);
            }
          });
        }
      });
    }).catch(()=>setHasKey(!1));
    return()=>{active=!1;mapObjRef.current=null;markerRef.current=null;};
  },[isOpen]);

  React.useEffect(()=>{
    if(mapObjRef.current)mapObjRef.current.setMapTypeId(mapType);
  },[mapType]);

  if(!isOpen)return null;

  const handleUseGps=()=>{
    if(!navigator.geolocation)return;
    navigator.geolocation.getCurrentPosition((pos)=>{
      const nLat=pos.coords.latitude,nLng=pos.coords.longitude;
      setCoords({lat:nLat,lng:nLng});
      setPlaceId("");
      if(mapObjRef.current&&markerRef.current){
        mapObjRef.current.setCenter({lat:nLat,lng:nLng});
        mapObjRef.current.setZoom(16);
        markerRef.current.setPosition({lat:nLat,lng:nLng});
      }
      reverseLookup(nLat,nLng);
    });
  };

  const pinUrl=buildPinMapsUrl(coords.lat,coords.lng,placeId);

  return React.createElement("div",{className:"fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4",onClick:(ev)=>{if(ev.target===ev.currentTarget)onClose&&onClose();}},
    React.createElement("div",{className:"w-full max-w-2xl rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-slate-100"},
      React.createElement("div",{className:"flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900/70"},
        React.createElement("div",null,
          React.createElement("h3",{className:"text-sm font-bold text-white"},title),
          React.createElement("p",{className:"text-[11px] text-slate-400"},"Search a place, click on the map, or drag the pin to the exact gate/dock")
        ),
        React.createElement("button",{type:"button",onClick:onClose,className:"px-2.5 py-1 rounded-lg text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"},"✕")
      ),
      React.createElement("div",{className:"p-4 space-y-3 overflow-y-auto"},
        React.createElement("div",{className:"flex flex-wrap items-center gap-2"},
          React.createElement("input",{ref:searchRef,type:"text",value:searchText,onChange:(e)=>setSearchText(e.target.value),placeholder:"Search city, industrial area, factory, or landmark...",className:"flex-1 min-w-[200px] h-9 px-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"}),
          React.createElement("button",{type:"button",onClick:()=>setMapType(m=>m==="roadmap"?"hybrid":"roadmap"),className:"h-9 px-3 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"},mapType==="roadmap"?"Satellite":"Road Map"),
          React.createElement("button",{type:"button",onClick:handleUseGps,className:"h-9 px-3 rounded-xl bg-sky-500/15 border border-sky-500/30 text-xs font-bold text-sky-300 hover:bg-sky-500/25 cursor-pointer"},"My GPS")
        ),
        hasKey
          ?React.createElement("div",{ref:mapRef,className:"w-full h-[300px] rounded-xl border border-slate-800 bg-slate-900 overflow-hidden"})
          :React.createElement("div",{className:"w-full p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200 space-y-2"},
              React.createElement("p",{className:"font-bold"},"Google Maps Browser Key not configured — enter coordinates manually:"),
              React.createElement("div",{className:"grid grid-cols-2 gap-2"},
                React.createElement("input",{type:"number",step:"any",value:coords.lat,onChange:(e)=>setCoords({...coords,lat:parseFloat(e.target.value)||0}),placeholder:"Latitude",className:"h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"}),
                React.createElement("input",{type:"number",step:"any",value:coords.lng,onChange:(e)=>setCoords({...coords,lng:parseFloat(e.target.value)||0}),placeholder:"Longitude",className:"h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"})
              )
            ),
        React.createElement("div",{className:"p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1 text-xs"},
          React.createElement("div",{className:"flex items-center justify-between gap-2"},
            React.createElement("span",{className:"text-slate-400 font-semibold"},"Pinned Coordinates:"),
            React.createElement("span",{className:"font-mono font-bold text-emerald-400"},`${coords.lat.toFixed(6)}, ${coords.lng.toFixed(6)}`)
          ),
          React.createElement("div",{className:"text-[11px] text-slate-300 truncate"},loadingAddr?"Resolving address...":(resolvedAddr||"Custom map pin")),
          React.createElement("div",{className:"text-[10px] font-mono text-amber-400 truncate"},pinUrl)
        )
      ),
      React.createElement("div",{className:"flex items-center justify-end gap-2 px-4 py-3 border-t border-slate-800 bg-slate-900/70"},
        React.createElement("button",{type:"button",onClick:onClose,className:"px-3.5 py-2 rounded-xl border border-slate-700 text-xs font-bold text-slate-300 hover:bg-slate-800 cursor-pointer"},"Cancel"),
        React.createElement("button",{type:"button",onClick:()=>{
          onConfirm&&onConfirm({
            lat:Number(coords.lat.toFixed(6)),
            lng:Number(coords.lng.toFixed(6)),
            place_id:placeId,
            address:resolvedAddr,
            google_maps_url:pinUrl
          });
          onClose&&onClose();
        },className:"px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold cursor-pointer"},"Confirm Pin Location")
      )
    )
  );
}

function formatEtaDuration(ms){
  const abs=Math.abs(ms);
  const mins=Math.floor(abs/60000);
  const h=Math.floor(mins/60);
  const m=mins%60;
  if(h>=24){
    const d=Math.floor(h/24),rh=h%24;
    return `${d}d ${rh}h`;
  }
  return h>0?`${h}h ${m}m`:`${m}m`;
}

function EtaCountdownBadge({eta,status="",deliveredAt="",tripCode="",route="",truckNumber="",onSetEta,onShareRevisedEta}){
  const[,setTick]=React.useState(0);
  React.useEffect(()=>{
    const id=setInterval(()=>setTick(t=>t+1),60000);
    return()=>clearInterval(id);
  },[]);

  if(!eta){
    return onSetEta
      ?React.createElement("button",{type:"button",onClick:(ev)=>{ev.stopPropagation();onSetEta();},className:"inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold text-amber-300 cursor-pointer"},"Set ETA")
      :React.createElement("span",{className:"text-[10px] text-slate-500 font-mono"},"No ETA");
  }

  const etaDt=new Date(eta);
  if(Number.isNaN(etaDt.getTime())){
    return React.createElement("span",{className:"text-[10px] text-slate-500 font-mono"},"Invalid ETA");
  }
  const etaStr=etaDt.toLocaleString("en-IN",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",hour12:!0});
  const isDone=/deliver|complete/i.test(String(status||""));

  if(isDone){
    const delDt=deliveredAt?new Date(deliveredAt):new Date();
    const diffMs=etaDt.getTime()-(Number.isNaN(delDt.getTime())?Date.now():delDt.getTime());
    if(diffMs>=0){
      return React.createElement("span",{className:"inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold font-mono"},"✓ On-Time");
    }
    return React.createElement("span",{className:"inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold font-mono"},`Late by ${formatEtaDuration(diffMs)}`);
  }

  const diffMs=etaDt.getTime()-Date.now();
  if(diffMs<0){
    const handleShare=(ev)=>{
      ev.stopPropagation();
      if(onShareRevisedEta){onShareRevisedEta();return;}
      const msg=`🚨 *JAI BHAVANI CARGO - REVISED ETA UPDATE*\n\n• Trip: *${tripCode||"Shipment"}*\n• Truck: *${truckNumber||"Assigned Vehicle"}*\n• Route: *${route||"Corridor"}*\n• Original ETA: ${etaStr}\n• Status: Delayed (+${formatEtaDuration(diffMs)})\n\nWe are monitoring closely and will update the revised arrival shortly.\n📞 Control Desk: +91 7794072244`;
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`,"_blank","noopener,noreferrer");
    };
    return React.createElement("div",{className:"inline-flex flex-wrap items-center gap-1.5"},
      React.createElement("span",{className:"inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[10px] font-bold font-mono"},`ETA: ${etaStr}`),
      React.createElement("span",{className:"inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-black font-mono",title:`Expected ETA: ${etaStr}`},`DELAYED (+${formatEtaDuration(diffMs)})`),
      React.createElement("button",{type:"button",onClick:handleShare,className:"px-1.5 py-0.5 rounded bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 text-[9px] font-bold cursor-pointer",title:"Share Revised ETA via WhatsApp"},"Share Revised ETA")
    );
  }
  if(diffMs<2*3600000){
    return React.createElement("span",{className:"inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10px] font-bold font-mono"},`ETA: ${etaStr} (Due in ${formatEtaDuration(diffMs)})`);
  }
  return React.createElement("span",{className:"inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-bold font-mono"},`ETA: ${etaStr} (in ${formatEtaDuration(diffMs)})`);
}

function extractRouteEndpoints(rawRoute,routeObj=null){
  let o="",d="";
  if(routeObj){
    o=String(routeObj.start_location||routeObj.origin||routeObj.from_city||"").trim();
    d=String(routeObj.end_location||routeObj.destination||routeObj.to_city||"").trim();
  }
  const raw=String(rawRoute||"").trim();
  if((!o||!d)&&raw){
    const parts=raw.split(/\s*(?:->|➔|→|—|–|\s+-\s+|\s+to\s+)\s*/i).map(s=>s.trim()).filter(Boolean);
    if(parts.length>=2){o=o||parts[0];d=d||parts[parts.length-1];}
    else if(raw.includes("-")){
      const dp=raw.split("-").map(s=>s.trim()).filter(Boolean);
      if(dp.length>=2){o=o||dp[0];d=d||dp[dp.length-1];}
    }
  }
  return{origin:o,destination:d,raw};
}

function matchDriverCorridorBadge(corridorStatsById,emp,rawRoute="",routeObj=null){
  const ep=extractRouteEndpoints(rawRoute,routeObj);
  if(!ep.origin&&!ep.destination&&!ep.raw)return null;
  const summary=emp&&emp.id&&corridorStatsById?corridorStatsById[emp.id]:null;
  const corridors=summary&&Array.isArray(summary.corridors)?summary.corridors:[];
  const oLow=ep.origin.toLowerCase(),dLow=ep.destination.toLowerCase(),rawLow=ep.raw.toLowerCase();
  let matched=null;
  if(oLow&&dLow){
    const targetKey=`${oLow}->${dLow}`;
    matched=corridors.find(c=>c.corridor_key===targetKey);
    if(!matched){
      const oSub=oLow.slice(0,4),dSub=dLow.slice(0,4);
      matched=corridors.find(c=>c.origin&&c.destination&&c.origin.toLowerCase().includes(oSub)&&c.destination.toLowerCase().includes(dSub));
    }
  }
  if(!matched&&rawLow){
    matched=corridors.find(c=>c.corridor_key===rawLow||(c.route&&c.route.toLowerCase().includes(rawLow)));
  }
  if(!matched){
    return{tier:"New Corridor",trip_count:0,on_time_percentage:null,priority:5,isNew:!0,badge:"New Corridor"};
  }
  const prio={"Corridor Master":1,"Experienced":2,"Familiar":3,"Tagged Known":4};
  const label=matched.tier==="Corridor Master"?"★ Master":matched.tier;
  const badge=matched.trip_count>0?`${label} • ${matched.trip_count} ${matched.trip_count===1?"Trip":"Trips"}${matched.on_time_percentage!==null?` • ${matched.on_time_percentage}% On-Time`:""}`:"Tagged Known";
  return{tier:matched.tier,trip_count:matched.trip_count,on_time_percentage:matched.on_time_percentage,priority:prio[matched.tier]||4,isNew:!1,badge};
}

function sortDriversByCorridor(driversList,corridorStatsById,rawRoute="",routeObj=null){
  if(!Array.isArray(driversList))return[];
  const ep=extractRouteEndpoints(rawRoute,routeObj);
  if(!ep.origin&&!ep.destination&&!ep.raw)return driversList;
  return [...driversList].sort((a,b)=>{
    const ma=matchDriverCorridorBadge(corridorStatsById,a,rawRoute,routeObj);
    const mb=matchDriverCorridorBadge(corridorStatsById,b,rawRoute,routeObj);
    const pa=ma?ma.priority:5,pb=mb?mb.priority:5;
    if(pa!==pb)return pa-pb;
    const ta=ma?ma.trip_count:0,tb=mb?mb.trip_count:0;
    return tb-ta;
  });
}

export{n as f,p as o,getDirectGoogleMapsUrl,buildPinMapsUrl,openDirectGoogleMaps,GoogleMapsPinPickerModal,EtaCountdownBadge,matchDriverCorridorBadge,sortDriversByCorridor};
