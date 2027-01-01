function __jbcOpenWalletPassbook(){
  const old=document.getElementById("jbc-sr-passbook-root");
  if(old)old.remove();
  const root=document.createElement("div");
  root.id="jbc-sr-passbook-root";
  root.style.cssText="position:fixed;inset:0;z-index:2147483647;background:rgba(2,6,23,0.9);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif;";
  const card=document.createElement("div");
  card.style.cssText="width:100%;max-width:980px;max-height:88vh;background:#0f172a;border:1px solid #334155;border-radius:18px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 25px 60px rgba(0,0,0,0.7);";
  card.onclick=ev=>ev.stopPropagation();

  const hdr=document.createElement("div");
  hdr.style.cssText="display:flex;align-items:center;justify-content:space-between;padding:14px 18px;background:#020617;border-bottom:1px solid #1e293b;gap:10px;flex-wrap:wrap;";
  const ttl=document.createElement("div");
  ttl.textContent="💳 Shiprocket Wallet Transactions (Passbook)";
  ttl.style.cssText="color:#fff;font-weight:800;font-size:15px;";
  const hBtns=document.createElement("div");
  hBtns.style.cssText="display:flex;align-items:center;gap:8px;";
  const csvBtn=document.createElement("button");
  csvBtn.type="button";csvBtn.textContent="↓ CSV";
  csvBtn.style.cssText="background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:8px;padding:6px 11px;font-size:12px;font-weight:700;cursor:pointer;";
  const refBtn=document.createElement("button");
  refBtn.type="button";refBtn.textContent="↻ Refresh";
  refBtn.style.cssText="background:#0284c7;color:#fff;border:none;border-radius:8px;padding:6px 11px;font-size:12px;font-weight:700;cursor:pointer;";
  const clsBtn=document.createElement("button");
  clsBtn.type="button";clsBtn.textContent="Close";
  clsBtn.style.cssText="background:#334155;color:#fff;border:none;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;";
  clsBtn.onclick=()=>root.remove();
  hBtns.appendChild(csvBtn);hBtns.appendChild(refBtn);hBtns.appendChild(clsBtn);
  hdr.appendChild(ttl);hdr.appendChild(hBtns);
  card.appendChild(hdr);

  const stats=document.createElement("div");
  stats.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;padding:12px 18px;border-bottom:1px solid #1e293b;background:#0b1220;";
  card.appendChild(stats);

  const fBar=document.createElement("div");
  fBar.style.cssText="display:flex;flex-wrap:wrap;gap:8px;padding:10px 18px;border-bottom:1px solid #1e293b;align-items:center;";
  const sInp=document.createElement("input");
  sInp.type="text";sInp.placeholder="Search AWB, Order ID, description...";
  sInp.style.cssText="flex:1;min-width:190px;background:#020617;border:1px solid #334155;border-radius:8px;color:#fff;padding:7px 10px;font-size:12px;";
  const tSel=document.createElement("select");
  tSel.style.cssText="background:#020617;border:1px solid #334155;border-radius:8px;color:#fff;padding:7px 10px;font-size:12px;";
  [["all","All Types"],["Debit","Debits (Freight / VAS)"],["Credit","Credits / Recharges"]].forEach(([v,l])=>{const o=document.createElement("option");o.value=v;o.textContent=l;tSel.appendChild(o);});
  fBar.appendChild(sInp);fBar.appendChild(tSel);
  card.appendChild(fBar);

  const body=document.createElement("div");
  body.style.cssText="flex:1;overflow:auto;padding:0;";
  card.appendChild(body);
  root.appendChild(card);
  root.onclick=()=>{root.remove();};
  document.body.appendChild(root);

  let allTx=[];
  let bal=0;
  const render=()=>{
    const q=sInp.value.trim().toLowerCase();
    const tp=tSel.value;
    const rows=allTx.filter(t=>{
      if(tp!=="all"&&t.type!==tp)return!1;
      if(!q)return!0;
      return [t.awb,t.order_id,t.description,t.sub_category,t.reference].some(x=>String(x||"").toLowerCase().includes(q));
    });
    const totCr=rows.reduce((a,b)=>a+(Number(b.credit)||0),0);
    const totDr=rows.reduce((a,b)=>a+(Number(b.debit)||0),0);
    stats.innerHTML=
      '<div style="padding:10px;border-radius:10px;background:#020617;border:1px solid #1e293b;"><div style="font-size:10px;color:#94a3b8;font-weight:700;">CURRENT BALANCE</div><div style="font-size:18px;font-weight:900;color:#34d399;margin-top:2px;">₹'+bal.toLocaleString("en-IN")+'</div></div>'+
      '<div style="padding:10px;border-radius:10px;background:#020617;border:1px solid #1e293b;"><div style="font-size:10px;color:#94a3b8;font-weight:700;">TOTAL CREDITS</div><div style="font-size:16px;font-weight:800;color:#6ee7b7;margin-top:2px;">+₹'+totCr.toLocaleString("en-IN",{maximumFractionDigits:2})+'</div></div>'+
      '<div style="padding:10px;border-radius:10px;background:#020617;border:1px solid #1e293b;"><div style="font-size:10px;color:#94a3b8;font-weight:700;">TOTAL DEBITS</div><div style="font-size:16px;font-weight:800;color:#fda4af;margin-top:2px;">-₹'+totDr.toLocaleString("en-IN",{maximumFractionDigits:2})+'</div></div>'+
      '<div style="padding:10px;border-radius:10px;background:#020617;border:1px solid #1e293b;"><div style="font-size:10px;color:#94a3b8;font-weight:700;">TRANSACTIONS</div><div style="font-size:16px;font-weight:800;color:#e2e8f0;margin-top:2px;">'+rows.length+'</div></div>';
    if(rows.length===0){
      body.innerHTML='<div style="text-align:center;padding:36px;color:#94a3b8;font-size:13px;">No wallet transactions found.</div>';
      return;
    }
    let html='<table style="width:100%;border-collapse:collapse;font-size:12px;color:#e2e8f0;"><thead style="position:sticky;top:0;background:#020617;color:#94a3b8;text-align:left;font-size:10px;text-transform:uppercase;"><tr><th style="padding:10px 14px;">Date</th><th style="padding:10px;">Order ID</th><th style="padding:10px;">AWB</th><th style="padding:10px;">Type</th><th style="padding:10px;">Description</th><th style="padding:10px;text-align:right;">Amount</th><th style="padding:10px 14px;text-align:right;">Balance</th></tr></thead><tbody>';
    rows.forEach(t=>{
      const isCr=t.type==="Credit";
      const amtStr=(isCr?"+₹":"-₹")+Number(t.amount||0).toLocaleString("en-IN",{maximumFractionDigits:2});
      const amtClr=isCr?"#34d399":"#fb7185";
      html+='<tr style="border-top:1px solid #1e293b;">'+
        '<td style="padding:9px 14px;white-space:nowrap;color:#cbd5e1;">'+(t.date||"—")+'</td>'+
        '<td style="padding:9px 10px;font-family:monospace;font-size:11px;color:#94a3b8;">'+(t.order_id||"—")+'</td>'+
        '<td style="padding:9px 10px;font-family:monospace;font-size:11px;color:#38bdf8;">'+(t.awb||"—")+'</td>'+
        '<td style="padding:9px 10px;"><span style="padding:2px 6px;border-radius:6px;font-size:10px;font-weight:700;background:'+(isCr?"rgba(16,185,129,0.15)":"rgba(244,63,94,0.15)")+';color:'+amtClr+';">'+(t.type||"Debit")+'</span></td>'+
        '<td style="padding:9px 10px;color:#e2e8f0;max-width:260px;">'+(t.description||"—")+'</td>'+
        '<td style="padding:9px 10px;text-align:right;font-family:monospace;font-weight:800;color:'+amtClr+';">'+amtStr+'</td>'+
        '<td style="padding:9px 14px;text-align:right;font-family:monospace;color:#cbd5e1;">'+(t.closing_balance!==null?"₹"+Number(t.closing_balance).toLocaleString("en-IN",{maximumFractionDigits:2}):"—")+'</td>'+
      '</tr>';
    });
    html+='</tbody></table>';
    body.innerHTML=html;
  };
  sInp.oninput=render;
  tSel.onchange=render;
  csvBtn.onclick=()=>{
    const lines=[["Date","Order ID","AWB","Type","Description","Amount","Balance"].join(",")];
    allTx.forEach(t=>{lines.push([t.date,t.order_id,t.awb,t.type,String(t.description||"").replace(/,/g," "),t.type==="Credit"?t.amount:-t.amount,t.closing_balance??""].join(","));});
    const blob=new Blob([lines.join("\n")],{type:"text/csv"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="shiprocket-wallet-passbook.csv";a.click();
  };
  const load=async()=>{
    body.innerHTML='<div style="text-align:center;padding:36px;color:#94a3b8;font-size:13px;">Loading Shiprocket wallet transactions...</div>';
    try{
      const [wRes,sRes]=await Promise.all([fetch("/api/pod-courier/wallet").then(r=>r.json()).catch(()=>({})),fetch("/api/pod-courier/wallet-statement").then(r=>r.json())]);
      bal=Number(wRes?.balance||0);
      allTx=Array.isArray(sRes?.transactions)?sRes.transactions:[];
      render();
    }catch(err){
      body.innerHTML='<div style="text-align:center;padding:36px;color:#fb7185;font-size:13px;">Failed to load wallet statement: '+(err?.message||"Error")+'</div>';
    }
  };
  refBtn.onclick=load;
  load();
}
function __jbcPrintBulkLabels(tripIds,btn){
  if(!Array.isArray(tripIds)||tripIds.length===0){alert("Select at least one order first.");return;}
  if(btn){btn.disabled=!0;btn.textContent="Generating "+tripIds.length+" labels...";}
  fetch("/api/pod-courier/labels-bulk-pdf",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({tripIds})})
    .then(async res=>{
      if(!res.ok){const j=await res.json().catch(()=>({}));throw new Error(j.error||("HTTP "+res.status));}
      return res.blob();
    })
    .then(blob=>{
      const url=URL.createObjectURL(blob);
      window.open(url,"_blank","noopener,noreferrer");
    })
    .catch(err=>alert("Bulk label error: "+(err?.message||err)))
    .finally(()=>{if(btn){btn.disabled=!1;btn.textContent="🖨️ Print Selected Labels ("+tripIds.length+")";}});
}
import {
  r as React,
  bs as Helmet,
  a0 as FileTextIcon,
  c4 as FileCheckIcon,
  b2 as RefreshIcon,
  at as SearchIcon,
  az as FilterIcon,
  a5 as CheckCircleIcon,
  an as PlusIcon,
  aE as EyeIcon,
  a1 as DownloadIcon,
  ay as UploadIcon,
  d3 as PrinterIcon,
  bU as ShareIcon,
  X as CloseIcon,
  ax as CameraIcon,
  a6 as TruckIcon
} from "./vendor-react-Bs5V2qFE.js";
import {
  B as Button,
  I as Input,
  C as Card,
  O as CardContent,
  p as pb,
  t as toast
} from "./index-F7L3R9.js";
import "./vendor-radix-BQCqNqg0.js";
import "./vendor-pdf-DtmgLs_2.js";
const { useState, useEffect, useMemo, useRef } = React;

function getCourierTrackingUrl(partner, awb) {
  if (!awb) return null;
  const clean = String(awb).trim();
  const p = String(partner || "").toUpperCase();
  if (p.includes("DTDC")) return "https://www.dtdc.in/tracking/shipment-tracking.asp?strCnno=" + encodeURIComponent(clean);
  if (p.includes("TRACKON")) return "https://trackon.in/Tracking/Index?docketNo=" + encodeURIComponent(clean);
  if (p.includes("BLUEDART") || p.includes("BLUE DART")) return "https://www.bluedart.com/tracking?trackNumber=" + encodeURIComponent(clean);
  if (p.includes("DELHIVERY")) return "https://www.delhivery.com/track/package/" + encodeURIComponent(clean);
  if (p.includes("SPEED POST") || p.includes("POST")) return "https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx";
  if (p.includes("PROFESSIONAL")) return "https://www.tpcindia.com/track.aspx?awb=" + encodeURIComponent(clean);
  if (p.includes("XPRESSBEES")) return "https://www.xpressbees.com/shipment/tracking?awbNo=" + encodeURIComponent(clean);
  if (p.includes("EKART")) return "https://ekartlogistics.com/track/" + encodeURIComponent(clean);
  if (p.includes("SHADOWFAX")) return "https://tracker.shadowfax.in/#/track/" + encodeURIComponent(clean);
  if (p.includes("SHIPROCKET")) return "https://shiprocket.co/tracking/" + encodeURIComponent(clean);
  return "https://shiprocket.co/tracking/" + encodeURIComponent(clean);
}

function getPodCourierInfo(trip, isRequired = true) {
  const awb = trip.pod_courier_awb ? String(trip.pod_courier_awb).trim() : "";
  const partner = trip.pod_courier_partner || "DTDC";
  const courierDate = trip.pod_courier_date || "";
  const isDeliveredToClient = trip.pod_hardcopy_status === "Delivered to Client";
  
  if (isDeliveredToClient) {
    return {
      status: "delivered",
      badgeText: "✓ Delivered to Client",
      badgeClass: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
      partner, awb, courierDate, isRequired
    };
  }
  
  if (awb) {
    return {
      status: "in_transit",
      badgeText: "🚚 " + partner + ": " + awb,
      badgeClass: "bg-blue-500/15 text-blue-400 border-blue-500/30 font-mono",
      partner, awb, courierDate,
      trackingUrl: getCourierTrackingUrl(partner, awb),
      isRequired
    };
  }

  // If client does not require POD, courier is NOT needed
  if (!isRequired) {
    return {
      status: "not_required",
      badgeText: "⚪ POD Not Required",
      badgeClass: "bg-slate-800/60 text-slate-400 border-slate-700/60 text-[10px]",
      partner: "", awb: "", courierDate: "",
      isRequired: false
    };
  }
  
  const dateRef = trip.delivered_at || trip.date;
  let days = 0;
  if (dateRef) {
    const ms = Date.now() - new Date(dateRef).getTime();
    days = Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)));
  }
  
  if (days >= 5) {
    return {
      status: "overdue",
      badgeText: "🚨 " + days + "d OVERDUE COURIER",
      badgeClass: "bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse font-bold",
      days,
      isRequired: true
    };
  } else if (days >= 3) {
    return {
      status: "warning",
      badgeText: "⚠️ " + days + "d Uncouriered",
      badgeClass: "bg-amber-500/15 text-amber-400 border-amber-500/30 font-bold",
      days,
      isRequired: true
    };
  } else {
    return {
      status: "pending",
      badgeText: "⏱️ " + days + "d Pending Courier",
      badgeClass: "bg-slate-800 text-slate-300 border-slate-700 font-medium",
      days,
      isRequired: true
    };
  }
}

function LorryReceiptsPodHubPage() {
  const [activeTab, setActiveTab] = useState("pod");
  const [srWallet, setSrWallet] = useState({ loading: false, balance: null, error: "" });
  const [srStatement, setSrStatement] = useState({ open: false, loading: false, transactions: [], error: "", search: "" });
  const [srExpenseMap, setSrExpenseMap] = useState({});
  const [srHubSearch, setSrHubSearch] = useState("");
  const [srSelectedIds, setSrSelectedIds] = useState([]);
  const [srHubFilter, setSrHubFilter] = useState("all");
  const [srSyncingAll, setSrSyncingAll] = useState(false);
  const [srSyncingTripId, setSrSyncingTripId] = useState(null);
  const [srLoggingTripId, setSrLoggingTripId] = useState(null);
  const [srExpenseAmounts, setSrExpenseAmounts] = useState({});
  const [trips, setTrips] = useState([]);
  const [clientList, setClientList] = useState([]);
  const [clientMap, setClientMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [clientFilter, setClientFilter] = useState("pod_required");
  const [driverMap, setDriverMap] = useState({});
  const [truckMap, setTruckMap] = useState({});
  const [editLrModalTrip, setEditLrModalTrip] = useState(null);
  const [lrEditForm, setLrEditForm] = useState({
    consignee_name: "",
    consignee_address: "",
    consignee_gstin: "",
    consignee_phone: "",
    invoice_number: "",
    eway_bill_number: "",
    packages_count: "",
    package_type: "Boxes",
    actual_weight: "",
    charged_weight: "",
    goods_description: "",
    hamali_charges: "",
    lr_number: ""
  });
  const [savingLrEdit, setSavingLrEdit] = useState(false);
  const [viewingLr, setViewingLr] = useState(null);
  const [lrCopyType, setLrCopyType] = useState("Transporter Copy");
  const [previewScale, setPreviewScale] = useState(0.75);
  const [isCreatingLr, setIsCreatingLr] = useState(false);
  const [viewingPodDoc, setViewingPodDoc] = useState(null);
  const [podZoom, setPodZoom] = useState(1);
  const [podRotate, setPodRotate] = useState(0);
  const [podFullscreen, setPodFullscreen] = useState(false);
  const [uploadingTripId, setUploadingTripId] = useState(null);
  const [editLrTrip, setEditLrTrip] = useState(null);
  const [courierModalTrip, setCourierModalTrip] = useState(null);
  const [courierForm, setCourierForm] = useState({
    partner: "DTDC",
    awb: "",
    date: new Date().toISOString().split("T")[0],
    recipient: "",
    notes: "",
    isDelivered: false
  });
  const [savingCourier, setSavingCourier] = useState(false);
  const [srRates, setSrRates] = useState([]);
  const [srLoadingRates, setSrLoadingRates] = useState(false);
  const [srBooking, setSrBooking] = useState(false);
  const [srSelectedCourierId, setSrSelectedCourierId] = useState(null);
  const [srBookedLabelUrl, setSrBookedLabelUrl] = useState("");
  const [srError, setSrError] = useState("");
  const [srLoadingLabel, setSrLoadingLabel] = useState(false);
  const [srCancelling, setSrCancelling] = useState(false);
  const [liveTrackTrip, setLiveTrackTrip] = useState(null);
  const [liveTrackData, setLiveTrackData] = useState(null);
  const [liveTrackLoading, setLiveTrackLoading] = useState(false);
  const [courierFilter, setCourierFilter] = useState("all");
  const [courierAddresses, setCourierAddresses] = useState([]);
  const [selectedCourierAddressId, setSelectedCourierAddressId] = useState("");
  const [loadingCourierAddresses, setLoadingCourierAddresses] = useState(false);
  const [showAddCourierAddr, setShowAddCourierAddr] = useState(false);
  const [savingNewCourierAddr, setSavingNewCourierAddr] = useState(false);
  const [newCourierAddr, setNewCourierAddr] = useState({
    title: "",
    company_name: "",
    attention_to: "Billing & POD Clearance Desk",
    contact_person: "",
    phone: "",
    address_line1: "",
    address_line2: "",
    city: "",
    state: "",
    pincode: "",
    is_default: false
  });

  const [newLrNumber, setNewLrNumber] = useState("");
  const [createForm, setCreateForm] = useState({
    selectedTripId: "",
    lrNumber: "",
    truckNumber: "",
    driverName: "",
    driverPhone: "",
    origin: "",
    destination: "",
    clientId: "",
    clientName: "",
    freight: "",
    ewayBill: "",
    consignorName: "",
    consigneeName: "",
    goodsDescription: "General Commercial Cargo",
    packagesCount: "1",
    weightKg: "1000"
  });
  const [companySettings, setCompanySettings] = useState({
    company_name: "JAI BHAVANI CARGO",
    tagline: "Goods Transport Operators & Fleet Contractors",
    company_address: "Plot no 3, Patel nagar, Ghatkesar, Medchal-Malkajgiri Dist., Telangana - 501301",
    company_gstin: "36DPXPR9171A1Z8",
    company_pan: "DPXPR9171A",
    company_phone: "+91 7794072244",
    company_email: "vinod@jaibhavanicargo.com",
    company_website: "www.jaibhavanicargo.com",
    bank_name: "HDFC BANK",
    account_name: "JAI BHAVANI CARGO",
    account_number: "50200117182677",
    ifsc_code: "HDFC0004480",
    branch_name: "GHATKESAR BRANCH",
    msme_number: "UDYAM-TS-20-0193891",
    signatory_name: "Vinod Kumar Rathod",
    signatory_title: "Managing Director",
    logo_url: "/logo.png",
    lr_prefix: "JBC"
  });
  const clientRequiresPod = (cl) => {
    if (!cl) return false;
    return cl.requires_pod === true || cl.requires_pod === 1 || cl.requires_pod === "true" || cl.requires_pod === "1";
  };
  const getClientForTrip = (trip) => {
    if (!trip) return null;
    if (trip.expand && trip.expand.client_id) return trip.expand.client_id;
    if (trip.client_id && clientMap[trip.client_id]) return clientMap[trip.client_id];
    if (trip.client_name) {
      const norm = trip.client_name.trim().toLowerCase();
      const found = clientList.find(
        (c) => c.client_name && c.client_name.trim().toLowerCase() === norm || c.company_name && c.company_name.trim().toLowerCase() === norm || c.name && c.name.trim().toLowerCase() === norm
      );
      if (found) return found;
    }
    return null;
  };
  const getClientName = (trip) => {
    const cl = getClientForTrip(trip);
    if (cl) {
      if (cl.company_name && cl.company_name.trim() !== "-" && cl.company_name.trim() !== "") return cl.company_name.trim();
      if (cl.client_name && cl.client_name.trim() !== "-" && cl.client_name.trim() !== "") return cl.client_name.trim();
      if (cl.name && cl.name.trim() !== "-" && cl.name.trim() !== "") return cl.name.trim();
    }
    if (trip.client_name && trip.client_name.trim() !== "-" && trip.client_name.trim() !== "") return trip.client_name.trim();
    return "Direct Consignment";
  };
  const isTripPodRequired = (trip) => {
    const cl = getClientForTrip(trip);
    if (cl) {
      return clientRequiresPod(cl);
    }
    return trip.requires_pod === true || trip.requires_pod === 1 || trip.requires_pod === "true";
  };
    const getPodFiles = (trip) => {
    if (!trip || !trip.pod_file) return [];
    let raw = trip.pod_file;
    if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (!trimmed || trimmed === "[]" || trimmed === "null" || trimmed === "undefined") return [];
      if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) {
            return parsed.filter(f => typeof f === "string" && f.trim() !== "" && f !== "null" && f !== "[]");
          }
        } catch (e) {}
      }
      return [trimmed];
    }
    if (Array.isArray(raw)) {
      return raw.filter(f => typeof f === "string" && f.trim() !== "" && f !== "[]" && f !== "[" && f !== "]" && f !== "null");
    }
    return [];
  };
  const getActualPodFile = (trip) => {
    const files = getPodFiles(trip);
    return files.length > 0 ? files[0] : null;
  };
  const compressDocumentImage = async (file, maxDimension = 1600, quality = 0.82) => {
    if (!file || !file.type || !file.type.startsWith("image/")) {
      return file;
    }
    if (file.size <= 150 * 1024) {
      return file;
    }
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) return resolve(file);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          const cleanBaseName = (file.name || "document").replace(/\.[^.]+$/, "");
          const tryEncode = (mime, q, ext, onFail) => {
            canvas.toBlob(
              (blob) => {
                if (blob && blob.size > 0 && blob.size < file.size) {
                  // If still > 260KB on first WebP pass, do one gentle pass at 0.72 for compact server storage
                  if (mime === "image/webp" && q > 0.75 && blob.size > 260 * 1024) {
                    tryEncode("image/webp", 0.72, "webp", () => {
                      resolve(new File([blob], cleanBaseName + "." + ext, { type: mime, lastModified: Date.now() }));
                    });
                    return;
                  }
                  resolve(new File([blob], cleanBaseName + "." + ext, {
                    type: mime,
                    lastModified: Date.now()
                  }));
                } else {
                  onFail();
                }
              },
              mime,
              q
            );
          };

          // Try WebP first (30-40% smaller than JPEG at identical crisp text/stamp quality), fallback to JPEG
          tryEncode("image/webp", quality, "webp", () => {
            tryEncode("image/jpeg", 0.8, "jpg", () => resolve(file));
          });
        };
        img.onerror = () => resolve(file);
        img.src = e.target.result;
      };
      reader.onerror = () => resolve(file);
      reader.readAsDataURL(file);
    });
  };
  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };
  const getPodStatus = (trip) => {
    const cl = getClientForTrip(trip);
    if (cl && !clientRequiresPod(cl)) {
      return "Not Required";
    }
    if (!isTripPodRequired(trip)) {
      return "Not Required";
    }
    const actualFile = getActualPodFile(trip);
    const hasActualFile = !!actualFile;
    const hasActualLink = !!(trip.pod_link && typeof trip.pod_link === "string" && trip.pod_link.trim() !== "");

    if (trip.pod_status === "Verified" && (hasActualFile || hasActualLink)) return "Verified";
    if (hasActualFile || hasActualLink) return "Uploaded";
    return "Pending";
  };
  const formatTripDate = (dateStr) => {
    if (!dateStr) return "Today";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const day = String(d.getDate()).padStart(2, "0");
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return day + " " + months[d.getMonth()] + " " + d.getFullYear();
    } catch (e) {
      return dateStr;
    }
  };
  const formatRoute = (trip) => {
    if (trip.route && trip.route.trim()) {
      return trip.route.replace(/->/g, " \u2794 ").replace(/➔/g, " \u2794 ");
    }
    if (trip.origin || trip.destination) {
      return (trip.origin || "Origin") + " \u2794 " + (trip.destination || "Destination");
    }
    return "Direct Highway Transit";
  };
  const getLrNumber = (trip) => {
    if (trip.lr_number && trip.lr_number.trim()) return trip.lr_number.trim();
    if (trip.client_trip_id && trip.client_trip_id.trim()) return trip.client_trip_id.trim();
    const idSuffix = (trip.trip_id || trip.id || "").replace(/[^0-9]/g, "").slice(-4) || "1001";
    return (companySettings.lr_prefix || "JBC") + "/26-27/" + idSuffix;
  };
  const loadData = async () => {
    setLoading(true);
    try {
      try {
        const compList = await pb.collection("company_settings").getList(1, 1, { $autoCancel: false }).catch(() => null);
        if (compList && compList.items && compList.items[0]) {
          const cs = compList.items[0];
          setCompanySettings((prev) => ({
            ...prev,
            company_name: cs.company_name || prev.company_name,
            company_address: cs.company_address || prev.company_address,
            company_phone: cs.company_phone || prev.company_phone,
            company_email: cs.company_email || prev.company_email,
            company_website: cs.company_website || prev.company_website,
            company_gstin: cs.company_gstin || prev.company_gstin,
            company_pan: cs.pan_number || cs.company_pan || prev.company_pan,
            pan_number: cs.pan_number || prev.pan_number,
            msme_number: cs.msme_number || cs.udyam_number || prev.msme_number,
            bank_name: cs.bank_name || prev.bank_name,
            account_name: cs.account_name || prev.account_name,
            account_number: cs.account_number ? cs.account_number.trim() : prev.account_number,
            ifsc_code: cs.ifsc_code || prev.ifsc_code,
            branch_name: cs.branch_name || prev.branch_name,
            signatory_name: cs.signatory_name || prev.signatory_name,
            signatory_title: cs.signatory_title || prev.signatory_title,
            logo_url: cs.company_logo ? pb.files.getUrl(cs, cs.company_logo) : "/logo.png"
          }));
        }
      } catch (err) {
      }
      const rawClients = await pb.collection("clients").getFullList({ $autoCancel: false }).catch(() => []);
      setClientList(rawClients);
      const cMap = {};
      rawClients.forEach((cl) => {
        cMap[cl.id] = cl;
      });
      setClientMap(cMap);
      const rawEmployees = await pb.collection("employees").getFullList({ $autoCancel: false }).catch(() => []);
      const dMap = {};
      rawEmployees.forEach((emp) => {
        if (emp.name) dMap[emp.name.toLowerCase().trim()] = emp;
        if (emp.id) dMap[emp.id] = emp;
      });
      setDriverMap(dMap);
      const rawTrucks = await pb.collection("trucks").getFullList({ $autoCancel: false }).catch(() => []);
      const tMap = {};
      rawTrucks.forEach((trk) => {
        if (trk.truck_number) {
          tMap[trk.truck_number.trim().toUpperCase()] = trk;
          tMap[trk.truck_number.replace(/s+/g, "").toUpperCase()] = trk;
        }
        if (trk.id) tMap[trk.id] = trk;
      });
      setTruckMap(tMap);
      const tripList = await pb.collection("trip_logs").getFullList({
        sort: "-date",
        expand: "client_id",
        $autoCancel: false
      }).catch(() => []);
      setTrips(tripList);
    } catch (err) {
      console.error("Error loading trips:", err);
      toast.error("Failed to load Lorry Receipts & POD data.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, []);
  const handleUploadPod = async (e, tripId, replaceAll = false) => {
    const rawFiles = Array.from(e.target.files || []);
    if (!rawFiles.length) return;
    setUploadingTripId(tripId);
    try {
      const trip = trips.find(t => t.id === tripId) || (viewingPodDoc && viewingPodDoc.trip?.id === tripId ? viewingPodDoc.trip : null);
      let origTotal = 0;
      let compTotal = 0;
      const optimizedFiles = [];
      for (const f of rawFiles) {
        origTotal += f.size;
        const comp = await compressDocumentImage(f);
        compTotal += comp.size;
        optimizedFiles.push(comp);
      }
      const formData = new FormData();
      if (!replaceAll && trip) {
        const existingFiles = getPodFiles(trip);
        existingFiles.forEach(f => formData.append("pod_file", f));
      }
      optimizedFiles.forEach(f => formData.append("pod_file", f));
      formData.append("pod_status", "Uploaded");

      const updatedTrip = await pb.collection("trip_logs").update(tripId, formData);
      const savedBytes = origTotal - compTotal;
      const savedPercent = origTotal > 0 && savedBytes > 0 ? Math.round((savedBytes / origTotal) * 100) : 0;
      if (savedPercent > 10) {
        toast.success("Attached " + optimizedFiles.length + " POD page(s)! Compressed " + savedPercent + "% (" + formatFileSize(origTotal) + " \u2192 " + formatFileSize(compTotal) + ")");
      } else {
        toast.success(optimizedFiles.length > 1 ? (optimizedFiles.length + " POD pages uploaded!") : "POD document uploaded successfully!");
      }

      const updatedFiles = getPodFiles(updatedTrip);
      if (viewingPodDoc && (viewingPodDoc.trip?.id === tripId || viewingPodDoc.tripId === (updatedTrip.trip_id || updatedTrip.id))) {
        setViewingPodDoc({
          trip: updatedTrip,
          files: updatedFiles,
          activeIndex: updatedFiles.length > 0 ? updatedFiles.length - 1 : 0,
          tripId: updatedTrip.trip_id || updatedTrip.id,
          truck: updatedTrip.truck_number,
          client: viewingPodDoc.client,
          url: updatedFiles.length > 0 ? pb.files.getUrl(updatedTrip, updatedFiles[updatedFiles.length - 1]) : null
        });
      }
      loadData();
    } catch (err) {
      console.error("POD upload failed:", err);
      toast.error("Failed to upload POD document.");
    } finally {
      setUploadingTripId(null);
      if (e.target) e.target.value = "";
    }
  };
  const handleDeletePodPage = async (trip, fileName) => {
    if (!trip || !fileName) return;
    if (!window.confirm("Are you sure you want to remove this POD page?")) return;
    setUploadingTripId(trip.id);
    try {
      const remainingFiles = getPodFiles(trip).filter(f => f !== fileName);
      const updatePayload = { "pod_file-": [fileName] };
      if (remainingFiles.length === 0 && (!trip.pod_link || trip.pod_link.trim() === "")) {
        updatePayload.pod_status = "Pending";
      }
      let updatedTrip = await pb.collection("trip_logs").update(trip.id, updatePayload);
      if (getPodFiles(updatedTrip).includes(fileName)) {
        const fallbackPayload = { pod_file: remainingFiles };
        if (remainingFiles.length === 0 && (!trip.pod_link || trip.pod_link.trim() === "")) {
          fallbackPayload.pod_status = "Pending";
        }
        updatedTrip = await pb.collection("trip_logs").update(trip.id, fallbackPayload);
      }
      toast.success("Page removed successfully.");
      const updatedFiles = getPodFiles(updatedTrip);
      if (updatedFiles.length === 0) {
        setViewingPodDoc(null);
      } else if (viewingPodDoc) {
        const nextIdx = Math.max(0, Math.min(viewingPodDoc.activeIndex || 0, updatedFiles.length - 1));
        setViewingPodDoc({
          ...viewingPodDoc,
          trip: updatedTrip,
          files: updatedFiles,
          activeIndex: nextIdx,
          url: pb.files.getUrl(updatedTrip, updatedFiles[nextIdx])
        });
      }
      loadData();
    } catch (err) {
      console.error("Failed to remove POD page:", err);
      toast.error("Failed to delete POD page.");
    } finally {
      setUploadingTripId(null);
    }
  };
  const openPodViewer = (trip) => {
    const files = getPodFiles(trip);
    const clientName = getClientName(trip);
    setViewingPodDoc({
      trip,
      files,
      activeIndex: 0,
      tripId: trip.trip_id || trip.id,
      truck: trip.truck_number,
      client: clientName,
      url: files.length > 0 ? pb.files.getUrl(trip, files[0]) : null
    });
  };
  const cleanCity = (str) => {
    if (!str) return "";
    let s = str.trim();
    const cityDict = {
      "MHYD": "Hyderabad",
      "HYD": "Hyderabad",
      "WARK": "Warangal",
      "WARG": "Warangal",
      "VJA": "Vijayawada",
      "BLR": "Bengaluru",
      "BOM": "Mumbai",
      "PNQ": "Pune",
      "MAA": "Chennai"
    };
    if (cityDict[s.toUpperCase()]) return cityDict[s.toUpperCase()];
    return s;
  };
  const parseRoute = (trip) => {
    if (!trip) return { origin: "Origin Station", destination: "Destination Station" };
    if (trip.origin && trip.destination && trip.origin !== trip.destination) {
      return { origin: cleanCity(trip.origin), destination: cleanCity(trip.destination) };
    }
    const r = (trip.route || "").trim();
    if (!r) return { origin: "Origin Hub", destination: "Destination Hub" };
    if (/s+tos+/i.test(r)) {
      const parts = r.split(/s+tos+/i);
      return { origin: cleanCity(parts[0]), destination: cleanCity(parts.slice(1).join(" to ")) };
    }
    if (r.includes("->")) {
      const parts = r.split("->");
      return { origin: cleanCity(parts[0]), destination: cleanCity(parts[parts.length - 1]) };
    }
    if (r.includes(" - ")) {
      const parts = r.split(" - ");
      return { origin: cleanCity(parts[0]), destination: cleanCity(parts.slice(1).join(" - ")) };
    }
    return { origin: cleanCity(r), destination: cleanCity(r) };
  };
  const getConsignor = (trip) => {
    if (!trip) return { name: "", address: "", gstin: "", stateCode: "", phone: "" };
    const client = trip.client_id ? clientMap[trip.client_id] : null;
    const { origin } = parseRoute(trip);
    const companyName = client?.company_name || client?.client_name || trip.client_name || "-";
    let address = "";
    if (client?.address) {
      address = client.address;
      if (client.city && !address.toLowerCase().includes(client.city.toLowerCase())) {
        address += ", " + client.city;
      }
      if (client.state && !address.toLowerCase().includes(client.state.toLowerCase())) {
        address += ", " + client.state;
      }
      if (client.pincode && !address.includes(String(client.pincode))) {
        address += " - " + client.pincode;
      }
    } else {
      address = origin || "-";
    }
    const gstin = client?.gst_number || client?.gstin || (client?.pan_number ? "PAN: " + client.pan_number : "Unregistered / As per Invoice");
    let stateCode = client?.state || "-";
    if (gstin && /^\d{2}/.test(gstin)) {
      const code = gstin.substring(0, 2);
      const stateMap = {
        "36": "36 (Telangana)",
        "37": "37 (Andhra Pradesh)",
        "29": "29 (Karnataka)",
        "27": "27 (Maharashtra)",
        "33": "33 (Tamil Nadu)",
        "07": "07 (Delhi)"
      };
      stateCode = stateMap[code] || code + (client?.state ? " (" + client.state + ")" : "");
    }
    return {
      name: companyName,
      address,
      gstin,
      stateCode,
      phone: client?.phone || "-"
    };
  };
  const getConsignee = (trip) => {
    if (!trip) return { name: "", address: "", gstin: "", phone: "" };
    const { destination } = parseRoute(trip);
    const client = trip.client_id ? clientMap[trip.client_id] : null;
    const name = trip.consignee_name || client?.company_name || client?.client_name || trip.client_name || "-";
    const address = trip.consignee_address || destination || "-";
    const gstin = trip.consignee_gstin || "As per Commercial Invoice";
    const phone = trip.consignee_phone || client?.phone || "-";
    return { name, address, gstin, phone };
  };
  const getVehicleAndCrew = (trip) => {
    if (!trip) return { truckNo: "", truckSize: "", driverName: "", driverPhone: "", licenseNo: "" };
    const truckNo = (trip.truck_number || "-").trim();
    const cleanNo = truckNo.replace(/\s+/g, "").toUpperCase();
    const truck = truckMap[truckNo.toUpperCase()] || truckMap[cleanNo];
    const truckSize = truck?.truck_size || truck?.vehicle_type || truck?.capacity || "";
    const driverName = (trip.driver_name || "-").trim();
    const driver = driverMap[driverName.toLowerCase()] || (trip.driver_employee_id ? driverMap[trip.driver_employee_id] : null);
    const driverPhone = driver?.phone || driver?.contact || trip.driver_phone || "-";
    const licenseNo = driver?.license_number ? driver.license_number : trip.driver_dl ? trip.driver_dl : "";
    return {
      truckNo,
      truckSize,
      driverName,
      driverPhone,
      licenseNo
    };
  };
  const getSealNumber = (trip) => {
    if (!trip) return "-";
    if (trip.seal_number && String(trip.seal_number).trim()) return String(trip.seal_number).trim();
    if (Array.isArray(trip.seal_numbers) && trip.seal_numbers.filter(Boolean).length > 0) {
      return trip.seal_numbers.filter(Boolean).join(", ");
    }
    if (typeof trip.seal_numbers === "string" && trip.seal_numbers.trim()) return trip.seal_numbers.trim();
    return "-";
  };
  const getGoodsManifest = (trip) => {
    if (!trip) return { packages: "", description: "", invoiceNo: "", ewayBill: "", actualWeight: "", chargedWeight: "" };
    const packages = trip.packages_count ? trip.packages_count + " " + (trip.package_type || "Packages") : "Full Truck Load (FTL)";
    const description = trip.goods_description || trip.description || "Commercial Cargo (Said to Contain)";
    const invoiceNo = trip.invoice_number || trip.dispatch_invoice_no || trip.client_trip_id || "-";
    const ewayBill = trip.eway_bill_number || trip.dispatch_eway_bill_no || "As per Tax Invoice";
    let actualWeight = "As per Weight Slip";
    if (trip.actual_weight) {
      actualWeight = Number(trip.actual_weight).toLocaleString("en-IN") + " Kg";
    } else if (trip.weight) {
      actualWeight = Number(trip.weight).toLocaleString("en-IN") + " Kg";
    }
    let chargedWeight = "FTL";
    if (trip.charged_weight) {
      chargedWeight = Number(trip.charged_weight).toLocaleString("en-IN") + " Kg";
    } else if (trip.actual_weight) {
      chargedWeight = Number(trip.actual_weight).toLocaleString("en-IN") + " Kg";
    } else if (trip.weight) {
      chargedWeight = Number(trip.weight).toLocaleString("en-IN") + " Kg";
    }
    return {
      packages,
      description,
      invoiceNo,
      ewayBill,
      actualWeight,
      chargedWeight
    };
  };
  const getFreightCharges = (trip) => {
    if (!trip) return { basic: 0, hamali: 0, total: 0, advance: 0, balance: 0, paymentTerms: "" };
    const basic = Number(trip.revenue || trip.freight || 0);
    const hamali = Number(trip.hamali_charges || trip.loading_charges || 0);
    const total = basic + hamali;
    const advance = Number(trip.advance_received_from_client || 0);
    const balance = Math.max(0, total - advance);
    let paymentTerms = "BILLED TO CLIENT ACCOUNT (TBB)";
    if (trip.client_payment_status === "Paid") {
      paymentTerms = "FREIGHT PRE-PAID (PAID IN FULL)";
    } else if (trip.client_payment_status === "To Pay") {
      paymentTerms = "TO PAY AT DESTINATION / UNLOADING";
    }
    return { basic, hamali, total, advance, balance, paymentTerms };
  };
  const handleOpenEditConsignment = (trip) => {
    if (!trip) return;
    const client = clientMap[trip.client_id];
    const { destination } = parseRoute(trip);
    const existingSeal = getSealNumber(trip);
    setEditLrModalTrip(trip);
    setLrEditForm({
      consignee_name: trip.consignee_name || client?.company_name || "",
      consignee_address: trip.consignee_address || destination || "",
      consignee_gstin: trip.consignee_gstin || "",
      consignee_phone: trip.consignee_phone || "",
      invoice_number: trip.invoice_number || trip.dispatch_invoice_no || trip.client_trip_id || "",
      eway_bill_number: trip.eway_bill_number || trip.dispatch_eway_bill_no || "",
      seal_number: existingSeal === "-" ? "" : existingSeal,
      packages_count: trip.packages_count || "",
      package_type: trip.package_type || "Boxes",
      actual_weight: trip.actual_weight || "",
      charged_weight: trip.charged_weight || "",
      goods_description: trip.goods_description || trip.description || "",
      hamali_charges: trip.hamali_charges || "",
      lr_number: getLrNumber(trip)
    });
  };
  const handleSaveConsignmentDetails = async () => {
    if (!editLrModalTrip) return;
    setSavingLrEdit(true);
    const tripId = editLrModalTrip.id;
    const sealVal = (lrEditForm.seal_number || "").trim();
    const payload = {
      consignee_name: lrEditForm.consignee_name.trim(),
      consignee_address: lrEditForm.consignee_address.trim(),
      consignee_gstin: lrEditForm.consignee_gstin.trim(),
      consignee_phone: lrEditForm.consignee_phone.trim(),
      invoice_number: lrEditForm.invoice_number.trim(),
      eway_bill_number: lrEditForm.eway_bill_number.trim(),
      seal_number: sealVal,
      seal_numbers: sealVal ? sealVal.split(",").map((s) => s.trim()).filter(Boolean) : [],
      packages_count: lrEditForm.packages_count ? Number(lrEditForm.packages_count) : null,
      package_type: lrEditForm.package_type.trim(),
      actual_weight: lrEditForm.actual_weight ? Number(lrEditForm.actual_weight) : null,
      charged_weight: lrEditForm.charged_weight ? Number(lrEditForm.charged_weight) : null,
      goods_description: lrEditForm.goods_description.trim(),
      hamali_charges: lrEditForm.hamali_charges ? Number(lrEditForm.hamali_charges) : 0,
      lr_number: lrEditForm.lr_number.trim(),
      client_trip_id: lrEditForm.lr_number.trim()
    };
    const updatedTrip = { ...editLrModalTrip, ...payload };
    setViewingLr(updatedTrip);
    setTrips((prev) => prev.map((t) => t.id === tripId ? { ...t, ...payload } : t));
    let success = false;
    try {
      await pb.collection("trip_logs").update(tripId, payload, { $autoCancel: false });
      success = true;
    } catch (pbErr) {
      console.warn("PocketBase update failed, trying direct API endpoint:", pbErr);
      try {
        const res = await fetch("/hcgi/api/trips/" + encodeURIComponent(tripId) + "/lr-details", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (res.ok) success = true;
        else {
          const res2 = await fetch("/api/trips/" + encodeURIComponent(tripId) + "/lr-details", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          if (res2.ok) success = true;
        }
      } catch (apiErr) {
        console.error("API update error:", apiErr);
      }
    }
    setSavingLrEdit(false);
    if (success) {
      toast.success("LR Consignment Details saved successfully!");
      setEditLrModalTrip(null);
    } else {
      toast.error("Failed to save LR details. Please try again.");
    }
  };
  const handleTogglePodVerify = async (trip) => {
    const nextStatus = trip.pod_status === "Verified" ? "Uploaded" : "Verified";
    setTrips((prev) => prev.map((t) => t.id === trip.id ? { ...t, pod_status: nextStatus } : t));
    let success = false;
    try {
      await pb.collection("trip_logs").update(trip.id, { pod_status: nextStatus }, { $autoCancel: false });
      success = true;
    } catch (pbErr) {
      console.warn("Direct PocketBase verify toggle failed, attempting server API fallback:", pbErr);
      try {
        const res = await fetch("/hcgi/api/trips/" + encodeURIComponent(trip.id) + "/pod-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pod_status: nextStatus })
        });
        if (res.ok) {
          success = true;
        } else {
          const res2 = await fetch("/api/trips/" + encodeURIComponent(trip.id) + "/pod-status", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pod_status: nextStatus })
          });
          if (res2.ok) success = true;
        }
      } catch (apiErr) {
        console.error("API fallback also failed:", apiErr);
      }
    }
    if (success) {
      toast.success(nextStatus === "Verified" ? "POD verified successfully!" : "POD status marked as Uploaded");
      loadData();
    } else {
      setTrips((prev) => prev.map((t) => t.id === trip.id ? { ...t, pod_status: trip.pod_status } : t));
      toast.error("Failed to update status. Please try again.");
    }
  };
  
  const handleOpenCourierModal = async (trip) => {
    setCourierModalTrip(trip);
    setShowAddCourierAddr(false);
    setSrRates([]);
    setSrSelectedCourierId(null);
    setSrBookedLabelUrl(trip.shiprocket_label_url || "");
    setSrError("");
    const cl = getClientForTrip(trip);
    const client = getClientName(trip);
    setCourierForm({
      partner: trip.pod_courier_partner || trip.hpod_courier_name || "DTDC",
      awb: trip.pod_courier_awb || trip.hpod_tracking_number || "",
      date: trip.pod_courier_date || (trip.hpod_couriered_date ? trip.hpod_couriered_date.split(" ")[0].split("T")[0] : "") || new Date().toISOString().split("T")[0],
      recipient: trip.pod_courier_recipient || (client ? client + " Billing Desk" : ""),
      notes: trip.pod_courier_notes || "",
      isDelivered: trip.pod_hardcopy_status === "Delivered to Client" || trip.hpod_status === "Delivered to Hub"
    });

    setLoadingCourierAddresses(true);
    try {
      let saved = [];
      if (cl?.id || client) {
        const parts = [];
        if (cl?.id) parts.push(`client_id = "${cl.id}"`);
        if (client && client !== "Direct Consignment") {
          const safeName = client.replace(/"/g, '\\"');
          parts.push(`company_name = "${safeName}"`);
          parts.push(`client_name = "${safeName}"`);
        }
        if (parts.length > 0) {
          saved = await pb.collection("courier_addresses").getFullList({
            filter: parts.join(" || "),
            sort: "-is_default",
            $autoCancel: false
          }).catch(() => []);
        }
      }
      const list = [...saved];
      if (cl && (cl.address || cl.city || cl.phone)) {
        list.push({
          id: "__client_profile__",
          title: "Client Profile Address (Main)",
          company_name: cl.company_name || cl.client_name || client,
          attention_to: cl.contact_person ? (cl.contact_person + " (Billing Desk)") : (client + " Billing Desk"),
          contact_person: cl.contact_person || "",
          phone: cl.phone || "",
          address_line1: cl.address || "",
          address_line2: "",
          city: cl.city || "",
          state: cl.state || "",
          pincode: cl.postal_code || cl.pincode || "",
          is_default: saved.length === 0,
          is_profile_fallback: true
        });
      }
      setCourierAddresses(list);
      const preferred = (trip.pod_courier_address_id && list.find(a => a.id === trip.pod_courier_address_id))
        || list.find(a => a.is_default)
        || list[0]
        || null;
      setSelectedCourierAddressId(preferred ? preferred.id : "");
      if (preferred && !trip.pod_courier_recipient) {
        setCourierForm(prev => ({
          ...prev,
          recipient: preferred.attention_to || preferred.contact_person || prev.recipient
        }));
      }
    } catch (err) {
      console.error("Failed to load courier addresses:", err);
      setCourierAddresses([]);
      setSelectedCourierAddressId("");
    } finally {
      setLoadingCourierAddresses(false);
    }
  };

  const handleSelectCourierAddress = (addr) => {
    setSelectedCourierAddressId(addr.id);
    setCourierForm(prev => ({
      ...prev,
      recipient: addr.attention_to || addr.contact_person || prev.recipient
    }));
  };

  const handleSaveQuickCourierAddress = async () => {
    if (!courierModalTrip) return;
    const cl = getClientForTrip(courierModalTrip);
    const cName = getClientName(courierModalTrip);
    if (!newCourierAddr.address_line1.trim() || !newCourierAddr.city.trim() || !newCourierAddr.phone.trim()) {
      toast.error("Address, City, and Mobile Number are required.");
      return;
    }
    setSavingNewCourierAddr(true);
    try {
      if (newCourierAddr.is_default) {
        const toClear = courierAddresses.filter(a => a.is_default && !a.is_profile_fallback);
        for (const item of toClear) {
          await pb.collection("courier_addresses").update(item.id, { is_default: false }, { $autoCancel: false }).catch(() => {});
        }
      }
      const created = await pb.collection("courier_addresses").create({
        title: newCourierAddr.title.trim() || ((newCourierAddr.company_name.trim() || cName) + " (" + newCourierAddr.city.trim() + ")"),
        company_name: newCourierAddr.company_name.trim() || cName,
        attention_to: newCourierAddr.attention_to.trim(),
        contact_person: newCourierAddr.contact_person.trim(),
        phone: newCourierAddr.phone.trim(),
        email: cl?.email || "",
        address_line1: newCourierAddr.address_line1.trim(),
        address_line2: newCourierAddr.address_line2.trim(),
        city: newCourierAddr.city.trim(),
        state: newCourierAddr.state.trim(),
        pincode: newCourierAddr.pincode.trim(),
        category: "Client POD Desk",
        client_id: cl?.id || "",
        client_name: cl?.client_name || cName,
        is_default: Boolean(newCourierAddr.is_default)
      }, { $autoCancel: false });
      toast.success("New POD address saved!");
      setShowAddCourierAddr(false);
      setCourierAddresses(prev => {
        const base = newCourierAddr.is_default ? prev.map(a => ({ ...a, is_default: false })) : prev;
        return [created, ...base];
      });
      setSelectedCourierAddressId(created.id);
      setCourierForm(prev => ({
        ...prev,
        recipient: created.attention_to || created.contact_person || prev.recipient
      }));
    } catch (err) {
      toast.error("Failed to save address: " + (err?.message || "Error"));
    } finally {
      setSavingNewCourierAddr(false);
    }
  };

  const handleCheckShiprocketRates = async () => {
    const selAddr = courierAddresses.find(a => a.id === selectedCourierAddressId) || courierAddresses[0] || null;
    const pincode = String(selAddr?.pincode || "").replace(/\D/g, "").slice(0, 6);
    if (pincode.length !== 6) {
      setSrError("Selected address needs a valid 6-digit pincode to check Shiprocket rates.");
      return;
    }
    setSrLoadingRates(true);
    setSrError("");
    try {
      const res = await fetch("/api/pod-courier/rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delivery_postcode: pincode, weight: 0.25 })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to fetch Shiprocket rates");
      }
      const topRates = (data.couriers || []).slice(0, 6);
      setSrRates(topRates);
      const rec = topRates.find(c => c.recommended) || topRates[0] || null;
      setSrSelectedCourierId(rec ? rec.courier_company_id : null);
      if (topRates.length === 0) {
        setSrError("No serviceable Shiprocket couriers found for pincode " + pincode);
      }
    } catch (err) {
      setSrError(err.message || "Shiprocket rate check failed");
    } finally {
      setSrLoadingRates(false);
    }
  };

  const handleBookShiprocket = async () => {
    if (!courierModalTrip) return;
    const selAddr = courierAddresses.find(a => a.id === selectedCourierAddressId) || courierAddresses[0] || {};
    const cl = getClientForTrip(courierModalTrip);
    const client = getClientName(courierModalTrip);
    const selectedRate = srRates.find(c => c.courier_company_id === srSelectedCourierId) || null;
    const recipient = {
      company_name: selAddr.company_name || client || "Client Billing Desk",
      attention_to: courierForm.recipient || selAddr.attention_to || selAddr.contact_person || "Billing Desk",
      contact_person: selAddr.contact_person || cl?.contact_person || "",
      phone: selAddr.phone || cl?.phone || "",
      email: selAddr.email || cl?.email || "",
      address_line1: selAddr.address_line1 || selAddr.address || cl?.address || "",
      address_line2: selAddr.address_line2 || "",
      city: selAddr.city || cl?.city || "Hyderabad",
      state: selAddr.state || cl?.state || "Telangana",
      pincode: selAddr.pincode || cl?.postal_code || cl?.pincode || ""
    };

    setSrBooking(true);
    setSrError("");
    try {
      const res = await fetch("/api/pod-courier/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripId: courierModalTrip.id,
          recipient,
          courierCompanyId: srSelectedCourierId,
          courierRate: selectedRate ? selectedRate.rate : 0,
          weight: 0.25,
          autoAddExpense: true,
          notes: courierForm.notes || ""
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Shiprocket booking failed");
      }
      const booked = data.booking || {};
      setCourierForm(prev => ({
        ...prev,
        partner: booked.courier_name || prev.partner,
        awb: booked.awb_code || prev.awb
      }));
      if (booked.label_url) setSrBookedLabelUrl(booked.label_url);
      if (data.tripUpdate) {
        setTrips(prev => prev.map(t => t.id === courierModalTrip.id ? { ...t, ...data.tripUpdate } : t));
        setCourierModalTrip(prev => prev ? { ...prev, ...data.tripUpdate } : prev);
      }
      fetchPodExpenseStatus();
      fetchShiprocketWallet();
      if (data.expenseError) {
        toast.warning("Shiprocket AWB " + booked.awb_code + " booked, but expense log failed: " + data.expenseError);
      } else if (data.expenseId) {
        toast.success("Shiprocket AWB " + booked.awb_code + " booked & Rs." + (data.actualCharge || (selectedRate ? selectedRate.rate : 0)) + (data.expenseAlreadyExists ? " (already in Expenses)!" : " logged to Expenses!"));
      } else {
        toast.success("Shiprocket AWB " + booked.awb_code + " booked via " + booked.courier_name + "!");
      }
    } catch (err) {
      setSrError(err.message || "Shiprocket booking failed");
      toast.error(err.message || "Shiprocket booking failed");
    } finally {
      setSrBooking(false);
    }
  };

  const fetchShiprocketWallet = async () => {
    setSrWallet(prev => ({ ...prev, loading: true, error: "" }));
    try {
      const res = await fetch("/api/pod-courier/wallet");
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to fetch wallet balance");
      setSrWallet({ loading: false, balance: Number(data.balance || 0), error: "" });
    } catch (err) {
      setSrWallet(prev => ({ ...prev, loading: false, error: err.message || "Wallet fetch failed" }));
    }
  };

  const fetchShiprocketStatement = async () => {
    setSrStatement(prev => ({ ...prev, open: true, loading: true, error: "" }));
    try {
      const res = await fetch("/api/pod-courier/wallet-statement");
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to fetch statement");
      setSrStatement(prev => ({ ...prev, open: true, loading: false, transactions: data.transactions || [], error: "" }));
    } catch (err) {
      setSrStatement(prev => ({ ...prev, open: true, loading: false, error: err.message || "Statement fetch failed" }));
    }
  };

  const fetchPodExpenseStatus = async () => {
    try {
      const res = await fetch("/api/pod-courier/expense-status");
      const data = await res.json();
      if (res.ok && data.success) {
        const map = {};
        for (const exp of (data.expenses || [])) {
          if (exp.trip_id) map["trip:" + exp.trip_id] = exp;
          if (exp.trip_code) map["code:" + String(exp.trip_code).toUpperCase()] = exp;
          if (exp.awb) map["awb:" + String(exp.awb).toLowerCase()] = exp;
        }
        setSrExpenseMap(map);
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchPodExpenseStatus();
  }, []);

  useEffect(() => {
    if (activeTab === "shiprocket") {
      fetchShiprocketWallet();
      fetchPodExpenseStatus();
    }
  }, [activeTab]);

  const extractChargeFromNotes = (notes) => {
    const m = String(notes || "").match(/(?:Charge:\s*Rs\.?|Rs\.?|₹)\s*([0-9]+(?:\.[0-9]+)?)/i);
    return m ? m[1] : "";
  };

  const getExpenseForTrip = (trip) => {
    if (!trip) return null;
    const awb = String(trip.shiprocket_awb || trip.pod_courier_awb || trip.hpod_tracking_number || "").trim().toLowerCase();
    const code = String(trip.trip_id || "").trim().toUpperCase();
    return srExpenseMap["trip:" + trip.id] || (awb ? srExpenseMap["awb:" + awb] : null) || (code ? srExpenseMap["code:" + code] : null) || null;
  };

  const classifyShiprocketStatus = (trip) => {
    const last = String(trip?.shiprocket_last_status || "").trim();
    const isDel = trip?.pod_hardcopy_status === "Delivered to Client" || trip?.hpod_status === "Delivered to Hub" || (/\bdelivered\b/i.test(last) && !/undelivered|rto|failed/i.test(last));
    if (isDel) {
      return { key: "delivered", label: last && /\bdelivered\b/i.test(last) ? last : "Delivered", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" };
    }
    if (/cancel/i.test(last)) {
      return { key: "cancelled", label: "Cancelled", cls: "bg-slate-700/40 text-slate-300 border-slate-600/40" };
    }
    if (/rto|undelivered|failed|lost|return/i.test(last)) {
      return { key: "rto", label: last || "RTO / Exception", cls: "bg-rose-500/15 text-rose-300 border-rose-500/30" };
    }
    if (/picked up|in transit|out for delivery|dispatched|shipped|reached|manifested/i.test(last)) {
      return { key: "picked_up", label: last, cls: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30" };
    }
    return { key: "pickup_pending", label: last || "Pickup Pending", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" };
  };

  const handleSyncAllShiprocket = async () => {
    setSrSyncingAll(true);
    try {
      const res = await fetch("/api/pod-courier/sync-statuses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ includeDelivered: false })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Sync failed");
      if (Array.isArray(data.updates) && data.updates.length > 0) {
        const uMap = {};
        for (const u of data.updates) uMap[u.tripId] = u;
        setTrips(prev => prev.map(t => {
          const u = uMap[t.id];
          if (!u) return t;
          return {
            ...t,
            shiprocket_last_status: u.status,
            ...(u.delivered ? { pod_hardcopy_status: "Delivered to Client", hpod_status: "Delivered to Hub" } : {})
          };
        }));
      }
      toast.success("Synced " + (data.syncedCount || 0) + " Shiprocket shipment(s)!");
    } catch (err) {
      toast.error(err.message || "Failed to sync Shiprocket statuses");
    } finally {
      setSrSyncingAll(false);
    }
  };

  const handleSyncSingleShiprocket = async (trip) => {
    if (!trip?.id) return;
    setSrSyncingTripId(trip.id);
    try {
      const res = await fetch("/api/pod-courier/sync-statuses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tripIds: [trip.id], includeDelivered: true })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Sync failed");
      const u = (data.updates || [])[0];
      if (u) {
        setTrips(prev => prev.map(t => t.id === trip.id ? {
          ...t,
          shiprocket_last_status: u.status,
          ...(u.delivered ? { pod_hardcopy_status: "Delivered to Client", hpod_status: "Delivered to Hub" } : {})
        } : t));
        toast.success("Status updated: " + u.status);
      } else {
        toast.info("No new tracking scan available yet.");
      }
    } catch (err) {
      toast.error(err.message || "Sync failed");
    } finally {
      setSrSyncingTripId(null);
    }
  };

  const handleLogCourierExpense = async (trip) => {
    if (!trip?.id) return;
    const rawAmt = srExpenseAmounts[trip.id] !== undefined ? srExpenseAmounts[trip.id] : extractChargeFromNotes(trip.pod_courier_notes);
    const amt = Number(rawAmt || 0);
    if (!amt || amt <= 0) {
      toast.error("Please enter a valid courier charge (Rs.) before logging.");
      return;
    }
    setSrLoggingTripId(trip.id);
    try {
      const res = await fetch("/api/pod-courier/log-expense", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripId: trip.id,
          amount: amt,
          courierName: trip.shiprocket_courier_name || trip.pod_courier_partner || "Shiprocket",
          awbCode: trip.shiprocket_awb || trip.pod_courier_awb || trip.hpod_tracking_number || "",
          paymentMode: trip.shiprocket_awb ? "Shiprocket Wallet" : "UPI",
          date: trip.pod_courier_date || new Date().toISOString().split("T")[0]
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to log expense");
      await fetchPodExpenseStatus();
      toast.success(data.alreadyExists ? "Expense already exists for this shipment." : "Logged Rs." + amt + " courier charge to Expenses!");
    } catch (err) {
      toast.error(err.message || "Failed to log expense");
    } finally {
      setSrLoggingTripId(null);
    }
  };

  const handlePrintShiprocketLabel = async (tripObj) => {
    if (!tripObj?.id) return;
    if (!tripObj?.shiprocket_label_url && !tripObj?.shiprocket_shipment_id) {
      toast.error("No Shiprocket shipment found for this trip.");
      return;
    }
    window.open("/api/pod-courier/label-pdf/" + encodeURIComponent(tripObj.id) + "?ts=" + Date.now(), "_blank", "noopener,noreferrer");
  };

  const handleCancelShiprocket = async () => {
    if (!courierModalTrip?.shiprocket_order_id) return;
    if (!window.confirm("Cancel this Shiprocket booking (Order #" + courierModalTrip.shiprocket_order_id + ")? Only cancel before courier pickup.")) return;
    setSrCancelling(true);
    setSrError("");
    try {
      const res = await fetch("/api/pod-courier/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tripId: courierModalTrip.id, orderId: courierModalTrip.shiprocket_order_id })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to cancel Shiprocket booking");
      }
      if (data.clearPatch) {
        setTrips(prev => prev.map(t => t.id === courierModalTrip.id ? { ...t, ...data.clearPatch } : t));
        setCourierModalTrip(prev => prev ? { ...prev, ...data.clearPatch } : prev);
      }
      setCourierForm(prev => ({ ...prev, awb: "", isDelivered: false }));
      setSrBookedLabelUrl("");
      toast.success("Shiprocket booking cancelled.");
    } catch (err) {
      setSrError(err.message || "Cancel failed");
      toast.error(err.message || "Cancel failed");
    } finally {
      setSrCancelling(false);
    }
  };

  const handleOpenLiveTrack = async (tripObj) => {
    const awb = tripObj?.shiprocket_awb || tripObj?.pod_courier_awb;
    if (!awb) return;
    setLiveTrackTrip(tripObj);
    setLiveTrackData(null);
    setLiveTrackLoading(true);
    try {
      const res = await fetch("/api/pod-courier/track/" + encodeURIComponent(awb));
      const data = await res.json();
      if (res.ok && data.success && data.tracking) {
        setLiveTrackData(data.tracking);
      } else {
        setLiveTrackData({ error: data.error || "No live scans available yet." });
      }
    } catch (err) {
      setLiveTrackData({ error: err.message || "Tracking lookup failed." });
    } finally {
      setLiveTrackLoading(false);
    }
  };

  const handleSaveCourier = async () => {
    if (!courierModalTrip) return;
    setSavingCourier(true);
    try {
      const isDel = courierForm.isDelivered;
      const awbTrimmed = courierForm.awb.trim();
      const updateData = {
        pod_courier_partner: courierForm.partner,
        pod_courier_awb: awbTrimmed,
        pod_courier_date: courierForm.date,
        pod_courier_recipient: courierForm.recipient.trim(),
        pod_courier_notes: courierForm.notes.trim(),
        pod_hardcopy_status: isDel ? "Delivered to Client" : (awbTrimmed ? "Couriered" : "Pending Courier"),
        hpod_courier_name: courierForm.partner,
        hpod_tracking_number: awbTrimmed,
        hpod_couriered_date: courierForm.date ? (courierForm.date + " 00:00:00.000Z") : "",
        hpod_status: isDel ? "Delivered to Hub" : (awbTrimmed ? "Couriered" : "Pending")
      };
      if (isDel && !courierModalTrip.pod_courier_delivered_date) {
        updateData.pod_courier_delivered_date = new Date().toISOString().split("T")[0];
      }
      
      await pb.collection("trip_logs").update(courierModalTrip.id, updateData);
      setTrips(prev => prev.map(t => t.id === courierModalTrip.id ? { ...t, ...updateData } : t));
      toast.success("Courier tracking updated for " + (courierModalTrip.trip_id || courierModalTrip.truck_number || "trip"));
      setCourierModalTrip(null);
    } catch (err) {
      toast.error("Failed to save courier info: " + err.message);
    } finally {
      setSavingCourier(false);
    }
  };

  
  const handlePrintCourierSlip = (trip, formOverride) => {
    const f = formOverride || {
      partner: trip.pod_courier_partner || trip.hpod_courier_name || "DTDC",
      awb: trip.pod_courier_awb || trip.hpod_tracking_number || "",
      date: trip.pod_courier_date || (trip.hpod_couriered_date ? trip.hpod_couriered_date.split(" ")[0].split("T")[0] : "") || new Date().toISOString().split("T")[0],
      recipient: trip.pod_courier_recipient || ""
    };
      const cl = getClientForTrip(trip);
    const selAddr = courierAddresses.find(a => a.id === selectedCourierAddressId) || null;
    const cName = selAddr?.company_name || getClientName(trip);
    const addrLine1 = selAddr?.address_line1 || selAddr?.address || cl?.address || trip.destination || "";
    const addrLine2 = selAddr?.address_line2 || "";
    const city = selAddr?.city || cl?.city || "";
    const state = selAddr?.state || cl?.state || "";
    const pincode = selAddr?.pincode || cl?.postal_code || cl?.pincode || "";
    const phone = selAddr?.phone || cl?.phone || "";
    const contactPerson = selAddr?.contact_person || cl?.contact_person || "";
    const attn = f.recipient || selAddr?.attention_to || contactPerson || (cName + " Billing Desk");
    const truck = trip.truck_number || "FLEET";
    const tripId = trip.trip_id || trip.id?.slice(0, 8);
    const tripDateRaw = trip.date ? String(trip.date).split("T")[0].split(" ")[0] : "";
    const tripDateFmt = tripDateRaw || "—";
    const routeStr = [trip.origin, trip.destination].filter(Boolean).join(" → ") || "—";
    const lrNum = getLrNumber(trip);
    const partner = f.partner || "DTDC";
    const awb = f.awb || "";
    const date = f.date || new Date().toISOString().split("T")[0];

    const printWin = window.open("", "_blank", "width=850,height=950");
    if (!printWin) {
      alert("Please allow popups to print the shipping slip.");
      return;
    }

    const qrData = encodeURIComponent("JAI BHAVANI CARGO | POD COURIER\nTO: " + cName + (city ? " (" + city + ")" : "") + "\nTRIP: #" + tripId + " (" + tripDateFmt + ")\nTRUCK: " + truck + "\nROUTE: " + routeStr + "\nLR: " + lrNum + "\nAWB: " + awb);
    const qrUrl = "https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=" + qrData;

    const fullAddrHtml = [addrLine1, addrLine2].filter(Boolean).join(", ")
      + ((city || state || pincode) ? ("<br/>" + [city, state].filter(Boolean).join(", ") + (pincode ? " - " + pincode : "")) : "");

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Courier Slip - ${cName} - ${tripId}</title>
          <style>
            @page { size: A4 portrait; margin: 6mm; }
            * { box-sizing: border-box; }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
              margin: 0; padding: 0; color: #0f172a; background: #fff;
            }
            .half-page {
              width: 100%;
              max-height: 138mm;
              overflow: hidden;
            }
            .label-card {
              border: 2px solid #000; border-radius: 6px; padding: 10px 14px; display: flex; flex-direction: column;
            }
            .header-bar {
              display: flex; align-items: center; justify-content: space-between; border-bottom: 1.5px solid #000; padding-bottom: 6px; margin-bottom: 7px;
            }
            .brand-title { font-size: 16px; font-weight: 900; letter-spacing: 0.4px; margin: 0; }
            .brand-sub { font-size: 9px; color: #475569; margin: 1px 0 0 0; font-weight: 600; }
            .courier-badge { border: 1.5px solid #000; padding: 3px 8px; border-radius: 4px; font-size: 10px; font-weight: 800; text-align: right; background: #f1f5f9; }
            .ref-grid {
              display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px 8px; background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px 8px; border-radius: 4px; margin-bottom: 7px; font-size: 10px;
            }
            .ref-item strong { display: block; color: #64748b; font-size: 8px; text-transform: uppercase; }
            .ref-item span { font-weight: 800; color: #0f172a; font-family: monospace; }
            .to-section {
              background: #fff; border: 1.5px solid #000; border-radius: 5px; padding: 10px 12px; margin-bottom: 7px;
            }
            .to-tag { display: inline-block; background: #000; color: #fff; font-size: 9.5px; font-weight: 900; padding: 2px 6px; border-radius: 3px; margin-bottom: 4px; width: fit-content; }
            .to-name { font-size: 16px; font-weight: 900; color: #000; margin: 2px 0; }
            .to-attention { font-size: 11.5px; font-weight: 700; color: #1e293b; margin-bottom: 3px; }
            .to-address { font-size: 11.5px; color: #334155; line-height: 1.35; margin: 2px 0; }
            .to-phone { font-size: 12px; font-weight: 800; color: #000; margin-top: 4px; font-family: monospace; }
            .from-section {
              border-top: 1px dashed #64748b; padding-top: 6px; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center; font-size: 9.5px;
            }
            .from-tag { font-weight: 900; color: #475569; font-size: 8px; text-transform: uppercase; }
            .from-name { font-weight: 800; color: #0f172a; font-size: 11px; }
            .from-address { color: #475569; margin-top: 1px; line-height: 1.25; }
            .urgent-banner {
              border: 1px solid #000; background: #f8fafc; text-align: center; font-weight: 900; font-size: 9px; padding: 3px 4px; border-radius: 4px; letter-spacing: 0.3px;
            }
            .qr-box { text-align: center; margin-left: 8px; shrink: 0; }
            .qr-box img { width: 58px; height: 58px; border: 1px solid #000; display: block; }
            @media print { body { margin: 0; padding: 0; } }
          </style>
        </head>
        <body>
          <div class="half-page">
            <div class="label-card">
              <div class="header-bar">
                <div>
                  <h1 class="brand-title">JAI BHAVANI CARGO</h1>
                  <p class="brand-sub">Express Logistics & Fleet Contractors</p>
                </div>
                <div class="courier-badge">
                  <div>${partner.toUpperCase()} COURIER</div>
                  ${awb ? '<div style="font-family: monospace; font-size: 10px;">AWB: ' + awb + '</div>' : ''}
                  ${trip.shiprocket_order_id ? '<div style="font-family: monospace; font-size: 8.5px; color: #334155;">SR Order: #' + trip.shiprocket_order_id + '</div>' : ''}
                </div>
              </div>

              <div class="ref-grid">
                <div class="ref-item"><strong>Truck #:</strong><span>${truck}</span></div>
                <div class="ref-item"><strong>Trip ID:</strong><span>${tripId}</span></div>
                <div class="ref-item"><strong>Trip Date:</strong><span>${tripDateFmt}</span></div>
                <div class="ref-item"><strong>LR Consignment:</strong><span>${lrNum || 'N/A'}</span></div>
                <div class="ref-item"><strong>Dispatch Date:</strong><span>${date}</span></div>
                <div class="ref-item"><strong>Route:</strong><span>${routeStr}</span></div>
              </div>

              <div class="to-section">
                <span class="to-tag">DELIVER TO:</span>
                <div class="to-name">${cName}</div>
                <div class="to-attention">Attn: ${attn}${contactPerson && !attn.includes(contactPerson) ? ' • ' + contactPerson : ''}</div>
                ${fullAddrHtml ? '<div class="to-address">' + fullAddrHtml + '</div>' : ''}
                ${phone ? '<div class="to-phone">📞 Mobile / Contact: ' + phone + '</div>' : ''}
              </div>

              <div class="from-section">
                <div>
                  <div class="from-tag">FROM (SENDER):</div>
                  <div class="from-name">${companySettings?.company_name || "JAI BHAVANI CARGO"}</div>
                  <div class="from-address">${companySettings?.company_address || ""}</div>
                  ${(companySettings?.signatory_name || companySettings?.company_phone) ? '<div class="from-address">' + [companySettings?.signatory_name ? ('Desk In-charge: ' + companySettings.signatory_name + (companySettings?.signatory_title ? ' (' + companySettings.signatory_title + ')' : '')) : '', companySettings?.company_phone ? ('Ph: ' + companySettings.company_phone) : ''].filter(Boolean).join(' • ') + '</div>' : ''}
                </div>
                <div class="qr-box">
                  <img src="${qrUrl}" alt="QR" />
                  <div style="font-size: 6.5px; color: #64748b; font-weight: 700; margin-top: 1px;">SCAN REF</div>
                </div>
              </div>

              <div class="urgent-banner">
                ⚠️ CONTENTS: ORIGINAL PROOF OF DELIVERY (POD) & BILLING INVOICE — HANDLE WITH CARE ⚠️
              </div>
            </div>
          </div>
          <script>
            window.onload = function() { window.print(); };
          </script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  const handleSendCourierWhatsApp = (trip, formOverride) => {
    const f = formOverride || {
      partner: trip.pod_courier_partner || "DTDC",
      awb: trip.pod_courier_awb || "",
      date: trip.pod_courier_date || new Date().toISOString().split("T")[0],
      recipient: trip.pod_courier_recipient || ""
    };
    const client = getClientName(trip);
    const truck = trip.truck_number || "—";
    const driver = trip.driver_name ? (" (" + trip.driver_name + ")") : "";
    const route = formatRoute(trip);
    const trackUrl = getCourierTrackingUrl(f.partner, f.awb);
    const realLr = (trip.lr_number || "").trim();
    const realClientId = (trip.client_trip_id || "").trim();
    const poRef = (trip.po_number || trip.indent_number || "").trim();
    const invNo = (trip.invoice_number || "").trim();
    const tripCode = trip.trip_id || ("TRIP-" + (trip.id ? trip.id.slice(-4) : ""));
    const rawTripDate = trip.date || trip.created;
    const tripDateStr = rawTripDate
      ? new Date(rawTripDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
      : "—";
    const dispDateStr = f.date
      ? new Date(f.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
      : "—";
    const ewayNo = trip.eway_bill_no || trip.eway_bill_number || "";
    const weightVal = Number(trip.actual_weight) || Number(trip.charged_weight) || 0;
    const weightStr = weightVal > 0 ? (weightVal + " MT") : (trip.packages_count > 0 ? (trip.packages_count + " Pkgs") : "");
    const recipientDesk = f.recipient || trip.pod_courier_recipient || (client + " Billing Desk");
    const digitalPodUrl = "https://www.jaibhavanicargo.com/tracking?trip=" + encodeURIComponent(trip.trip_id || trip.id);

    const lines = [
      "*JAI BHAVANI CARGO OPERATIONS*",
      "📦 *PHYSICAL POD COURIER DISPATCH NOTICE*",
      "",
      "*━━━ SHIPMENT & TRIP DETAILS ━━━*",
      "🔹 *Client:* " + client
    ];
    if (realLr) lines.push("🔹 *LR / Bilty No:* #" + realLr);
    if (realClientId) lines.push("🔹 *Client ID / Ref:* #" + realClientId);
    if (!realLr && !realClientId && invNo) lines.push("🔹 *Invoice / Bilty No:* #" + invNo);
    if (poRef) lines.push("🔹 *PO / Indent No:* " + poRef);
    lines.push("🔹 *Trip / Loading Date:* " + tripDateStr);
    lines.push("🔹 *Trip ID:* #" + tripCode);
    if (ewayNo) lines.push("🔹 *E-Way Bill No:* " + ewayNo);
    lines.push("🔹 *Vehicle & Pilot:* " + truck + driver);
    lines.push("🔹 *Route:* " + route);
    if (weightStr) lines.push("🔹 *Cargo / Weight:* " + weightStr);
    lines.push("");
    lines.push("*━━━ COURIER TRACKING DETAILS ━━━*");
    lines.push("📦 *Courier Partner:* " + f.partner);
    lines.push("🔖 *Docket / AWB #:* " + (f.awb || "Pending"));
    lines.push("📅 *Dispatch Date:* " + dispDateStr);
    if (recipientDesk) lines.push("🏢 *Sent To / Attention:* " + recipientDesk);
    if (trackUrl) lines.push("🔗 *Live Courier Tracking:* " + trackUrl);
    lines.push("📄 *Digital POD & Trip Info:* " + digitalPodUrl);
    lines.push("");
    lines.push("Please confirm physical acknowledgment upon delivery for billing clearance.");
    lines.push("");
    lines.push("Operations Desk: +91 7794072244");

    const text = lines.join("\n");
    window.open("https://api.whatsapp.com/send?text=" + encodeURIComponent(text), "_blank");
  };

  const handleSaveLrNumber = async () => {
    if (!editLrTrip) return;
    try {
      await pb.collection("trip_logs").update(editLrTrip.id, {
        lr_number: newLrNumber.trim(),
        client_trip_id: newLrNumber.trim()
      });
      toast.success("Lorry Receipt # updated to " + newLrNumber.trim());
      setEditLrTrip(null);
      loadData();
    } catch (err) {
      console.error("Error updating LR #:", err);
      toast.error("Failed to update LR number.");
    }
  };
  const handleOpenCreateLr = () => {
    const randomSuffix = Math.floor(1e3 + Math.random() * 9e3);
    const autoLr = (companySettings.lr_prefix || "JBC") + "/26-27/" + randomSuffix;
    setCreateForm({
      selectedTripId: "",
      lrNumber: autoLr,
      truckNumber: "",
      driverName: "",
      driverPhone: "",
      origin: "Hyderabad",
      destination: "Warangal",
      clientId: "",
      clientName: "",
      freight: "12500",
      ewayBill: "",
      consignorName: "Consignor Pvt Ltd",
      consigneeName: "Consignee Logistics",
      goodsDescription: "Industrial Materials & Machinery Spares",
      packagesCount: "10",
      weightKg: "4500"
    });
    setIsCreatingLr(true);
  };
  const handleSelectTripForLr = (tripId) => {
    const trip = trips.find((t) => t.id === tripId);
    if (!trip) return;
    const cl = getClientForTrip(trip);
    const clName = getClientName(trip);
    setCreateForm((prev) => ({
      ...prev,
      selectedTripId: trip.id,
      truckNumber: trip.truck_number || "",
      driverName: trip.driver_name || "",
      driverPhone: trip.driver_phone || "",
      origin: trip.origin || "Hyderabad",
      destination: trip.destination || "Warangal",
      clientId: trip.client_id || cl?.id || "",
      clientName: clName,
      freight: String(trip.revenue || "12000"),
      ewayBill: trip.eway_bill_number || "",
      consignorName: clName || "Consignor Partner",
      consigneeName: "Consignee Warehouse"
    }));
  };
  const handleSubmitCreateLr = async (e) => {
    e.preventDefault();
    if (!createForm.lrNumber.trim()) {
      toast.error("LR Number is required.");
      return;
    }
    try {
      if (createForm.selectedTripId) {
        await pb.collection("trip_logs").update(createForm.selectedTripId, {
          lr_number: createForm.lrNumber.trim(),
          client_trip_id: createForm.lrNumber.trim(),
          eway_bill_number: createForm.ewayBill.trim(),
          truck_number: createForm.truckNumber.trim() || void 0,
          driver_name: createForm.driverName.trim() || void 0,
          driver_phone: createForm.driverPhone.trim() || void 0,
          client_id: createForm.clientId || void 0
        });
        toast.success("LR #" + createForm.lrNumber.trim() + " generated for trip!");
      } else {
        await pb.collection("trip_logs").create({
          lr_number: createForm.lrNumber.trim(),
          client_trip_id: createForm.lrNumber.trim(),
          truck_number: createForm.truckNumber.trim() || "TG12U2637",
          driver_name: createForm.driverName.trim() || "Carrier Driver",
          driver_phone: createForm.driverPhone.trim() || "+91 98480 12345",
          origin: createForm.origin.trim() || "Hyderabad",
          destination: createForm.destination.trim() || "Warangal",
          route: (createForm.origin.trim() || "Hyderabad") + " -> " + (createForm.destination.trim() || "Warangal"),
          date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
          revenue: parseFloat(createForm.freight) || 0,
          trip_status: "In-Transit",
          status: "In-Transit",
          eway_bill_number: createForm.ewayBill.trim(),
          client_id: createForm.clientId || void 0,
          client_name: createForm.clientName.trim() || "Direct Client",
          consignor_name: createForm.consignorName.trim(),
          consignee_name: createForm.consigneeName.trim(),
          description: createForm.goodsDescription.trim()
        });
        toast.success("New Consignment & LR #" + createForm.lrNumber.trim() + " created!");
      }
      setIsCreatingLr(false);
      loadData();
    } catch (err) {
      console.error("Error creating LR:", err);
      toast.error("Failed to create LR.");
    }
  };
  const handleShareWhatsApp = (trip) => {
    const lrNum = getLrNumber(trip);
    const truck = trip.truck_number || "Assigned Vehicle";
    const driver = trip.driver_name || "Assigned Driver";
    const route = formatRoute(trip);
    const client = getClientName(trip);
    const msg = encodeURIComponent(
      "*JAI BHAVANI CARGO MOVERS*\n\u{1F4C4} *OFFICIAL LORRY RECEIPT / BILTY*\n\n\u{1F539} *LR Number:* #" + lrNum + "\n\u{1F539} *Client:* " + client + "\n\u{1F539} *Vehicle:* " + truck + "\n\u{1F539} *Driver:* " + driver + "\n\u{1F539} *Route:* " + route + "\n\u{1F539} *POD Status:* " + getPodStatus(trip) + "\n\nTrack & download verified documents at:\nhttps://www.jaibhavanicargo.com/lorry-receipts\n\nHead Office: +91 7794072244"
    );
    window.open("https://api.whatsapp.com/send?text=" + msg, "_blank");
  };
  const handlePrintLrIframe = () => {
    const content = document.getElementById("lr-printable-area");
    if (!content) return;
    let frame = document.getElementById("jbc-lr-print-frame");
    if (frame) frame.remove();
    frame = document.createElement("iframe");
    frame.id = "jbc-lr-print-frame";
    frame.style.position = "fixed";
    frame.style.right = "0";
    frame.style.bottom = "0";
    frame.style.width = "0";
    frame.style.height = "0";
    frame.style.border = "0";
    document.body.appendChild(frame);
    const doc = frame.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>LR_${viewingLr ? getLrNumber(viewingLr) : "Receipt"}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 6mm 8mm;
            }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
              color: #0f172a;
              background: #fff;
              margin: 0;
              padding: 0;
              font-size: 10px;
              line-height: 1.25;
            }
            table {
              width: 100%;
              border-collapse: collapse;
            }
            th, td {
              border: 1px solid #334155;
              padding: 4px 6px;
            }
            th {
              background: #0f172a !important;
              color: #ffffff !important;
              font-weight: 700;
              text-transform: uppercase;
              font-size: 9px;
            }
            .no-print {
              display: none !important;
            }
          </style>
        </head>
        <body>
          ${content.innerHTML}
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.focus();
                window.print();
              }, 250);
            };
          <\/script>
        </body>
      </html>
    `);
    doc.close();
  };
  const filteredTrips = useMemo(() => {
    return trips.filter((t) => {
      const cl = getClientForTrip(t);
      const clName = getClientName(t).toLowerCase();
      const isPodReq = isTripPodRequired(t);
      const lr = getLrNumber(t).toLowerCase();
      const trId = (t.trip_id || t.id || "").toLowerCase();
      const trk = (t.truck_number || "").toLowerCase();
      const rt = formatRoute(t).toLowerCase();
      const ew = (t.eway_bill_number || "").toLowerCase();
      const drv = (t.driver_name || "").toLowerCase();
      const q = search.toLowerCase();
      const matchesSearch = !q || lr.includes(q) || trId.includes(q) || trk.includes(q) || clName.includes(q) || rt.includes(q) || ew.includes(q) || drv.includes(q);
      if (!matchesSearch) return false;
      if (activeTab === "pod") {
        if (clientFilter === "pod_required") {
          if (!isPodReq) return false;
        } else if (clientFilter !== "all") {
          if (t.client_id !== clientFilter && cl?.id !== clientFilter) return false;
        } else {
          if (!isPodReq) return false;
        }
      } else {
        if (clientFilter === "pod_required") {
          if (!isPodReq) return false;
        } else if (clientFilter !== "all") {
          if (t.client_id !== clientFilter && cl?.id !== clientFilter) return false;
        }
      }
      const podSt = getPodStatus(t);
      if (activeTab === "pod") {
        if (courierFilter === "pending") { if (!isTripPodRequired(t) || t.pod_courier_awb || t.pod_hardcopy_status === "Delivered to Client") return false; }
        if (courierFilter === "couriered" && (!t.pod_courier_awb || t.pod_hardcopy_status === "Delivered to Client")) return false;
        if (courierFilter === "delivered" && t.pod_hardcopy_status !== "Delivered to Client") return false;
      }
      if (statusFilter === "pod_pending" && podSt !== "Pending") return false;
      if (statusFilter === "pod_uploaded" && podSt !== "Uploaded") return false;
      if (statusFilter === "pod_verified" && podSt !== "Verified") return false;
      if (statusFilter === "in_transit" && (t.status === "Completed" || t.trip_status === "Completed" || t.status === "Delivered" || t.trip_status === "Delivered")) return false;
      if (statusFilter === "completed" && !(t.status === "Completed" || t.trip_status === "Completed" || t.status === "Delivered" || t.trip_status === "Delivered")) return false;
      return true;
    });
  }, [trips, clientList, clientMap, search, statusFilter, clientFilter, activeTab, courierFilter]);
  const podClientsCount = useMemo(() => {
    return clientList.filter(clientRequiresPod).length;
  }, [clientList]);
  const podTripsList = useMemo(() => {
    return trips.filter(isTripPodRequired);
  }, [trips, clientList, clientMap]);
  const totalCount = activeTab === "pod" ? podTripsList.length : trips.length;
  const verifiedPodCount = podTripsList.filter((t) => getPodStatus(t) === "Verified").length;
  const uploadedPodCount = podTripsList.filter((t) => getPodStatus(t) === "Uploaded").length;
  const pendingPodCount = podTripsList.filter((t) => getPodStatus(t) === "Pending").length;
  const inTransitCount = trips.filter((t) => t.status === "In-Transit" || t.trip_status === "In-Transit" || !t.status).length;
  return /* @__PURE__ */ React.createElement("div", { className: "w-full px-3 sm:px-5 lg:px-6 py-4 space-y-5 animate-in fade-in duration-300" }, /* @__PURE__ */ React.createElement(Helmet, null, /* @__PURE__ */ React.createElement("title", null, "Lorry Receipts & POD Hub | Jai Bhavani Cargo")), /* @__PURE__ */ React.createElement("div", { className: "flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 p-4 sm:p-6 rounded-3xl border border-slate-800 shadow-xl" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-3.5" }, /* @__PURE__ */ React.createElement(
  "img",
  {
    src: companySettings.logo_url || "/logo.png",
    onError: (e) => {
      e.target.src = "/logo.png";
    },
    alt: "Jai Bhavani Cargo",
    className: "w-12 h-12 sm:w-14 sm:h-14 object-contain rounded-2xl bg-white/5 p-1.5 border border-slate-700/80 shadow-inner"
  }
), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2 mb-1.5 flex-wrap" }, /* @__PURE__ */ React.createElement("span", { className: "px-2.5 py-0.5 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider" }, "Operations & Documentation"), /* @__PURE__ */ React.createElement("span", { className: "px-2 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full text-[10px] sm:text-xs font-semibold" }, "Live & Synced")), /* @__PURE__ */ React.createElement("h1", { className: "text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-2 sm:gap-3" }, /* @__PURE__ */ React.createElement(FileTextIcon, { className: "w-6 h-6 sm:w-7 sm:h-7 text-amber-400 shrink-0" }), "Lorry Receipts & POD Hub"), /* @__PURE__ */ React.createElement("p", { className: "text-slate-400 text-xs sm:text-sm mt-0.5" }, companySettings.company_name, " \u2022 Proof of Delivery ledger & official executive Bilties"))), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2.5 w-full sm:w-auto justify-end flex-wrap" }, /* @__PURE__ */ React.createElement(
  Button,
  {
    onClick: loadData,
    variant: "outline",
    className: "rounded-xl border-slate-700 hover:bg-slate-800 text-slate-200 cursor-pointer text-xs h-10 px-3.5"
  },
  /* @__PURE__ */ React.createElement(RefreshIcon, { className: "w-3.5 h-3.5 mr-1.5" }),
  "Refresh"
), /* @__PURE__ */ React.createElement(
  Button,
  {
    onClick: handleOpenCreateLr,
    className: "rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black shadow-lg shadow-amber-500/20 cursor-pointer text-xs h-10 px-4"
  },
  /* @__PURE__ */ React.createElement(PlusIcon, { className: "w-3.5 h-3.5 mr-1.5" }),
  "Issue New LR / Bilty"
))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-3 sm:inline-flex items-stretch sm:items-center gap-1.5 sm:gap-2 bg-slate-900/90 p-1.5 rounded-2xl border border-slate-800 w-full sm:w-fit" }, /* @__PURE__ */ React.createElement(
  "button",
  {
    type: "button",
    onClick: () => {
      setActiveTab("pod");
      setClientFilter("pod_required");
    },
    className: "px-2 sm:px-5 py-2 sm:py-2.5 rounded-xl font-bold text-[11px] sm:text-sm flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all cursor-pointer text-center " + (activeTab === "pod" ? "bg-blue-600 text-white shadow-md font-extrabold" : "text-slate-400 hover:text-white hover:bg-slate-800/60")
  },
  /* @__PURE__ */ React.createElement(FileCheckIcon, { className: "w-4 h-4 shrink-0" }),
  /* @__PURE__ */ React.createElement("span", { className: "leading-tight" }, "POD Hub"),
  /* @__PURE__ */ React.createElement("span", { className: "px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-mono " + (activeTab === "pod" ? "bg-white text-blue-900 font-bold" : "bg-slate-800 text-slate-300") }, podTripsList.length, " Trips")
), /* @__PURE__ */ React.createElement(
  "button",
  {
    type: "button",
    onClick: () => {
      setActiveTab("lr");
      setClientFilter("all");
    },
    className: "px-2 sm:px-5 py-2 sm:py-2.5 rounded-xl font-bold text-[11px] sm:text-sm flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all cursor-pointer text-center " + (activeTab === "lr" ? "bg-amber-500 text-slate-950 shadow-md font-extrabold" : "text-slate-400 hover:text-white hover:bg-slate-800/60")
  },
  /* @__PURE__ */ React.createElement(FileTextIcon, { className: "w-4 h-4 shrink-0" }),
  /* @__PURE__ */ React.createElement("span", { className: "leading-tight" }, "Lorry Receipts"),
  /* @__PURE__ */ React.createElement("span", { className: "px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-mono " + (activeTab === "lr" ? "bg-slate-950 text-amber-400 font-bold" : "bg-slate-800 text-slate-300") }, trips.length)
), /* @__PURE__ */ React.createElement(
  "button",
  {
    type: "button",
    onClick: () => setActiveTab("shiprocket"),
    className: "px-2 sm:px-5 py-2 sm:py-2.5 rounded-xl font-bold text-[11px] sm:text-sm flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all cursor-pointer text-center " + (activeTab === "shiprocket" ? "bg-emerald-600 text-white shadow-md font-extrabold" : "text-slate-400 hover:text-white hover:bg-slate-800/60")
  },
  /* @__PURE__ */ React.createElement(TruckIcon, { className: "w-4 h-4 shrink-0" }),
  /* @__PURE__ */ React.createElement("span", { className: "leading-tight" }, "Shiprocket"),
  /* @__PURE__ */ React.createElement("span", { className: "px-2 py-0.5 rounded-full text-[11px] font-mono " + (activeTab === "shiprocket" ? "bg-white text-emerald-900 font-bold" : "bg-slate-800 text-slate-300") }, trips.filter(t => Boolean(t.shiprocket_awb || t.shiprocket_order_id || t.pod_courier_awb || t.hpod_tracking_number)).length)
)), activeTab === "pod" ? /* @__PURE__ */ React.createElement("div", { className: "space-y-4" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 flex-wrap bg-slate-900/90 p-2 sm:p-2.5 rounded-2xl border border-slate-800/80" }, /* @__PURE__ */ React.createElement("span", { className: "text-[11px] text-slate-400 font-bold uppercase px-2 shrink-0" }, "\u{1F4E6} Courier Status:"), (() => {
  const pCount = trips.filter((t) => isTripPodRequired(t) && !(t.pod_courier_awb || t.hpod_tracking_number) && t.pod_hardcopy_status !== "Delivered to Client" && t.hpod_status !== "Delivered to Hub").length;
  const cCount = trips.filter((t) => (t.pod_courier_awb || t.hpod_tracking_number) && t.pod_hardcopy_status !== "Delivered to Client" && t.hpod_status !== "Delivered to Hub").length;
  const dCount = trips.filter((t) => t.pod_hardcopy_status === "Delivered to Client" || t.hpod_status === "Delivered to Hub").length;
  return [
    { id: "all", label: "All Shipments (" + trips.length + ")" },
    { id: "pending", label: "\u{1F6A8} Pending Courier (" + pCount + ")", isAlert: true },
    { id: "couriered", label: "\u{1F69A} In-Transit (" + cCount + ")" },
    { id: "delivered", label: "\u2713 Delivered (" + dCount + ")" }
  ];
})().map((f) => /* @__PURE__ */ React.createElement(
  "button",
  {
    key: f.id,
    type: "button",
    onClick: () => setCourierFilter(f.id),
    className: "px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer " + (courierFilter === f.id ? f.isAlert ? "bg-rose-500 text-white shadow-md font-extrabold" : "bg-blue-600 text-white shadow-md font-extrabold" : "bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700")
  },
  f.label
))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" }, /* @__PURE__ */ React.createElement("div", { className: "bg-gradient-to-br from-blue-950/40 via-slate-900 to-slate-950 border border-blue-500/20 p-3.5 sm:p-4 rounded-2xl relative overflow-hidden" }, /* @__PURE__ */ React.createElement("p", { className: "text-blue-400 text-[11px] font-bold uppercase tracking-wider" }, "Required POD Trips"), /* @__PURE__ */ React.createElement("p", { className: "text-2xl sm:text-3xl font-black text-white mt-1 font-mono" }, podTripsList.length), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-400 mt-1 truncate" }, "Clients requiring POD (", podClientsCount, " clients)")), /* @__PURE__ */ React.createElement("div", { className: "bg-gradient-to-br from-amber-950/30 via-slate-900 to-slate-950 border border-amber-500/20 p-3.5 sm:p-4 rounded-2xl relative overflow-hidden" }, /* @__PURE__ */ React.createElement("p", { className: "text-amber-400 text-[11px] font-bold uppercase tracking-wider" }, "POD Pending Review"), /* @__PURE__ */ React.createElement("p", { className: "text-2xl sm:text-3xl font-black text-amber-400 mt-1 font-mono" }, pendingPodCount), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-400 mt-1 truncate" }, "Awaiting receiver signed paper")), /* @__PURE__ */ React.createElement("div", { className: "bg-gradient-to-br from-cyan-950/30 via-slate-900 to-slate-950 border border-cyan-500/20 p-3.5 sm:p-4 rounded-2xl relative overflow-hidden" }, /* @__PURE__ */ React.createElement("p", { className: "text-cyan-400 text-[11px] font-bold uppercase tracking-wider" }, "POD Uploaded"), /* @__PURE__ */ React.createElement("p", { className: "text-2xl sm:text-3xl font-black text-cyan-400 mt-1 font-mono" }, uploadedPodCount), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-400 mt-1 truncate" }, "Uploaded & awaiting verify")), /* @__PURE__ */ React.createElement("div", { className: "bg-gradient-to-br from-emerald-950/30 via-slate-900 to-slate-950 border border-emerald-500/20 p-3.5 sm:p-4 rounded-2xl relative overflow-hidden" }, /* @__PURE__ */ React.createElement("p", { className: "text-emerald-400 text-[11px] font-bold uppercase tracking-wider" }, "POD Verified"), /* @__PURE__ */ React.createElement("p", { className: "text-2xl sm:text-3xl font-black text-emerald-400 mt-1 font-mono" }, verifiedPodCount), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-400 mt-1 truncate" }, "Officially signed & cleared")))) : activeTab === "lr" ? /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" }, /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/80 border border-slate-800 p-3.5 sm:p-4 rounded-2xl" }, /* @__PURE__ */ React.createElement("p", { className: "text-slate-400 text-[11px] font-bold uppercase tracking-wider" }, "Total Consignments"), /* @__PURE__ */ React.createElement("p", { className: "text-2xl sm:text-3xl font-black text-white mt-1 font-mono" }, trips.length), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-500 mt-1" }, "Complete fleet dispatch register")), /* @__PURE__ */ React.createElement("div", { className: "bg-gradient-to-br from-amber-950/30 via-slate-900 to-slate-950 border border-amber-500/20 p-3.5 sm:p-4 rounded-2xl" }, /* @__PURE__ */ React.createElement("p", { className: "text-amber-400 text-[11px] font-bold uppercase tracking-wider" }, "In-Transit / Live"), /* @__PURE__ */ React.createElement("p", { className: "text-2xl sm:text-3xl font-black text-amber-400 mt-1 font-mono" }, inTransitCount), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-500 mt-1" }, "Dispatched on highway")), /* @__PURE__ */ React.createElement("div", { className: "bg-gradient-to-br from-blue-950/30 via-slate-900 to-slate-950 border border-blue-500/20 p-3.5 sm:p-4 rounded-2xl" }, /* @__PURE__ */ React.createElement("p", { className: "text-blue-400 text-[11px] font-bold uppercase tracking-wider" }, "POD Required LRs"), /* @__PURE__ */ React.createElement("p", { className: "text-2xl sm:text-3xl font-black text-blue-400 mt-1 font-mono" }, podTripsList.length), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-500 mt-1" }, "Mandated by consignor/client")), /* @__PURE__ */ React.createElement("div", { className: "bg-gradient-to-br from-emerald-950/30 via-slate-900 to-slate-950 border border-emerald-500/20 p-3.5 sm:p-4 rounded-2xl" }, /* @__PURE__ */ React.createElement("p", { className: "text-emerald-400 text-[11px] font-bold uppercase tracking-wider" }, "POD Verified"), /* @__PURE__ */ React.createElement("p", { className: "text-2xl sm:text-3xl font-black text-emerald-400 mt-1 font-mono" }, verifiedPodCount), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-500 mt-1" }, "Delivery fully acknowledged"))) : null, activeTab !== "shiprocket" && /* @__PURE__ */ React.createElement("div", { className: "flex flex-col md:flex-row items-stretch md:items-center gap-3 bg-slate-900/90 p-3 sm:p-4 rounded-2xl border border-slate-800" }, /* @__PURE__ */ React.createElement("div", { className: "relative flex-1 w-full" }, /* @__PURE__ */ React.createElement(SearchIcon, { className: "absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" }), /* @__PURE__ */ React.createElement(
  Input,
  {
    placeholder: activeTab === "lr" ? "Search by LR #, Trip ID, Truck #, Client, Route..." : "Search POD by Trip ID, Truck #, Client, Route...",
    value: search,
    onChange: (e) => setSearch(e.target.value),
    className: "pl-10 bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-500 rounded-xl h-11 text-xs"
  }
)), /* @__PURE__ */ React.createElement("div", { className: "w-full md:w-auto" }, /* @__PURE__ */ React.createElement(
  "select",
  {
    value: clientFilter,
    onChange: (e) => setClientFilter(e.target.value),
    className: "bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 font-medium cursor-pointer h-11 w-full outline-none focus:border-amber-500"
  },
  /* @__PURE__ */ React.createElement("option", { value: "pod_required" }, "\u26A1 POD-Required Clients Only (", podClientsCount, ")"),
  /* @__PURE__ */ React.createElement("option", { value: "all" }, "\u{1F3E2} All Clients (Full Ledger)"),
  /* @__PURE__ */ React.createElement("optgroup", { label: "Filter by Specific Client" }, clientList.map((c) => {
    const name = c.company_name && c.company_name.trim() !== "-" ? c.company_name : c.client_name || c.name || "Client";
    const isReq = clientRequiresPod(c);
    return /* @__PURE__ */ React.createElement("option", { key: c.id, value: c.id }, name, " ", isReq ? "\u2605 (POD Required)" : "");
  }))
)), /* @__PURE__ */ React.createElement("div", { className: "w-full md:w-auto" }, /* @__PURE__ */ React.createElement(
  "select",
  {
    value: statusFilter,
    onChange: (e) => setStatusFilter(e.target.value),
    className: "bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 font-medium cursor-pointer h-11 w-full outline-none focus:border-amber-500"
  },
  /* @__PURE__ */ React.createElement("option", { value: "all" }, "All Statuses"),
  /* @__PURE__ */ React.createElement("option", { value: "pod_pending" }, "\u26A0\uFE0F POD Pending"),
  /* @__PURE__ */ React.createElement("option", { value: "pod_uploaded" }, "\u231B POD Uploaded"),
  /* @__PURE__ */ React.createElement("option", { value: "pod_verified" }, "\u2713 POD Verified"),
  /* @__PURE__ */ React.createElement("option", { value: "in_transit" }, "In-Transit Only"),
  /* @__PURE__ */ React.createElement("option", { value: "completed" }, "Completed / Delivered")
))), /* @__PURE__ */ React.createElement(Card, { className: "border border-slate-800 bg-slate-900/60 rounded-3xl overflow-hidden shadow-2xl" }, /* @__PURE__ */ React.createElement(CardContent, { className: "p-0" }, loading ? /* @__PURE__ */ React.createElement("div", { className: "py-20 text-center text-slate-400" }, /* @__PURE__ */ React.createElement(RefreshIcon, { className: "w-8 h-8 animate-spin mx-auto text-amber-500 mb-3" }), /* @__PURE__ */ React.createElement("p", { className: "font-semibold text-sm" }, "Loading records from server...")) : activeTab === "shiprocket" ? (() => {
  const srTripsAll = trips.filter(t => Boolean(t.shiprocket_awb || t.shiprocket_order_id || t.pod_courier_awb || t.hpod_tracking_number));
  const pickupPendingCount = srTripsAll.filter(t => classifyShiprocketStatus(t).key === "pickup_pending").length;
  const pickedUpCount = srTripsAll.filter(t => classifyShiprocketStatus(t).key === "picked_up").length;
  const deliveredCount = srTripsAll.filter(t => classifyShiprocketStatus(t).key === "delivered").length;
  const missingExpenseCount = srTripsAll.filter(t => !getExpenseForTrip(t)).length;

  const q = srHubSearch.trim().toLowerCase();
  const srFiltered = srTripsAll.filter(t => {
    const st = classifyShiprocketStatus(t);
    if (srHubFilter === "pickup_pending" && st.key !== "pickup_pending") return false;
    if (srHubFilter === "picked_up" && st.key !== "picked_up") return false;
    if (srHubFilter === "delivered" && st.key !== "delivered") return false;
    if (srHubFilter === "missing_expense" && Boolean(getExpenseForTrip(t))) return false;
    if (!q) return true;
    const hay = [
      t.trip_id, getLrNumber(t), t.truck_number, getClientName(t),
      t.shiprocket_awb, t.pod_courier_awb, t.hpod_tracking_number,
      t.shiprocket_order_id, t.shiprocket_courier_name, t.pod_courier_partner,
      t.origin, t.destination
    ].filter(Boolean).join(" ").toLowerCase();
    return hay.includes(q);
  });

  const stmtQuery = srStatement.search.trim().toLowerCase();
  const filteredTx = (srStatement.transactions || []).filter(tx => {
    if (!stmtQuery) return true;
    return [tx.date, tx.type, tx.description, tx.awb, tx.order_id, tx.reference].filter(Boolean).join(" ").toLowerCase().includes(stmtQuery);
  });

  return /* @__PURE__ */ React.createElement("div", { className: "p-4 sm:p-5 space-y-5" },
    /* Wallet & Sync Header */
    /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch" },
      /* @__PURE__ */ React.createElement("div", { className: "lg:col-span-5 bg-gradient-to-br " + (srWallet.balance !== null && Number(srWallet.balance) < 200 ? "from-rose-950/60 via-slate-900 to-slate-950 border border-rose-500/50" : srWallet.balance !== null && Number(srWallet.balance) < 500 ? "from-amber-950/50 via-slate-900 to-slate-950 border border-amber-500/50" : "from-emerald-950/50 via-slate-900 to-slate-950 border border-emerald-500/30") + " rounded-2xl p-4 flex flex-col justify-between gap-3" },
        /* @__PURE__ */ React.createElement("div", { className: "flex items-start justify-between gap-3" },
          /* @__PURE__ */ React.createElement("div", null,
            /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2 flex-wrap" },
              /* @__PURE__ */ React.createElement("p", { className: "text-[11px] font-bold uppercase tracking-wider " + (srWallet.balance !== null && Number(srWallet.balance) < 200 ? "text-rose-400" : srWallet.balance !== null && Number(srWallet.balance) < 500 ? "text-amber-400" : "text-emerald-400") }, "Shiprocket Wallet Balance"),
              srWallet.balance !== null && Number(srWallet.balance) < 500 && /* @__PURE__ */ React.createElement("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border " + (Number(srWallet.balance) < 200 ? "bg-rose-500/20 text-rose-300 border-rose-500/40" : "bg-amber-500/20 text-amber-300 border-amber-500/40") }, Number(srWallet.balance) < 200 ? "Critical Low" : "Low Balance (< \u20B9500)")
            ),
            /* @__PURE__ */ React.createElement("p", { className: "text-2xl sm:text-3xl font-black font-mono mt-1 " + (srWallet.balance !== null && Number(srWallet.balance) < 200 ? "text-rose-200" : srWallet.balance !== null && Number(srWallet.balance) < 500 ? "text-amber-200" : "text-white") }, srWallet.loading ? "..." : srWallet.balance !== null ? "\u20B9" + Number(srWallet.balance).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "\u2014"),
            srWallet.error && /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-rose-400 mt-1" }, srWallet.error)
          ),
          /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" },
            /* @__PURE__ */ React.createElement("button", {
              type: "button",
              onClick: fetchShiprocketWallet,
              disabled: srWallet.loading,
              className: "px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            }, /* @__PURE__ */ React.createElement(RefreshIcon, { className: "w-3.5 h-3.5 " + (srWallet.loading ? "animate-spin" : "") }), "Refresh"),
            /* @__PURE__ */ React.createElement("button", {
              type: "button",
              onClick: () => __jbcOpenWalletPassbook(),
              className: "px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            }, srStatement.open ? "Hide Statement" : "Statement")
          )
        )
      ),
      /* @__PURE__ */ React.createElement("div", { className: "lg:col-span-7 grid grid-cols-2 sm:grid-cols-5 gap-2.5" },
        /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900/90 border border-slate-800 rounded-2xl p-3" },
          /* @__PURE__ */ React.createElement("p", { className: "text-[10px] font-bold uppercase text-slate-400" }, "Total Couriered"),
          /* @__PURE__ */ React.createElement("p", { className: "text-xl font-black text-white font-mono mt-1" }, srTripsAll.length)
        ),
        /* @__PURE__ */ React.createElement("div", { className: "bg-amber-950/25 border border-amber-500/25 rounded-2xl p-3" },
          /* @__PURE__ */ React.createElement("p", { className: "text-[10px] font-bold uppercase text-amber-400" }, "Pickup Pending"),
          /* @__PURE__ */ React.createElement("p", { className: "text-xl font-black text-amber-300 font-mono mt-1" }, pickupPendingCount)
        ),
        /* @__PURE__ */ React.createElement("div", { className: "bg-cyan-950/25 border border-cyan-500/25 rounded-2xl p-3" },
          /* @__PURE__ */ React.createElement("p", { className: "text-[10px] font-bold uppercase text-cyan-400" }, "Picked Up / Transit"),
          /* @__PURE__ */ React.createElement("p", { className: "text-xl font-black text-cyan-300 font-mono mt-1" }, pickedUpCount)
        ),
        /* @__PURE__ */ React.createElement("div", { className: "bg-emerald-950/25 border border-emerald-500/25 rounded-2xl p-3" },
          /* @__PURE__ */ React.createElement("p", { className: "text-[10px] font-bold uppercase text-emerald-400" }, "Delivered"),
          /* @__PURE__ */ React.createElement("p", { className: "text-xl font-black text-emerald-300 font-mono mt-1" }, deliveredCount)
        ),
        /* @__PURE__ */ React.createElement("div", { className: "col-span-2 sm:col-span-1 bg-rose-950/25 border border-rose-500/25 rounded-2xl p-3 flex sm:block items-center justify-between" },
          /* @__PURE__ */ React.createElement("p", { className: "text-[10px] font-bold uppercase text-rose-400" }, "No Expense Log"),
          /* @__PURE__ */ React.createElement("p", { className: "text-xl font-black text-rose-300 font-mono sm:mt-1" }, missingExpenseCount)
        )
      )
    ),

    /* Collapsible Wallet Statement */
    srStatement.open && /* @__PURE__ */ React.createElement("div", { className: "bg-slate-950/90 border border-emerald-500/30 rounded-2xl p-4 space-y-3" },
      /* @__PURE__ */ React.createElement("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2" },
        /* @__PURE__ */ React.createElement("div", null,
          /* @__PURE__ */ React.createElement("h3", { className: "text-sm font-extrabold text-white" }, "Shiprocket Wallet Statement"),
          /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-400" }, "Recent wallet recharges, courier debits, and refunds")
        ),
        /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" },
          /* @__PURE__ */ React.createElement(Input, {
            placeholder: "Search statement (AWB, desc, type)...",
            value: srStatement.search,
            onChange: (e) => setSrStatement(prev => ({ ...prev, search: e.target.value })),
            className: "bg-slate-900 border-slate-800 text-xs h-9 w-56"
          }),
          /* @__PURE__ */ React.createElement("button", {
            type: "button",
            onClick: fetchShiprocketStatement,
            disabled: srStatement.loading,
            className: "px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
          }, srStatement.loading ? "Loading..." : "Reload"),
          /* @__PURE__ */ React.createElement("button", {
            type: "button",
            onClick: () => setSrStatement(prev => ({ ...prev, open: false })),
            className: "p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          }, /* @__PURE__ */ React.createElement(CloseIcon, { className: "w-4 h-4" }))
        )
      ),
      srStatement.error ? /* @__PURE__ */ React.createElement("p", { className: "text-xs text-rose-400 py-3" }, srStatement.error) :
      srStatement.loading ? /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-400 py-4 text-center" }, "Loading Shiprocket statement...") :
      filteredTx.length === 0 ? /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-400 py-4 text-center" }, "No wallet transactions returned.") :
      /* @__PURE__ */ React.createElement("div", { className: "overflow-x-auto max-h-72 overflow-y-auto border border-slate-800 rounded-xl" },
        /* @__PURE__ */ React.createElement("table", { className: "w-full text-left text-xs border-collapse" },
          /* @__PURE__ */ React.createElement("thead", { className: "sticky top-0 bg-slate-900 text-slate-400 text-[10px] uppercase font-bold border-b border-slate-800" },
            /* @__PURE__ */ React.createElement("tr", null,
              /* @__PURE__ */ React.createElement("th", { className: "p-2.5" }, "Date"),
              /* @__PURE__ */ React.createElement("th", { className: "p-2.5" }, "Type"),
              /* @__PURE__ */ React.createElement("th", { className: "p-2.5" }, "Description / AWB"),
              /* @__PURE__ */ React.createElement("th", { className: "p-2.5 text-right" }, "Amount"),
              /* @__PURE__ */ React.createElement("th", { className: "p-2.5 text-right" }, "Balance")
            )
          ),
          /* @__PURE__ */ React.createElement("tbody", { className: "divide-y divide-slate-800/60" }, filteredTx.slice(0, 100).map(tx =>
            /* @__PURE__ */ React.createElement("tr", { key: tx.id, className: "hover:bg-slate-900/50" },
              /* @__PURE__ */ React.createElement("td", { className: "p-2.5 font-mono text-slate-300 whitespace-nowrap" }, tx.date || "\u2014"),
              /* @__PURE__ */ React.createElement("td", { className: "p-2.5" }, /* @__PURE__ */ React.createElement("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-bold " + (tx.type === "Credit" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300") }, tx.type)),
              /* @__PURE__ */ React.createElement("td", { className: "p-2.5 text-slate-200" }, tx.description, tx.awb ? /* @__PURE__ */ React.createElement("span", { className: "ml-2 font-mono text-[10px] text-cyan-300" }, "AWB: ", tx.awb) : null),
              /* @__PURE__ */ React.createElement("td", { className: "p-2.5 text-right font-mono font-bold " + (tx.type === "Credit" ? "text-emerald-400" : "text-rose-400") }, (tx.type === "Credit" ? "+" : "-") + "\u20B9" + Number(tx.amount || 0).toLocaleString("en-IN")),
              /* @__PURE__ */ React.createElement("td", { className: "p-2.5 text-right font-mono text-slate-300" }, tx.closing_balance !== null ? "\u20B9" + Number(tx.closing_balance).toLocaleString("en-IN") : "\u2014")
            )
          ))
        )
      )
    ),

    /* Filter Pills, Search & Sync All */
    /* @__PURE__ */ React.createElement("div", { className: "flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-950/70 p-3 rounded-2xl border border-slate-800" },
      /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 flex-wrap" },
        [
          { id: "all", label: "All (" + srTripsAll.length + ")" },
          { id: "pickup_pending", label: "Pickup Pending (" + pickupPendingCount + ")" },
          { id: "picked_up", label: "Picked Up / Transit (" + pickedUpCount + ")" },
          { id: "delivered", label: "Delivered (" + deliveredCount + ")" },
          { id: "missing_expense", label: "Missing Expense (" + missingExpenseCount + ")" }
        ].map(f => /* @__PURE__ */ React.createElement("button", {
          key: f.id,
          type: "button",
          onClick: () => setSrHubFilter(f.id),
          className: "px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer " + (srHubFilter === f.id ? "bg-emerald-600 text-white shadow" : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white")
        }, f.label)), (srHubFilter === "missing_expense" && missingExpenseCount > 0 && /* @__PURE__ */ React.createElement("button", {
        type: "button",
        onClick: async () => {
          const candidates = srTripsAll.filter(t => !getExpenseForTrip(t) && Number(srExpenseAmounts[t.id] !== undefined ? srExpenseAmounts[t.id] : extractChargeFromNotes(t.pod_courier_notes)) > 0);
          if (candidates.length === 0) { toast.info("No missing shipments have a saved Charge in notes yet — enter Rs. Amt on rows to log."); return; }
          let ok = 0, fail = 0;
          for (const t of candidates) {
            const amt = Number(srExpenseAmounts[t.id] !== undefined ? srExpenseAmounts[t.id] : extractChargeFromNotes(t.pod_courier_notes));
            try {
              const r = await fetch("/api/pod-courier/log-expense", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tripId: t.id, amount: amt, courierName: t.shiprocket_courier_name || t.pod_courier_partner || "Shiprocket", awbCode: t.shiprocket_awb || t.pod_courier_awb || "", paymentMode: t.shiprocket_awb ? "Shiprocket Wallet" : "UPI", date: t.pod_courier_date || new Date().toISOString().split("T")[0] }) });
              const d = await r.json();
              if (r.ok && d.success) ok++; else fail++;
            } catch (_) { fail++; }
          }
          await fetchPodExpenseStatus();
          toast.success("Auto-logged " + ok + " missing POD courier expense(s)" + (fail ? " (" + fail + " failed)" : "") + "!");
        },
        className: "px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/20 border border-amber-500/40 text-amber-200 hover:bg-amber-500/30 cursor-pointer"
      }, "⚡ Auto-Log Missing"))
      ),
      /* @__PURE__ */ React.createElement("div", { className: "flex flex-col sm:flex-row items-stretch sm:items-center gap-2" },
        /* @__PURE__ */ React.createElement("div", { className: "relative flex-1 sm:w-64" },
          /* @__PURE__ */ React.createElement(SearchIcon, { className: "absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" }),
          /* @__PURE__ */ React.createElement(Input, {
            placeholder: "Search Trip, LR, AWB, Truck, Client...",
            value: srHubSearch,
            onChange: (e) => setSrHubSearch(e.target.value),
            className: "pl-9 bg-slate-900 border-slate-800 text-xs h-9"
          })
        ),
        /* @__PURE__ */ React.createElement("button", {
          type: "button",
          onClick: handleSyncAllShiprocket,
          disabled: srSyncingAll,
          className: "px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        }, /* @__PURE__ */ React.createElement(RefreshIcon, { className: "w-3.5 h-3.5 " + (srSyncingAll ? "animate-spin" : "") }), srSyncingAll ? "Syncing..." : "Sync Live Statuses")
      )
    ),

    /* Shiprocket Shipments Table (Desktop) + Cards (Mobile) */
    (srSelectedIds.length > 0 ? /* @__PURE__ */ React.createElement("div", { className: "mb-3 p-2.5 px-4 rounded-xl bg-sky-950/60 border border-sky-500/40 flex flex-wrap items-center justify-between gap-2" }, /* @__PURE__ */ React.createElement("span", { className: "text-xs font-bold text-sky-300" }, srSelectedIds.length, " order(s) selected"), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: (ev) => __jbcPrintBulkLabels(srSelectedIds, ev.currentTarget), className: "px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer" }, "🖨️ Print Selected Labels (", srSelectedIds.length, ")"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setSrSelectedIds([]), className: "px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer" }, "Clear"))) : null),
    srFiltered.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "py-14 text-center text-slate-400 border border-slate-800/60 rounded-2xl" }, "No couriered POD shipments match your current filter.") :
    /* @__PURE__ */ React.createElement(React.Fragment, null,
      /* @__PURE__ */ React.createElement("div", { className: "block md:hidden space-y-3" }, srFiltered.map(trip => {
        const lrNum = getLrNumber(trip);
        const podSt = getPodStatus(trip);
        const st = classifyShiprocketStatus(trip);
        const awb = String(trip.shiprocket_awb || trip.pod_courier_awb || trip.hpod_tracking_number || "").trim();
        const partner = trip.shiprocket_courier_name || trip.pod_courier_partner || "Shiprocket";
        const exp = getExpenseForTrip(trip);
        const defaultAmt = srExpenseAmounts[trip.id] !== undefined ? srExpenseAmounts[trip.id] : extractChargeFromNotes(trip.pod_courier_notes);
        const trackUrl = getCourierTrackingUrl(partner, awb);
        const pendingBal = getFreightCharges(trip).balance;

        return /* @__PURE__ */ React.createElement("div", { key: "m-" + trip.id, className: "p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-3 shadow-md" },
          /* Header */
          /* @__PURE__ */ React.createElement("div", { className: "flex items-start justify-between gap-2 pb-2 border-b border-slate-800/70" },
            /* @__PURE__ */ React.createElement("div", { className: "min-w-0" },
              /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap items-center gap-1.5" },
                /* @__PURE__ */ React.createElement("span", { className: "font-bold text-amber-400 font-mono text-sm" }, lrNum),
                /* @__PURE__ */ React.createElement("span", { className: "text-[11px] text-slate-300 font-semibold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800" }, trip.trip_id || trip.id.slice(0, 8))
              ),
              trip.client_trip_id && /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-cyan-300 font-mono mt-0.5" }, "Ref: ", trip.client_trip_id),
              /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-slate-500 mt-0.5" }, trip.truck_number || "\u2014", " \u2022 ", formatTripDate(trip.date))
            ),
            /* @__PURE__ */ React.createElement("div", { className: "text-right shrink-0 space-y-1" },
              pendingBal > 0 ? /* @__PURE__ */ React.createElement("div", { className: "px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono font-bold text-xs inline-block" }, "Due: \u20B9", Number(pendingBal).toLocaleString("en-IN")) : /* @__PURE__ */ React.createElement("div", { className: "px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold text-[10px] inline-block" }, "Settled (\u20B90)"),
              /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-end gap-1" },
                /* @__PURE__ */ React.createElement("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-bold border " + st.cls }, st.label),
                awb && /* @__PURE__ */ React.createElement("button", {
                  type: "button",
                  title: "Sync live status",
                  onClick: () => handleSyncSingleShiprocket(trip),
                  disabled: srSyncingTripId === trip.id,
                  className: "p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                }, /* @__PURE__ */ React.createElement(RefreshIcon, { className: "w-3 h-3 " + (srSyncingTripId === trip.id ? "animate-spin" : "") }))
              )
            )
          ),
          /* Client & Route */
          /* @__PURE__ */ React.createElement("div", null,
            /* @__PURE__ */ React.createElement("div", { className: "font-bold text-white text-xs" }, getClientName(trip)),
            /* @__PURE__ */ React.createElement("div", { className: "text-[11px] text-slate-400 mt-0.5" }, formatRoute(trip))
          ),
          /* Courier & POD Box */
          /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 text-xs" },
            /* @__PURE__ */ React.createElement("div", { className: "min-w-0" },
              /* @__PURE__ */ React.createElement("div", { className: "text-[9px] uppercase font-bold text-slate-500" }, "Courier & AWB"),
              /* @__PURE__ */ React.createElement("div", { className: "font-semibold text-cyan-300 text-xs truncate mt-0.5" }, partner),
              /* @__PURE__ */ React.createElement("div", { className: "font-mono text-[11px] text-slate-200 truncate" }, awb || "\u2014"),
              trip.shiprocket_order_id && /* @__PURE__ */ React.createElement("div", { className: "text-[9px] text-slate-500 font-mono truncate" }, "Order #", trip.shiprocket_order_id),
              trip.pod_courier_date && /* @__PURE__ */ React.createElement("div", { className: "text-[9px] text-slate-500" }, "Booked: ", formatTripDate(trip.pod_courier_date))
            ),
            /* @__PURE__ */ React.createElement("div", { className: "text-right" },
              /* @__PURE__ */ React.createElement("div", { className: "text-[9px] uppercase font-bold text-slate-500 mb-1" }, "POD Soft Copy"),
              /* @__PURE__ */ React.createElement("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-bold inline-block " + (podSt.key === "verified" ? "bg-emerald-500/15 text-emerald-300" : podSt.key === "uploaded" ? "bg-cyan-500/15 text-cyan-300" : "bg-amber-500/15 text-amber-300") }, podSt.label),
              trip.pod_courier_delivered_date && /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-emerald-400 mt-1" }, "Deliv: ", formatTripDate(trip.pod_courier_delivered_date))
            )
          ),
          /* Expense Log */
          /* @__PURE__ */ React.createElement("div", { className: "pt-1" },
            exp ? /* @__PURE__ */ React.createElement("div", { className: "w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold" },
              /* @__PURE__ */ React.createElement(CheckCircleIcon, { className: "w-3.5 h-3.5" }),
              "Expense Logged: \u20B9", Number(exp.amount || 0).toLocaleString("en-IN")
            ) : /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" },
              /* @__PURE__ */ React.createElement("input", {
                type: "number",
                min: "1",
                placeholder: "\u20B9 Courier Amt",
                value: defaultAmt,
                onChange: (e) => setSrExpenseAmounts(prev => ({ ...prev, [trip.id]: e.target.value })),
                className: "flex-1 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
              }),
              /* @__PURE__ */ React.createElement("button", {
                type: "button",
                onClick: () => handleLogCourierExpense(trip),
                disabled: srLoggingTripId === trip.id,
                className: "px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold whitespace-nowrap cursor-pointer"
              }, srLoggingTripId === trip.id ? "Saving..." : "+ Log Expense")
            )
          ),
          /* Actions */
          (trackUrl || trip.shiprocket_label_url || trip.shiprocket_shipment_id) && /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2 pt-1.5 border-t border-slate-800/70" },
            trackUrl && /* @__PURE__ */ React.createElement("a", {
              href: trackUrl,
              target: "_blank",
              rel: "noopener noreferrer",
              className: "flex-1 text-center px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold"
            }, "📍 Track Live"),
            (trip.shiprocket_label_url || trip.shiprocket_shipment_id) && /* @__PURE__ */ React.createElement("button", {
              type: "button",
              onClick: () => handlePrintShiprocketLabel(trip),
              className: "flex-1 px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold cursor-pointer"
            }, "🏷️ Print Label")
          )
        );
      })),
      /* @__PURE__ */ React.createElement("div", { className: "hidden md:block overflow-x-auto border border-slate-800 rounded-2xl" },
      /* @__PURE__ */ React.createElement("table", { className: "w-full text-left text-xs border-collapse" },
        /* @__PURE__ */ React.createElement("thead", null,
          /* @__PURE__ */ React.createElement("tr", { className: "bg-slate-950/90 text-slate-400 uppercase font-bold text-[10px] border-b border-slate-800" },
            /* @__PURE__ */ React.createElement("th", { className: "p-3 pl-3 w-8" }, /* @__PURE__ */ React.createElement("input", { id: "jbc-sr-sel-all", type: "checkbox", className: "w-4 h-4 accent-sky-500 cursor-pointer", checked: srFiltered.length > 0 && srSelectedIds.length === srFiltered.length, onChange: (ev) => setSrSelectedIds(ev.target.checked ? srFiltered.map(x => x.id) : []) })), React.createElement("th", { className: "p-3 pl-4" }, "Trip & LR / Bilty"),
            /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Client & Route"),
            /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "POD Pending Bal"),
            /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Courier & AWB"),
            /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Pickup / Delivery Status"),
            /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "POD Soft Copy"),
            /* @__PURE__ */ React.createElement("th", { className: "p-3" }, "Courier Expense Log"),
            /* @__PURE__ */ React.createElement("th", { className: "p-3 pr-4 text-right" }, "Actions")
          )
        ),
        /* @__PURE__ */ React.createElement("tbody", { className: "divide-y divide-slate-800/60 text-slate-200" }, srFiltered.map(trip => {
          const lrNum = getLrNumber(trip);
          const podSt = getPodStatus(trip);
          const st = classifyShiprocketStatus(trip);
          const awb = String(trip.shiprocket_awb || trip.pod_courier_awb || trip.hpod_tracking_number || "").trim();
          const partner = trip.shiprocket_courier_name || trip.pod_courier_partner || "Shiprocket";
          const exp = getExpenseForTrip(trip);
          const defaultAmt = srExpenseAmounts[trip.id] !== undefined ? srExpenseAmounts[trip.id] : extractChargeFromNotes(trip.pod_courier_notes);
          const trackUrl = getCourierTrackingUrl(partner, awb);
          const pendingBal = getFreightCharges(trip).balance;

          return /* @__PURE__ */ React.createElement("tr", { key: trip.id, className: "hover:bg-slate-900/50" },
            /* @__PURE__ */ React.createElement("td", { className: "p-3 pl-3 align-top w-8" }, /* @__PURE__ */ React.createElement("input", { className: "jbc-sr-row-chk w-4 h-4 accent-sky-500 cursor-pointer", type: "checkbox", checked: srSelectedIds.includes(trip.id), onChange: (ev) => setSrSelectedIds(prev => ev.target.checked ? Array.from(new Set([...prev, trip.id])) : prev.filter(x => x !== trip.id)) })), React.createElement("td", { className: "p-3 pl-4 align-top" },
              /* @__PURE__ */ React.createElement("div", { className: "font-bold text-amber-400 font-mono" }, lrNum),
              /* @__PURE__ */ React.createElement("div", { className: "text-[11px] text-slate-300 font-semibold" }, trip.trip_id || trip.id.slice(0, 8)),
              trip.client_trip_id && /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-cyan-300 font-mono" }, "Ref: ", trip.client_trip_id),
              /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-slate-500" }, trip.truck_number || "\u2014", " \u2022 ", formatTripDate(trip.date))
            ),
            /* @__PURE__ */ React.createElement("td", { className: "p-3 align-top" },
              /* @__PURE__ */ React.createElement("div", { className: "font-bold text-white" }, getClientName(trip)),
              /* @__PURE__ */ React.createElement("div", { className: "text-[11px] text-slate-400" }, formatRoute(trip))
            ),
            /* @__PURE__ */ React.createElement("td", { className: "p-3 align-top" },
              pendingBal > 0 ? /* @__PURE__ */ React.createElement("span", { className: "px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono font-bold text-[11px]" }, "\u20B9", Number(pendingBal).toLocaleString("en-IN")) : /* @__PURE__ */ React.createElement("span", { className: "px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold text-[10px]" }, "Settled (\u20B90)")
            ),
            /* @__PURE__ */ React.createElement("td", { className: "p-3 align-top" },
              /* @__PURE__ */ React.createElement("div", { className: "font-semibold text-cyan-300" }, partner),
              /* @__PURE__ */ React.createElement("div", { className: "font-mono text-[11px] text-slate-200" }, awb || "\u2014"),
              trip.shiprocket_order_id && /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-slate-500 font-mono" }, "Order #", trip.shiprocket_order_id),
              trip.pod_courier_date && /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-slate-500" }, "Booked: ", formatTripDate(trip.pod_courier_date))
            ),
            /* @__PURE__ */ React.createElement("td", { className: "p-3 align-top" },
              /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5" },
                /* @__PURE__ */ React.createElement("span", { className: "px-2.5 py-1 rounded-full text-[11px] font-bold border " + st.cls }, st.label),
                awb && /* @__PURE__ */ React.createElement("button", {
                  type: "button",
                  title: "Sync live status",
                  onClick: () => handleSyncSingleShiprocket(trip),
                  disabled: srSyncingTripId === trip.id,
                  className: "p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                }, /* @__PURE__ */ React.createElement(RefreshIcon, { className: "w-3 h-3 " + (srSyncingTripId === trip.id ? "animate-spin" : "") }))
              ),
              trip.pod_courier_delivered_date && /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-emerald-400 mt-1" }, "Delivered: ", formatTripDate(trip.pod_courier_delivered_date))
            ),
            /* @__PURE__ */ React.createElement("td", { className: "p-3 align-top" },
              /* @__PURE__ */ React.createElement("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-bold " + (podSt.key === "verified" ? "bg-emerald-500/15 text-emerald-300" : podSt.key === "uploaded" ? "bg-cyan-500/15 text-cyan-300" : "bg-amber-500/15 text-amber-300") }, podSt.label)
            ),
            /* @__PURE__ */ React.createElement("td", { className: "p-3 align-top" },
              exp ? /* @__PURE__ */ React.createElement("div", { className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold" },
                /* @__PURE__ */ React.createElement(CheckCircleIcon, { className: "w-3.5 h-3.5" }),
                "\u20B9", Number(exp.amount || 0).toLocaleString("en-IN"), " Logged"
              ) : /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5" },
                /* @__PURE__ */ React.createElement("input", {
                  type: "number",
                  min: "1",
                  placeholder: "\u20B9 Amt",
                  value: defaultAmt,
                  onChange: (e) => setSrExpenseAmounts(prev => ({ ...prev, [trip.id]: e.target.value })),
                  className: "w-20 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white font-mono"
                }),
                /* @__PURE__ */ React.createElement("button", {
                  type: "button",
                  onClick: () => handleLogCourierExpense(trip),
                  disabled: srLoggingTripId === trip.id,
                  className: "px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold whitespace-nowrap cursor-pointer"
                }, srLoggingTripId === trip.id ? "Saving..." : "+ Log Expense")
              )
            ),
            /* @__PURE__ */ React.createElement("td", { className: "p-3 pr-4 align-top text-right" },
              /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-end gap-1.5" },
                trackUrl && /* @__PURE__ */ React.createElement("a", {
                  href: trackUrl,
                  target: "_blank",
                  rel: "noopener noreferrer",
                  className: "px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-semibold"
                }, "Track"),
                (trip.shiprocket_label_url || trip.shiprocket_shipment_id) && /* @__PURE__ */ React.createElement("button", {
                  type: "button",
                  onClick: () => handlePrintShiprocketLabel(trip),
                  className: "px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-semibold cursor-pointer"
                }, "Label")
              )
            )
          );
        }))
      )
    )
    )
  );
})() : filteredTrips.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "py-16 text-center text-slate-400 p-4" }, /* @__PURE__ */ React.createElement(FileCheckIcon, { className: "w-12 h-12 mx-auto text-slate-600 mb-2 opacity-50" }), /* @__PURE__ */ React.createElement("p", { className: "text-base font-bold text-slate-300" }, "No matching consignments found"), /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 mt-1 max-w-md mx-auto" }, activeTab === "pod" ? "Showing trips for clients who require POD. Try changing the client or status filter above." : "Try adjusting your search query or client filter."), activeTab === "pod" && clientFilter === "pod_required" && /* @__PURE__ */ React.createElement(
  "button",
  {
    type: "button",
    onClick: () => setClientFilter("all"),
    className: "mt-3 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer transition"
  },
  "View All Clients (Including Non-POD)"
)) : activeTab === "lr" ? (
  /* =========================================================================
     TAB 1: LORRY RECEIPTS (LR / BILTY)
     ========================================================================= */
  /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "hidden md:block overflow-x-auto" }, /* @__PURE__ */ React.createElement("table", { className: "w-full text-left text-xs border-collapse" }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", { className: "bg-slate-950/80 text-slate-400 uppercase font-bold text-[11px] border-b border-slate-800" }, /* @__PURE__ */ React.createElement("th", { className: "p-3.5 pl-5" }, "LR / Bilty #"), /* @__PURE__ */ React.createElement("th", { className: "p-3.5" }, "Trip & Truck"), /* @__PURE__ */ React.createElement("th", { className: "p-3.5" }, "Client & Route"), /* @__PURE__ */ React.createElement("th", { className: "p-3.5" }, "Booking Date"), /* @__PURE__ */ React.createElement("th", { className: "p-3.5" }, "Freight"), /* @__PURE__ */ React.createElement("th", { className: "p-3.5" }, "POD & Courier Status"), /* @__PURE__ */ React.createElement("th", { className: "p-3.5 pr-5 text-right" }, "Actions"))), /* @__PURE__ */ React.createElement("tbody", { className: "divide-y divide-slate-800/60 text-slate-200" }, filteredTrips.map((trip) => {
    const lrNum = getLrNumber(trip);
    const podSt = getPodStatus(trip);
    const clObj = getClientForTrip(trip);
    const clientName = getClientName(trip);
    const isReq = clientRequiresPod(clObj) || isTripPodRequired(trip);
    const route = formatRoute(trip);
    const cInfo = getPodCourierInfo(trip, isReq);
    return /* @__PURE__ */ React.createElement("tr", { key: trip.id, className: "hover:bg-slate-800/40 transition" }, /* @__PURE__ */ React.createElement("td", { className: "p-3.5 pl-5" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("span", { className: "font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg" }, lrNum), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => {
          setEditLrTrip(trip);
          setNewLrNumber(lrNum);
        },
        className: "text-slate-500 hover:text-slate-300 text-[10px] underline cursor-pointer",
        title: "Edit LR Number"
      },
      "Edit"
    )), trip.eway_bill_number && /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 font-mono mt-0.5" }, "E-Way: ", trip.eway_bill_number)), /* @__PURE__ */ React.createElement("td", { className: "p-3.5" }, /* @__PURE__ */ React.createElement("div", { className: "font-bold text-white flex items-center gap-1.5" }, /* @__PURE__ */ React.createElement(TruckIcon, { className: "w-3.5 h-3.5 text-slate-400" }), /* @__PURE__ */ React.createElement("span", { className: "font-mono" }, trip.truck_number || "TG12U2637")), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-400 font-mono" }, trip.trip_id || trip.id?.slice(0, 10) || "TRIP"), trip.driver_name && /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500" }, trip.driver_name)), /* @__PURE__ */ React.createElement("td", { className: "p-3.5" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 flex-wrap" }, /* @__PURE__ */ React.createElement("p", { className: "font-semibold text-slate-100" }, clientName), isReq && /* @__PURE__ */ React.createElement("span", { className: "px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30" }, "POD Req")), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-400 mt-0.5" }, route)), /* @__PURE__ */ React.createElement("td", { className: "p-3.5 text-slate-300 font-mono" }, formatTripDate(trip.date)), /* @__PURE__ */ React.createElement("td", { className: "p-3.5 font-mono font-bold text-emerald-400" }, "\u20B9", Number(trip.revenue || 0).toLocaleString("en-IN")), /* @__PURE__ */ React.createElement("td", { className: "p-3.5" }, /* @__PURE__ */ React.createElement("div", { className: "space-y-1" }, /* @__PURE__ */ React.createElement("div", null, podSt === "Not Required" ? /* @__PURE__ */ React.createElement("span", { className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800/80 text-slate-400 border border-slate-700" }, "Not Required") : /* @__PURE__ */ React.createElement("span", { className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border " + (podSt === "Verified" ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : podSt === "Uploaded" ? "bg-blue-500/15 text-blue-400 border-blue-500/30" : "bg-amber-500/15 text-amber-400 border-amber-500/30") }, podSt === "Verified" ? "\u2713 Verified POD" : podSt === "Uploaded" ? "\u231B POD Uploaded" : "\u26A0\uFE0F POD Pending")), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 flex-wrap" }, /* @__PURE__ */ React.createElement("span", { className: "inline-flex items-center gap-1 px-2 py-0.2 rounded-md text-[9px] border " + cInfo.badgeClass }, cInfo.badgeText), cInfo.trackingUrl && /* @__PURE__ */ React.createElement(
      "a",
      {
        href: cInfo.trackingUrl,
        target: "_blank",
        rel: "noopener noreferrer",
        className: "text-[9px] text-blue-400 hover:underline font-mono"
      },
      "Track \u2197"
    ), trip.shiprocket_awb && /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleOpenLiveTrack(trip),
        className: "text-[9px] text-cyan-300 hover:underline font-mono cursor-pointer"
      },
      "\u{1F6F0}\uFE0F Live"
    )))), /* @__PURE__ */ React.createElement("td", { className: "p-3.5 pr-5 text-right" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-end gap-1.5 flex-wrap" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleOpenCourierModal(trip),
        className: "px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition " + (isReq ? "bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30" : "bg-slate-800/40 hover:bg-slate-800/80 text-slate-400 border border-slate-700/50"),
        title: isReq ? "Log physical POD courier details" : "Optional courier details"
      },
      "\u{1F69A} ",
      trip.pod_courier_awb ? "Edit Courier" : "Courier"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => {
          setViewingLr(trip);
          setLrCopyType("Transporter Copy");
          setPreviewScale(0.75);
        },
        className: "px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1 shadow cursor-pointer transition",
        title: "Print Official A4 Bilty"
      },
      /* @__PURE__ */ React.createElement(PrinterIcon, { className: "w-3.5 h-3.5" }),
      /* @__PURE__ */ React.createElement("span", null, "Print LR")
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleShareWhatsApp(trip),
        className: "p-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-600/30 rounded-lg cursor-pointer transition",
        title: "Share on WhatsApp"
      },
      /* @__PURE__ */ React.createElement(ShareIcon, { className: "w-3.5 h-3.5" })
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => setEditLrModalTrip(trip),
        className: "p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg cursor-pointer transition text-[11px] font-semibold",
        title: "Edit Consignee & Consignment Details"
      },
      "\u270F\uFE0F"
    ))));
  })))), /* @__PURE__ */ React.createElement("div", { className: "block md:hidden divide-y divide-slate-800/80" }, filteredTrips.map((trip) => {
    const lrNum = getLrNumber(trip);
    const podSt = getPodStatus(trip);
    const clObj = getClientForTrip(trip);
    const clientName = getClientName(trip);
    const isReq = clientRequiresPod(clObj) || isTripPodRequired(trip);
    const route = formatRoute(trip);
    const cInfo = getPodCourierInfo(trip, isReq);
    return /* @__PURE__ */ React.createElement("div", { key: trip.id, className: "p-4 space-y-3 bg-slate-900/60 hover:bg-slate-900/90 transition-colors" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-2" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("span", { className: "font-mono font-bold text-xs text-amber-400 bg-amber-500/10 border border-amber-500/25 px-2.5 py-1 rounded-lg" }, lrNum), /* @__PURE__ */ React.createElement("span", { className: "font-mono text-xs text-slate-400" }, trip.trip_id || trip.id?.slice(0, 8))), /* @__PURE__ */ React.createElement("span", { className: "font-mono font-bold text-emerald-400 text-sm" }, "\u20B9", Number(trip.revenue || 0).toLocaleString("en-IN"))), /* @__PURE__ */ React.createElement("div", { className: "bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 space-y-2" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-2" }, /* @__PURE__ */ React.createElement("p", { className: "font-bold text-white text-sm truncate" }, clientName), isReq && /* @__PURE__ */ React.createElement("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0" }, "POD Req")), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 text-xs text-slate-300" }, /* @__PURE__ */ React.createElement("span", { className: "text-slate-400" }, "Route:"), /* @__PURE__ */ React.createElement("span", { className: "font-semibold text-slate-200" }, route)), /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/60 font-mono" }, /* @__PURE__ */ React.createElement("span", { className: "flex items-center gap-1" }, /* @__PURE__ */ React.createElement(TruckIcon, { className: "w-3.5 h-3.5 text-slate-500" }), trip.truck_number || "TG12U2637", " ", trip.driver_name ? "\u2022 " + trip.driver_name : ""), /* @__PURE__ */ React.createElement("span", null, formatTripDate(trip.date)))), /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-2 bg-slate-950/50 px-3 py-2 rounded-xl border border-slate-800/50 text-xs" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 flex-wrap" }, /* @__PURE__ */ React.createElement("span", { className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] border " + cInfo.badgeClass }, cInfo.badgeText), cInfo.trackingUrl && /* @__PURE__ */ React.createElement(
      "a",
      {
        href: cInfo.trackingUrl,
        target: "_blank",
        rel: "noopener noreferrer",
        className: "text-[10px] text-blue-400 font-mono font-bold hover:underline"
      },
      "Track \u2197"
    )), /* @__PURE__ */ React.createElement("span", { className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border " + (podSt === "Verified" ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : podSt === "Uploaded" ? "bg-blue-500/15 text-blue-400 border-blue-500/30" : "bg-amber-500/15 text-amber-400 border-amber-500/30") }, podSt === "Verified" ? "\u2713 Verified" : podSt === "Uploaded" ? "Uploaded" : "Pending")), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2 pt-1" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => {
          setViewingLr(trip);
          setLrCopyType("Transporter Copy");
          setPreviewScale(0.75);
        },
        className: "h-10 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition active:scale-95"
      },
      /* @__PURE__ */ React.createElement(PrinterIcon, { className: "w-4 h-4" }),
      /* @__PURE__ */ React.createElement("span", null, "Print LR / Bilty")
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleShareWhatsApp(trip),
        className: "h-10 px-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-600/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95"
      },
      /* @__PURE__ */ React.createElement(ShareIcon, { className: "w-4 h-4" }),
      /* @__PURE__ */ React.createElement("span", null, "Share WhatsApp")
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleOpenCourierModal(trip),
        className: "h-10 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95"
      },
      /* @__PURE__ */ React.createElement("span", null, "\u{1F69A} ", trip.pod_courier_awb ? "Edit Courier" : "Courier POD")
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => setEditLrModalTrip(trip),
        className: "h-10 px-3 bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95"
      },
      /* @__PURE__ */ React.createElement("span", null, "\u270F\uFE0F Edit Details")
    )));
  })))
) : (
  /* =========================================================================
     TAB 2: PROOF OF DELIVERY (POD) MANAGEMENT HUB
     ========================================================================= */
  /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "hidden md:block overflow-x-auto" }, /* @__PURE__ */ React.createElement("table", { className: "w-full text-left text-xs border-collapse" }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", { className: "bg-slate-950/80 text-slate-400 uppercase font-bold text-[11px] border-b border-slate-800" }, /* @__PURE__ */ React.createElement("th", { className: "p-3.5 pl-5 w-[220px]" }, "Consignment & Bilty"), /* @__PURE__ */ React.createElement("th", { className: "p-3.5 w-[280px]" }, "Client & Route"), /* @__PURE__ */ React.createElement("th", { className: "p-3.5 w-[230px]" }, "Digital POD (Soft Copy)"), /* @__PURE__ */ React.createElement("th", { className: "p-3.5 w-[250px]" }, "Physical Courier Tracking"), /* @__PURE__ */ React.createElement("th", { className: "p-3.5 pr-5 text-right w-[180px]" }, "Bilty Actions"))), /* @__PURE__ */ React.createElement("tbody", { className: "divide-y divide-slate-800/60 text-slate-200" }, filteredTrips.map((trip) => {
    const lrNum = getLrNumber(trip);
    const podSt = getPodStatus(trip);
    const clObj = getClientForTrip(trip);
    const clientName = getClientName(trip);
    const podFiles = getPodFiles(trip);
    const hasFile = podFiles.length > 0;
    const hasLink = !!(trip.pod_link && typeof trip.pod_link === "string" && trip.pod_link.trim() !== "");
    const isReq = clientRequiresPod(clObj) || isTripPodRequired(trip);
    const cInfo = getPodCourierInfo(trip, isReq);
    return /* @__PURE__ */ React.createElement("tr", { key: trip.id, className: "hover:bg-slate-800/40 transition" }, /* @__PURE__ */ React.createElement("td", { className: "p-3.5 pl-5" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("span", { className: "font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-lg text-xs" }, lrNum), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => {
          setEditLrTrip(trip);
          setNewLrNumber(lrNum);
        },
        className: "text-slate-500 hover:text-slate-300 text-[10px] underline cursor-pointer",
        title: "Edit LR Number"
      },
      "Edit"
    )), /* @__PURE__ */ React.createElement("p", { className: "font-mono font-bold text-white text-xs mt-1" }, trip.trip_id || trip.id?.slice(0, 10) || "TRIP"), /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-400 font-mono mt-0.5" }, formatTripDate(trip.date))), /* @__PURE__ */ React.createElement("td", { className: "p-3.5" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 flex-wrap" }, /* @__PURE__ */ React.createElement("p", { className: "font-bold text-slate-100 text-sm" }, clientName), isReq ? /* @__PURE__ */ React.createElement("span", { className: "px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30" }, "Mandated POD") : /* @__PURE__ */ React.createElement("span", { className: "px-1.5 py-0.2 rounded text-[9px] text-slate-500 bg-slate-800 border border-slate-700" }, "Optional")), /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-300 font-medium mt-1" }, formatRoute(trip)), /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-400 font-mono mt-0.5 flex items-center gap-1" }, /* @__PURE__ */ React.createElement(TruckIcon, { className: "w-3 h-3 text-slate-500" }), trip.truck_number || "TG12U2637", " ", trip.driver_name ? "\u2022 " + trip.driver_name : "")), /* @__PURE__ */ React.createElement("td", { className: "p-3.5" }, /* @__PURE__ */ React.createElement("div", { className: "space-y-1.5" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 flex-wrap" }, /* @__PURE__ */ React.createElement("span", { className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border " + (podSt === "Verified" ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : podSt === "Uploaded" ? "bg-blue-500/15 text-blue-400 border-blue-500/30" : "bg-amber-500/15 text-amber-400 border-amber-500/30") }, podSt === "Verified" ? "\u2713 Verified" : podSt === "Uploaded" ? "\u231B Uploaded" : "\u26A0\uFE0F Pending POD"), (hasFile || hasLink) && /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleTogglePodVerify(trip),
        className: "px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer " + (podSt === "Verified" ? "text-emerald-400 hover:underline" : "bg-emerald-600 hover:bg-emerald-500 text-white"),
        title: podSt === "Verified" ? "Mark as Pending Review" : "Mark as Officially Verified"
      },
      podSt === "Verified" ? "Mark Pending" : "\u2713 Verify"
    )), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 flex-wrap" }, hasFile ? /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => openPodViewer(trip),
        className: "inline-flex items-center gap-1 px-2.5 py-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 rounded-lg text-xs font-semibold cursor-pointer transition"
      },
      /* @__PURE__ */ React.createElement(EyeIcon, { className: "w-3.5 h-3.5" }),
      /* @__PURE__ */ React.createElement("span", null, podFiles.length > 1 ? "View (" + podFiles.length + ") Files" : "View Signed POD")
    ) : hasLink ? /* @__PURE__ */ React.createElement(
      "a",
      {
        href: trip.pod_link,
        target: "_blank",
        rel: "noopener noreferrer",
        className: "text-blue-400 underline text-xs font-mono"
      },
      "External Link \u2197"
    ) : null, /* @__PURE__ */ React.createElement(
      "label",
      {
        htmlFor: "pod-upload-" + trip.id,
        className: "inline-flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold cursor-pointer transition",
        title: "Upload or Add Pages"
      },
      /* @__PURE__ */ React.createElement(UploadIcon, { className: "w-3.5 h-3.5" }),
      /* @__PURE__ */ React.createElement("span", null, uploadingTripId === trip.id ? "Uploading..." : hasFile ? "+ Add" : "Upload POD"),
      /* @__PURE__ */ React.createElement(
        "input",
        {
          type: "file",
          id: "pod-upload-" + trip.id,
          className: "hidden",
          multiple: true,
          accept: "image/*,application/pdf",
          onChange: (e) => handleUploadPod(e, trip.id, false)
        }
      )
    )))), /* @__PURE__ */ React.createElement("td", { className: "p-3.5" }, /* @__PURE__ */ React.createElement("div", { className: "space-y-1.5" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 flex-wrap" }, /* @__PURE__ */ React.createElement("span", { className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] border " + cInfo.badgeClass }, cInfo.badgeText), cInfo.trackingUrl && /* @__PURE__ */ React.createElement(
      "a",
      {
        href: cInfo.trackingUrl,
        target: "_blank",
        rel: "noopener noreferrer",
        className: "text-[10px] text-blue-400 hover:underline font-mono font-bold",
        title: "Open live courier tracking"
      },
      "Track Live \u2197"
    )), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 flex-wrap" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleOpenCourierModal(trip),
        className: "px-2 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition " + (isReq ? "bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30" : "bg-slate-800/40 hover:bg-slate-800/80 text-slate-400 border border-slate-700/50"),
        title: isReq ? "Log physical POD courier details" : "Optional courier details"
      },
      "\u{1F69A} ",
      trip.pod_courier_awb ? "Edit Courier" : "Courier POD"
    ), trip.pod_courier_awb && /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleSendCourierWhatsApp(trip),
        className: "p-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-bold flex items-center justify-center cursor-pointer transition",
        title: "Send WhatsApp courier dispatch update to client"
      },
      "\u{1F4F2}"
    )))), /* @__PURE__ */ React.createElement("td", { className: "p-3.5 pr-5 text-right" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-end gap-1.5 flex-wrap" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => {
          setViewingLr(trip);
          setLrCopyType("Transporter Copy");
          setPreviewScale(0.75);
        },
        className: "px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1 shadow cursor-pointer transition",
        title: "Print Linked A4 Bilty"
      },
      /* @__PURE__ */ React.createElement(PrinterIcon, { className: "w-3.5 h-3.5" }),
      /* @__PURE__ */ React.createElement("span", null, "Print LR")
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleShareWhatsApp(trip),
        className: "p-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-600/30 rounded-lg cursor-pointer transition",
        title: "Share on WhatsApp"
      },
      /* @__PURE__ */ React.createElement(ShareIcon, { className: "w-3.5 h-3.5" })
    ))));
  })))), /* @__PURE__ */ React.createElement("div", { className: "block md:hidden divide-y divide-slate-800/80" }, filteredTrips.map((trip) => {
    const lrNum = getLrNumber(trip);
    const podSt = getPodStatus(trip);
    const clObj = getClientForTrip(trip);
    const clientName = getClientName(trip);
    const podFiles = getPodFiles(trip);
    const hasFile = podFiles.length > 0;
    const hasLink = !!(trip.pod_link && typeof trip.pod_link === "string" && trip.pod_link.trim() !== "");
    const isReq = clientRequiresPod(clObj) || isTripPodRequired(trip);
    const cInfo = getPodCourierInfo(trip, isReq);
    return /* @__PURE__ */ React.createElement("div", { key: trip.id, className: "p-4 space-y-3 bg-slate-900/60 hover:bg-slate-900/90 transition-colors" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-2" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("span", { className: "font-mono font-bold text-xs text-amber-400 bg-amber-500/10 border border-amber-500/25 px-2.5 py-1 rounded-lg" }, lrNum), /* @__PURE__ */ React.createElement("span", { className: "font-mono text-xs text-slate-400 font-semibold" }, trip.trip_id || trip.id?.slice(0, 8))), /* @__PURE__ */ React.createElement("span", { className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border " + (podSt === "Verified" ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : podSt === "Uploaded" ? "bg-blue-500/15 text-blue-400 border-blue-500/30" : "bg-amber-500/15 text-amber-400 border-amber-500/30") }, podSt === "Verified" ? "\u2713 Verified" : podSt === "Uploaded" ? "\u231B Uploaded" : "\u26A0\uFE0F Pending POD")), /* @__PURE__ */ React.createElement("div", { className: "bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 space-y-2" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-2" }, /* @__PURE__ */ React.createElement("p", { className: "font-bold text-white text-sm truncate" }, clientName), isReq ? /* @__PURE__ */ React.createElement("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0" }, "Mandated POD") : /* @__PURE__ */ React.createElement("span", { className: "px-2 py-0.5 rounded-full text-[10px] text-slate-400 bg-slate-800 border border-slate-700 shrink-0" }, "Optional")), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 text-xs text-slate-300" }, /* @__PURE__ */ React.createElement("span", { className: "text-slate-400" }, "Route:"), /* @__PURE__ */ React.createElement("span", { className: "font-semibold text-slate-200" }, formatRoute(trip))), /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/60 font-mono" }, /* @__PURE__ */ React.createElement("span", { className: "flex items-center gap-1" }, /* @__PURE__ */ React.createElement(TruckIcon, { className: "w-3.5 h-3.5 text-slate-500" }), trip.truck_number || "TG12U2637", " ", trip.driver_name ? "\u2022 " + trip.driver_name : ""), /* @__PURE__ */ React.createElement("span", null, formatTripDate(trip.date)))), /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-2 bg-slate-950/50 px-3 py-2 rounded-xl border border-slate-800/50 text-xs" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2 flex-wrap" }, /* @__PURE__ */ React.createElement("span", { className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] border " + cInfo.badgeClass }, cInfo.badgeText), cInfo.trackingUrl && /* @__PURE__ */ React.createElement(
      "a",
      {
        href: cInfo.trackingUrl,
        target: "_blank",
        rel: "noopener noreferrer",
        className: "text-[10px] text-blue-400 font-mono font-bold hover:underline"
      },
      "Track Live \u2197"
    )), trip.pod_courier_awb && /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleSendCourierWhatsApp(trip),
        className: "p-1 px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition shrink-0",
        title: "Send WhatsApp courier dispatch update"
      },
      "\u{1F4F2} WhatsApp"
    )), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2 pt-1" }, hasFile ? /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => openPodViewer(trip),
        className: "h-10 px-3 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95"
      },
      /* @__PURE__ */ React.createElement(EyeIcon, { className: "w-4 h-4" }),
      /* @__PURE__ */ React.createElement("span", null, "View POD (", podFiles.length, ")")
    ) : hasLink ? /* @__PURE__ */ React.createElement(
      "a",
      {
        href: trip.pod_link,
        target: "_blank",
        rel: "noopener noreferrer",
        className: "h-10 px-3 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
      },
      /* @__PURE__ */ React.createElement("span", null, "External Link \u2197")
    ) : /* @__PURE__ */ React.createElement(
      "label",
      {
        htmlFor: "mobile-pod-upload-" + trip.id,
        className: "h-10 px-3 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95"
      },
      /* @__PURE__ */ React.createElement(UploadIcon, { className: "w-4 h-4" }),
      /* @__PURE__ */ React.createElement("span", null, uploadingTripId === trip.id ? "Uploading..." : "Upload POD"),
      /* @__PURE__ */ React.createElement(
        "input",
        {
          type: "file",
          id: "mobile-pod-upload-" + trip.id,
          className: "hidden",
          multiple: true,
          accept: "image/*,application/pdf",
          onChange: (e) => handleUploadPod(e, trip.id, false)
        }
      )
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleOpenCourierModal(trip),
        className: "h-10 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95"
      },
      /* @__PURE__ */ React.createElement("span", null, "\u{1F69A} ", trip.pod_courier_awb ? "Edit Courier" : "Courier POD")
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => {
          setViewingLr(trip);
          setLrCopyType("Transporter Copy");
          setPreviewScale(0.75);
        },
        className: "h-10 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition active:scale-95"
      },
      /* @__PURE__ */ React.createElement(PrinterIcon, { className: "w-4 h-4" }),
      /* @__PURE__ */ React.createElement("span", null, "Print LR / Bilty")
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => handleShareWhatsApp(trip),
        className: "h-10 px-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-600/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95"
      },
      /* @__PURE__ */ React.createElement(ShareIcon, { className: "w-4 h-4" }),
      /* @__PURE__ */ React.createElement("span", null, "Share LR")
    )));
  })))
))), viewingLr && (() => {
    const consignor = getConsignor(viewingLr);
    const consignee = getConsignee(viewingLr);
    const vehicle = getVehicleAndCrew(viewingLr);
    const routeInfo = parseRoute(viewingLr);
    const goods = getGoodsManifest(viewingLr);
    const freight = getFreightCharges(viewingLr);
    const sealNo = getSealNumber(viewingLr);
    return /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-1 sm:p-3 overflow-y-auto animate-in fade-in duration-200" }, /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-5xl max-h-[96vh] flex flex-col shadow-2xl overflow-hidden" }, /* @__PURE__ */ React.createElement("div", { className: "p-3 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2.5" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2 flex-wrap" }, /* @__PURE__ */ React.createElement("span", { className: "px-3 py-1 font-mono font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-lg text-xs" }, getLrNumber(viewingLr)), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-[11px]" }, ["Transporter Copy", "Consignor Copy", "Consignee Copy", "Driver Copy"].map((copy) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: copy,
        onClick: () => setLrCopyType(copy),
        className: "px-2.5 py-1 rounded-md font-semibold cursor-pointer transition " + (lrCopyType === copy ? "bg-amber-500 text-slate-950 font-bold shadow" : "text-slate-400 hover:text-white")
      },
      copy.replace(" Copy", "")
    )))), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 bg-slate-900 px-2.5 py-1 rounded-xl border border-slate-800 text-xs" }, /* @__PURE__ */ React.createElement("span", { className: "text-slate-400 text-[11px] font-semibold mr-1" }, "Preview Zoom:"), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => setPreviewScale((s) => Math.max(0.4, Number((s - 0.1).toFixed(2)))),
        className: "w-6 h-6 rounded flex items-center justify-center bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer transition",
        title: "Zoom Out"
      },
      "-"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => setPreviewScale(0.72),
        className: "px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition " + (previewScale === 0.72 ? "bg-amber-500 text-slate-950 font-black" : "bg-slate-800 text-slate-300 hover:text-white"),
        title: "Fit whole document on screen without browser zoom"
      },
      "Fit Screen"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => setPreviewScale(1),
        className: "px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition " + (previewScale === 1 ? "bg-amber-500 text-slate-950 font-black" : "bg-slate-800 text-slate-300 hover:text-white"),
        title: "100% Actual Size"
      },
      "100%"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => setPreviewScale((s) => Math.min(1.5, Number((s + 0.1).toFixed(2)))),
        className: "w-6 h-6 rounded flex items-center justify-center bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer transition",
        title: "Zoom In"
      },
      "+"
    ), /* @__PURE__ */ React.createElement("span", { className: "text-amber-400 font-mono text-[11px] ml-1 font-bold" }, Math.round(previewScale * 100), "%")), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => handleOpenEditConsignment(viewingLr),
        className: "px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-lg shadow-blue-500/20 cursor-pointer transition",
        title: "Edit Consignee, Invoice #, E-Way Bill #, Weight & Packages"
      },
      /* @__PURE__ */ React.createElement(FileTextIcon, { className: "w-3.5 h-3.5" }),
      /* @__PURE__ */ React.createElement("span", null, "Edit LR Details")
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: handlePrintLrIframe,
        className: "px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20 cursor-pointer transition"
      },
      /* @__PURE__ */ React.createElement(PrinterIcon, { className: "w-4 h-4" }),
      /* @__PURE__ */ React.createElement("span", null, "Print A4 / PDF")
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => handleShareWhatsApp(viewingLr),
        className: "px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer transition"
      },
      /* @__PURE__ */ React.createElement(ShareIcon, { className: "w-3.5 h-3.5" }),
      /* @__PURE__ */ React.createElement("span", { className: "hidden sm:inline" }, "WhatsApp")
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => setViewingLr(null),
        className: "p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition cursor-pointer"
      },
      /* @__PURE__ */ React.createElement(CloseIcon, { className: "w-4 h-4" })
    ))), /* @__PURE__ */ React.createElement("div", { className: "p-3 sm:p-5 overflow-auto flex-1 flex justify-center items-start bg-slate-950/90 min-h-[450px]" }, /* @__PURE__ */ React.createElement(
      "div",
      {
        style: {
          transform: "scale(" + previewScale + ")",
          transformOrigin: "top center",
          transition: "transform 0.15s ease-out",
          marginBottom: previewScale < 1 ? "-" + Math.round((1 - previewScale) * 1160) + "px" : "20px"
        }
      },
      /* @__PURE__ */ React.createElement(
        "div",
        {
          id: "lr-printable-area",
          style: {
            width: "790px",
            backgroundColor: "#ffffff",
            color: "#0f172a",
            padding: "22px 24px",
            borderRadius: "2px",
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
            fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
            fontSize: "10.5px",
            lineHeight: 1.35,
            border: "2px solid #0f172a",
            position: "relative",
            overflow: "hidden"
          }
        },
        /* @__PURE__ */ React.createElement(
          "div",
          {
            style: {
              position: "absolute",
              top: "52%",
              left: "50%",
              transform: "translate(-50%, -50%) rotate(-30deg)",
              pointerEvents: "none",
              opacity: 0.035,
              fontSize: "52px",
              fontWeight: 900,
              letterSpacing: "4px",
              color: "#0f172a",
              whiteSpace: "nowrap",
              userSelect: "none",
              zIndex: 0
            }
          },
          lrCopyType.toUpperCase()
        ),
        /* @__PURE__ */ React.createElement("div", { style: { borderBottom: "2px solid #0f172a", paddingBottom: "10px", marginBottom: "10px", position: "relative", zIndex: 1 } },
          /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "14px" } },
            /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "flex-start", gap: "12px", flex: 1 } },
              /* @__PURE__ */ React.createElement("img", {
                src: companySettings.logo_url || "/logo.png",
                onError: (e) => { e.target.src = "/logo.png"; },
                alt: "Logo",
                style: { height: "58px", width: "auto", maxWidth: "74px", objectFit: "contain", border: "1px solid #cbd5e1", borderRadius: "3px", padding: "2px", backgroundColor: "#ffffff" }
              }),
              /* @__PURE__ */ React.createElement("div", null,
                /* @__PURE__ */ React.createElement("h1", { style: { fontSize: "20px", fontWeight: 900, letterSpacing: "0.3px", color: "#0f172a", margin: 0, textTransform: "uppercase" } }, companySettings.company_name),
                /* @__PURE__ */ React.createElement("p", { style: { fontSize: "9.5px", fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "1.2px", margin: "2px 0 3px" } }, companySettings.tagline || "Goods Transport Operators & Fleet Contractors"),
                /* @__PURE__ */ React.createElement("p", { style: { fontSize: "9px", color: "#334155", margin: 0, lineHeight: 1.3, maxWidth: "430px" } }, companySettings.company_address),
                /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: "10px", fontSize: "8.8px", color: "#334155", fontWeight: 600, marginTop: "3px" } },
                  /* @__PURE__ */ React.createElement("span", null, "Ph: ", /* @__PURE__ */ React.createElement("b", { style: { color: "#0f172a" } }, companySettings.company_phone)),
                  /* @__PURE__ */ React.createElement("span", { style: { color: "#94a3b8" } }, "|"),
                  /* @__PURE__ */ React.createElement("span", null, "Email: ", companySettings.company_email),
                  /* @__PURE__ */ React.createElement("span", { style: { color: "#94a3b8" } }, "|"),
                  /* @__PURE__ */ React.createElement("span", null, "Web: ", companySettings.company_website)
                ),
                /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "5px" } },
                  /* @__PURE__ */ React.createElement("span", { style: { backgroundColor: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "2px", padding: "1px 6px", fontSize: "8.5px", fontWeight: 700, color: "#0f172a", fontFamily: "monospace" } }, "GSTIN: ", companySettings.company_gstin),
                  /* @__PURE__ */ React.createElement("span", { style: { backgroundColor: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "2px", padding: "1px 6px", fontSize: "8.5px", fontWeight: 700, color: "#0f172a", fontFamily: "monospace" } }, "PAN: ", companySettings.pan_number || companySettings.company_pan),
                  companySettings.msme_number ? /* @__PURE__ */ React.createElement("span", { style: { backgroundColor: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "2px", padding: "1px 6px", fontSize: "8.5px", fontWeight: 700, color: "#0f172a", fontFamily: "monospace" } }, "MSME: ", companySettings.msme_number) : null
                )
              )
            ),
            /* @__PURE__ */ React.createElement("div", { style: { textAlign: "right", minWidth: "205px" } },
              /* @__PURE__ */ React.createElement("div", { style: { backgroundColor: "#0f172a", color: "#ffffff", padding: "6px 12px", borderRadius: "2px", textAlign: "center" } },
                /* @__PURE__ */ React.createElement("span", { style: { fontSize: "13px", fontWeight: 900, letterSpacing: "1.2px", textTransform: "uppercase", display: "block" } }, "LORRY RECEIPT"),
                /* @__PURE__ */ React.createElement("span", { style: { fontSize: "8px", fontWeight: 600, letterSpacing: "1px", color: "#cbd5e1", textTransform: "uppercase" } }, "GOODS CONSIGNMENT NOTE")
              ),
              /* @__PURE__ */ React.createElement("div", { style: {
                backgroundColor: "#f8fafc",
                border: "1.5px solid #0f172a",
                color: "#0f172a",
                borderRadius: "2px",
                padding: "3px 8px",
                marginTop: "5px",
                textAlign: "center"
              } },
                /* @__PURE__ */ React.createElement("span", { style: { fontSize: "10px", fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.8px" } }, lrCopyType.toUpperCase())
              ),
              /* @__PURE__ */ React.createElement("p", { style: { fontSize: "8px", color: "#475569", margin: "4px 0 0", fontWeight: 600 } }, "Subject to Carriage by Road Act, 2007")
            )
          )
        ),
        /* @__PURE__ */ React.createElement("div", { style: {
          display: "grid",
          gridTemplateColumns: "1.15fr 0.85fr 0.9fr 1fr 1.1fr",
          border: "1.5px solid #0f172a",
          backgroundColor: "#f8fafc",
          marginBottom: "10px",
          position: "relative",
          zIndex: 1
        } },
          /* @__PURE__ */ React.createElement("div", { style: { padding: "6px 8px", borderRight: "1px solid #cbd5e1" } },
            /* @__PURE__ */ React.createElement("span", { style: { color: "#475569", fontWeight: 800, fontSize: "7.8px", textTransform: "uppercase", letterSpacing: "0.4px", display: "block" } }, "LR / BILTY NO."),
            /* @__PURE__ */ React.createElement("span", { style: { fontFamily: "monospace", fontWeight: 900, fontSize: "12.5px", color: "#0f172a" } }, getLrNumber(viewingLr))
          ),
          /* @__PURE__ */ React.createElement("div", { style: { padding: "6px 8px", borderRight: "1px solid #cbd5e1" } },
            /* @__PURE__ */ React.createElement("span", { style: { color: "#475569", fontWeight: 800, fontSize: "7.8px", textTransform: "uppercase", letterSpacing: "0.4px", display: "block" } }, "BOOKING DATE"),
            /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 800, fontSize: "10.5px", color: "#0f172a" } }, formatTripDate(viewingLr.date))
          ),
          /* @__PURE__ */ React.createElement("div", { style: { padding: "6px 8px", borderRight: "1px solid #cbd5e1" } },
            /* @__PURE__ */ React.createElement("span", { style: { color: "#475569", fontWeight: 800, fontSize: "7.8px", textTransform: "uppercase", letterSpacing: "0.4px", display: "block" } }, "TRIP / MANIFEST ID"),
            /* @__PURE__ */ React.createElement("span", { style: { fontFamily: "monospace", fontWeight: 800, fontSize: "10.5px", color: "#0f172a" } }, viewingLr.trip_id || viewingLr.id)
          ),
          /* @__PURE__ */ React.createElement("div", { style: { padding: "6px 8px", borderRight: "1px solid #cbd5e1", backgroundColor: sealNo !== "-" ? "#fefce8" : "#f8fafc" } },
            /* @__PURE__ */ React.createElement("span", { style: { color: "#475569", fontWeight: 800, fontSize: "7.8px", textTransform: "uppercase", letterSpacing: "0.4px", display: "block" } }, "SEAL NUMBER(S)"),
            /* @__PURE__ */ React.createElement("span", { style: { fontFamily: "monospace", fontWeight: 900, fontSize: "10.5px", color: sealNo !== "-" ? "#92400e" : "#64748b" } }, sealNo)
          ),
          /* @__PURE__ */ React.createElement("div", { style: { padding: "6px 8px" } },
            /* @__PURE__ */ React.createElement("span", { style: { color: "#475569", fontWeight: 800, fontSize: "7.8px", textTransform: "uppercase", letterSpacing: "0.4px", display: "block" } }, "E-WAY BILL NO."),
            /* @__PURE__ */ React.createElement("span", { style: { fontFamily: "monospace", fontWeight: 800, fontSize: "10px", color: "#0f172a" } }, goods.ewayBill)
          )
        ),
        /* @__PURE__ */ React.createElement("div", { style: {
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          border: "1px solid #cbd5e1",
          marginBottom: "10px",
          fontSize: "9.5px",
          position: "relative",
          zIndex: 1
        } },
          /* @__PURE__ */ React.createElement("div", { style: { padding: "8px 10px", borderRight: "1px solid #cbd5e1", backgroundColor: "#ffffff" } },
            /* @__PURE__ */ React.createElement("p", { style: { fontWeight: 900, textTransform: "uppercase", color: "#0f172a", borderBottom: "1px solid #e2e8f0", paddingBottom: "3px", margin: "0 0 6px", fontSize: "8.5px", letterSpacing: "0.4px" } }, "VEHICLE & DRIVER DETAILS"),
            /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: "6px", marginBottom: "5px" } },
              /* @__PURE__ */ React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: "7px", background: "linear-gradient(180deg, #FFD400 0%, #FFC107 100%)", border: "2px solid #111827", borderRadius: "5px", padding: "4px 10px 4px 6px", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45), 0 1px 2px rgba(0,0,0,0.22)", WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" } }, /* @__PURE__ */ React.createElement("span", { style: { display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "1px", paddingRight: "3px" } }, /* @__PURE__ */ React.createElement("span", { style: { width: "10px", height: "10px", borderRadius: "2px", background: "radial-gradient(circle, #334155 18%, #cbd5e1 45%, #f8fafc 100%)", border: "0.5px solid #64748b", display: "block" } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: "6.5px", fontWeight: 900, color: "#1e3a8a", letterSpacing: "0.4px", lineHeight: 1 } }, "IND")), /* @__PURE__ */ React.createElement("span", { style: { color: "#0f172a", fontWeight: 900, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: "16px", letterSpacing: "1px", lineHeight: 1, whiteSpace: "nowrap" } }, String(vehicle.truckNo || "").toUpperCase())),
              vehicle.truckSize ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: "8.5px", color: "#475569", fontWeight: 600 } }, vehicle.truckSize) : null
            ),
            /* @__PURE__ */ React.createElement("div", { style: { marginTop: "4px", paddingTop: "4px", borderTop: "1px dashed #e2e8f0", lineHeight: 1.4 } },
              /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { style: { color: "#64748b", fontSize: "8.5px", fontWeight: 700 } }, "Driver: "), /* @__PURE__ */ React.createElement("b", { style: { color: "#0f172a" } }, vehicle.driverName)),
              /* @__PURE__ */ React.createElement("div", { style: { fontFamily: "monospace", color: "#334155", fontSize: "9px" } }, "Mob: ", vehicle.driverPhone),
              vehicle.licenseNo ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: "8.5px", color: "#475569", fontFamily: "monospace" } }, "DL: ", vehicle.licenseNo) : null
            )
          ),
          /* @__PURE__ */ React.createElement("div", { style: { padding: "8px 10px", borderRight: "1px solid #cbd5e1", backgroundColor: "#ffffff" } },
            /* @__PURE__ */ React.createElement("p", { style: { fontWeight: 900, textTransform: "uppercase", color: "#0f172a", borderBottom: "1px solid #e2e8f0", paddingBottom: "3px", margin: "0 0 6px", fontSize: "8.5px", letterSpacing: "0.4px" } }, "CONSIGNOR (SHIPPER)"),
            /* @__PURE__ */ React.createElement("p", { style: { fontWeight: 800, color: "#0f172a", fontSize: "10.5px", margin: "0 0 2px" } }, consignor.name),
            /* @__PURE__ */ React.createElement("p", { style: { color: "#334155", margin: "0 0 4px", lineHeight: 1.3 } }, consignor.address),
            /* @__PURE__ */ React.createElement("p", { style: { fontFamily: "monospace", color: "#0f172a", margin: 0, fontSize: "9px" } }, "GSTIN: ", /* @__PURE__ */ React.createElement("b", null, consignor.gstin)),
            /* @__PURE__ */ React.createElement("p", { style: { color: "#475569", fontSize: "8.5px", margin: "2px 0 0" } }, "State: ", consignor.stateCode, consignor.phone && consignor.phone !== "-" ? " | Ph: " + consignor.phone : "")
          ),
          /* @__PURE__ */ React.createElement("div", { style: { padding: "8px 10px", backgroundColor: "#ffffff" } },
            /* @__PURE__ */ React.createElement("p", { style: { fontWeight: 900, textTransform: "uppercase", color: "#0f172a", borderBottom: "1px solid #e2e8f0", paddingBottom: "3px", margin: "0 0 6px", fontSize: "8.5px", letterSpacing: "0.4px" } }, "CONSIGNEE (RECEIVER)"),
            /* @__PURE__ */ React.createElement("p", { style: { fontWeight: 800, color: "#0f172a", fontSize: "10.5px", margin: "0 0 2px" } }, consignee.name),
            /* @__PURE__ */ React.createElement("p", { style: { color: "#334155", margin: "0 0 4px", lineHeight: 1.3 } }, consignee.address),
            /* @__PURE__ */ React.createElement("p", { style: { fontFamily: "monospace", color: "#0f172a", margin: 0, fontSize: "9px" } }, "GSTIN: ", /* @__PURE__ */ React.createElement("b", null, consignee.gstin)),
            /* @__PURE__ */ React.createElement("p", { style: { color: "#475569", fontSize: "8.5px", margin: "2px 0 0" } }, "Contact: ", /* @__PURE__ */ React.createElement("b", { style: { color: "#0f172a" } }, consignee.phone))
          )
        ),
        /* @__PURE__ */ React.createElement("div", { style: {
          backgroundColor: "#f8fafc",
          border: "1px solid #cbd5e1",
          padding: "6px 12px",
          marginBottom: "10px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          fontSize: "9.5px",
          position: "relative",
          zIndex: 1
        } },
          /* @__PURE__ */ React.createElement("div", { style: { minWidth: "140px" } },
            /* @__PURE__ */ React.createElement("span", { style: { color: "#64748b", fontWeight: 800, fontSize: "7.8px", textTransform: "uppercase", display: "block" } }, "FROM (ORIGIN / LOADING)"),
            /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 900, color: "#0f172a", fontSize: "11px" } }, routeInfo.origin)
          ),
          /* @__PURE__ */ React.createElement("div", { style: { flex: 1, display: "flex", alignItems: "center", gap: "8px" } },
            /* @__PURE__ */ React.createElement("div", { style: { flex: 1, height: "1px", backgroundColor: "#94a3b8" } }),
            /* @__PURE__ */ React.createElement("span", { style: { backgroundColor: "#ffffff", border: "1px solid #cbd5e1", padding: "2px 8px", borderRadius: "2px", fontSize: "8.5px", fontWeight: 800, color: "#0f172a", textTransform: "uppercase", whiteSpace: "nowrap" } },
              viewingLr.kms ? viewingLr.kms + " KM TRANSIT" : "HIGHWAY TRANSIT",
              viewingLr.trip_status ? " \u2022 " + String(viewingLr.trip_status).toUpperCase() : ""
            ),
            /* @__PURE__ */ React.createElement("div", { style: { flex: 1, height: "1px", backgroundColor: "#94a3b8" } }),
            /* @__PURE__ */ React.createElement("span", { style: { fontSize: "10px", color: "#0f172a", fontWeight: 900, lineHeight: 1 } }, "\u25B6")
          ),
          /* @__PURE__ */ React.createElement("div", { style: { textAlign: "right", minWidth: "140px" } },
            /* @__PURE__ */ React.createElement("span", { style: { color: "#64748b", fontWeight: 800, fontSize: "7.8px", textTransform: "uppercase", display: "block" } }, "TO (DESTINATION / UNLOADING)"),
            /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 900, color: "#0f172a", fontSize: "11px" } }, routeInfo.destination)
          )
        ),
        /* @__PURE__ */ React.createElement("table", { style: { width: "100%", borderCollapse: "collapse", marginBottom: "10px", fontSize: "9.5px", position: "relative", zIndex: 1 } },
          /* @__PURE__ */ React.createElement("thead", null,
            /* @__PURE__ */ React.createElement("tr", null,
              /* @__PURE__ */ React.createElement("th", { style: { width: "26px", textAlign: "center", backgroundColor: "#0f172a", color: "#ffffff", padding: "6px", border: "1px solid #0f172a", fontSize: "8.5px", textTransform: "uppercase" } }, "#"),
              /* @__PURE__ */ React.createElement("th", { style: { width: "115px", textAlign: "center", backgroundColor: "#0f172a", color: "#ffffff", padding: "6px", border: "1px solid #0f172a", fontSize: "8.5px", textTransform: "uppercase" } }, "Packages & Type"),
              /* @__PURE__ */ React.createElement("th", { style: { textAlign: "left", backgroundColor: "#0f172a", color: "#ffffff", padding: "6px 8px", border: "1px solid #0f172a", fontSize: "8.5px", textTransform: "uppercase" } }, "Description of Goods (Said to Contain)"),
              /* @__PURE__ */ React.createElement("th", { style: { width: "115px", textAlign: "center", backgroundColor: "#0f172a", color: "#ffffff", padding: "6px", border: "1px solid #0f172a", fontSize: "8.5px", textTransform: "uppercase" } }, "Invoice / Challan #"),
              /* @__PURE__ */ React.createElement("th", { style: { width: "85px", textAlign: "right", backgroundColor: "#0f172a", color: "#ffffff", padding: "6px", border: "1px solid #0f172a", fontSize: "8.5px", textTransform: "uppercase" } }, "Actual Wt"),
              /* @__PURE__ */ React.createElement("th", { style: { width: "85px", textAlign: "right", backgroundColor: "#0f172a", color: "#ffffff", padding: "6px", border: "1px solid #0f172a", fontSize: "8.5px", textTransform: "uppercase" } }, "Charged Wt")
            )
          ),
          /* @__PURE__ */ React.createElement("tbody", null,
            /* @__PURE__ */ React.createElement("tr", { style: { backgroundColor: "#ffffff" } },
              /* @__PURE__ */ React.createElement("td", { style: { textAlign: "center", border: "1px solid #cbd5e1", padding: "8px 6px", color: "#0f172a", fontWeight: 700, backgroundColor: "#ffffff" } }, "1"),
              /* @__PURE__ */ React.createElement("td", { style: { textAlign: "center", fontWeight: 700, border: "1px solid #cbd5e1", padding: "8px 6px", color: "#0f172a", backgroundColor: "#ffffff" } }, goods.packages),
              /* @__PURE__ */ React.createElement("td", { style: { border: "1px solid #cbd5e1", padding: "8px", backgroundColor: "#ffffff" } },
                /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 800, color: "#0f172a", display: "block" } }, goods.description),
                /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: "8px", color: "#64748b", marginTop: "2px" } },
                  "Said to Contain \u2022 Owner's Risk",
                  sealNo !== "-" ? " \u2022 Container Seal #: " + sealNo : ""
                )
              ),
              /* @__PURE__ */ React.createElement("td", { style: { textAlign: "center", fontFamily: "monospace", border: "1px solid #cbd5e1", padding: "8px 6px", fontWeight: 700, color: "#0f172a", backgroundColor: "#ffffff" } }, goods.invoiceNo),
              /* @__PURE__ */ React.createElement("td", { style: { textAlign: "right", fontFamily: "monospace", border: "1px solid #cbd5e1", padding: "8px 6px", color: "#0f172a", backgroundColor: "#ffffff" } }, goods.actualWeight),
              /* @__PURE__ */ React.createElement("td", { style: { textAlign: "right", fontFamily: "monospace", fontWeight: 800, color: "#0f172a", border: "1px solid #cbd5e1", padding: "8px 6px", backgroundColor: "#ffffff" } }, goods.chargedWeight)
            )
          )
        ),
        /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1.15fr 0.85fr", gap: "10px", marginBottom: "10px", fontSize: "9.5px", position: "relative", zIndex: 1 } },
          /* @__PURE__ */ React.createElement("div", { style: { border: "1px solid #cbd5e1", padding: "8px 10px", backgroundColor: "#ffffff" } },
            /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 900, textTransform: "uppercase", color: "#0f172a", display: "block", marginBottom: "4px", fontSize: "8.5px", borderBottom: "1px solid #e2e8f0", paddingBottom: "3px" } }, "CONSIGNMENT & GST DECLARATION"),
            /* @__PURE__ */ React.createElement("div", { style: { lineHeight: 1.5, color: "#334155" } },
              /* @__PURE__ */ React.createElement("p", { style: { margin: "0 0 2px" } }, "Billing Mode: ", /* @__PURE__ */ React.createElement("b", { style: { color: "#0f172a" } }, freight.paymentTerms)),
              /* @__PURE__ */ React.createElement("p", { style: { margin: "0 0 2px" } }, "GST Liability: ", /* @__PURE__ */ React.createElement("b", { style: { color: "#0f172a" } }, "Reverse Charge Mechanism (RCM) u/s 9(3) CGST Act, 2017")),
              /* @__PURE__ */ React.createElement("p", { style: { margin: "0 0 2px" } }, "Transit Risk: ", /* @__PURE__ */ React.createElement("b", { style: { color: "#0f172a" } }, "Owner's Risk (Goods insured by Consignor / Consignee)")),
              /* @__PURE__ */ React.createElement("p", { style: { margin: 0, fontSize: "8.5px", color: "#64748b" } }, "Note: Signed Consignee Copy / POD is mandatory for freight settlement.")
            )
          ),
          /* @__PURE__ */ React.createElement("div", { style: { border: "1px solid #cbd5e1", padding: "8px 10px", backgroundColor: "#f8fafc", display: "flex", flexDirection: "column", justifyContent: "space-between" } },
            /* @__PURE__ */ React.createElement("div", null,
              /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 900, textTransform: "uppercase", color: "#0f172a", display: "block", marginBottom: "4px", fontSize: "8.5px", borderBottom: "1px solid #e2e8f0", paddingBottom: "3px" } }, "FREIGHT & RATE PARTICULARS"),
              /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", padding: "2.5px 0" } },
                /* @__PURE__ */ React.createElement("span", { style: { color: "#334155" } }, "Freight Charges"),
                /* @__PURE__ */ React.createElement("span", { style: { fontFamily: "monospace", fontWeight: 800, color: "#0f172a" } }, "AS AGREED")
              ),
              /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", padding: "2.5px 0", borderTop: "1px solid #e2e8f0" } },
                /* @__PURE__ */ React.createElement("span", { style: { color: "#334155" } }, "Hamali / Detention"),
                /* @__PURE__ */ React.createElement("span", { style: { fontFamily: "monospace", fontWeight: 700, color: "#0f172a" } }, "AS PER CONTRACT")
              ),
              /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", padding: "2.5px 0", borderTop: "1px solid #e2e8f0" } },
                /* @__PURE__ */ React.createElement("span", { style: { color: "#334155" } }, "Payment Basis"),
                /* @__PURE__ */ React.createElement("span", { style: { fontFamily: "monospace", fontWeight: 700, color: "#0f172a" } }, viewingLr.client_payment_status === "Paid" ? "PRE-PAID" : viewingLr.client_payment_status === "To Pay" ? "TO PAY" : "TO BE BILLED (TBB)")
              )
            ),
            /* @__PURE__ */ React.createElement("div", { style: {
              display: "flex",
              justifyContent: "space-between",
              padding: "6px 0 2px",
              marginTop: "4px",
              borderTop: "2px solid #0f172a",
              fontSize: "10.5px",
              fontWeight: 900
            } },
              /* @__PURE__ */ React.createElement("span", { style: { color: "#0f172a" } }, "TOTAL FREIGHT"),
              /* @__PURE__ */ React.createElement("span", { style: { fontFamily: "monospace", color: "#0f172a", letterSpacing: "0.5px" } }, "AS AGREED")
            )
          )
        ),
        /* @__PURE__ */ React.createElement("div", { style: {
          border: "1px solid #cbd5e1",
          padding: "6px 8px",
          marginBottom: "10px",
          backgroundColor: "#f8fafc",
          fontSize: "8px",
          lineHeight: 1.35,
          color: "#475569",
          position: "relative",
          zIndex: 1
        } },
          /* @__PURE__ */ React.createElement("p", { style: { fontWeight: 800, color: "#0f172a", margin: "0 0 2px", textTransform: "uppercase" } }, "Terms & Conditions (Carriage by Road Act, 2007):"),
          /* @__PURE__ */ React.createElement("p", { style: { margin: 0 } }, "1. Consignment is accepted subject to standard carrier terms; goods are carried at Owner's Risk unless insured by consignor/consignee. 2. Carrier is not liable for delays caused by force majeure, traffic/weather disruptions, or statutory RTO/GST inspections. 3. Detention/demurrage charges apply after 24 hours of vehicle reporting at destination.")
        ),
        /* @__PURE__ */ React.createElement("div", { style: {
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1.2fr",
          gap: "12px",
          paddingTop: "8px",
          borderTop: "1px solid #cbd5e1",
          fontSize: "8.8px",
          textAlign: "center",
          position: "relative",
          zIndex: 1
        } },
          /* @__PURE__ */ React.createElement("div", { style: { paddingTop: "28px", borderTop: "1px solid #94a3b8", marginTop: "8px" } },
            /* @__PURE__ */ React.createElement("p", { style: { fontWeight: 800, color: "#0f172a", margin: 0 } }, "CONSIGNOR SIGNATURE"),
            /* @__PURE__ */ React.createElement("p", { style: { fontSize: "7.5px", color: "#64748b", margin: "2px 0 0" } }, "Shipper Verification & Handover")
          ),
          /* @__PURE__ */ React.createElement("div", { style: { paddingTop: "28px", borderTop: "1px solid #94a3b8", marginTop: "8px" } },
            /* @__PURE__ */ React.createElement("p", { style: { fontWeight: 800, color: "#0f172a", margin: 0 } }, "DRIVER / RECEIVER SIGNATURE"),
            /* @__PURE__ */ React.createElement("p", { style: { fontSize: "7.5px", color: "#64748b", margin: "2px 0 0" } }, "Vehicle Custody & Seal Intact Receipt")
          ),
          /* @__PURE__ */ React.createElement("div", { style: {
            border: "1.5px solid #0f172a",
            backgroundColor: "#f8fafc",
            borderRadius: "2px",
            padding: "6px 8px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between"
          } },
            /* @__PURE__ */ React.createElement("p", { style: { fontWeight: 900, color: "#0f172a", margin: 0, fontSize: "8.5px", textTransform: "uppercase" } }, "FOR ", companySettings.company_name),
            /* @__PURE__ */ React.createElement("div", { style: { margin: "6px 0 4px", fontSize: "11px", fontWeight: 800, color: "#0f172a", fontStyle: "italic", fontFamily: "Georgia, serif" } }, companySettings.signatory_name || "Vinod Kumar Rathod"),
            /* @__PURE__ */ React.createElement("p", { style: { fontSize: "7.5px", fontWeight: 800, color: "#475569", margin: 0, textTransform: "uppercase" } }, companySettings.signatory_title || "Managing Director", " \u2022 AUTHORISED SIGNATORY")
          )
        )
      )
    ))));
  })(), editLrModalTrip && /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200" }, /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden" }, /* @__PURE__ */ React.createElement("div", { className: "p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", { className: "font-bold text-white text-sm flex items-center gap-2" }, /* @__PURE__ */ React.createElement(FileTextIcon, { className: "w-4 h-4 text-blue-400" }), /* @__PURE__ */ React.createElement("span", null, "Edit LR Consignment Details")), /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-400 mt-0.5 font-mono" }, "Trip: ", editLrModalTrip.trip_id || editLrModalTrip.id, " \u2022 Truck: ", editLrModalTrip.truck_number)), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => setEditLrModalTrip(null),
      className: "p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition cursor-pointer"
    },
    /* @__PURE__ */ React.createElement(CloseIcon, { className: "w-4 h-4" })
  )), /* @__PURE__ */ React.createElement("div", { className: "p-4 sm:p-6 overflow-y-auto space-y-4 text-xs" }, /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-[11px] font-bold text-slate-300 mb-1" }, "LR / Bilty Number"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: lrEditForm.lr_number,
      onChange: (e) => setLrEditForm({ ...lrEditForm, lr_number: e.target.value }),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-blue-500",
      placeholder: "e.g. JBC/26-27/363"
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-[11px] font-bold text-slate-300 mb-1" }, "Invoice / Delivery Challan #"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: lrEditForm.invoice_number,
      onChange: (e) => setLrEditForm({ ...lrEditForm, invoice_number: e.target.value }),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500",
      placeholder: "e.g. INV-88210 / DC-441"
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-[11px] font-bold text-slate-300 mb-1" }, "GST E-Way Bill Number"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: lrEditForm.eway_bill_number,
      onChange: (e) => setLrEditForm({ ...lrEditForm, eway_bill_number: e.target.value }),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-blue-500",
      placeholder: "e.g. 2310-9981-4412"
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-[11px] font-bold text-slate-300 mb-1" }, "Container / Truck Seal Number(s)"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: lrEditForm.seal_number || "",
      onChange: (e) => setLrEditForm({ ...lrEditForm, seal_number: e.target.value }),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-blue-500",
      placeholder: "e.g. SL-992814"
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-[11px] font-bold text-slate-300 mb-1" }, "Consignee (Delivery Receiver Name)"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: lrEditForm.consignee_name,
      onChange: (e) => setLrEditForm({ ...lrEditForm, consignee_name: e.target.value }),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500",
      placeholder: "e.g. Delhivery Regional Hub"
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-[11px] font-bold text-slate-300 mb-1" }, "Consignee Contact / Dock Master"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: lrEditForm.consignee_phone,
      onChange: (e) => setLrEditForm({ ...lrEditForm, consignee_phone: e.target.value }),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500",
      placeholder: "e.g. +91 98480 12345"
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-[11px] font-bold text-slate-300 mb-1" }, "Consignee Delivery Terminal Address"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: lrEditForm.consignee_address,
      onChange: (e) => setLrEditForm({ ...lrEditForm, consignee_address: e.target.value }),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500",
      placeholder: "e.g. Plot 4, Logistics Park, Gulbarga"
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-[11px] font-bold text-slate-300 mb-1" }, "Consignee GSTIN (Optional)"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: lrEditForm.consignee_gstin,
      onChange: (e) => setLrEditForm({ ...lrEditForm, consignee_gstin: e.target.value }),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-blue-500",
      placeholder: "e.g. 29AABCS5678B1Z2"
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-3" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-[11px] font-bold text-slate-300 mb-1" }, "Packages Count"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "number",
      value: lrEditForm.packages_count,
      onChange: (e) => setLrEditForm({ ...lrEditForm, packages_count: e.target.value }),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500",
      placeholder: "e.g. 120"
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-[11px] font-bold text-slate-300 mb-1" }, "Packaging Type"), /* @__PURE__ */ React.createElement(
    "select",
    {
      value: lrEditForm.package_type,
      onChange: (e) => setLrEditForm({ ...lrEditForm, package_type: e.target.value }),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500"
    },
    /* @__PURE__ */ React.createElement("option", { value: "Boxes" }, "Boxes"),
    /* @__PURE__ */ React.createElement("option", { value: "Cartons" }, "Cartons"),
    /* @__PURE__ */ React.createElement("option", { value: "Pallets" }, "Pallets"),
    /* @__PURE__ */ React.createElement("option", { value: "Bags" }, "Bags"),
    /* @__PURE__ */ React.createElement("option", { value: "Drums" }, "Drums"),
    /* @__PURE__ */ React.createElement("option", { value: "FTL Container Load" }, "FTL Container Load")
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-[11px] font-bold text-slate-300 mb-1" }, "Description of Goods"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: lrEditForm.goods_description,
      onChange: (e) => setLrEditForm({ ...lrEditForm, goods_description: e.target.value }),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500",
      placeholder: "e.g. FMCG Goods / Spares"
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-3" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-[11px] font-bold text-slate-300 mb-1" }, "Actual Weight (Kg)"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "number",
      value: lrEditForm.actual_weight,
      onChange: (e) => setLrEditForm({ ...lrEditForm, actual_weight: e.target.value }),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500",
      placeholder: "e.g. 7200"
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-[11px] font-bold text-slate-300 mb-1" }, "Charged Weight (Kg)"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "number",
      value: lrEditForm.charged_weight,
      onChange: (e) => setLrEditForm({ ...lrEditForm, charged_weight: e.target.value }),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500",
      placeholder: "e.g. 7500"
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-[11px] font-bold text-slate-300 mb-1" }, "Hamali / Extra (\u20B9)"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "number",
      value: lrEditForm.hamali_charges,
      onChange: (e) => setLrEditForm({ ...lrEditForm, hamali_charges: e.target.value }),
      className: "w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500",
      placeholder: "e.g. 500"
    }
  )))), /* @__PURE__ */ React.createElement("div", { className: "p-4 bg-slate-950 border-t border-slate-800 flex justify-end gap-2.5" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => setEditLrModalTrip(null),
      className: "px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition cursor-pointer"
    },
    "Cancel"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: handleSaveConsignmentDetails,
      disabled: savingLrEdit,
      className: "px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-500/20 transition cursor-pointer disabled:opacity-50"
    },
    savingLrEdit ? "Saving..." : "Save & Update LR"
  )))), viewingPodDoc && (() => {
  const docFiles = (viewingPodDoc.files && viewingPodDoc.files.length > 0)
    ? viewingPodDoc.files
    : (viewingPodDoc.url ? [viewingPodDoc.url] : []);
  const activeIdx = Math.max(0, Math.min(viewingPodDoc.activeIndex || 0, Math.max(0, docFiles.length - 1)));
  const currentFile = docFiles[activeIdx] || null;
  const isCurrentUrl = currentFile && (currentFile.startsWith("http://") || currentFile.startsWith("https://") || currentFile.startsWith("blob:"));
  const currentFileUrl = isCurrentUrl ? currentFile : (currentFile && viewingPodDoc.trip ? pb.files.getUrl(viewingPodDoc.trip, currentFile) : viewingPodDoc.url);
  const isPdf = currentFileUrl && currentFileUrl.toLowerCase().split("?")[0].endsWith(".pdf");

  return /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200" },
    /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900 border border-slate-800 flex flex-col shadow-2xl overflow-hidden transition-all duration-200 " + (podFullscreen ? "fixed inset-0 w-screen h-screen rounded-none max-w-none max-h-none" : "rounded-2xl w-[96vw] max-w-5xl h-[92vh] max-h-[92vh]") },
      /* Header */
      /* @__PURE__ */ React.createElement("div", { className: "px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0" },
        /* @__PURE__ */ React.createElement("div", { className: "min-w-0" },
          /* @__PURE__ */ React.createElement("h3", { className: "font-bold text-white text-sm flex items-center gap-2" },
            /* @__PURE__ */ React.createElement(FileCheckIcon, { className: "w-4 h-4 text-emerald-400 shrink-0" }),
            /* @__PURE__ */ React.createElement("span", { className: "truncate" }, "Proof of Delivery (POD) - " + viewingPodDoc.tripId),
            docFiles.length > 1 ? /* @__PURE__ */ React.createElement("span", { className: "px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0" }, "Page " + (activeIdx + 1) + " of " + docFiles.length) : null
          ),
          /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-400 mt-0.5 truncate" },
            "Truck: ", viewingPodDoc.truck, " \u2022 Client: ", viewingPodDoc.client
          )
        ),
        /* Interactive Viewer Toolbar */
        /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 shrink-0" },
          !isPdf && currentFileUrl ? /* @__PURE__ */ React.createElement("div", { className: "flex items-center bg-slate-800/90 border border-slate-700/70 rounded-xl p-0.5" },
            /* @__PURE__ */ React.createElement("button", {
              onClick: () => setPodZoom(z => Math.max(0.5, Number((z - 0.25).toFixed(2)))),
              className: "px-2 py-1 text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg cursor-pointer",
              title: "Zoom Out"
            }, "\u2212"),
            /* @__PURE__ */ React.createElement("button", {
              onClick: () => { setPodZoom(1); setPodRotate(0); },
              className: "px-2 py-1 text-[11px] font-mono text-amber-300 hover:text-white cursor-pointer",
              title: "Fit to Screen (Reset)"
            }, Math.round(podZoom * 100) + "%"),
            /* @__PURE__ */ React.createElement("button", {
              onClick: () => setPodZoom(z => Math.min(2.5, Number((z + 0.25).toFixed(2)))),
              className: "px-2 py-1 text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg cursor-pointer",
              title: "Zoom In"
            }, "+")
          ) : null,
          !isPdf && currentFileUrl ? /* @__PURE__ */ React.createElement("button", {
            onClick: () => setPodRotate(r => (r + 90) % 360),
            className: "px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:text-white rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700/70 transition cursor-pointer",
            title: "Rotate 90\xB0"
          }, "\u21BB Rotate") : null,
          /* @__PURE__ */ React.createElement("button", {
            onClick: () => setPodFullscreen(f => !f),
            className: "px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:text-white rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700/70 transition cursor-pointer",
            title: podFullscreen ? "Exit Fullscreen" : "Fullscreen"
          }, podFullscreen ? "\u2922 Exit" : "\u26F6 Full"),
          /* @__PURE__ */ React.createElement("button", {
            onClick: () => { setViewingPodDoc(null); setPodZoom(1); setPodRotate(0); setPodFullscreen(false); },
            className: "p-1.5 text-slate-400 hover:text-white rounded-xl bg-slate-800 hover:bg-rose-600/30 border border-slate-700/70 transition cursor-pointer"
          }, /* @__PURE__ */ React.createElement(CloseIcon, { className: "w-4 h-4" }))
        )
      ),

      /* Preview Content Area */
      /* @__PURE__ */ React.createElement("div", { className: "relative p-3 overflow-auto flex-1 min-h-0 flex items-center justify-center bg-black/80" },
        (!currentFileUrl || currentFileUrl.endsWith("/")) ? (
          /* @__PURE__ */ React.createElement("div", { className: "text-center p-8 text-slate-400" },
            /* @__PURE__ */ React.createElement("p", { className: "font-bold text-amber-400 text-sm" }, "No Document Uploaded"),
            /* @__PURE__ */ React.createElement("p", { className: "text-xs mt-1 mb-4" }, "This shipment has not had a signed POD file uploaded yet."),
            viewingPodDoc.trip ? /* @__PURE__ */ React.createElement("label", {
              className: "px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs cursor-pointer inline-flex items-center gap-1.5 transition shadow"
            },
              /* @__PURE__ */ React.createElement(UploadIcon, { className: "w-4 h-4" }),
              /* @__PURE__ */ React.createElement("span", null, uploadingTripId === viewingPodDoc.trip.id ? "Compressing & Uploading..." : "Upload POD Pages"),
              /* @__PURE__ */ React.createElement("input", {
                type: "file",
                multiple: true,
                accept: "image/*,application/pdf",
                className: "hidden",
                onChange: (e) => handleUploadPod(e, viewingPodDoc.trip.id, false)
              })
            ) : null
          )
        ) : isPdf ? (
          /* @__PURE__ */ React.createElement("iframe", {
            src: currentFileUrl,
            className: "w-full h-full rounded-xl border border-slate-800",
            title: "POD PDF Document"
          })
        ) : (
          /* @__PURE__ */ React.createElement("img", {
            src: currentFileUrl,
            alt: "Signed POD",
            style: {
              transform: "scale(" + podZoom + ") rotate(" + podRotate + "deg)",
              transformOrigin: "center center",
              maxHeight: podZoom === 1 ? (podFullscreen ? "calc(100vh - 150px)" : "calc(92vh - 165px)") : "none"
            },
            className: "w-auto max-w-full rounded-lg shadow-2xl border border-slate-800 object-contain transition-transform duration-200 select-none"
          })
        ),

        /* Previous / Next Overlay Navigation Buttons */
        docFiles.length > 1 ? /* @__PURE__ */ React.createElement(React.Fragment, null,
          /* @__PURE__ */ React.createElement("button", {
            onClick: () => setViewingPodDoc({ ...viewingPodDoc, activeIndex: Math.max(0, activeIdx - 1) }),
            disabled: activeIdx === 0,
            className: "absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white border border-slate-700 shadow-xl disabled:opacity-20 cursor-pointer transition text-xs font-bold",
            title: "Previous Page"
          }, "\u25C0"),
          /* @__PURE__ */ React.createElement("button", {
            onClick: () => setViewingPodDoc({ ...viewingPodDoc, activeIndex: Math.min(docFiles.length - 1, activeIdx + 1) }),
            disabled: activeIdx === docFiles.length - 1,
            className: "absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white border border-slate-700 shadow-xl disabled:opacity-20 cursor-pointer transition text-xs font-bold",
            title: "Next Page"
          }, "\u25B6")
        ) : null
      ),

      /* Multi-page Thumbnail Bar with individual delete (one-by-one) */
      docFiles.length >= 1 ? /* @__PURE__ */ React.createElement("div", { className: "px-4 py-2 bg-slate-950 border-t border-slate-800 flex items-center gap-2 overflow-x-auto" },
        docFiles.map((file, idx) => {
          const thumbIsActive = idx === activeIdx;
          const thumbIsPdf = file && file.toLowerCase().endsWith(".pdf");
          const canDeleteThumb = viewingPodDoc.trip && file && !(typeof file === "string" && file.startsWith("http"));
          return /* @__PURE__ */ React.createElement("div", {
            key: idx,
            className: "inline-flex items-center rounded-lg border transition " + (
              thumbIsActive
                ? "bg-amber-500/20 border-amber-400 text-amber-300 ring-1 ring-amber-400/40"
                : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
            )
          },
            /* @__PURE__ */ React.createElement("button", {
              type: "button",
              onClick: () => setViewingPodDoc({ ...viewingPodDoc, activeIndex: idx }),
              className: "px-2.5 py-1.5 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer",
              title: "View Page " + (idx + 1)
            },
              /* @__PURE__ */ React.createElement("span", null, "Page " + (idx + 1)),
              thumbIsPdf ? /* @__PURE__ */ React.createElement("span", { className: "text-[9px] text-rose-400 uppercase font-mono" }, "PDF") : null
            ),
            canDeleteThumb ? /* @__PURE__ */ React.createElement("button", {
              type: "button",
              onClick: (ev) => { ev.stopPropagation(); handleDeletePodPage(viewingPodDoc.trip, file); },
              className: "pr-2 pl-1 py-1.5 text-rose-400 hover:text-rose-300 text-xs font-bold cursor-pointer",
              title: "Delete Page " + (idx + 1)
            }, "\u2715") : null
          );
        })
      ) : null,

      /* Footer Actions */
      /* @__PURE__ */ React.createElement("div", { className: "p-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-2 flex-wrap" },
        /* Left: Delete & Attach More */
        /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" },
          (viewingPodDoc.trip && currentFile && !isCurrentUrl) ? /* @__PURE__ */ React.createElement("button", {
            onClick: () => handleDeletePodPage(viewingPodDoc.trip, currentFile),
            className: "px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-semibold rounded-xl text-xs flex items-center gap-1 transition cursor-pointer",
            title: "Delete current page"
          },
            /* @__PURE__ */ React.createElement("span", null, "\uD83D\uDDD1"),
            /* @__PURE__ */ React.createElement("span", null, "Delete Page")
          ) : null,
          viewingPodDoc.trip ? /* @__PURE__ */ React.createElement("label", {
            className: "px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-semibold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer",
            title: "Attach more pages (auto-compressed)"
          },
            /* @__PURE__ */ React.createElement(UploadIcon, { className: "w-3.5 h-3.5" }),
            /* @__PURE__ */ React.createElement("span", null, uploadingTripId === viewingPodDoc.trip.id ? "Compressing & Attaching..." : "+ Attach More"),
            /* @__PURE__ */ React.createElement("input", {
              type: "file",
              multiple: true,
              accept: "image/*,application/pdf",
              className: "hidden",
              onChange: (e) => handleUploadPod(e, viewingPodDoc.trip.id, false)
            })
          ) : null
        ),

        /* Right: Download & Close */
        /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" },
          currentFileUrl ? /* @__PURE__ */ React.createElement("a", {
            href: currentFileUrl,
            target: "_blank",
            rel: "noopener noreferrer",
            download: true,
            className: "px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
          },
            /* @__PURE__ */ React.createElement(DownloadIcon, { className: "w-3.5 h-3.5" }),
            /* @__PURE__ */ React.createElement("span", null, docFiles.length > 1 ? ("Download Page " + (activeIdx + 1)) : "Download File")
          ) : null,
          /* @__PURE__ */ React.createElement(Button, {
            variant: "outline",
            onClick: () => setViewingPodDoc(null),
            className: "rounded-xl border-slate-700 text-slate-300"
          }, "Close Preview")
        )
      )
    )
  );
})(), isCreatingLr && /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200" }, /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden" }, /* @__PURE__ */ React.createElement("div", { className: "p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", { className: "font-bold text-white text-base flex items-center gap-2" }, /* @__PURE__ */ React.createElement(FileTextIcon, { className: "w-5 h-5 text-amber-400" }), /* @__PURE__ */ React.createElement("span", null, "Issue New Lorry Receipt / Consignment Note")), /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-400 mt-0.5" }, "Generate official transporter consignment note (LR / Bilty) with automated tracking")), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => setIsCreatingLr(false),
      className: "p-1 text-slate-400 hover:text-white rounded-lg bg-slate-800 hover:bg-slate-700 transition cursor-pointer"
    },
    /* @__PURE__ */ React.createElement(CloseIcon, { className: "w-4 h-4" })
  )), /* @__PURE__ */ React.createElement("form", { onSubmit: handleSubmitCreateLr, className: "p-5 space-y-4 overflow-y-auto text-xs" }, /* @__PURE__ */ React.createElement("div", { className: "p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2" }, /* @__PURE__ */ React.createElement("label", { className: "font-bold text-slate-300 block" }, "Link to Existing Trip Log (Optional - auto-fills details):"), /* @__PURE__ */ React.createElement(
    "select",
    {
      value: createForm.selectedTripId,
      onChange: (e) => handleSelectTripForLr(e.target.value),
      className: "w-full bg-slate-900 border border-slate-700 text-slate-100 rounded-xl p-2.5 outline-none font-mono text-xs focus:border-amber-500 cursor-pointer"
    },
    /* @__PURE__ */ React.createElement("option", { value: "" }, "-- Choose active trip from fleet register (or create standalone) --"),
    trips.slice(0, 30).map((t) => /* @__PURE__ */ React.createElement("option", { key: t.id, value: t.id }, t.trip_id || t.id.slice(0, 8), " \u2022 ", t.truck_number || "Truck", " \u2022 ", getClientName(t), " \u2022 ", formatRoute(t), " (", formatTripDate(t.date), ")"))
  )), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "font-semibold text-slate-400 block mb-1" }, "LR Number *"), /* @__PURE__ */ React.createElement(
    Input,
    {
      required: true,
      value: createForm.lrNumber,
      onChange: (e) => setCreateForm({ ...createForm, lrNumber: e.target.value }),
      placeholder: "e.g. JBC/26-27/1001",
      className: "bg-slate-950 border-slate-800 text-amber-400 font-mono font-bold"
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "font-semibold text-slate-400 block mb-1" }, "E-Way Bill Number"), /* @__PURE__ */ React.createElement(
    Input,
    {
      value: createForm.ewayBill,
      onChange: (e) => setCreateForm({ ...createForm, ewayBill: e.target.value }),
      placeholder: "e.g. 3412-8901-4521",
      className: "bg-slate-950 border-slate-800 text-slate-100 font-mono"
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "font-semibold text-slate-400 block mb-1" }, "Client / Bill-To Party *"), /* @__PURE__ */ React.createElement(
    "select",
    {
      value: createForm.clientId,
      onChange: (e) => {
        const selId = e.target.value;
        const cl = clientMap[selId];
        const name = cl ? cl.company_name && cl.company_name !== "-" ? cl.company_name : cl.client_name || cl.name : "";
        setCreateForm({
          ...createForm,
          clientId: selId,
          clientName: name,
          consignorName: name || createForm.consignorName
        });
      },
      className: "w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl p-2.5 outline-none text-xs focus:border-amber-500 cursor-pointer"
    },
    /* @__PURE__ */ React.createElement("option", { value: "" }, "-- Select Client from Master --"),
    clientList.map((c) => {
      const name = c.company_name && c.company_name.trim() !== "-" ? c.company_name : c.client_name || c.name || "Client";
      return /* @__PURE__ */ React.createElement("option", { key: c.id, value: c.id }, name, " ", clientRequiresPod(c) ? "\u2605 (POD Required)" : "");
    })
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "font-semibold text-slate-400 block mb-1" }, "Truck Number *"), /* @__PURE__ */ React.createElement(
    Input,
    {
      required: true,
      value: createForm.truckNumber,
      onChange: (e) => setCreateForm({ ...createForm, truckNumber: e.target.value }),
      placeholder: "e.g. TG12U2637",
      className: "bg-slate-950 border-slate-800 text-slate-100 font-mono"
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "font-semibold text-slate-400 block mb-1" }, "Driver Name"), /* @__PURE__ */ React.createElement(
    Input,
    {
      value: createForm.driverName,
      onChange: (e) => setCreateForm({ ...createForm, driverName: e.target.value }),
      placeholder: "e.g. Suresh Edlai",
      className: "bg-slate-950 border-slate-800 text-slate-100"
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "font-semibold text-slate-400 block mb-1" }, "Driver Phone"), /* @__PURE__ */ React.createElement(
    Input,
    {
      value: createForm.driverPhone,
      onChange: (e) => setCreateForm({ ...createForm, driverPhone: e.target.value }),
      placeholder: "e.g. +91 98480 12345",
      className: "bg-slate-950 border-slate-800 text-slate-100 font-mono"
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "font-semibold text-slate-400 block mb-1" }, "Origin City / Depot *"), /* @__PURE__ */ React.createElement(
    Input,
    {
      required: true,
      value: createForm.origin,
      onChange: (e) => setCreateForm({ ...createForm, origin: e.target.value }),
      placeholder: "e.g. Hyderabad",
      className: "bg-slate-950 border-slate-800 text-slate-100"
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "font-semibold text-slate-400 block mb-1" }, "Destination City / Terminal *"), /* @__PURE__ */ React.createElement(
    Input,
    {
      required: true,
      value: createForm.destination,
      onChange: (e) => setCreateForm({ ...createForm, destination: e.target.value }),
      placeholder: "e.g. Warangal",
      className: "bg-slate-950 border-slate-800 text-slate-100"
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "font-semibold text-slate-400 block mb-1" }, "Consignor (Shipper Name)"), /* @__PURE__ */ React.createElement(
    Input,
    {
      value: createForm.consignorName,
      onChange: (e) => setCreateForm({ ...createForm, consignorName: e.target.value }),
      placeholder: "e.g. ITC Limited",
      className: "bg-slate-950 border-slate-800 text-slate-100"
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "font-semibold text-slate-400 block mb-1" }, "Consignee (Receiver Name)"), /* @__PURE__ */ React.createElement(
    Input,
    {
      value: createForm.consigneeName,
      onChange: (e) => setCreateForm({ ...createForm, consigneeName: e.target.value }),
      placeholder: "e.g. Consignee Logistics Ltd",
      className: "bg-slate-950 border-slate-800 text-slate-100"
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-3.5" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "font-semibold text-slate-400 block mb-1" }, "Total Freight (\u20B9) *"), /* @__PURE__ */ React.createElement(
    Input,
    {
      required: true,
      type: "number",
      value: createForm.freight,
      onChange: (e) => setCreateForm({ ...createForm, freight: e.target.value }),
      placeholder: "12500",
      className: "bg-slate-950 border-slate-800 text-emerald-400 font-mono font-bold"
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "font-semibold text-slate-400 block mb-1" }, "Total Packages"), /* @__PURE__ */ React.createElement(
    Input,
    {
      value: createForm.packagesCount,
      onChange: (e) => setCreateForm({ ...createForm, packagesCount: e.target.value }),
      placeholder: "10",
      className: "bg-slate-950 border-slate-800 text-slate-100 font-mono"
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "font-semibold text-slate-400 block mb-1" }, "Weight (Kg)"), /* @__PURE__ */ React.createElement(
    Input,
    {
      value: createForm.weightKg,
      onChange: (e) => setCreateForm({ ...createForm, weightKg: e.target.value }),
      placeholder: "4500",
      className: "bg-slate-950 border-slate-800 text-slate-100 font-mono"
    }
  ))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "font-semibold text-slate-400 block mb-1" }, "Goods Description"), /* @__PURE__ */ React.createElement(
    Input,
    {
      value: createForm.goodsDescription,
      onChange: (e) => setCreateForm({ ...createForm, goodsDescription: e.target.value }),
      placeholder: "e.g. Industrial Materials, Tobacco, FMCG Products",
      className: "bg-slate-950 border-slate-800 text-slate-100"
    }
  )), /* @__PURE__ */ React.createElement("div", { className: "pt-3 border-t border-slate-800 flex items-center justify-end gap-2" }, /* @__PURE__ */ React.createElement(
    Button,
    {
      type: "button",
      variant: "outline",
      onClick: () => setIsCreatingLr(false),
      className: "rounded-xl border-slate-700 text-slate-300"
    },
    "Cancel"
  ), /* @__PURE__ */ React.createElement(
    Button,
    {
      type: "submit",
      className: "rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold cursor-pointer"
    },
    "Create & Issue LR"
  ))))), courierModalTrip && /* @__PURE__ */ React.createElement("div", {
  className: "fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4",
  style: { zIndex: 99999 }
}, /* @__PURE__ */ React.createElement("div", {
  className: "bg-[#0b141a] border border-blue-500/30 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl text-slate-100 font-sans"
},
  /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between border-b border-slate-800 pb-3" },
    /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2.5" },
      /* @__PURE__ */ React.createElement("div", { className: "w-9 h-9 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center text-lg" }, "🚚"),
      /* @__PURE__ */ React.createElement("div", null,
        /* @__PURE__ */ React.createElement("h3", { className: "font-black text-white text-base" }, "Log POD Courier Dispatch"),
        /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-400 mt-0.5" },
          "Trip: ", /* @__PURE__ */ React.createElement("span", { className: "font-mono font-bold text-amber-400" }, courierModalTrip.trip_id || courierModalTrip.id?.slice(0, 8)),
          " • Truck: ", /* @__PURE__ */ React.createElement("span", { className: "font-mono text-slate-200" }, courierModalTrip.truck_number),
          " • Client: ", /* @__PURE__ */ React.createElement("span", { className: "font-semibold text-emerald-400" }, getClientName(courierModalTrip))
        )
      )
    ),
    /* @__PURE__ */ React.createElement("button", {
      type: "button",
      onClick: () => setCourierModalTrip(null),
      className: "w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-sm font-bold cursor-pointer"
    }, "✕")
  ),
  
  (() => {
    const req = isTripPodRequired(courierModalTrip);
    const cName = getClientName(courierModalTrip);
    return req
      ? React.createElement("div", { className: "p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2 font-medium" },
          "⚠️ POD Required: Client '", cName, "' requires physical hard-copy POD. Log courier docket below."
        )
      : React.createElement("div", { className: "p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-400 text-xs flex items-center gap-2" },
          "ℹ️ POD Optional: Client '", cName, "' has 'POD Required' turned OFF. Physical couriering is not mandatory."
        );
  })(),
  
  /* @__PURE__ */ React.createElement("div", { className: "space-y-2 p-3 rounded-2xl bg-slate-900/70 border border-slate-800" },
    /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-2" },
      /* @__PURE__ */ React.createElement("label", { className: "text-xs font-bold text-slate-200 flex items-center gap-1.5" }, "📍 Select POD Delivery Address:"),
      /* @__PURE__ */ React.createElement("button", {
        type: "button",
        onClick: () => {
          const cl = getClientForTrip(courierModalTrip);
          const cName = getClientName(courierModalTrip);
          setNewCourierAddr({
            title: "",
            company_name: cName,
            attention_to: "Billing & POD Clearance Desk",
            contact_person: cl?.contact_person || "",
            phone: cl?.phone || "",
            address_line1: "",
            address_line2: "",
            city: "",
            state: "",
            pincode: "",
            is_default: courierAddresses.filter(a => !a.is_profile_fallback).length === 0
          });
          setShowAddCourierAddr(!showAddCourierAddr);
        },
        className: "text-[11px] font-bold text-amber-400 hover:text-amber-300 cursor-pointer"
      }, showAddCourierAddr ? "✕ Close" : "+ Add New Address")
    ),
    showAddCourierAddr ? /* @__PURE__ */ React.createElement("div", { className: "space-y-2 pt-2 border-t border-slate-800" },
      /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-2" },
        /* @__PURE__ */ React.createElement("input", {
          type: "text",
          placeholder: "Label (e.g. Bangalore Branch)",
          value: newCourierAddr.title,
          onChange: (e) => setNewCourierAddr({ ...newCourierAddr, title: e.target.value }),
          className: "h-8 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
        }),
        /* @__PURE__ */ React.createElement("input", {
          type: "text",
          placeholder: "Mobile / Phone Number *",
          value: newCourierAddr.phone,
          onChange: (e) => setNewCourierAddr({ ...newCourierAddr, phone: e.target.value }),
          className: "h-8 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
        })
      ),
      /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-2" },
        /* @__PURE__ */ React.createElement("input", {
          type: "text",
          placeholder: "Attention / Desk",
          value: newCourierAddr.attention_to,
          onChange: (e) => setNewCourierAddr({ ...newCourierAddr, attention_to: e.target.value }),
          className: "h-8 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
        }),
        /* @__PURE__ */ React.createElement("input", {
          type: "text",
          placeholder: "Contact Person",
          value: newCourierAddr.contact_person,
          onChange: (e) => setNewCourierAddr({ ...newCourierAddr, contact_person: e.target.value }),
          className: "h-8 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
        })
      ),
      /* @__PURE__ */ React.createElement("input", {
        type: "text",
        placeholder: "Address Line 1 *",
        value: newCourierAddr.address_line1,
        onChange: (e) => setNewCourierAddr({ ...newCourierAddr, address_line1: e.target.value }),
        className: "w-full h-8 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
      }),
      /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-3 gap-2" },
        /* @__PURE__ */ React.createElement("input", {
          type: "text",
          placeholder: "City *",
          value: newCourierAddr.city,
          onChange: (e) => setNewCourierAddr({ ...newCourierAddr, city: e.target.value }),
          className: "h-8 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
        }),
        /* @__PURE__ */ React.createElement("input", {
          type: "text",
          placeholder: "State",
          value: newCourierAddr.state,
          onChange: (e) => setNewCourierAddr({ ...newCourierAddr, state: e.target.value }),
          className: "h-8 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
        }),
        /* @__PURE__ */ React.createElement("input", {
          type: "text",
          placeholder: "Pincode",
          value: newCourierAddr.pincode,
          onChange: (e) => setNewCourierAddr({ ...newCourierAddr, pincode: e.target.value }),
          className: "h-8 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
        })
      ),
      /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between pt-1" },
        /* @__PURE__ */ React.createElement("label", { className: "flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer" },
          /* @__PURE__ */ React.createElement("input", {
            type: "checkbox",
            checked: newCourierAddr.is_default,
            onChange: (e) => setNewCourierAddr({ ...newCourierAddr, is_default: e.target.checked })
          }),
          "Make Default"
        ),
        /* @__PURE__ */ React.createElement("button", {
          type: "button",
          disabled: savingNewCourierAddr,
          onClick: handleSaveQuickCourierAddress,
          className: "px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
        }, savingNewCourierAddr ? "Saving..." : "Save & Select")
      )
    ) : loadingCourierAddresses ? /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-400" }, "Loading client POD addresses...") : courierAddresses.length === 0 ? /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-400" }, "No saved addresses found. Click + Add New Address above.") : /* @__PURE__ */ React.createElement("div", { className: "space-y-1.5 max-h-40 overflow-y-auto pr-1" },
      courierAddresses.map(addr => {
        const isSelected = selectedCourierAddressId === addr.id;
        return /* @__PURE__ */ React.createElement("div", {
          key: addr.id,
          onClick: () => handleSelectCourierAddress(addr),
          className: "p-2.5 rounded-xl border cursor-pointer transition text-xs flex items-start gap-2.5 " + (isSelected ? "bg-blue-500/15 border-blue-500 text-white" : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600")
        },
          /* @__PURE__ */ React.createElement("input", {
            type: "radio",
            name: "pod_courier_addr",
            checked: isSelected,
            onChange: () => handleSelectCourierAddress(addr),
            className: "mt-0.5 accent-blue-500 cursor-pointer"
          }),
          /* @__PURE__ */ React.createElement("div", { className: "min-w-0 flex-1 space-y-0.5" },
            /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-1.5 flex-wrap" },
              /* @__PURE__ */ React.createElement("span", { className: "font-bold text-white" }, addr.title || addr.company_name),
              addr.is_default ? /* @__PURE__ */ React.createElement("span", { className: "px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-bold uppercase" }, "Default") : null
            ),
            /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-slate-300 leading-snug" },
              [addr.address_line1, addr.address_line2, addr.city, addr.state].filter(Boolean).join(", ") + (addr.pincode ? " - " + addr.pincode : "")
            ),
            addr.phone ? /* @__PURE__ */ React.createElement("p", { className: "text-[11px] font-mono font-bold text-emerald-400" }, "📞 " + addr.phone + (addr.contact_person ? " • " + addr.contact_person : "")) : null
          )
        );
      })
    )
  ),

  /* @__PURE__ */ React.createElement("div", { className: "p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 space-y-2.5" },
    /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-2 flex-wrap" },
      /* @__PURE__ */ React.createElement("div", null,
        /* @__PURE__ */ React.createElement("span", { className: "text-xs font-extrabold text-indigo-300 block" }, "🚀 Shiprocket Auto-Dispatch & AWB"),
        /* @__PURE__ */ React.createElement("span", { className: "text-[10px] text-slate-400 block" }, "Compare live courier rates, auto-generate AWB & download label PDF"),
        /* @__PURE__ */ React.createElement("span", { className: "text-[10px] font-bold text-amber-300 mt-0.5 block" }, "POD Pending Balance (Shiprocket Declared Value): ", (() => { const b = getFreightCharges(courierModalTrip).balance; return b > 0 ? "\u20B9" + b.toLocaleString("en-IN") : "Settled (\u20B91 min)"; })())
      ),
      /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2 flex-wrap" },
        (srBookedLabelUrl || courierModalTrip?.shiprocket_shipment_id) ? /* @__PURE__ */ React.createElement("button", {
          type: "button",
          onClick: () => handlePrintShiprocketLabel(courierModalTrip, srBookedLabelUrl),
          disabled: srLoadingLabel,
          className: "px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold cursor-pointer disabled:opacity-50"
        }, srLoadingLabel ? "Loading Label..." : "🖨️ Official Label PDF") : null,
        (courierModalTrip?.shiprocket_awb || courierForm.awb) ? /* @__PURE__ */ React.createElement("button", {
          type: "button",
          onClick: () => handleOpenLiveTrack({ ...courierModalTrip, pod_courier_awb: courierForm.awb || courierModalTrip?.pod_courier_awb }),
          className: "px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-[11px] font-bold cursor-pointer"
        }, "🛰️ Live Track") : null,
        (courierModalTrip?.shiprocket_order_id && !courierForm.isDelivered) ? /* @__PURE__ */ React.createElement("button", {
          type: "button",
          onClick: handleCancelShiprocket,
          disabled: srCancelling,
          className: "px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[11px] font-bold cursor-pointer disabled:opacity-50"
        }, srCancelling ? "Cancelling..." : "Cancel SR") : null,
        /* @__PURE__ */ React.createElement("button", {
          type: "button",
          onClick: handleCheckShiprocketRates,
          disabled: srLoadingRates || srBooking,
          className: "px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
        }, srLoadingRates ? "Checking..." : "Check Live Rates")
      )
    ),
    srError ? /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-rose-400 font-medium" }, srError) : null,
    srRates.length > 0 ? /* @__PURE__ */ React.createElement("div", { className: "space-y-2" },
      /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-32 overflow-y-auto pr-1" },
        srRates.map(c => {
          const isSel = srSelectedCourierId === c.courier_company_id;
          return /* @__PURE__ */ React.createElement("button", {
            key: c.courier_company_id,
            type: "button",
            onClick: () => setSrSelectedCourierId(c.courier_company_id),
            className: "p-2 rounded-lg border text-left text-[11px] transition cursor-pointer flex items-center justify-between gap-2 " + (isSel ? "bg-indigo-600/30 border-indigo-400 text-white" : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600")
          },
            /* @__PURE__ */ React.createElement("div", { className: "min-w-0" },
              /* @__PURE__ */ React.createElement("div", { className: "font-bold truncate" }, c.courier_name, c.recommended ? " ★" : ""),
              /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-slate-400" }, c.estimated_delivery_days ? ("ETA: " + c.estimated_delivery_days + "d") : (c.etd || "Standard"))
            ),
            /* @__PURE__ */ React.createElement("span", { className: "font-mono font-extrabold text-emerald-400 shrink-0" }, "₹" + Math.round(c.rate))
          );
        })
      ),
      /* @__PURE__ */ React.createElement("button", {
        type: "button",
        onClick: handleBookShiprocket,
        disabled: srBooking || !srSelectedCourierId,
        className: "w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
      }, srBooking ? "Booking & Generating AWB..." : "⚡ Book via Shiprocket & Generate AWB")
    ) : null
  ),

  /* @__PURE__ */ React.createElement("div", { className: "space-y-1.5" },
    /* @__PURE__ */ React.createElement("label", { className: "text-xs font-bold text-slate-300 block" }, "Courier Company:"),
    /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap gap-1.5" },
      ["DTDC", "Trackon", "Professional", "BlueDart", "Delhivery", "Speed Post", "Hand Delivery"].map(p =>
        /* @__PURE__ */ React.createElement("button", {
          key: p,
          type: "button",
          onClick: () => setCourierForm({ ...courierForm, partner: p }),
          className: "px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer " + (courierForm.partner === p ? "bg-blue-600 text-white shadow-md scale-105" : "bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800")
        }, p)
      )
    )
  ),
  
  /* @__PURE__ */ React.createElement("div", { className: "space-y-1.5" },
    /* @__PURE__ */ React.createElement("label", { className: "text-xs font-bold text-slate-300 block" }, "Docket / AWB Tracking Number:"),
    /* @__PURE__ */ React.createElement("input", {
      type: "text",
      value: courierForm.awb,
      onChange: (e) => setCourierForm({ ...courierForm, awb: e.target.value }),
      placeholder: "e.g. D123456789 / 76543210",
      className: "w-full h-9 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
    }),
    courierForm.awb.trim() ? /* @__PURE__ */ React.createElement("p", { className: "text-[11px] text-blue-400 font-mono" },
      "Live tracking link will be generated automatically for " + courierForm.partner
    ) : null
  ),
  
  /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3" },
    /* @__PURE__ */ React.createElement("div", { className: "space-y-1" },
      /* @__PURE__ */ React.createElement("label", { className: "text-xs font-bold text-slate-300 block" }, "Dispatch Date:"),
      /* @__PURE__ */ React.createElement("input", {
        type: "date",
        value: courierForm.date,
        onChange: (e) => setCourierForm({ ...courierForm, date: e.target.value }),
        className: "w-full h-8 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono focus:outline-none"
      })
    ),
    /* @__PURE__ */ React.createElement("div", { className: "space-y-1" },
      /* @__PURE__ */ React.createElement("label", { className: "text-xs font-bold text-slate-300 block" }, "Billing Desk / Attention:"),
      /* @__PURE__ */ React.createElement("input", {
        type: "text",
        value: courierForm.recipient,
        onChange: (e) => setCourierForm({ ...courierForm, recipient: e.target.value }),
        placeholder: "e.g. Regional Billing Desk",
        className: "w-full h-8 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none"
      })
    )
  ),
  
  /* @__PURE__ */ React.createElement("label", { className: "flex items-center gap-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer text-xs" },
    /* @__PURE__ */ React.createElement("input", {
      type: "checkbox",
      checked: courierForm.isDelivered,
      onChange: (e) => setCourierForm({ ...courierForm, isDelivered: e.target.checked }),
      className: "rounded border-slate-700 text-emerald-500 focus:ring-0"
    }),
    /* @__PURE__ */ React.createElement("span", { className: "text-slate-200 font-medium" }, "Mark as officially received/acknowledged by client billing desk")
  ),
  
  /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-2 pt-2 border-t border-slate-800" },
    /* @__PURE__ */ React.createElement("button", {
      type: "button",
      onClick: () => handleSendCourierWhatsApp(courierModalTrip, courierForm),
      disabled: !courierForm.awb.trim(),
      className: "px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
    }, "📲 WhatsApp Client Notice"),
    /* @__PURE__ */ React.createElement("button", {
      type: "button",
      onClick: () => handlePrintCourierSlip(courierModalTrip, courierForm),
      className: "px-3 py-2 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 text-blue-400 border border-blue-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
    }, "🖨️ Print Address Slip"),
    
    /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" },
      /* @__PURE__ */ React.createElement("button", {
        type: "button",
        onClick: () => setCourierModalTrip(null),
        className: "px-3 py-2 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
      }, "Cancel"),
      /* @__PURE__ */ React.createElement("button", {
        type: "button",
        onClick: handleSaveCourier,
        disabled: savingCourier,
        className: "px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-md shadow-blue-600/30 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
      }, savingCourier ? "Saving..." : "💾 Save Courier Details")
    )
  )
)),
editLrTrip && /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4" }, /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl" }, /* @__PURE__ */ React.createElement("h3", { className: "font-bold text-white text-base" }, "Edit Lorry Receipt (LR) #"), /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-400" }, "Trip: ", /* @__PURE__ */ React.createElement("span", { className: "font-mono text-slate-200" }, editLrTrip.trip_id || editLrTrip.id), " \u2022 Truck: ", /* @__PURE__ */ React.createElement("span", { className: "font-mono text-slate-200" }, editLrTrip.truck_number)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "text-xs text-slate-400 block mb-1.5 font-medium" }, "New LR Number:"), /* @__PURE__ */ React.createElement(
    Input,
    {
      value: newLrNumber,
      onChange: (e) => setNewLrNumber(e.target.value),
      placeholder: "e.g. JBC/26-27/1234",
      className: "bg-slate-950 border-slate-700 font-mono text-amber-400 font-bold"
    }
  )), /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-end gap-2 pt-2" }, /* @__PURE__ */ React.createElement(
    Button,
    {
      variant: "outline",
      onClick: () => setEditLrTrip(null),
      className: "rounded-xl border-slate-700 text-slate-300"
    },
    "Cancel"
  ), /* @__PURE__ */ React.createElement(
    Button,
    {
      onClick: handleSaveLrNumber,
      className: "rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold cursor-pointer"
    },
    "Save LR Number"
  )))),
    liveTrackTrip && /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4" },
      /* @__PURE__ */ React.createElement("div", { className: "bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl" },
        /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between" },
          /* @__PURE__ */ React.createElement("div", null,
            /* @__PURE__ */ React.createElement("h3", { className: "font-black text-white text-base" }, "🛰️ Live Shiprocket POD Tracking"),
            /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-400 font-mono" },
              (liveTrackTrip.trip_id || liveTrackTrip.id) + " • " + (liveTrackTrip.truck_number || "") + " • AWB: " + (liveTrackTrip.shiprocket_awb || liveTrackTrip.pod_courier_awb || "")
            )
          ),
          /* @__PURE__ */ React.createElement("button", {
            type: "button",
            onClick: () => setLiveTrackTrip(null),
            className: "text-slate-400 hover:text-white text-sm font-bold px-2 py-1 cursor-pointer"
          }, "✕")
        ),
        liveTrackLoading ? /* @__PURE__ */ React.createElement("p", { className: "text-xs text-cyan-300 py-4 text-center" }, "Fetching live Shiprocket tracking scans...")
          : liveTrackData?.error ? /* @__PURE__ */ React.createElement("p", { className: "text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3" }, liveTrackData.error)
          : /* @__PURE__ */ React.createElement("div", { className: "space-y-3" },
            /* @__PURE__ */ React.createElement("div", { className: "p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs" },
              /* @__PURE__ */ React.createElement("span", { className: "text-slate-400" }, "Current Status"),
              /* @__PURE__ */ React.createElement("span", { className: "font-bold text-emerald-400" }, liveTrackData?.shipment_status || liveTrackTrip.shiprocket_last_status || "In Transit")
            ),
            liveTrackData?.etd ? /* @__PURE__ */ React.createElement("div", { className: "text-[11px] text-slate-400 font-mono" }, "Estimated Delivery: " + liveTrackData.etd) : null,
            /* @__PURE__ */ React.createElement("div", { className: "max-h-56 overflow-y-auto space-y-2 pr-1" },
              (liveTrackData?.activities || []).length === 0
                ? /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500" }, "No scan checkpoints recorded yet.")
                : liveTrackData.activities.map((act, idx) =>
                    /* @__PURE__ */ React.createElement("div", { key: idx, className: "p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-0.5" },
                      /* @__PURE__ */ React.createElement("div", { className: "font-semibold text-slate-200" }, act.activity || act.status),
                      /* @__PURE__ */ React.createElement("div", { className: "text-[10px] text-slate-400 font-mono flex justify-between" },
                        /* @__PURE__ */ React.createElement("span", null, act.location || ""),
                        /* @__PURE__ */ React.createElement("span", null, act.date || "")
                      )
                    )
                  )
            )
          ),
        /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-2 pt-2 border-t border-slate-800" },
          /* @__PURE__ */ React.createElement("a", {
            href: liveTrackData?.track_url || getCourierTrackingUrl(liveTrackTrip.pod_courier_partner || "Shiprocket", liveTrackTrip.shiprocket_awb || liveTrackTrip.pod_courier_awb),
            target: "_blank",
            rel: "noopener noreferrer",
            className: "px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
          }, "Open Shiprocket Portal ↗"),
          /* @__PURE__ */ React.createElement("button", {
            type: "button",
            onClick: () => setLiveTrackTrip(null),
            className: "px-3 py-2 rounded-xl border border-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
          }, "Close")
        )
      )
    ));
}
export { LorryReceiptsPodHubPage as default };
