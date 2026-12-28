function getTruckDocFiles(doc){if(!doc)return[];const l=[];if(Array.isArray(doc.files))doc.files.forEach(f=>{if(f&&typeof f=="string"&&f.trim())l.push(f.trim())});else if(typeof doc.files=="string"&&doc.files.trim())l.push(doc.files.trim());if(Array.isArray(doc.file))doc.file.forEach(f=>{if(f&&typeof f=="string"&&f.trim())l.push(f.trim())});else if(typeof doc.file=="string"&&doc.file.trim())l.push(doc.file.trim());if(typeof doc.back_file=="string"&&doc.back_file.trim())l.push(doc.back_file.trim());return Array.from(new Set(l)).slice(0,5)}
import{r as a,j as e,aH as ee,aU as He,an as Ue,d3 as it,aE as pe,b2 as ot,az as dt,bC as ct,ae as xt,al as Ee,a6 as mt,av as ut,ao as We,aq as pt,ak as ht,ar as ft,bF as gt,bs as bt,cz as Ve,b_ as jt,ag as yt,at as Nt,du as vt,bE as wt,bU as Le,cD as Be,a2 as Qe,a_ as qe,a0 as kt}from"./vendor-react-Bs5V2qFE.js";import{D as he,a as fe,b as ge,c as be,aj as _t,L as g,w as E,j as je,B as l,t as v,y as Je,z as Ge,A as X,E as I,F as Ye,G as p,l as me,p as U,k as Y,d as Ct,I as A,T as Xe,C as _,O as ue,S as ae,e as le,g as ne,h as ie,i as D,N as St,ao as Dt,J as At}from"./index-DLxf9dwO.js";import{S as It}from"./ShareFolderDialog-CNLSm76O.js";import{S as Et}from"./SendMailDialog-DwU-GlVi.js";import"./vendor-radix-BQCqNqg0.js";import"./vendor-pdf-DtmgLs_2.js";function Pt({isOpen:y,onClose:b,truck:r,qrToken:x}){const[j,m]=a.useState(!1);if(!r)return null;const R=`${window.location.origin}/v/${x||r.truck_number}${j?"?dl=1":""}`,o=`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(R)}`,z=()=>{const C=window.open("","_blank","width=800,height=900");if(!C){v.error("Please allow popups to print the QR Sticker");return}C.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Vehicle QR Security Sticker - ${r.truck_number}</title>
          <style>
            @page { size: auto; margin: 15mm; }
            body { 
              font-family: system-ui, -apple-system, blinkmacsystemfont, 'Segoe UI', Roboto, sans-serif; 
              margin: 0; 
              padding: 20px; 
              display: flex; 
              justify-content: center; 
              align-items: center; 
              background: #fff; 
              color: #000;
            }
            .sticker-card {
              width: 380px;
              border: 4px solid #000;
              border-radius: 24px;
              padding: 24px;
              text-align: center;
              background: #fff;
              box-shadow: 0 4px 20px rgba(0,0,0,0.15);
              box-sizing: border-box;
            }
            .header { 
              display: flex; 
              justify-content: space-between; 
              align-items: center; 
              border-bottom: 2px solid #000; 
              padding-bottom: 12px; 
              margin-bottom: 16px; 
            }
            .logo-badge { 
              background: #000; 
              color: #fff; 
              font-weight: 900; 
              padding: 6px 12px; 
              border-radius: 10px; 
              font-size: 14px; 
              display: inline-block;
            }
            .title { 
              font-weight: 900; 
              font-size: 14px; 
              letter-spacing: 1px; 
              text-transform: uppercase; 
              margin-top: 4px;
            }
            .sub { 
              font-size: 10px; 
              font-weight: 800; 
              color: #16a34a; 
              letter-spacing: 1px; 
            }
            .truck-num { 
              font-size: 32px; 
              font-weight: 900; 
              font-family: monospace; 
              letter-spacing: 2px; 
              margin: 12px 0 4px 0; 
            }
            .truck-model { 
              font-size: 12px; 
              font-weight: 600; 
              color: #374151; 
              margin-bottom: 16px; 
            }
            .qr-box { 
              border: 2px solid #000; 
              padding: 12px; 
              border-radius: 16px; 
              display: inline-block; 
              background: #fff; 
              margin-bottom: 12px; 
            }
            .qr-img { 
              width: 180px; 
              height: 180px; 
              display: block; 
            }
            .verify-badge { 
              font-size: 11px; 
              font-weight: 800; 
              font-family: monospace; 
              color: #16a34a; 
              margin-bottom: 16px; 
            }
            .inspection-box { 
              background: #f3f4f6; 
              border: 1px solid #d1d5db; 
              border-radius: 12px; 
              padding: 10px; 
              font-size: 11px; 
              margin-bottom: 16px; 
              line-height: 1.4;
            }
            .inspection-box strong { 
              display: block; 
              color: #d97706; 
              margin-bottom: 2px; 
            }
            .footer { 
              border-top: 2px solid #000; 
              padding-top: 10px; 
              display: flex; 
              justify-content: space-between; 
              font-size: 10px; 
              font-family: monospace; 
              font-weight: 700; 
            }
          </style>
        </head>
        <body>
          <div class="sticker-card">
            <div class="header">
              <div style="text-align:left;">
                <div class="logo-badge">JBC</div>
                <div class="title">JAI BHAVANI CARGO</div>
                <div class="sub">VERIFIED FLEET VEHICLE</div>
              </div>
              <div style="background:#16a34a; color:#fff; font-weight:800; padding:4px 8px; border-radius:6px; font-size:11px;">
                SECURITY PASS
              </div>
            </div>

            <div class="truck-num">${r.truck_number}</div>
            <div class="truck-model">${r.manufacturer||"Ashoke Leyland"} • ${r.truck_size||"32 FT Goods Carrier"}</div>

            <div class="qr-box">
              <img src="${o}" class="qr-img" />
            </div>
            <div class="verify-badge">✓ VERIFIED BY RTO & HIGHWAY PATROL</div>

            <div class="inspection-box">
              <strong>FOR RTO / TRAFFIC POLICE / TOLL INSPECTION</strong>
              Scan with smartphone camera to view Digital RC, Insurance, Fitness, Permit & Emergency Helpline
            </div>

            <div class="footer">
              <span>Pass ID: ${x||r.truck_number}</span>
              <span>24x7 Helpline: +91 7794072244</span>
            </div>
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 300);
            };
          <\/script>
        </body>
      </html>
    `),C.document.close()};return e.jsx(he,{open:y,onOpenChange:b,children:e.jsxs(fe,{className:"max-w-md max-h-[92vh] overflow-y-auto bg-card border-border shadow-2xl rounded-2xl p-4 font-sans scrollbar-none",children:[e.jsxs(ge,{className:"pb-2 border-b border-border/40",children:[e.jsxs(be,{className:"text-base font-extrabold flex items-center gap-2",children:[e.jsx(ee,{className:"w-4 h-4 text-primary"})," Official Windshield & Cabin QR Sticker"]}),e.jsx("p",{className:"text-[11px] text-muted-foreground",children:"Print and paste this tamper-resistant QR sticker on the truck's front windshield and side cabin doors."})]}),e.jsxs("div",{className:"mt-2 p-2 bg-primary/10 border border-primary/20 rounded-xl flex items-center justify-between",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx(_t,{id:"dl-permission-check",checked:j,onCheckedChange:C=>m(!!C)}),e.jsx(g,{htmlFor:"dl-permission-check",className:"text-[11px] font-extrabold cursor-pointer text-foreground",children:"Enable Document Downloads for End-Users"})]}),e.jsx(E,{variant:"outline",className:`text-[9px] font-mono ${j?"bg-emerald-500/20 text-emerald-400 border-emerald-500/40":"bg-slate-800 text-slate-400"}`,children:j?"Download":"View Only"})]}),e.jsx("div",{className:"py-2.5",children:e.jsxs("div",{className:"border-4 border-primary/80 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 text-white rounded-2xl p-4 shadow-xl relative overflow-hidden text-center space-y-3",children:[e.jsxs("div",{className:"flex items-center justify-between border-b border-white/10 pb-2",children:[e.jsxs("div",{className:"flex items-center gap-2 text-left",children:[e.jsx("div",{className:"p-1.5 bg-primary text-white rounded-lg font-black text-xs",children:"JBC"}),e.jsxs("div",{children:[e.jsx("div",{className:"text-xs font-extrabold tracking-wider uppercase",children:"JAI BHAVANI CARGO"}),e.jsx("div",{className:"text-[9px] text-emerald-400 font-bold uppercase tracking-widest",children:"VERIFIED FLEET VEHICLE"})]})]}),e.jsx(E,{className:"bg-emerald-500 text-white font-mono font-bold text-[10px] px-2 py-0.5",children:"SECURITY PASS"})]}),e.jsxs("div",{className:"py-0.5",children:[e.jsx("div",{className:"text-2xl font-black font-mono tracking-wider text-amber-400",children:r.truck_number}),e.jsxs("div",{className:"text-[11px] text-slate-300 font-semibold mt-0.5",children:[r.truck_name||"Ashoke Leyland"," • ",r.truck_size||"32 FT Goods Carrier"]})]}),e.jsxs("div",{className:"flex flex-col items-center justify-center space-y-1.5",children:[e.jsx("div",{className:"p-2.5 bg-white rounded-xl shadow-lg border-2 border-primary/30 inline-block",children:e.jsx("img",{src:o,alt:`QR Verification Pass for ${r.truck_number}`,className:"w-32 h-32 object-contain"})}),e.jsxs("div",{className:"text-[10px] font-mono text-emerald-400 font-bold flex items-center justify-center gap-1",children:[e.jsx(He,{className:"w-3 h-3"})," VERIFIED BY RTO & HIGHWAY PATROL"]})]}),e.jsxs("div",{className:"p-2 bg-white/10 rounded-lg border border-white/15 text-[10px] space-y-0.5",children:[e.jsx("div",{className:"font-bold text-amber-300",children:"FOR RTO / TRAFFIC POLICE / TOLL INSPECTION"}),e.jsx("div",{className:"text-[9px] text-slate-300",children:"Scan with smartphone camera to view Digital RC, Insurance, Fitness, Permit & Emergency Helpline"})]}),e.jsxs("div",{className:"pt-1.5 border-t border-white/10 flex justify-between items-center text-[9px] text-slate-400 font-mono",children:[e.jsxs("span",{children:["Pass ID: ",x||r.truck_number]}),e.jsx("span",{className:"font-bold text-white",children:"24x7 Helpline: +91 7794072244"})]})]})}),e.jsxs(je,{className:"pt-2.5 border-t border-border/40 flex items-center justify-between",children:[e.jsx(l,{variant:"outline",onClick:b,className:"rounded-xl text-[11px] h-8",children:"Close"}),e.jsxs("div",{className:"flex items-center gap-1.5",children:[e.jsxs("a",{href:R,target:"_blank",rel:"noreferrer",className:"px-2.5 py-1.5 border border-border/60 rounded-xl text-[11px] font-semibold flex items-center gap-1 hover:bg-muted/30 h-8",children:[e.jsx(Ue,{className:"w-3 h-3"})," Test Live Link"]}),e.jsxs(l,{onClick:z,className:"rounded-xl shadow-md font-bold text-[11px] h-8",children:[e.jsx(it,{className:"w-3.5 h-3.5 mr-1"})," Print QR Sticker Pass"]})]})]})]})})}function Rt({isOpen:y,onClose:b,truck:r}){const[x,j]=a.useState([]),[m,P]=a.useState(!0),R=async()=>{if(r){P(!0);try{const o=await U.collection("vehicle_scan_logs").getFullList({filter:`truck_number = "${r.truck_number}"`,sort:"-created",$autoCancel:!1}).catch(()=>[]);j(o||[])}catch(o){console.error("Failed to fetch scan logs:",o)}finally{P(!1)}}};return a.useEffect(()=>{y&&r&&R()},[y,r]),r?e.jsx(he,{open:y,onOpenChange:b,children:e.jsxs(fe,{className:"max-w-3xl bg-card border-border shadow-2xl rounded-2xl p-6 font-sans",children:[e.jsxs(ge,{className:"pb-3 border-b border-border/40 flex flex-row items-center justify-between",children:[e.jsxs("div",{children:[e.jsxs(be,{className:"text-lg font-extrabold flex items-center gap-2",children:[e.jsx(pe,{className:"w-5 h-5 text-primary"})," Vehicle QR Scan Audit History"]}),e.jsxs("p",{className:"text-xs text-muted-foreground mt-0.5",children:["Live scan logs for ",r.truck_number," — Officers, Traffic Police, & Roadside Inspections"]})]}),e.jsxs(l,{variant:"outline",size:"sm",onClick:R,className:"rounded-xl text-xs",children:[e.jsx(ot,{className:"w-3.5 h-3.5 mr-1"})," Refresh"]})]}),e.jsxs("div",{className:"py-2 space-y-4",children:[e.jsxs("div",{className:"flex items-center justify-between bg-muted/20 p-3 rounded-xl border border-border/50",children:[e.jsxs("div",{className:"text-xs font-semibold text-foreground",children:["Total Scans Recorded: ",e.jsx("span",{className:"font-extrabold text-primary font-mono text-sm ml-1",children:x.length})]}),e.jsxs(E,{variant:"outline",className:"bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-xs",children:[e.jsx(dt,{className:"w-3 h-3 mr-1"})," Active Protection"]})]}),e.jsx("div",{className:"border border-border/60 rounded-xl overflow-hidden max-h-[350px] overflow-y-auto",children:e.jsxs(Je,{children:[e.jsx(Ge,{className:"bg-muted/30",children:e.jsxs(X,{className:"border-b-border/40",children:[e.jsx(I,{className:"font-semibold text-muted-foreground text-xs py-3 pl-4",children:"Scan Date & Time"}),e.jsx(I,{className:"font-semibold text-muted-foreground text-xs py-3",children:"Device / OS"}),e.jsx(I,{className:"font-semibold text-muted-foreground text-xs py-3",children:"Inspection Purpose"}),e.jsx(I,{className:"font-semibold text-muted-foreground text-xs py-3 pr-4 text-right",children:"GPS Coordinates"})]})}),e.jsx(Ye,{children:m?Array.from({length:3}).map((o,z)=>e.jsxs(X,{children:[e.jsx(p,{className:"pl-4 py-3",children:e.jsx(me,{className:"h-4 w-32"})}),e.jsx(p,{className:"py-3",children:e.jsx(me,{className:"h-4 w-24"})}),e.jsx(p,{className:"py-3",children:e.jsx(me,{className:"h-4 w-28"})}),e.jsx(p,{className:"py-3 pr-4 text-right",children:e.jsx(me,{className:"h-4 w-20 ml-auto"})})]},z)):x.length===0?e.jsx(X,{children:e.jsx(p,{colSpan:4,className:"h-32 text-center text-muted-foreground text-xs",children:"No QR scan logs recorded yet for this vehicle."})}):x.map(o=>e.jsxs(X,{className:"hover:bg-muted/20 text-xs font-mono",children:[e.jsx(p,{className:"pl-4 py-3 font-semibold text-foreground",children:new Date(o.created).toLocaleString()}),e.jsxs(p,{className:"py-3 text-muted-foreground flex items-center gap-1.5",children:[e.jsx(ct,{className:"w-3.5 h-3.5 text-primary opacity-80"}),o.device_type||"Mobile Web"]}),e.jsx(p,{className:"py-3 text-foreground font-sans",children:o.purpose||"Roadside Inspection"}),e.jsx(p,{className:"py-3 pr-4 text-right",children:o.location_lat&&o.location_lng?e.jsxs("a",{href:`https://maps.google.com/?q=${o.location_lat},${o.location_lng}`,target:"_blank",rel:"noreferrer",className:"text-primary hover:underline flex items-center justify-end gap-1",children:[e.jsx(xt,{className:"w-3 h-3 text-rose-400"}),o.location_lat.toFixed(4),", ",o.location_lng.toFixed(4)]}):e.jsx("span",{className:"text-muted-foreground text-[11px] font-sans",children:"Location Not Shared"})})]},o.id))})]})})]}),e.jsx(je,{className:"pt-3 border-t border-border/40",children:e.jsx(l,{onClick:b,variant:"outline",className:"rounded-xl text-xs",children:"Close Audit Logs"})})]})}):null}function Tt({isOpen:y,onClose:b,document:r=null,truck:x=null}){const[j,m]=a.useState(""),[P,R]=a.useState(""),[o,z]=a.useState(""),[C,S]=a.useState(!1),w=x?.truck_number||r?.truck_number||"Fleet Vehicle",M=x?.truck_type||x?.model||"Commercial Carrier",N=a.useMemo(()=>{if(!r)return"";if(r.file_url)return r.file_url;const n=r.file||(Array.isArray(r.files)?r.files[0]:r.files);return n&&typeof n=="string"?U.files.getURL(r,n):""},[r]),V=a.useMemo(()=>{if(!r?.expiry_date)return"No Expiry Set";try{return Y(new Date(r.expiry_date),"dd MMM yyyy")}catch{return r.expiry_date}},[r]),W=a.useMemo(()=>{if(!r?.issue_date)return"N/A";try{return Y(new Date(r.issue_date),"dd MMM yyyy")}catch{return r.issue_date}},[r]),L=a.useMemo(()=>{if(!r)return"";const n=j.trim()||"Sir / Madam",k=r.document_type||r.title||"Vehicle Document",T=r.document_number||r.policy_number||r.certificate_number||"N/A";let h=`🚚 *JAI BHAVANI CARGO - VEHICLE COMPLIANCE DOCUMENT*

`;return h+=`Dear *${n}*,

`,h+=`Please find the official compliance document for vehicle *${w}*:

`,h+=`📄 *Document Type:* ${k}
`,h+=`🚛 *Vehicle Reg No:* ${w} (${M})
`,T!=="N/A"&&(h+=`🆔 *Document / Policy No:* ${T}
`),W!=="N/A"&&(h+=`📅 *Issue Date:* ${W}
`),h+=`⏳ *Valid Till:* ${V}
`,N&&(h+=`
🔗 *Direct Download / View Link:*
${N}
`),o.trim()&&(h+=`
📝 *Note:* ${o.trim()}
`),h+=`
🏢 *Carrier:* Jai Bhavani Cargo & Logistics
`,h+=`🆔 *GSTIN:* 36DPXPR9171A1Z8 | 📞 *Contact:* +91 7794072244
`,h+="🌐 www.jaibhavanicargo.com",h},[r,w,M,j,V,W,N,o]),B=a.useMemo(()=>{const n=String(P||"").replace(/[^0-9]/g,"");return n.length===10?`91${n}`:(n.length===12&&n.startsWith("91"),n)},[P]),ye=async()=>{if(!B||B.length<10){v.error("Please enter a valid 10-digit mobile number");return}S(!0);const n=j.trim()||"Valued Partner";try{const k=await fetch("/hcgi/api/whatsapp/send",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({campaignName:"general_update",destination:B,userName:n,templateParams:[n,L],rawText:L,media:N?{url:N,filename:`${w}_${(r.document_type||"Doc").replace(/[^a-zA-Z0-9_-]/g,"_")}.pdf`}:null})}),T=await k.json();k.ok&&T.success?(v.success(`Vehicle document sent successfully via Aisensy WhatsApp API! Message ID: ${T.messageId||"OK"}`),b()):v.error(`Aisensy API Notice: ${T.error||"Could not dispatch message"}`)}catch(k){console.error("WhatsApp dispatch error:",k),v.error(`Network error: ${k.message}`)}finally{S(!1)}},te=()=>{const n=encodeURIComponent(L),k=B?`https://wa.me/${B}?text=${n}`:`https://wa.me/?text=${n}`;window.open(k,"_blank")},Ne=()=>{navigator.clipboard.writeText(L),v.success("Vehicle document details & link copied to clipboard!")};return r?e.jsx(he,{open:y,onOpenChange:b,children:e.jsxs(fe,{className:"max-w-xl bg-slate-900 border-slate-800 text-slate-100 rounded-3xl p-6 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]",children:[e.jsxs(ge,{className:"shrink-0 pb-3 border-b border-slate-800",children:[e.jsxs(be,{className:"text-xl font-extrabold text-white flex items-center gap-2",children:[e.jsx(Ee,{className:"w-5 h-5 text-emerald-400"}),"Share Vehicle Document via WhatsApp API"]}),e.jsx(Ct,{className:"text-xs text-slate-400",children:"Send vehicle RC, Fitness, Insurance, or Permit documents directly to clients, drivers, or RTO inspectors via Aisensy Business API."})]}),e.jsxs("div",{className:"space-y-4 py-3 overflow-y-auto flex-1 pr-1 scrollbar-none",children:[e.jsxs("div",{className:"p-3.5 bg-slate-950/70 rounded-2xl border border-slate-800 flex items-center justify-between",children:[e.jsxs("div",{className:"flex items-center gap-3",children:[e.jsx("div",{className:"p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400",children:e.jsx(mt,{className:"w-5 h-5"})}),e.jsxs("div",{children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("span",{className:"font-mono font-extrabold text-sm text-white",children:w}),e.jsx(E,{variant:"outline",className:"text-[10px] font-bold text-emerald-400 border-emerald-500/30 bg-emerald-500/10",children:r.document_type||"Document"})]}),e.jsxs("p",{className:"text-xs text-slate-400 mt-0.5 font-mono",children:["Expires: ",e.jsx("span",{className:"text-amber-400 font-semibold",children:V})]})]})]}),N&&e.jsx(E,{variant:"secondary",className:"text-[10px] bg-slate-800 text-slate-300",children:"File Attached"})]}),e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/50 p-4 rounded-2xl border border-slate-800/80",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsxs(g,{className:"text-xs font-bold text-slate-300 flex items-center gap-1.5",children:[e.jsx(ut,{className:"w-3.5 h-3.5 text-primary"})," Recipient Name / Role"]}),e.jsx(A,{placeholder:"e.g. Client / Traffic Officer / Driver",value:j,onChange:n=>m(n.target.value),className:"bg-slate-900 border-slate-700 text-xs h-9 text-white rounded-xl"})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsxs(g,{className:"text-xs font-bold text-slate-300 flex items-center gap-1.5",children:[e.jsx(We,{className:"w-3.5 h-3.5 text-emerald-400"})," WhatsApp Mobile Number *"]}),e.jsx(A,{type:"tel",placeholder:"e.g. 9876543210",value:P,onChange:n=>R(n.target.value),className:"bg-slate-900 border-slate-700 text-xs h-9 text-emerald-300 font-mono rounded-xl"})]}),e.jsxs("div",{className:"sm:col-span-2 space-y-1.5 pt-1",children:[e.jsx(g,{className:"text-xs font-semibold text-slate-400",children:"Custom Note (Optional)"}),e.jsx(A,{placeholder:"e.g. Attached vehicle RC and insurance for dock entry clearance.",value:o,onChange:n=>z(n.target.value),className:"bg-slate-900 border-slate-700 text-xs h-9 text-slate-200 rounded-xl"})]})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs(g,{className:"text-xs font-bold text-slate-300 flex items-center gap-1.5",children:[e.jsx(Ee,{className:"w-3.5 h-3.5 text-emerald-400"})," WhatsApp Message Live Preview"]}),e.jsxs(l,{variant:"ghost",size:"sm",onClick:Ne,className:"h-7 text-[11px] text-slate-400 hover:text-white px-2 rounded-lg",children:[e.jsx(pt,{className:"w-3 h-3 mr-1"})," Copy"]})]}),e.jsx(Xe,{value:L,readOnly:!0,rows:7,className:"bg-slate-950 border-slate-800 text-slate-200 text-xs font-mono rounded-xl p-3 leading-relaxed resize-none selection:bg-emerald-500/30"})]})]}),e.jsxs(je,{className:"shrink-0 pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center gap-2 justify-end",children:[e.jsx(l,{variant:"ghost",size:"sm",onClick:b,className:"w-full sm:w-auto text-xs text-slate-400 hover:text-white rounded-xl h-10",children:"Cancel"}),e.jsxs(l,{variant:"outline",size:"sm",onClick:te,className:"w-full sm:w-auto text-xs font-bold text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 rounded-xl h-10",children:[e.jsx(Ue,{className:"w-3.5 h-3.5 mr-1.5"})," WhatsApp Web"]}),e.jsx(l,{size:"sm",onClick:ye,disabled:C,className:"w-full sm:w-auto text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl h-10 shadow-lg shadow-emerald-600/25 px-5",children:C?e.jsxs(e.Fragment,{children:[e.jsx(ht,{className:"w-4 h-4 mr-1.5 animate-spin"})," Sending via API..."]}):e.jsxs(e.Fragment,{children:[e.jsx(ft,{className:"w-3.5 h-3.5 mr-1.5"})," Send Direct WhatsApp (Aisensy API)"]})})]})]})}):null}const Lt=()=>{const[y]=gt(),b=y.get("truckId"),r=y.get("view"),[x,j]=a.useState([]),[m,P]=a.useState([]),[R,o]=a.useState(!0),[z,C]=a.useState(null),[S,w]=a.useState(r==="qr_pass"||r==="qr"||window.location.pathname==="/qr-pass"?"qr_pass":"folder");a.useEffect(()=>{const t=y.get("view");(t==="qr_pass"||t==="qr"||window.location.pathname==="/qr-pass")&&w("qr_pass")},[y]);const[M,N]=a.useState(null),[V,W]=a.useState({isOpen:!1,truckId:null,employeeId:null,entityName:""}),[L,B]=a.useState(null),[ye,te]=a.useState(!1),[Ne,n]=a.useState(null),[k,T]=a.useState(!1),[h,Pe]=a.useState(!1),[Re,ve]=a.useState(null),[se,we]=a.useState(null),[oe,Te]=a.useState(!1),[Ze,ke]=a.useState(!1),[Z,Fe]=a.useState({recipient:"",subject:"",body:"",html:"",label:""}),[_e,$e]=a.useState({isOpen:!1,doc:null,truck:null}),Ke=t=>{const s=t.expiry_date?Y(new Date(t.expiry_date),"dd MMM yyyy"):"No Expiry",i=t.issue_date?Y(new Date(t.issue_date),"dd MMM yyyy"):"N/A",c=m.find(nt=>nt.id===t.truck_id),u=c?c.truck_number:"Fleet Vehicle",J=t.file||(Array.isArray(t.files)?t.files[0]:t.files),G=J?U.files.getURL(t,J):"",O=`
      <div style="border: 1px solid #e2e8f0; padding: 20px; border-radius: 12px; background-color: #ffffff; max-width: 500px; font-family: sans-serif;">
        <div style="border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 12px;">
          <h2 style="margin: 0; color: #0f172a; font-size: 15px; font-weight: 800;">JAI BHAVANI CARGO</h2>
          <p style="margin: 2px 0 0 0; color: #64748b; font-size: 10px;">Fleet Document Registry</p>
        </div>
        
        <table style="width: 100%; font-size: 11px; margin-bottom: 15px; color: #475569;">
          <tr>
            <td style="width: 45%; color: #64748b;">Vehicle Number:</td>
            <td style="color: #0f172a; font-weight: bold; font-family: monospace;">${u}</td>
          </tr>
          <tr>
            <td style="color: #64748b;">Document Type:</td>
            <td style="color: #0f172a; font-weight: bold;">${t.document_type}</td>
          </tr>
          <tr>
            <td style="color: #64748b;">Document Number:</td>
            <td style="color: #0f172a; font-weight: bold; font-family: monospace;">${t.document_number||"N/A"}</td>
          </tr>
          <tr>
            <td style="color: #64748b;">Issued Date:</td>
            <td>${i}</td>
          </tr>
          <tr>
            <td style="color: #64748b;">Expiry Date:</td>
            <td style="color: #ef4444; font-weight: bold;">${s}</td>
          </tr>
        </table>
        
        ${G?`
        <div style="margin-top: 20px; margin-bottom: 20px; text-align: center;">
          <a href="${G}" target="_blank" style="display: inline-block; padding: 10px 20px; color: #ffffff; background-color: #3b82f6; text-decoration: none; border-radius: 8px; font-size: 12px; font-weight: bold;">
            Download / View Document File
          </a>
        </div>
        `:""}
        
        ${t.notes?`<div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 10px; border-radius: 8px; font-size: 10px; color: #475569; margin-top: 10px;">
          <strong>Notes:</strong><br/>${t.notes}
        </div>`:""}
      </div>
    `;Fe({recipient:"",subject:`Jai Bhavani Cargo - Vehicle Document (${t.document_type} - ${u})`,body:`Dear Team,

Please find compliance details for ${t.document_type} regarding Vehicle ${u}.

Document Number: ${t.document_number||"N/A"}
Expiry Date: ${s}

${G?`View & Download Document: ${G}

`:""}Regards,
Jai Bhavani Cargo Ltd`,html:O,label:`${t.document_type} doc for ${u}`,attachment:null}),ke(!0)},et=t=>{const s=`${window.location.origin}/verify-vehicle/${t.truck_number||t.id}`,c=`
      <div style="border: 1px solid #e2e8f0; padding: 24px; border-radius: 16px; background-color: #ffffff; max-width: 480px; font-family: sans-serif; text-align: center;">
        <div style="border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 15px; text-align: left;">
          <h2 style="margin: 0; color: #0f172a; font-size: 15px; font-weight: 800;">JAI BHAVANI CARGO</h2>
          <p style="margin: 2px 0 0 0; color: #64748b; font-size: 10px;">Official Fleet Verification Sticker</p>
        </div>
        
        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 12px; display: inline-block; margin-bottom: 15px;">
          <img src="${`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(s)}`}" alt="QR Pass" style="width: 140px; height: 140px; border: 4px solid #ffffff; border-radius: 8px;" />
          <div style="font-size: 13px; font-weight: 900; font-family: monospace; color: #0f172a; margin-top: 10px; letter-spacing: 1px;">
            ${t.truck_number}
          </div>
          <div style="font-size: 9px; font-weight: bold; color: #10b981; text-transform: uppercase; margin-top: 3px; letter-spacing: 0.5px;">
            ✓ Compliance Verified Pass
          </div>
        </div>

        <p style="font-size: 11.5px; color: #475569; margin: 0 0 15px 0; line-height: 1.5; text-align: left;">
          This QR Sticker is assigned to fleet container truck <strong>${t.truck_number}</strong> (${t.truck_name||"Vehicle"}). Anyone scanning this code can instantly inspect active RC, Insurance, National Permits, and road fitness validity online.
        </p>

        <a href="${s}" target="_blank" style="display: inline-block; background-color: #10b981; color: #ffffff; padding: 10px 20px; font-size: 11px; font-weight: bold; border-radius: 8px; text-decoration: none;">
          Verify Compliance Status
        </a>
      </div>
    `;Fe({recipient:"",subject:`Jai Bhavani Cargo - Fleet QR Sticker Pass (${t.truck_number})`,body:`Dear Partner,

Please find compliance QR Sticker Pass details for Vehicle ${t.truck_number}.

You can scan or click the verification code online to verify compliance.

Regards,
Jai Bhavani Cargo Ltd`,html:c,label:`QR Pass for ${t.truck_number}`}),ke(!0)},[d,Q]=a.useState({search:"",type:"all",status:"all",truck:"all"}),[f,F]=a.useState({truck_id:"",document_type:"",document_number:"",helpline_number:"",issue_date:"",expiry_date:"",notes:"",status:"Active"}),[de,Oe]=a.useState(null),[$,Ce]=a.useState([]),[q,Se]=a.useState([]),ze=["RC","Road Tax","Insurance","Permit","Fitness Certificate","Pollution Certificate","License","Other"],De=async()=>{o(!0);try{const[t,s]=await Promise.all([U.collection("truck_documents").getFullList({sort:"-created",$autoCancel:!1}),U.collection("trucks").getFullList({sort:"truck_number",$autoCancel:!1})]);j(t),P(s)}catch(t){console.error("Fetch error:",t),C("Failed to load documents")}finally{o(!1)}};a.useEffect(()=>{De()},[]),a.useEffect(()=>{if(b&&m.length>0){const t=m.find(s=>s.id===b);t&&(N(t.id),Q(s=>({...s,truck:t.id})),w("folder"))}},[b,m]),a.useEffect(()=>{d.truck!=="all"?N(d.truck):N(null)},[d.truck]);const tt=t=>{N(t),Q(s=>({...s,truck:t}))},st=()=>{N(null),Q(t=>({...t,truck:"all"}))},K=t=>{if(!t)return{text:"Unknown",bg:"bg-muted text-muted-foreground border-border/40",days:-999999,numericStatus:"Unknown"};const s=At(new Date(t),new Date);return s<0?{text:"Expired",bg:"bg-red-500/20 text-red-400 border-red-500/40 font-bold",days:s,numericStatus:"Expired"}:s<=30?{text:`Expires in ${s}d`,bg:"bg-red-500/20 text-red-400 border-red-500/40 font-bold",days:s,numericStatus:"Expiring Soon"}:s<=90?{text:`Expires in ${s}d`,bg:"bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold",days:s,numericStatus:"Expiring Soon"}:{text:`Active (${s}d)`,bg:"bg-emerald-500/15 text-emerald-400 border-emerald-500/35 font-bold",days:s,numericStatus:"Active"}},Ae=(t=null)=>{t?(we(t),F({truck_id:t.truck_id||"",document_type:t.document_type||"",document_number:t.document_number||"",helpline_number:t.helpline_number||t.insurance_helpline||t.helpline||"",issue_date:t.issue_date?t.issue_date.split("T")[0]:"",expiry_date:t.expiry_date?t.expiry_date.split("T")[0]:"",notes:t.notes||"",status:t.status||"Active"})):(we(null),F({truck_id:"",document_type:"",document_number:"",helpline_number:"",issue_date:"",expiry_date:"",notes:"",status:"Active"})),Oe(null),Ce([]),Se(t?getTruckDocFiles(t):[]),Pe(!0)},Ie=()=>{Pe(!1),we(null),Oe(null),Ce([]),Se([])},rt=async t=>{if(t.preventDefault(),!f.truck_id||!f.document_type||!f.expiry_date)return v.error("Please fill required fields (Truck, Type, Expiry Date)");Te(!0);try{const s=new FormData;Object.keys(f).forEach(i=>{f[i]&&(i==="issue_date"||i==="expiry_date"?s.append(i,new Date(f[i]).toISOString()):s.append(i,f[i]))}),q.forEach(x=>{s.append("files",x)}),$.forEach(x=>{s.append("files",x)});const allAttached=[...q,...$];allAttached.length>0&&s.append("file",allAttached[0]),allAttached.length>1&&s.append("back_file",allAttached[1]),se?(await U.collection("truck_documents").update(se.id,s,{$autoCancel:!1}),v.success("Document updated successfully")):(await U.collection("truck_documents").create(s,{$autoCancel:!1}),v.success("Document added successfully")),Ie(),De()}catch(s){console.error(s);const m=s?.data?.message||s?.message||(s?.data?JSON.stringify(s.data):"Failed to save document");v.error(`Failed to save document: ${m}`)}finally{Te(!1)}},Me=async t=>{if(window.confirm("Delete this document permanently?"))try{await U.collection("truck_documents").delete(t,{$autoCancel:!1}),v.success("Document deleted"),De()}catch{v.error("Failed to delete document")}},re=a.useMemo(()=>{const t={};return m.forEach(s=>t[s.id]=s.truck_number),t},[m]),H=a.useMemo(()=>x.filter(t=>{const s=K(t.expiry_date);if(d.status!=="all"&&s.numericStatus!==d.status||d.type!=="all"&&t.document_type!==d.type||d.truck!=="all"&&t.truck_id!==d.truck)return!1;if(d.search){const i=d.search.toLowerCase(),c=re[t.truck_id]?.toLowerCase()||"";if(!t.document_number?.toLowerCase().includes(i)&&!c.includes(i))return!1}return!0}).sort((a,b)=>{const da=a.expiry_date?At(new Date(a.expiry_date),new Date):-999999,db=b.expiry_date?At(new Date(b.expiry_date),new Date):-999999;return db-da}),[x,d,re]),ce=a.useMemo(()=>{let t=0,s=0,i=0;return x.forEach(c=>{const u=K(c.expiry_date).numericStatus;u==="Active"?t++:u==="Expiring Soon"?s++:u==="Expired"&&i++}),{total:x.length,active:t,soon:s,expired:i}},[x]),xe=a.useMemo(()=>m.filter(t=>{if(d.truck!=="all"&&t.id!==d.truck)return!1;const s=H.filter(c=>c.truck_id===t.id);return!((d.search||d.type!=="all"||d.status!=="all")&&s.length===0)}),[m,H,d]),at=({truck:t})=>{const s=x.filter(O=>O.truck_id===t.id),i=s.length;let c="empty",u="bg-muted text-muted-foreground",J="text-muted-foreground/60";const G=s.map(O=>K(O.expiry_date).numericStatus);return G.includes("Expired")?(c="expired",u="bg-status-expired-light text-destructive border-destructive/20",J="text-destructive"):G.includes("Expiring Soon")?(c="expiring",u="bg-status-expiring-soon-light text-yellow-600 dark:text-yellow-500 border-yellow-500/20",J="text-yellow-500"):i>0&&(c="active",u="bg-status-active-light text-green-500 border-green-500/20",J="text-green-500"),e.jsxs(_,{onClick:()=>tt(t.id),className:"group cursor-pointer overflow-hidden border border-border/50 hover:border-primary/50 bg-card hover:bg-muted/10 transition-all duration-300 rounded-3xl shadow-sm hover:shadow-md flex flex-col p-6 space-y-4",children:[e.jsxs("div",{className:"flex justify-between items-start",children:[e.jsx("div",{className:`p-4 bg-secondary/80 rounded-2xl border border-border/50 ${J} group-hover:scale-105 transition-transform duration-300 shadow-inner`,children:e.jsx(Ve,{className:"w-8 h-8 fill-current"})}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsxs(l,{variant:"outline",size:"sm",className:"h-8 px-2 text-xs rounded-xl border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 font-bold",onClick:O=>{O.stopPropagation(),B(t),te(!0)},title:"Print Windshield QR Verification Sticker Pass",children:[e.jsx(ee,{className:"w-3.5 h-3.5 mr-1"})," QR Pass"]}),e.jsx(l,{variant:"ghost",size:"icon",className:"h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-xl",onClick:O=>{O.stopPropagation(),W({isOpen:!0,truckId:t.id,employeeId:null,entityName:t.truck_number})},title:"Share Vehicle Folder",children:e.jsx(Le,{className:"w-4 h-4"})}),i>0?e.jsx(E,{variant:"outline",className:`capitalize font-semibold text-[10px] ${u}`,children:c==="expired"?"Expired":c==="expiring"?"Expiring":"Active"}):e.jsx(E,{variant:"outline",className:"text-[10px] font-semibold text-muted-foreground/60 bg-muted/20",children:"Empty"})]})]}),e.jsxs("div",{children:[e.jsx("h3",{className:"text-xl font-bold tracking-tight text-foreground group-hover:text-primary transition-colors leading-tight",children:t.truck_number}),e.jsx("p",{className:"text-xs text-muted-foreground font-medium mt-0.5",children:t.truck_name||"Generic Truck"})]}),e.jsxs("div",{className:"pt-2 border-t border-border/40 flex justify-between items-center text-xs text-muted-foreground font-medium",children:[e.jsxs("span",{children:[i," ",i===1?"document":"documents"]}),e.jsx("span",{className:"text-primary opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300",children:"Open →"})]})]})},lt=({doc:t})=>{const s=K(t.expiry_date),i=!!(t.file||t.files||t.back_file||t.back_page);return e.jsxs(_,{className:"overflow-hidden border border-border/50 bg-card rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 flex flex-col p-5 space-y-4",children:[e.jsxs("div",{className:"flex justify-between items-start gap-4",children:[e.jsxs("div",{className:"flex items-center space-x-3 overflow-hidden",children:[e.jsx("div",{className:"p-3 bg-primary/10 text-primary rounded-2xl shadow-inner flex-shrink-0",children:e.jsx(kt,{className:"w-6 h-6"})}),e.jsxs("div",{className:"overflow-hidden",children:[e.jsx("h4",{className:"font-bold text-md leading-tight text-foreground truncate",children:t.document_type}),e.jsx("p",{className:"text-xs font-mono text-muted-foreground truncate mt-0.5",children:t.document_number||"No Doc Number"})]})]}),e.jsx(E,{variant:"outline",className:`capitalize font-bold text-[11px] px-2.5 py-0.5 whitespace-nowrap shrink-0 ${s.bg}`,children:s.text})]}),t.notes&&e.jsx("p",{className:"text-xs text-muted-foreground bg-secondary/30 border border-border/40 p-3 rounded-2xl leading-relaxed max-h-16 overflow-y-auto whitespace-pre-line",children:t.notes}),e.jsxs("div",{className:"pt-3 border-t border-border/40 grid grid-cols-2 gap-4 text-xs text-muted-foreground",children:[e.jsxs("div",{children:[e.jsx("span",{className:"text-[9px] uppercase tracking-wider font-bold block text-muted-foreground/60 mb-0.5",children:"Issue Date"}),e.jsx("span",{className:"font-semibold text-foreground",children:t.issue_date?Y(new Date(t.issue_date),"MMM dd, yyyy"):"-"})]}),e.jsxs("div",{children:[e.jsx("span",{className:"text-[9px] uppercase tracking-wider font-bold block text-muted-foreground/60 mb-0.5",children:"Expiry Date"}),e.jsx("span",{className:"font-semibold text-foreground",children:t.expiry_date?Y(new Date(t.expiry_date),"MMM dd, yyyy"):"-"})]})]}),e.jsxs("div",{className:"pt-3 border-t border-border/40 flex justify-between items-center gap-2 mt-auto",children:[e.jsxs("div",{className:"flex gap-1",children:[i&&e.jsxs(l,{variant:"outline",size:"sm",className:"h-8 rounded-xl px-2 text-primary border-primary/20 hover:bg-primary/5 shadow-none",onClick:()=>ve(t),children:[e.jsx(pe,{className:"w-3.5 h-3.5 mr-1"})," View"]}),e.jsx(l,{variant:"ghost",size:"icon",className:"h-8 w-8 hover:bg-emerald-500/10 rounded-lg text-emerald-400",onClick:()=>$e({isOpen:!0,doc:t,truck:m.find(c=>c.id===t.truck_id)}),title:"Share via WhatsApp API",children:e.jsx(Ee,{className:"w-3.5 h-3.5"})}),e.jsx(l,{variant:"ghost",size:"icon",className:"h-8 w-8 hover:bg-secondary rounded-lg text-blue-400",onClick:()=>Ke(t),title:"Email Document",children:e.jsx(qe,{className:"w-3.5 h-3.5"})}),e.jsx(l,{variant:"ghost",size:"icon",className:"h-8 w-8 hover:bg-secondary rounded-lg",onClick:()=>Ae(t),children:e.jsx(Be,{className:"w-3.5 h-3.5"})})]}),e.jsx(l,{variant:"ghost",size:"icon",className:"h-8 w-8 text-destructive hover:bg-destructive/10 rounded-lg",onClick:()=>Me(t.id),children:e.jsx(Qe,{className:"w-3.5 h-3.5"})})]})]})};return e.jsxs("div",{className:"h-full w-full bg-background",children:[e.jsx(bt,{children:e.jsx("title",{children:"Truck Documents | Dashboard"})}),e.jsxs("main",{className:"w-full px-3 sm:px-5 lg:px-6 py-5 animate-in fade-in duration-500",children:[e.jsxs("div",{className:"flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4",children:[e.jsxs("div",{children:[e.jsx("h1",{className:"text-3xl font-bold tracking-tight",children:"Truck Documents"}),e.jsx("p",{className:"text-muted-foreground mt-1",children:"Manage RC, insurance, permits, and track expiries."})]}),e.jsxs("div",{className:"flex items-center gap-3 w-full md:w-auto",children:[e.jsxs("div",{className:"flex items-center gap-1 bg-secondary/40 p-1 rounded-xl border border-border/40",children:[e.jsxs(l,{variant:S==="folder"?"secondary":"ghost",size:"sm",onClick:()=>w("folder"),className:"h-8 rounded-lg px-3",children:[e.jsx(Ve,{className:"w-4 h-4 mr-1.5"}),"Folder View"]}),e.jsxs(l,{variant:S==="table"?"secondary":"ghost",size:"sm",onClick:()=>w("table"),className:"h-8 rounded-lg px-3",children:[e.jsx(jt,{className:"w-4 h-4 mr-1.5"}),"Table View"]}),e.jsxs(l,{variant:S==="qr_pass"?"secondary":"ghost",size:"sm",onClick:()=>w("qr_pass"),className:`h-8 rounded-lg px-3 ${S==="qr_pass"?"text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/30":"text-emerald-500/80 hover:text-emerald-400"}`,children:[e.jsx(ee,{className:"w-4 h-4 mr-1.5"}),"QR Verification Pass"]})]}),e.jsxs(l,{onClick:()=>Ae(),className:"shadow-sm",children:[e.jsx(yt,{className:"w-4 h-4 mr-2"})," Add Document"]})]})]}),e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-4 gap-4 mb-8",children:[e.jsx(_,{className:"border-l-4 border-l-border shadow-sm",children:e.jsxs(ue,{className:"p-5 flex flex-col justify-center",children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground mb-1",children:"Total Documents"}),e.jsx("p",{className:"text-3xl font-bold",children:ce.total})]})}),e.jsx(_,{className:"border-l-4 border-l-green-500 shadow-sm",children:e.jsxs(ue,{className:"p-5 flex flex-col justify-center",children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground mb-1",children:"Active"}),e.jsx("p",{className:"text-3xl font-bold text-green-600",children:ce.active})]})}),e.jsx(_,{className:"border-l-4 border-l-yellow-500 shadow-sm",children:e.jsxs(ue,{className:"p-5 flex flex-col justify-center",children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground mb-1",children:"Expiring Soon (< 90 days)"}),e.jsx("p",{className:"text-3xl font-bold text-yellow-600",children:ce.soon})]})}),e.jsx(_,{className:"border-l-4 border-l-red-500 shadow-sm",children:e.jsxs(ue,{className:"p-5 flex flex-col justify-center",children:[e.jsx("p",{className:"text-sm font-medium text-muted-foreground mb-1",children:"Expired"}),e.jsx("p",{className:"text-3xl font-bold text-red-600",children:ce.expired})]})})]}),e.jsxs("div",{className:"bg-card border border-border rounded-xl p-4 flex flex-wrap gap-4 items-center mb-6 shadow-sm",children:[e.jsxs("div",{className:"relative flex-1 min-w-[200px]",children:[e.jsx(Nt,{className:"absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"}),e.jsx(A,{placeholder:"Search doc # or truck...",value:d.search,onChange:t=>Q(s=>({...s,search:t.target.value})),className:"pl-9 bg-background"})]}),e.jsxs(ae,{value:d.truck,onValueChange:t=>Q(s=>({...s,truck:t})),children:[e.jsx(le,{className:"w-[160px] bg-background",children:e.jsx(ne,{placeholder:"All Trucks"})}),e.jsxs(ie,{children:[e.jsx(D,{value:"all",children:"All Trucks"}),m.map(t=>e.jsx(D,{value:t.id,children:t.truck_number},t.id))]})]}),e.jsxs(ae,{value:d.type,onValueChange:t=>Q(s=>({...s,type:t})),children:[e.jsx(le,{className:"w-[160px] bg-background",children:e.jsx(ne,{placeholder:"All Types"})}),e.jsxs(ie,{children:[e.jsx(D,{value:"all",children:"All Types"}),ze.map(t=>e.jsx(D,{value:t,children:t},t))]})]}),e.jsxs(ae,{value:d.status,onValueChange:t=>Q(s=>({...s,status:t})),children:[e.jsx(le,{className:"w-[160px] bg-background",children:e.jsx(ne,{placeholder:"All Status"})}),e.jsxs(ie,{children:[e.jsx(D,{value:"all",children:"All Status"}),e.jsx(D,{value:"Active",children:"Active"}),e.jsx(D,{value:"Expiring Soon",children:"Expiring Soon"}),e.jsx(D,{value:"Expired",children:"Expired"})]})]}),(d.search||d.truck!=="all"||d.type!=="all"||d.status!=="all")&&e.jsx(l,{variant:"ghost",size:"icon",onClick:()=>Q({search:"",truck:"all",type:"all",status:"all"}),children:e.jsx(vt,{className:"w-4 h-4"})})]}),S==="folder"&&M&&e.jsxs("div",{className:"mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-muted/20 border border-border/40 p-4 rounded-2xl",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsxs(l,{variant:"ghost",onClick:st,className:"w-fit hover:bg-secondary rounded-xl pl-2",children:[e.jsx(wt,{className:"w-4 h-4 mr-2"})," Back to Folders"]}),e.jsxs(l,{variant:"outline",size:"sm",onClick:()=>W({isOpen:!0,truckId:M,employeeId:null,entityName:re[M]||"Truck"}),className:"rounded-xl flex items-center gap-1.5 border-primary/30 text-primary hover:bg-primary/10 font-bold",children:[e.jsx(Le,{className:"w-4 h-4"})," Share Folder"]})]}),e.jsxs("div",{className:"sm:text-right",children:[e.jsxs("h2",{className:"text-xl font-bold text-foreground",children:["Folder: ",re[M]||"Unknown Truck"]}),e.jsxs("p",{className:"text-xs text-muted-foreground mt-0.5",children:["Showing ",H.length," matching ",H.length===1?"document":"documents"]})]})]}),R?e.jsx("div",{className:"py-12",children:e.jsx(St,{text:"Loading documents..."})}):z?e.jsx("div",{className:"py-12 text-center text-destructive",children:z}):S==="table"?e.jsx(_,{className:"shadow-sm border-border overflow-hidden",children:e.jsx("div",{className:"overflow-x-auto",children:e.jsxs(Je,{children:[e.jsx(Ge,{className:"bg-muted/30",children:e.jsxs(X,{children:[e.jsx(I,{children:"Truck"}),e.jsx(I,{children:"Document Type"}),e.jsx(I,{children:"Doc Number"}),e.jsx(I,{children:"Issue Date"}),e.jsx(I,{children:"Expiry Status"}),e.jsx(I,{className:"text-right",children:"Actions"})]})}),e.jsx(Ye,{children:H.length===0?e.jsx(X,{children:e.jsx(p,{colSpan:6,className:"h-32 text-center text-muted-foreground",children:"No documents found matching filters."})}):H.map(t=>{const s=K(t.expiry_date);return e.jsxs(X,{className:"hover:bg-muted/30",children:[e.jsx(p,{className:"font-medium",children:re[t.truck_id]||t.truck_id}),e.jsx(p,{children:t.document_type}),e.jsx(p,{className:"text-muted-foreground",children:t.document_number||"-"}),e.jsx(p,{className:"text-muted-foreground",children:t.issue_date?Y(new Date(t.issue_date),"MMM dd, yyyy"):"-"}),e.jsx(p,{children:e.jsx(E,{variant:"outline",className:s.bg,children:s.text})}),e.jsx(p,{className:"text-right",children:e.jsxs("div",{className:"flex justify-end gap-1",children:[t.file&&e.jsx(l,{variant:"ghost",size:"icon",className:"h-8 w-8 text-primary",onClick:()=>ve(t),children:e.jsx(pe,{className:"w-4 h-4"})}),e.jsx(l,{variant:"ghost",size:"icon",className:"h-8 w-8",onClick:()=>Ae(t),children:e.jsx(Be,{className:"w-4 h-4"})}),e.jsx(l,{variant:"ghost",size:"icon",className:"h-8 w-8 text-destructive hover:bg-destructive/10",onClick:()=>Me(t.id),children:e.jsx(Qe,{className:"w-4 h-4"})})]})})]},t.id)})})]})})}):S==="qr_pass"?e.jsxs("div",{className:"space-y-6",children:[e.jsxs("div",{className:"bg-gradient-to-r from-emerald-950/40 via-secondary/40 to-background border border-emerald-500/30 p-6 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm",children:[e.jsxs("div",{className:"flex items-center gap-4",children:[e.jsx("div",{className:"p-3.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-2xl shrink-0",children:e.jsx(ee,{className:"w-8 h-8"})}),e.jsxs("div",{children:[e.jsx("h3",{className:"text-lg font-bold text-foreground font-heading",children:"Windshield QR Verification Pass Hub"}),e.jsx("p",{className:"text-xs text-muted-foreground mt-0.5 max-w-xl",children:"Print high-resolution QR stickers for your fleet windshields. Security officers and warehouse gatekeepers can scan the QR code to instantly verify live RC, Insurance, Permits, and Driver credentials without physical documents."})]})]}),e.jsxs(l,{variant:"outline",onClick:()=>window.location.href="/qr-scanner",className:"rounded-xl border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 font-bold shrink-0 text-xs h-10 px-4",children:[e.jsx(ee,{className:"w-4 h-4 mr-2"})," Open Scanner Camera"]})]}),xe.length===0?e.jsx(_,{className:"shadow-sm border-border p-12 text-center text-muted-foreground rounded-3xl",children:"No fleet vehicles found matching filters."}):e.jsx("div",{className:"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6",children:xe.map(t=>{const s=x.filter(u=>u.truck_id===t.id),i=s.filter(u=>K(u.expiry_date).numericStatus==="Active"),c=s.length>0&&i.length===s.length;return e.jsxs(_,{className:"border border-border/50 bg-card rounded-3xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4",children:[e.jsxs("div",{className:"flex justify-between items-start",children:[e.jsxs("div",{className:"flex items-center gap-3",children:[e.jsx("div",{className:"p-3 bg-emerald-500/10 text-emerald-400 rounded-2xl border border-emerald-500/20",children:e.jsx(He,{className:"w-6 h-6"})}),e.jsxs("div",{children:[e.jsx("h4",{className:"text-xl font-bold font-mono text-foreground",children:t.truck_number}),e.jsx("p",{className:"text-xs text-muted-foreground",children:t.truck_name||"Fleet Vehicle"})]})]}),e.jsx(E,{variant:"outline",className:c?"bg-emerald-500/10 text-emerald-400 border-emerald-500/30 font-bold text-[10px]":"bg-amber-500/10 text-amber-400 border-amber-500/30 font-bold text-[10px]",children:c?"100% Compliant":`${i.length}/${s.length} Active Docs`})]}),e.jsxs("div",{className:"bg-secondary/30 border border-border/40 p-3 rounded-2xl text-xs space-y-1.5 font-mono",children:[e.jsxs("div",{className:"flex justify-between text-muted-foreground text-[10px] uppercase font-bold tracking-wider",children:[e.jsx("span",{children:"Pass Token:"}),e.jsx("span",{className:"text-emerald-400",children:"VERIFIED PASS"})]}),e.jsx("p",{className:"text-sm font-bold text-foreground truncate",children:t.truck_number})]}),e.jsxs("div",{className:"grid grid-cols-3 gap-1.5 pt-2 border-t border-border/40",children:[e.jsxs(l,{variant:"outline",size:"sm",onClick:()=>{B(t),te(!0)},className:"rounded-xl border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 font-bold text-[10px] h-9 px-1 truncate",children:[e.jsx(ee,{className:"w-3.5 h-3.5 mr-1"})," QR Sticker"]}),e.jsxs(l,{variant:"outline",size:"sm",onClick:()=>et(t),className:"rounded-xl border-blue-500/40 text-blue-400 hover:bg-blue-500/10 font-bold text-[10px] h-9 px-1 truncate",children:[e.jsx(qe,{className:"w-3.5 h-3.5 mr-1"})," Email QR"]}),e.jsxs(l,{variant:"outline",size:"sm",onClick:()=>{n(t),T(!0)},className:"rounded-xl border-border/60 text-foreground hover:bg-secondary font-bold text-[10px] h-9 px-1 truncate",children:[e.jsx(pe,{className:"w-3.5 h-3.5 mr-1"})," Scan Audit"]})]})]},t.id)})})]}):M?H.length===0?e.jsx(_,{className:"shadow-sm border-border p-12 text-center text-muted-foreground rounded-3xl",children:"No documents found matching filters in this folder."}):e.jsx("div",{className:"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6",children:H.map(t=>e.jsx(lt,{doc:t},t.id))}):xe.length===0?e.jsx(_,{className:"shadow-sm border-border p-12 text-center text-muted-foreground rounded-3xl",children:"No truck folders found matching filters."}):e.jsx("div",{className:"grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6",children:xe.map(t=>e.jsx(at,{truck:t},t.id))})]}),e.jsx(he,{open:h,onOpenChange:t=>!oe&&!t&&Ie(),children:e.jsxs(fe,{className:"sm:max-w-[500px]",children:[e.jsx(ge,{children:e.jsx(be,{children:se?"Edit Document":"Add New Document"})}),e.jsxs("form",{onSubmit:rt,className:"space-y-4 pt-4",children:[e.jsxs("div",{className:"grid grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx(g,{children:"Truck *"}),e.jsxs(ae,{value:f.truck_id,onValueChange:t=>F(s=>({...s,truck_id:t})),children:[e.jsx(le,{children:e.jsx(ne,{placeholder:"Select Truck"})}),e.jsx(ie,{children:m.map(t=>e.jsx(D,{value:t.id,children:t.truck_number},t.id))})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(g,{children:"Document Type *"}),e.jsxs(ae,{value:f.document_type,onValueChange:t=>F(s=>({...s,document_type:t})),children:[e.jsx(le,{children:e.jsx(ne,{placeholder:"Select Type"})}),e.jsx(ie,{children:ze.map(t=>e.jsx(D,{value:t,children:t},t))})]})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(g,{children:"Document Number"}),e.jsx(A,{value:f.document_number,onChange:t=>F(s=>({...s,document_number:t.target.value})),placeholder:"e.g. MH12AB1234"})]}),e.jsxs("div",{className:"space-y-1.5 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl",children:[e.jsxs(g,{className:"flex items-center gap-1.5 text-xs font-bold text-emerald-400",children:[e.jsx(We,{className:"w-3.5 h-3.5"}),f.document_type==="Insurance"?"Insurance Claim Helpline / Support Contact *":"Helpline / Emergency Contact (Optional)"]}),e.jsx(A,{value:f.helpline_number,onChange:t=>F(s=>({...s,helpline_number:t.target.value})),placeholder:"e.g. 1800-102-3456 / +91 9876543210 (Claim Support)",className:"font-mono text-xs bg-slate-950 border-emerald-500/30 text-emerald-300 placeholder:text-slate-500"}),e.jsx("p",{className:"text-[10px] text-emerald-400/80",children:"⚡ This Helpline Number will be displayed on the public QR scanned page for roadside inspection & emergency claim assistance."})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx(g,{children:"Issue Date"}),e.jsx(A,{type:"date",value:f.issue_date,onChange:t=>F(s=>({...s,issue_date:t.target.value})),className:"dark:[color-scheme:dark]"})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(g,{children:"Expiry Date *"}),e.jsx(A,{type:"date",value:f.expiry_date,onChange:t=>F(s=>({...s,expiry_date:t.target.value})),className:"dark:[color-scheme:dark]"})]})]}),e.jsxs("div",{className:"space-y-3 p-3.5 bg-slate-900/70 rounded-2xl border border-slate-800",children:[
    e.jsxs("div",{className:"flex items-center justify-between",children:[
      e.jsxs("div",{children:[
        e.jsxs(g,{className:"text-xs font-bold text-slate-100 flex items-center gap-1.5",children:[e.jsx(Be,{className:"w-4 h-4 text-primary"}),"Document Attachments (Up to 5 Files)"]}),
        e.jsx("p",{className:"text-[11px] text-slate-400 mt-0.5",children:"Attach front, back, tax challans, receipts, or endorsements (Max 5 files)."})
      ]}),
      e.jsxs(E,{variant:"outline",className:`font-mono text-[10px] font-bold ${(q.length+$.length)>=5?"bg-amber-500/20 text-amber-300 border-amber-500/40":"bg-primary/10 text-primary border-primary/20"}`,children:[q.length+$.length," / 5 Files"]})
    ]}),
    (q.length>0||$.length>0)&&e.jsxs("div",{className:"space-y-1.5 pt-1",children:[
      q.map((f,idx)=>e.jsxs("div",{key:`existing-${idx}`,className:"flex items-center justify-between p-2 rounded-xl bg-slate-950/80 border border-slate-800 text-xs",children:[
        e.jsxs("div",{className:"flex items-center gap-2 overflow-hidden",children:[
          e.jsxs("span",{className:"px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 font-mono text-[10px] font-bold shrink-0",children:["Doc ",idx+1]}),
          e.jsx("span",{className:"text-slate-300 truncate font-mono text-[11px]",children:f})
        ]}),
        e.jsxs("div",{className:"flex items-center gap-1 shrink-0",children:[
          e.jsx("a",{href:se?U.files.getUrl(se,f):"#",target:"_blank",rel:"noopener noreferrer",className:"px-2 py-1 text-[10px] text-primary hover:underline font-bold",children:"View ↗"}),
          e.jsx(l,{type:"button",variant:"ghost",size:"icon",className:"h-7 w-7 text-destructive hover:bg-destructive/10 rounded-lg",onClick:()=>Se(prev=>prev.filter((_,i)=>i!==idx)),title:"Remove",children:e.jsx(We,{className:"w-3.5 h-3.5"})})
        ]})
      ]})),
      $.map((f,idx)=>e.jsxs("div",{key:`new-${idx}`,className:"flex items-center justify-between p-2 rounded-xl bg-slate-950/80 border border-primary/30 text-xs",children:[
        e.jsxs("div",{className:"flex items-center gap-2 overflow-hidden",children:[
          e.jsxs("span",{className:"px-2 py-0.5 rounded-md bg-primary/20 text-primary font-mono text-[10px] font-bold shrink-0",children:["Doc ",q.length+idx+1," (New)"]}),
          e.jsx("span",{className:"text-slate-200 truncate font-mono text-[11px]",children:f.name}),
          e.jsxs("span",{className:"text-[10px] text-slate-500",children:["(",(f.size/1024).toFixed(0)," KB)"]})
        ]}),
        e.jsx(l,{type:"button",variant:"ghost",size:"icon",className:"h-7 w-7 text-destructive hover:bg-destructive/10 rounded-lg shrink-0",onClick:()=>Ce(prev=>prev.filter((_,i)=>i!==idx)),title:"Remove",children:e.jsx(We,{className:"w-3.5 h-3.5"})})
      ]}))
    ]}),
    (q.length+$.length)<5?e.jsx("div",{className:"pt-1",children:
      e.jsxs("label",{htmlFor:"multi_truck_doc_input",className:"flex flex-col items-center justify-center p-3.5 border-2 border-dashed border-slate-700 hover:border-primary/50 bg-slate-950/40 hover:bg-slate-950/80 rounded-2xl cursor-pointer transition text-center group",children:[
        e.jsx(xt,{className:"w-5 h-5 text-slate-400 group-hover:text-primary transition mb-1"}),
        e.jsxs("span",{className:"text-xs font-bold text-slate-300 group-hover:text-white",children:["+ Add Documents / Pages (",5-(q.length+$.length)," remaining)"]}),
        e.jsx("span",{className:"text-[10px] text-slate-500 mt-0.5",children:"Select PDF or Images (Supports multi-select, up to 5 files max)"}),
        e.jsx("input",{id:"multi_truck_doc_input",type:"file",multiple:!0,accept:".pdf,image/jpeg,image/png,image/gif,image/webp",onChange:t=>{
          const chosen=Array.from(t.target.files||[]);
          if(!chosen.length)return;
          const rem=5-(q.length+$.length);
          if(rem<=0){v.error("Maximum 5 files allowed per document.");return}
          const toAdd=chosen.slice(0,rem);
          if(chosen.length>rem){v.warning("Only "+rem+" more file(s) can be attached (max 5).")}
          Ce(p=>[...p,...toAdd]);t.target.value=""
        },className:"hidden"})
      ]})
    }):e.jsx("p",{className:"text-[11px] text-amber-400/90 text-center font-medium bg-amber-500/10 p-2 rounded-xl border border-amber-500/20",children:"✓ Maximum 5 attachments limit reached for this document."})
  ]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(g,{children:"Notes"}),e.jsx(Xe,{value:f.notes,onChange:t=>F(s=>({...s,notes:t.target.value})),rows:2,placeholder:"Additional details..."})]}),e.jsxs(je,{className:"pt-4",children:[e.jsx(l,{type:"button",variant:"outline",onClick:Ie,disabled:oe,children:"Cancel"}),e.jsx(l,{type:"submit",disabled:oe,children:oe?"Saving...":"Save Document"})]})]})]})}),e.jsx(Dt,{isOpen:!!Re,onClose:()=>ve(null),document:Re}),e.jsx(It,{isOpen:V.isOpen,onClose:()=>W(t=>({...t,isOpen:!1})),truckId:V.truckId,employeeId:V.employeeId,entityName:V.entityName}),e.jsx(Pt,{isOpen:ye,onClose:()=>te(!1),truck:L,qrToken:L?.truck_number}),e.jsx(Rt,{isOpen:k,onClose:()=>T(!1),truck:Ne}),e.jsx(Et,{isOpen:Ze,onOpenChange:ke,defaultRecipient:Z.recipient,defaultSubject:Z.subject,defaultBody:Z.body,richHtmlContent:Z.html,contextLabel:Z.label,defaultAttachment:Z.attachment}),e.jsx(Tt,{isOpen:_e.isOpen,onClose:()=>$e({isOpen:!1,doc:null,truck:null}),document:_e.doc,truck:_e.truck})]})};export{Lt as default};
