import{r as o,R as es,j as e,al as ie,av as ss,ao as as,a0 as te,aq as D,an as _e,ak as ts,ar as ls,aU as Te,ad as W,bU as ve,a_ as De,a9 as we,c4 as rs,cg as Re,a8 as Ie,cw as ns,at as os,a2 as is,aE as $e,a1 as ue}from"./vendor-react-Bs5V2qFE.js";import{D as le,a as re,b as ne,c as oe,d as Ce,n as Be,s as Le,v as be,L as g,I as N,w as K,B as n,T as Ge,j as ge,t as u,p as B,C as T,O as L,o as Oe,q as cs,r as ds,S as Q,e as ee,g as se,h as ae,i as J,k as Fe,x as Pe}from"./index-DLxf9dwO.js";import{S as ms}from"./SendMailDialog-DwU-GlVi.js";import"./vendor-radix-BQCqNqg0.js";import"./vendor-pdf-DtmgLs_2.js";
const JBC_VAULT_BACKUPS = {
  "JAI BHAVANI CARGO - LABOUR LICENSE": "/assets/docs/jai_bhavani_cargo_labour_license.pdf",
  "BANK VERIFIED LETTER": "/assets/docs/hdfc_bank_verified_letter_t8xpih3tbq.jpeg",
  "PASSPORT SIZE PHOTO": "/assets/docs/vinod_kumar_rathod_passport_size_photo_zbm84u58dk.jpeg",
  "UDYAM-TS-20-0193891": "/assets/docs/jai_bhavani_cargo_udhyam_annexure_70zsj9y030.pdf",
  "JAI BHAVANI CARGO - Cancelled Cheque": "/assets/docs/jai_bhavani_cargo_hdfc_cancelled_cheque_3gfuewnsk7.jpeg",
  "ADHAAR": "/assets/docs/vinod_kumar_rathod_adhaar_b9x1626gke.pdf",
  "HEAVY DRIVING LICENSE": "/assets/docs/img_2729_yzytzryqf3.JPG.jpeg",
  "PAN": "/assets/docs/vinod_kumar_rathod_pan_card_y1fu4ohh15.jpeg",
  "GST": "/assets/docs/jai_bhavani_cargo_gst_xt9lamef1x.pdf",
  "JAI BHAVANI CARGO - ALL TRUCK REGISTRATION CERTIFICATES": "/assets/docs/img_1909_7e4rqy1gf2_0arqs6jdqq.jpg"
};
function xs({isOpen:fe,onClose:G,companyInfo:d={},document:m=null,allDocuments:R=[],selectedDocIds:V=null}){const[a,z]=o.useState(""),[i,H]=o.useState(""),[v,Ne]=o.useState(""),[S,ce]=o.useState(!1),[A,q]=o.useState(m?"single":"dossier");es.useEffect(()=>{q(m?"single":"dossier")},[m,fe]);const I=o.useMemo(()=>Array.isArray(R)?V?R.filter(x=>V.has(x.id)):R:[],[R,V]),Y=o.useMemo(()=>{if(!m)return"";const x=a.trim()||"Sir / Madam",f=d.company_name||"JAI BHAVANI CARGO",l=d.company_gstin||"36DPXPR9171A1Z8";let b=`🏢 *${f} - OFFICIAL DOCUMENT SHARE*

`;return b+=`Dear *${x}*,

`,b+=`Please find the official company document from our corporate vault:

`,b+=`📄 *Document:* ${m.title}
`,b+=`📂 *Category:* ${m.category} ${m.sub_category?`(${m.sub_category})`:""}
`,m.financial_year&&m.financial_year!=="N/A"&&(b+=`📅 *Filing Period:* ${m.financial_year}
`),b+=`🏛️ *Company:* ${f}
`,b+=`🆔 *GSTIN:* ${l}
`,m.file_url&&(b+=`\n🔗 *Front Side Link:* ${m.file_url}\n`),m.back_file_url&&(b+=`\n🔗 *Back Side Link:* ${m.back_file_url}\n`),v.trim()&&(b+=`
📝 *Note:* ${v.trim()}
`),b+=`
📞 For verification or inquiries: ${d.company_phone||"+91 7794072244"}
`,b+=`🌐 ${d.company_website||"www.jaibhavanicargo.com"}`,b},[m,a,d,v]),je=o.useMemo(()=>{const x=a.trim()||"Sir / Madam",f=d.company_name||"JAI BHAVANI CARGO";let l=`🏢 *${f} - CORPORATE DOSSIER & COMPLIANCE VAULT*

`;return l+=`Dear *${x}*,

`,l+=`Please find the official corporate profile, tax registrations, banking coordinates, and compliance documents for *${f}* below:

`,l+=`📋 *COMPANY IDENTIFICATION & TAXES*
`,l+=`• Company Name: ${f}
`,l+=`• GSTIN: ${d.company_gstin||"36DPXPR9171A1Z8"}
`,d.pan_number&&(l+=`• PAN: ${d.pan_number}
`),d.tan_number&&(l+=`• TAN: ${d.tan_number}
`),(d.msme_number||d.udyam_number)&&(l+=`• MSME/Udyam: ${d.msme_number||d.udyam_number}
`),l+=`• Registered Address: ${d.company_address||"Plot no 3, Patel nagar, Ghatkesar, pin: 501301"}

`,l+=`🏦 *OFFICIAL BANKING COORDINATES*
`,l+=`• Bank Name: ${d.bank_name||"HDFC BANK"}
`,l+=`• Account Name: ${d.account_name||"JAI BHAVANI CARGO"}
`,l+=`• Account No: ${d.account_number||"50200117182677"}
`,l+=`• IFSC Code: ${d.ifsc_code||"HDFC0004480"}
`,l+=`• Branch: ${d.branch_name||"GHATKESAR BRANCH"}

`,I.length>0&&(l+=`📂 *VERIFIED VAULT DOCUMENTS (${I.length} ATTACHMENTS)*
`,I.forEach((b,me)=>{l+=`${me+1}. *${b.title}* (${b.category})
`,b.file_url&&(l+=`   🔗 Link: ${b.file_url}
`)}),l+=`
`),v.trim()&&(l+=`📝 *Note:* ${v.trim()}

`),l+=`📞 Official Contact: ${d.company_phone||"+91 7794072244"} | ✉️ ${d.company_email||"vinod@jaibhavanicargo.com"}
`,l+=`🌐 ${d.company_website||"www.jaibhavanicargo.com"}`,l},[d,I,a,v]),k=A==="single"?Y:je,$=o.useMemo(()=>{const x=String(i||"").replace(/[^0-9]/g,"");return x.length===10?`91${x}`:(x.length===12&&x.startsWith("91"),x)},[i]),O=async()=>{if(!$||$.length<10){u.error("Please enter a valid 10-digit mobile number");return}ce(!0);const x=a.trim()||"Valued Client";try{const f=await fetch("/hcgi/api/whatsapp/send",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({campaignName:"general_update",destination:$,userName:x,templateParams:[x,k],rawText:k,media:A==="single"&&m?.file_url?{url:m.file_url,filename:`${m.title.replace(/[^a-zA-Z0-9_-]/g,"_")}.pdf`}:null})}),l=await f.json();f.ok&&l.success?(u.success(`WhatsApp message sent successfully via Aisensy API! Message ID: ${l.messageId||"DELIVERED"}`),G()):u.error(`Aisensy API Notice: ${l.error||"Could not dispatch message"}`)}catch(f){console.error("WhatsApp dispatch error:",f),u.error(`Network error: ${f.message}`)}finally{ce(!1)}},c=()=>{const x=encodeURIComponent(k),f=$?`https://wa.me/${$}?text=${x}`:`https://wa.me/?text=${x}`;window.open(f,"_blank")},de=()=>{navigator.clipboard.writeText(k),u.success("WhatsApp message & document links copied to clipboard!")};return e.jsx(le,{open:fe,onOpenChange:G,children:e.jsxs(re,{className:"max-w-2xl bg-slate-900 border-slate-800 text-slate-100 rounded-3xl p-6 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]",children:[e.jsxs(ne,{className:"shrink-0 pb-3 border-b border-slate-800",children:[e.jsxs(oe,{className:"text-xl font-extrabold text-white flex items-center gap-2",children:[e.jsx(ie,{className:"w-5 h-5 text-emerald-400"}),"Share Company Documents via WhatsApp API"]}),e.jsx(Ce,{className:"text-xs text-slate-400",children:"Dispatch verified company certificates, tax filings, and corporate dossiers directly via Aisensy WhatsApp Business API."})]}),e.jsxs("div",{className:"space-y-4 py-3 overflow-y-auto flex-1 pr-1 scrollbar-none",children:[m&&e.jsx(Be,{value:A,onValueChange:q,className:"w-full",children:e.jsxs(Le,{className:"grid grid-cols-2 bg-slate-950 p-1 border border-slate-800 rounded-xl h-10",children:[e.jsxs(be,{value:"single",className:"text-xs font-bold data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg",children:["📄 Single Document (",m.title,")"]}),e.jsxs(be,{value:"dossier",className:"text-xs font-bold data-[state=active]:bg-emerald-600 data-[state=active]:text-white rounded-lg",children:["🏢 Complete Corporate Dossier (",I.length," Docs)"]})]})}),e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/60 p-4 rounded-2xl border border-slate-800",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsxs(g,{className:"text-xs font-bold text-slate-300 flex items-center gap-1.5",children:[e.jsx(ss,{className:"w-3.5 h-3.5 text-primary"})," Recipient Name / Designation"]}),e.jsx(N,{placeholder:"e.g. Bank Manager / Auditor / Client",value:a,onChange:x=>z(x.target.value),className:"bg-slate-900 border-slate-700 text-xs h-9 text-white rounded-xl"})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsxs(g,{className:"text-xs font-bold text-slate-300 flex items-center gap-1.5",children:[e.jsx(as,{className:"w-3.5 h-3.5 text-emerald-400"})," WhatsApp Mobile Number *"]}),e.jsx(N,{type:"tel",placeholder:"e.g. 9876543210 or 919876543210",value:i,onChange:x=>H(x.target.value),className:"bg-slate-900 border-slate-700 text-xs h-9 text-emerald-300 font-mono rounded-xl"})]}),e.jsxs("div",{className:"sm:col-span-2 space-y-1.5 pt-1",children:[e.jsx(g,{className:"text-xs font-semibold text-slate-400",children:"Custom Note (Optional)"}),e.jsx(N,{placeholder:"e.g. Please find our audited financials for loan processing.",value:v,onChange:x=>Ne(x.target.value),className:"bg-slate-900 border-slate-700 text-xs h-9 text-slate-200 rounded-xl"})]})]}),A==="single"&&m&&e.jsxs("div",{className:"p-3 bg-slate-950/40 rounded-xl border border-slate-800/80 flex items-center justify-between",children:[e.jsxs("div",{className:"flex items-center gap-2.5",children:[e.jsx("div",{className:"p-2 bg-emerald-500/10 rounded-lg text-emerald-400",children:e.jsx(te,{className:"w-4 h-4"})}),e.jsxs("div",{children:[e.jsx("h5",{className:"font-bold text-xs text-white",children:m.title}),e.jsxs("p",{className:"text-[10px] text-slate-400",children:[m.category," • ",m.financial_year||"Current"]})]})]}),m.file_url&&e.jsx(K,{variant:"outline",className:"text-[10px] font-mono text-emerald-400 border-emerald-500/30 bg-emerald-500/10",children:"Link Attached"})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs(g,{className:"text-xs font-bold text-slate-300 flex items-center gap-1.5",children:[e.jsx(ie,{className:"w-3.5 h-3.5 text-emerald-400"})," WhatsApp Message Live Preview"]}),e.jsxs(n,{variant:"ghost",size:"sm",onClick:de,className:"h-7 text-[11px] text-slate-400 hover:text-white px-2 rounded-lg",children:[e.jsx(D,{className:"w-3 h-3 mr-1"})," Copy"]})]}),e.jsx(Ge,{value:k,readOnly:!0,rows:8,className:"bg-slate-950 border-slate-800 text-slate-200 text-xs font-mono rounded-xl p-3 leading-relaxed resize-none selection:bg-emerald-500/30"})]})]}),e.jsxs(ge,{className:"shrink-0 pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center gap-2 justify-end",children:[e.jsx(n,{variant:"ghost",size:"sm",onClick:G,className:"w-full sm:w-auto text-xs text-slate-400 hover:text-white rounded-xl h-10",children:"Cancel"}),e.jsxs(n,{variant:"outline",size:"sm",onClick:c,className:"w-full sm:w-auto text-xs font-bold text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 rounded-xl h-10",children:[e.jsx(_e,{className:"w-3.5 h-3.5 mr-1.5"})," WhatsApp Web / App"]}),e.jsx(n,{size:"sm",onClick:O,disabled:S,className:"w-full sm:w-auto text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl h-10 shadow-lg shadow-emerald-600/25 px-5",children:S?e.jsxs(e.Fragment,{children:[e.jsx(ts,{className:"w-4 h-4 mr-1.5 animate-spin"})," Dispatching API..."]}):e.jsxs(e.Fragment,{children:[e.jsx(ls,{className:"w-3.5 h-3.5 mr-1.5"})," Send Direct WhatsApp (Aisensy API)"]})})]})]})})}const Ee=["All","Registration & Identity","Tax Returns (ITR)","Tax Returns (GST)","Financials & Banking","Agreements & Contracts","Loans & Legal","Fleet & Vehicle Documents","Other"],Me={"Registration & Identity":["GST Registration Certificate","PAN Card","Certificate of Incorporation (COI)","MSME / Udyam Certificate","Shop & Establishment License","Trademark / ISO Certificate","Other License"],"Tax Returns (ITR)":["ITR-V (Acknowledgement)","Computation Sheet","Tax Audit Report (Form 3CD)","Advance Tax Receipt","Self Assessment Tax Challan"],"Tax Returns (GST)":["GSTR-1 Monthly Return","GSTR-3B Summary Return","GSTR-9 Annual Return","GST Payment Challan","GSTR-2B Recon Sheet"],"Financials & Banking":["Audited Balance Sheet","Profit & Loss Statement","Bank Statement (6-12 Months)","Cancelled Cheque / Bank Letter","Net Worth Certificate","Form 26AS / AIS Statement"],"Loans & Legal":["Sanction Letter","Loan Account Statement","Lease / Rental Agreement","Director / Partner Identity Proof","Board Resolution"],Other:["General Document","Client Contract","Insurance Policy"]},Ue=["N/A","FY 2026-27","FY 2025-26","FY 2024-25","FY 2023-24","FY 2022-23","FY 2021-22"];
function getVaultDocExpiryInfo(expiryDate){
  if(!expiryDate)return{hasExpiry:!1,daysLeft:null,status:"none",badgeText:"No Expiry",badgeCls:"text-muted-foreground border-border",dateLabel:""};
  const isoStr=String(expiryDate).split("T")[0].split(" ")[0];
  if(!isoStr||isoStr.startsWith("2099-"))return{hasExpiry:!1,daysLeft:null,status:"none",badgeText:"No Expiry",badgeCls:"text-muted-foreground border-border",dateLabel:""};
  const expDay=new Date(isoStr+"T00:00:00");
  if(isNaN(expDay.getTime()))return{hasExpiry:!1,daysLeft:null,status:"none",badgeText:"No Expiry",badgeCls:"text-muted-foreground border-border",dateLabel:""};
  const now=new Date();
  const todayDay=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const daysLeft=Math.round((expDay.getTime()-todayDay.getTime())/86400000);
  const dateLabel=expDay.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
  if(daysLeft<0)return{hasExpiry:!0,daysLeft,status:"expired",badgeText:`🔴 Expired ${Math.abs(daysLeft)}d ago`,badgeCls:"bg-red-500/15 text-red-400 border-red-500/30 animate-pulse",dateLabel};
  if(daysLeft===0)return{hasExpiry:!0,daysLeft:0,status:"expiring",badgeText:"🔴 Expires Today",badgeCls:"bg-red-500/15 text-red-400 border-red-500/30 animate-pulse",dateLabel};
  if(daysLeft<=30)return{hasExpiry:!0,daysLeft,status:"expiring",badgeText:`🟠 Expiring ${daysLeft}d`,badgeCls:"bg-amber-500/15 text-amber-400 border-amber-500/30 animate-pulse",dateLabel};
  if(daysLeft<=60)return{hasExpiry:!0,daysLeft,status:"soon",badgeText:`🟡 Expiring ${daysLeft}d`,badgeCls:"bg-yellow-500/15 text-yellow-400 border-yellow-500/30",dateLabel};
  return{hasExpiry:!0,daysLeft,status:"active",badgeText:`🟢 Valid till ${dateLabel}`,badgeCls:"bg-emerald-500/10 text-emerald-400 border-emerald-500/20",dateLabel};
}
function addVaultExpiryOffset(months){
  const d=new Date();
  d.setMonth(d.getMonth()+months);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function triggerVaultAlertSync(docs){
  try{window.dispatchEvent(new CustomEvent("jbc_company_vault_updated",{detail:{docs}}));}catch{}
  try{fetch("/api/productivity/sync-vault-alerts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({docs:Array.isArray(docs)?docs:undefined})}).catch(()=>{});}catch{}
}
function getVaultAuthHeaders(){try{const raw=localStorage.getItem("pocketbase_auth");if(raw){const t=JSON.parse(raw)?.token;if(t)return{Authorization:"Bearer "+t}}}catch(_){}return{}}
const JBC_FY_OPTIONS=["2026-27","2025-26","2024-25"];
const JBC_FY_MONTHS=[{month:4,label:"Apr",quarter:"Q1"},{month:5,label:"May",quarter:"Q1"},{month:6,label:"Jun",quarter:"Q1"},{month:7,label:"Jul",quarter:"Q2"},{month:8,label:"Aug",quarter:"Q2"},{month:9,label:"Sep",quarter:"Q2"},{month:10,label:"Oct",quarter:"Q3"},{month:11,label:"Nov",quarter:"Q3"},{month:12,label:"Dec",quarter:"Q3"},{month:1,label:"Jan",quarter:"Q4"},{month:2,label:"Feb",quarter:"Q4"},{month:3,label:"Mar",quarter:"Q4"}];
const JBC_QUARTERS=[{id:"Q1",label:"Q1 (Apr–Jun)"},{id:"Q2",label:"Q2 (Jul–Sep)"},{id:"Q3",label:"Q3 (Oct–Dec)"},{id:"Q4",label:"Q4 (Jan–Mar)"}];
const JBC_ITR_CARDS=[{key:"ITR-V",title:"ITR-V Acknowledgment",cat:"Tax Returns (ITR)",sub:"ITR-V (Acknowledgement)"},{key:"COMPUTATION",title:"Computation of Income",cat:"Tax Returns (ITR)",sub:"Computation Sheet"},{key:"AUDIT_REPORT",title:"Audited Balance Sheet & P&L",cat:"Financials & Banking",sub:"Audited Balance Sheet"},{key:"FORM_26AS",title:"Form 26AS / AIS",cat:"Financials & Banking",sub:"Form 26AS / AIS Statement"}];
function jbcMaskId(val,keep=4){const s=String(val||"").trim();if(!s)return"Not Provided";if(s.length<=keep)return"••••";return"•".repeat(Math.max(4,s.length-keep))+s.slice(-keep)}
function jbcAyFromFy(fy){const m=String(fy||"").match(/(\d{4})-(\d{2})/);if(!m)return"AY —";return`AY ${Number(m[1])+1}-${String(Number(m[2])+1).padStart(2,"0")}`}
function PublicVaultShareViewer({token}){const[st,setSt]=o.useState({loading:!0,err:"",data:null});o.useEffect(()=>{fetch(`/api/vault/shares/${encodeURIComponent(token)}`).then(async r=>{const j=await r.json();if(!r.ok||!j.success)throw new Error(j.error||"Link unavailable");setSt({loading:!1,err:"",data:j})}).catch(err=>setSt({loading:!1,err:err.message||"Invalid or expired link",data:null}))},[token]);if(st.loading)return e.jsx("div",{className:"min-h-screen bg-[#070b14] text-slate-200 flex items-center justify-center p-6 text-sm",children:"Verifying secure Corporate Vault dossier..."});if(st.err||!st.data)return e.jsx("div",{className:"min-h-screen bg-[#070b14] text-slate-200 flex items-center justify-center p-6",children:e.jsxs("div",{className:"max-w-md w-full rounded-2xl border border-rose-500/30 bg-slate-900 p-6 text-center space-y-2",children:[e.jsx("h2",{className:"text-lg font-bold text-rose-400",children:"Dossier Unavailable"}),e.jsx("p",{className:"text-xs text-slate-400",children:st.err})]})});return e.jsx("div",{className:"min-h-screen bg-[#070b14] text-slate-100 p-4 md:p-8",children:e.jsxs("div",{className:"max-w-4xl mx-auto space-y-4",children:[e.jsxs("div",{className:"rounded-2xl border border-slate-800 bg-[#0d1424] p-5 flex items-center justify-between gap-3",children:[e.jsxs("div",{children:[e.jsx("div",{className:"text-[11px] font-bold uppercase tracking-wider text-emerald-400",children:"JAI BHAVANI CARGO • VERIFIED DOSSIER"}),e.jsx("h1",{className:"text-xl font-extrabold text-white mt-1",children:st.data.share?.label||"Corporate Vault Dossier"}),e.jsx("p",{className:"text-xs text-slate-400 mt-1",children:`Expires: ${new Date(st.data.share?.expires_at).toLocaleString("en-IN")} · Views: ${st.data.share?.view_count||1}`})]}),e.jsx("span",{className:"px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",children:"Signed & Time-Limited"})]}),e.jsx("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-3",children:(st.data.documents||[]).map(doc=>e.jsxs("div",{className:"rounded-2xl border border-slate-800 bg-[#0d1424] p-4 flex items-center justify-between gap-3",children:[e.jsxs("div",{className:"min-w-0",children:[e.jsx("div",{className:"text-sm font-bold text-white truncate",children:doc.title}),e.jsx("div",{className:"text-[11px] text-slate-400",children:[doc.category,doc.return_type,doc.financial_year].filter(Boolean).join(" · ")})]}),doc.signed_url&&e.jsx("a",{href:doc.signed_url,target:"_blank",rel:"noreferrer",className:"shrink-0 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold",children:"View PDF"})]},doc.id))})]})})}
function fs(){
const _shareMatch=typeof window!=="undefined"?window.location.pathname.match(/^\/vault\/share\/([a-f0-9]+)/i):null;
if(_shareMatch)return e.jsx(PublicVaultShareViewer,{token:_shareMatch[1]});
const[selectedFy,setSelectedFy]=o.useState("2025-26"),[gstMatrixMode,setGstMatrixMode]=o.useState("MONTHLY"),[shareMenuOpen,setShareMenuOpen]=o.useState(!1),[revealedIds,setRevealedIds]=o.useState({pan:!1,tan:!1,bank:!1}),[privateVaultDocs,setPrivateVaultDocs]=o.useState([]),[activeVaultSpace,setActiveVaultSpace]=o.useState("financiers"),[contractCategoryFilter,setContractCategoryFilter]=o.useState("All"),[contractSearchQuery,setContractSearchQuery]=o.useState(""),[financierTruckFilter,setFinancierTruckFilter]=o.useState("all"),[isAgreementModalOpen,setIsAgreementModalOpen]=o.useState(!1),[editingAgreement,setEditingAgreement]=o.useState(null),[agreementForm,setAgreementForm]=o.useState({title:"",counterparty:"",agreement_type:"Client Freight Agreement / SLA",start_date:"",expiry_date:"",contract_value:"",notes:"",file_url:""}),[fe,G]=o.useState(!0),[d,m]=o.useState(!1),[editingDocId,setEditingDocId]=o.useState(null),[hasBackSide,setHasBackSide]=o.useState(!1),[selectedBackFile,setSelectedBackFile]=o.useState(null),[previewSide,setPreviewSide]=o.useState("front"),[pdfViewerMode,setPdfViewerMode]=o.useState("auto"),[batchRcOpen,setBatchRcOpen]=o.useState(!1),[batchRcFiles,setBatchRcFiles]=o.useState([]),[batchRcTitle,setBatchRcTitle]=o.useState("Fleet Commercial Vehicle RCs (Consolidated Compilation)"),[batchRcUploading,setBatchRcUploading]=o.useState(!1),[batchRcProgress,setBatchRcProgress]=o.useState(""),[batchRcTargetMode,setBatchRcTargetMode]=o.useState("append"),[selectedCompilationId,setSelectedCompilationId]=o.useState(null),[existingAttachedRcs,setExistingAttachedRcs]=o.useState([]),[activePreviewTruckIdx,setActivePreviewTruckIdx]=o.useState(0),[R,V]=o.useState(!1),[a,z]=o.useState({id:"companysettings",company_name:"JAI BHAVANI CARGO",company_gstin:"36DPXPR9171A1Z8",pan_number:"",tan_number:"",cin_number:"",msme_number:"",udyam_number:"",company_address:"Plot no 3, Patel nagar, Ghatkesar, pin: 501301",company_phone:"+91 7794072244",company_email:"vinod@jaibhavanicargo.com",company_website:"www.jaibhavanicargo.com",bank_name:"HDFC BANK",account_name:"JAI BHAVANI CARGO",account_number:"50200117182677",ifsc_code:"HDFC0004480",branch_name:"GHATKESAR BRANCH",company_docs_json:"[]"}),[i,H]=o.useState([]),[v,Ne]=o.useState(""),[S,ce]=o.useState("All"),[A,q]=o.useState("All"),[expiryFilter,setExpiryFilter]=o.useState("All"),[I,Y]=o.useState(!1),[je,k]=o.useState(!1),[$,O]=o.useState(!1),[c,de]=o.useState(null),[x,f]=o.useState(!1),[l,b]=o.useState({recipient:"",subject:"",body:"",html:"",label:""}),[me,xe]=o.useState({isOpen:!1,doc:null}),[F,Ve]=o.useState(!0),[P,he]=o.useState(new Set);o.useEffect(()=>{Array.isArray(i)&&he(new Set(i.map(s=>s.id)))},[i]);const openVaultDocView=(searchKey,fallback)=>{const sk=searchKey.toLowerCase();const custom=(i||[]).find(d=>{if(!d)return!1;const txt=`${d.title||""} ${d.sub_category||""}`.toLowerCase();if(sk==="gst")return txt.includes("gst")&&(txt.includes("certificate")||txt.includes("registration"))&&!txt.includes("gstr")&&!txt.includes("return");return txt.includes(sk);});setActivePreviewTruckIdx(0);setPreviewSide("front");de(custom&&(custom.file_url||(custom.attached_files&&custom.attached_files.length>0))?custom:fallback);};const ye=s=>{if(!s?.file_url)return u.error("No file URL available for download");const t=document.createElement("a");t.href=s.file_url,t.download=s.file_name||s.title||"document",t.target="_blank",document.body.appendChild(t),t.click(),document.body.removeChild(t),u.success(`Downloading "${s.title}"...`)},ze=s=>{he(t=>{const r=new Set(t);return r.has(s)?r.delete(s):r.add(s),r})},He=()=>{P.size===i.length?he(new Set):he(new Set(i.map(s=>s.id)))},Ye=()=>{const s=i.slice(0,15).map(r=>`<tr><td style="padding:5px 0;font-size:12px;color:#64748b">${r.category||"—"}</td><td style="padding:5px 0;font-size:12px;color:#1e293b">${r.title||"—"}</td><td style="padding:5px 0;font-size:12px;color:#6366f1">${r.financial_year||"—"}</td></tr>`).join(""),t=`<div style="font-family:sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden"><div style="background:linear-gradient(135deg,#1e293b,#0f172a);padding:20px 24px"><p style="color:#94a3b8;font-size:11px;font-weight:700;letter-spacing:2px;margin:0 0 6px">JAI BHAVANI CARGO</p><h2 style="color:#f8fafc;font-size:20px;font-weight:800;margin:0">Company Document Vault Index</h2><p style="color:#64748b;font-size:12px;margin:6px 0 0">${i.length} documents stored</p></div><div style="padding:20px 24px;background:#f8fafc"><table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left;font-size:10px;font-weight:700;color:#94a3b8;padding-bottom:8px;letter-spacing:1px">CATEGORY</th><th style="text-align:left;font-size:10px;font-weight:700;color:#94a3b8;padding-bottom:8px;letter-spacing:1px">DOCUMENT</th><th style="text-align:left;font-size:10px;font-weight:700;color:#94a3b8;padding-bottom:8px;letter-spacing:1px">FY</th></tr></thead><tbody>${s}</tbody></table>${i.length>15?`<p style="font-size:11px;color:#94a3b8;margin-top:10px">+ ${i.length-15} more documents</p>`:""}<p style="margin-top:14px;font-size:11px;color:#94a3b8">Company: ${a.company_name} | GSTIN: ${a.company_gstin}</p></div></div>`;b({recipient:"",subject:"Company Vault Document Index – Jai Bhavani Cargo",body:"Please find the company document vault index below.",html:t,label:"Vault Document Index"}),f(!0)},[h,E]=o.useState({title:"",category:"Tax Returns (ITR)",sub_category:"ITR-V (Acknowledgement)",financial_year:"FY 2024-25",expiry_date:"",notes:"",file_url:"",back_file_url:""}),[M,Ae]=o.useState(null),[p,y]=o.useState({...a});o.useEffect(()=>{We();fetch("/api/vault/documents",{headers:getVaultAuthHeaders()}).then(r=>r.json()).then(j=>{if(j?.success&&Array.isArray(j.data))setPrivateVaultDocs(j.data)}).catch(()=>{})},[]);const We=async()=>{G(!0);try{let s;try{s=await B.collection("company_settings").getOne("companysettings",{$autoCancel:!1})}catch{const r=await B.collection("company_settings").getList(1,1,{$autoCancel:!1});r.items?.length>0&&(s=r.items[0])}if(s){z({id:s.id,company_name:s.company_name||"JAI BHAVANI CARGO",company_gstin:s.company_gstin||"36DPXPR9171A1Z8",pan_number:s.pan_number||"",tan_number:s.tan_number||"",cin_number:s.cin_number||"",msme_number:s.msme_number||"",udyam_number:s.udyam_number||"",company_address:s.company_address||"",company_phone:s.company_phone||"",company_email:s.company_email||"",company_website:s.company_website||"",bank_name:s.bank_name||"",account_name:s.account_name||"",account_number:s.account_number||"",ifsc_code:s.ifsc_code||"",branch_name:s.branch_name||"",company_docs_json:s.company_docs_json||"[]"});try{const t=JSON.parse(s.company_docs_json||"[]");H(Array.isArray(t)?t:[])}catch{H([])}}}catch(s){console.error("Error loading company data:",s),u.error("Failed to load company vault details")}finally{G(!1)}},Je=async s=>{s.preventDefault(),m(!0);try{const t={...p};await B.collection("company_settings").update(a.id,t,{$autoCancel:!1}),z({...p}),u.success("Company profile & tax details updated successfully!"),O(!1)}catch(t){console.error("Error saving company details:",t),u.error("Failed to update company settings")}finally{m(!1)}},X=(s="Tax Returns (ITR)",t="ITR-V (Acknowledgement)",slotOpts=null)=>{
  setEditingDocId(null),
  setHasBackSide(!1),
  setSelectedBackFile(null),
  E({
    title:slotOpts?.suggestedTitle||"",
    category:s,
    sub_category:t,
    financial_year:slotOpts?.financial_year||(s.includes("ITR")?"FY 2024-25":"N/A"),
    expiry_date:"",
    notes:"",
    file_url:"",
    back_file_url:"",
    tax_month:slotOpts?.tax_month||null,
    tax_quarter:slotOpts?.tax_quarter||"",
    period_type:slotOpts?.period_type||"",
    return_type:slotOpts?.return_type||""
  }),
  Ae(null),
  Y(!0)
},
handleOpenEdit=(s)=>{
  setEditingDocId(s.id),
  setHasBackSide(Boolean(s.back_file_url)),
  setSelectedBackFile(null),
  E({
    title:s.title||"",
    category:s.category||"Registration & Identity",
    sub_category:s.sub_category||"General",
    financial_year:s.financial_year||"N/A",
    expiry_date:s.expiry_date?String(s.expiry_date).split("T")[0]:"",
    notes:s.notes||"",
    file_url:s.file_url||"",
    back_file_url:s.back_file_url||"",
    tax_month:s.tax_month||null,
    tax_quarter:s.tax_quarter||"",
    period_type:s.period_type||"",
    return_type:s.return_type||""
  }),
  Ae(null),
  Y(!0)
},
openBatchRcModal=(targetDoc=null)=>{
  if(targetDoc){
    setBatchRcTargetMode("append"),
    setSelectedCompilationId(targetDoc.id),
    setBatchRcTitle(targetDoc.title||"Fleet Commercial Vehicle RCs Compilation"),
    setExistingAttachedRcs(Array.isArray(targetDoc.attached_files)?[...targetDoc.attached_files]:[])
  }else{
    const existingComp=(i||[]).find(d=>d&&(d.is_multi_file||(d.attached_files&&d.attached_files.length>0)));
    if(existingComp){
      setBatchRcTargetMode("append"),
      setSelectedCompilationId(existingComp.id),
      setBatchRcTitle(existingComp.title||"Fleet Commercial Vehicle RCs Compilation"),
      setExistingAttachedRcs(Array.isArray(existingComp.attached_files)?[...existingComp.attached_files]:[])
    }else{
      setBatchRcTargetMode("new"),
      setSelectedCompilationId(null),
      setBatchRcTitle("Fleet Commercial Vehicle RCs (Consolidated Compilation)"),
      setExistingAttachedRcs([])
    }
  }
  setBatchRcFiles([]),
  setBatchRcOpen(!0)
},
Ke=async s=>{
  if(s.preventDefault(),!h.title.trim())return u.error("Document title is required");
  if(!M&&!h.file_url.trim()&&!editingDocId)return u.error("Please upload a file or provide a valid file URL");
  V(!0);
  try{
    const cleanExpiry = h.expiry_date ? String(h.expiry_date).split("T")[0] : "";
    const tdExpiryIso = cleanExpiry ? new Date(cleanExpiry+"T00:00:00").toISOString() : "2099-12-31T00:00:00.000Z";
    let t=h.file_url.trim(),r=M?M.name:(t?"External Link":"Document"),w=M?`${(M.size/(1024*1024)).toFixed(2)} MB`:"N/A";
    if(M){
      const _=new FormData;
      _.append("file",M);
      _.append("truck_id","COMPANY_VAULT");
      _.append("document_type","Other");
      _.append("document_name",h.title.trim());
      _.append("notes",`Company Vault: ${h.title} (${h.category})`);
      _.append("status","Active");
      _.append("expiry_date",tdExpiryIso);
      const ke=await B.collection("truck_documents").create(_,{$autoCancel:!1});
      t=B.files.getURL(ke,ke.file);
    }
    let backUrl = h.back_file_url ? h.back_file_url.trim() : "";
    if(hasBackSide && selectedBackFile){
      const _b=new FormData;
      _b.append("file",selectedBackFile);
      _b.append("truck_id","COMPANY_VAULT");
      _b.append("document_type","Other");
      _b.append("document_name",`${h.title.trim()} (Back Side)`);
      _b.append("notes",`Company Vault: ${h.title} (Back Side)`);
      _b.append("status","Active");
      _b.append("expiry_date",tdExpiryIso);
      const keBack=await B.collection("truck_documents").create(_b,{$autoCancel:!1});
      backUrl=B.files.getURL(keBack,keBack.file);
    }
    let j;
    if(editingDocId){
      j=i.map(doc=>{
        if(doc.id===editingDocId){
          const finalBack = hasBackSide ? (selectedBackFile ? backUrl : (backUrl || doc.back_file_url || "")) : "";
          return {
            ...doc,
            title:h.title.trim(),
            category:h.category,
            sub_category:h.sub_category||"General",
            financial_year:h.financial_year||"N/A",
            expiry_date:cleanExpiry,
            file_url:M?t:(t||doc.file_url),
            file_name:M?r:(t?r:doc.file_name),
            file_size:M?w:doc.file_size,
            back_file_url:finalBack,
            has_back_side:Boolean(finalBack),
            notes:h.notes.trim(),
            tax_month:h.tax_month||doc.tax_month||null,
            tax_quarter:h.tax_quarter||doc.tax_quarter||"",
            period_type:h.period_type||doc.period_type||"",
            return_type:h.return_type||doc.return_type||"",
            updated_at:new Date().toISOString()
          };
        }
        return doc;
      });
      u.success(`"${h.title}" updated successfully!`);
    } else {
      const finalBack = hasBackSide ? backUrl : "";
      const C={
        id:"doc_"+Date.now()+"_"+Math.random().toString(36).substring(2,7),
        title:h.title.trim(),
        category:h.category,
        sub_category:h.sub_category||"General",
        financial_year:h.financial_year||"N/A",
        expiry_date:cleanExpiry,
        file_url:t,
        file_name:r,
        file_size:w,
        back_file_url:finalBack,
        has_back_side:Boolean(finalBack),
        notes:h.notes.trim(),
        tax_month:h.tax_month||null,
        tax_quarter:h.tax_quarter||"",
        period_type:h.period_type||"",
        return_type:h.return_type||"",
        created_at:new Date().toISOString()
      };
      j=[C,...i];
      u.success(`"${C.title}" uploaded to Company Vault!`);
    }
    const U=JSON.stringify(j);
    try{
      await B.collection("company_settings").update(a.id,{company_docs_json:U},{$autoCancel:!1});
    }catch(updErr){
      const rList=await B.collection("company_settings").getList(1,1,{$autoCancel:!1});
      if(rList.items?.length>0){
        await B.collection("company_settings").update(rList.items[0].id,{company_docs_json:U},{$autoCancel:!1});
      }
    }
    H(j);
    z(_=>({..._,company_docs_json:U}));
    try{localStorage.setItem("jbc_company_vault_docs",U)}catch(e){}
    triggerVaultAlertSync(j);
    Y(!1);
    setEditingDocId(null);
    setHasBackSide(!1);
    setSelectedBackFile(null);
    Ae(null);
  }catch(err){
    console.error("Error saving document:",err);
    const msg=err?.data?.message||err?.message||(err?.data?JSON.stringify(err.data):"Failed to save document");
    u.error(`Failed to save document: ${msg}`);
  }finally{
    V(!1);
  }
},
compressImageFile=async(file)=>{
  if(!file||!file.type||!file.type.startsWith("image/"))return file;
  if(file.size<=1024*1024)return file;
  return new Promise(resolve=>{
    try{
      const reader=new FileReader();
      reader.onload=e=>{
        const img=new Image();
        img.onload=()=>{
          try{
            const canvas=document.createElement("canvas");
            let w=img.width,h=img.height;
            const maxDim=1920;
            if(w>maxDim||h>maxDim){
              if(w>h){h=Math.round((h*maxDim)/w);w=maxDim}
              else{w=Math.round((w*maxDim)/h);h=maxDim}
            }
            canvas.width=w;
            canvas.height=h;
            const ctx=canvas.getContext("2d");
            ctx.drawImage(img,0,0,w,h);
            canvas.toBlob(blob=>{
              if(blob&&blob.size<file.size){
                const compName=file.name.replace(/\.[^/.]+$/,".jpg");
                const compressed=new File([blob],compName,{type:"image/jpeg"});
                resolve(compressed);
              }else{
                resolve(file);
              }
            },"image/jpeg",0.85);
          }catch(_){resolve(file)}
        };
        img.onerror=()=>resolve(file);
        img.src=e.target.result;
      };
      reader.onerror=()=>resolve(file);
      reader.readAsDataURL(file);
    }catch(_){resolve(file)}
  });
},
batchUpload50RCs=async()=>{
  if(batchRcTargetMode==="new"&&!batchRcFiles.length)return u.error("Please select at least one truck RC to create compilation");
  if(!batchRcFiles.length&&!existingAttachedRcs.length)return u.error("No truck RCs to save in compilation");
  if(!batchRcTitle.trim())return u.error("Please provide a title for the dossier");

  setBatchRcUploading(!0);
  try{
    const newlyUploaded=[];
    if(batchRcFiles.length>0){
      u.info(`Uploading ${batchRcFiles.length} truck RCs... Please wait.`);
      for(let idx=0;idx<batchRcFiles.length;idx++){
        const rawFile=batchRcFiles[idx];
        setBatchRcProgress(`Preparing & uploading truck RC ${idx+1} of ${batchRcFiles.length}: ${rawFile.name}...`);
        const fileToUpload=await compressImageFile(rawFile);
        const formData=new FormData();
        formData.append("file",fileToUpload);
        formData.append("truck_id","FLEET_RC_BUNDLE");
        formData.append("document_type","RC");
        formData.append("document_name",rawFile.name);
        formData.append("status","Active");
        formData.append("expiry_date","2099-12-31T00:00:00.000Z");
        const res=await B.collection("truck_documents").create(formData,{$autoCancel:!1});
        const rawFileStr=Array.isArray(res.file)?res.file[0]:(res.file||(res.files&&res.files[0])||"");
        const fileUrl=rawFileStr?B.files.getURL(res,rawFileStr):(res.file_url||"");

        let truckNum="";
        const cleanName=rawFile.name.replace(/\.[^/.]+$/,"").replace(/\.[^/.]+$/,"");
        if(!/^(img|image|scan|doc|photo|file|p_)/i.test(cleanName)){
          const truckMatch=cleanName.match(/([A-Z]{2}\s*[-]?\s*[0-9]{1,2}\s*[-]?\s*[A-Z]{1,3}\s*[-]?\s*[0-9]{4})/i);
          if(truckMatch)truckNum=truckMatch[1].replace(/[\s-]/g,"").toUpperCase();
        }
        if(!truckNum){
          truckNum=`Truck ${existingAttachedRcs.length+idx+1}`;
        }

        newlyUploaded.push({
          id:"rc_"+Date.now()+"_"+idx,
          name:rawFile.name,
          url:fileUrl,
          size:(fileToUpload.size/(1024*1024)).toFixed(2)+" MB",
          truck_number:truckNum,
          uploaded_at:new Date().toISOString()
        });
      }
    }

    let merged=[...existingAttachedRcs];
    newlyUploaded.forEach(newRc=>{
      const exIdx=merged.findIndex(m=>m.truck_number===newRc.truck_number);
      if(exIdx>=0){
        merged[exIdx]=newRc;
      }else{
        merged.push(newRc);
      }
    });

    const totalCount=merged.length;
    const finalTitle=batchRcTitle.trim()||`Fleet Commercial Vehicle RCs (${totalCount} Trucks)`;
    const docList=Array.isArray(i)?[...i]:[];
    let updatedList;

    if(batchRcTargetMode==="append"){
      let found=false;
      updatedList=docList.map(doc=>{
        if((selectedCompilationId&&doc.id===selectedCompilationId)||(!selectedCompilationId&&(doc.is_multi_file||doc.attached_files?.length>0))){
          found=true;
          return {
            ...doc,
            title:finalTitle,
            file_url:merged[0]?.url||doc.file_url,
            file_size:`${totalCount} Truck RCs Attached`,
            is_multi_file:!0,
            rc_count:totalCount,
            file_count:totalCount,
            attached_files:merged,
            updated_at:new Date().toISOString()
          };
        }
        return doc;
      });
      if(!found&&docList.length>0){
        const firstComp=docList.find(d=>d&&(d.is_multi_file||d.title?.includes("REGISTRATION CERTIFICATES")));
        if(firstComp){
          updatedList=docList.map(doc=>doc.id===firstComp.id?{
            ...doc,
            title:finalTitle,
            file_url:merged[0]?.url||doc.file_url,
            file_size:`${totalCount} Truck RCs Attached`,
            is_multi_file:!0,
            rc_count:totalCount,
            file_count:totalCount,
            attached_files:merged,
            updated_at:new Date().toISOString()
          }:doc);
          found=true;
        }
      }
      if(!found){
        const newDoc={
          id:"vault_"+Date.now(),
          title:finalTitle,
          category:"Fleet & Vehicle Documents",
          sub_category:"Commercial Vehicle RC Compilation",
          financial_year:"N/A",
          file_url:merged[0]?.url||"",
          file_size:`${totalCount} Truck RCs Attached`,
          notes:"Consolidated commercial vehicle registration certificates for fleet financing & bank compliance.",
          is_multi_file:!0,
          rc_count:totalCount,
          file_count:totalCount,
          attached_files:merged,
          created_at:new Date().toISOString()
        };
        updatedList=[newDoc,...docList];
      }
      u.success(`Successfully updated compilation! Now contains ${totalCount} truck RCs.`);
    }else{
      const newDoc={
        id:"vault_"+Date.now(),
        title:finalTitle,
        category:"Fleet & Vehicle Documents",
        sub_category:"Commercial Vehicle RC Compilation",
        financial_year:"N/A",
        file_url:merged[0]?.url||"",
        file_size:`${totalCount} Truck RCs Attached`,
        notes:"Consolidated commercial vehicle registration certificates for fleet financing & bank compliance.",
        is_multi_file:!0,
        rc_count:totalCount,
        file_count:totalCount,
        attached_files:merged,
        created_at:new Date().toISOString()
      };
      updatedList=[newDoc,...docList];
      u.success(`Successfully created compilation with ${totalCount} truck RCs!`);
    }

    const w=JSON.stringify(updatedList);
    try{
      await B.collection("company_settings").update(a?.id||"companysettings",{company_docs_json:w},{$autoCancel:!1});
    }catch(updErr){
      const rList=await B.collection("company_settings").getList(1,1,{$autoCancel:!1});
      if(rList.items?.length>0){
        await B.collection("company_settings").update(rList.items[0].id,{company_docs_json:w},{$autoCancel:!1});
      }
    }

    H(updatedList);
    z(C=>({...C,company_docs_json:w}));
    try{localStorage.setItem("jbc_company_vault_docs",w)}catch(e){}

    setBatchRcOpen(!1);
    setBatchRcFiles([]);
    setExistingAttachedRcs([]);
  }catch(err){
    console.error("Batch RC compilation failed:",err);
    let msg=err?.message||(typeof err==="string"?err:"Network or server error");if(err?.data?.data){const fe=Object.entries(err.data.data).map(([k,v])=>k+": "+(v?.message||v)).join("; ");if(fe)msg+=" ("+fe+")";}else if(err?.data?.message){msg=err.data.message;}
    u.error(`Failed to save truck RCs: ${msg}`);
  }finally{
    setBatchRcUploading(!1);
    setBatchRcProgress("");
  }
},qe=async(s,t)=>{if(window.confirm(`Are you sure you want to delete "${t}" from Company Vault?`))try{const r=i.filter(C=>C.id!==s),w=JSON.stringify(r);await B.collection("company_settings").update(a.id,{company_docs_json:w},{$autoCancel:!1}),H(r),z(C=>({...C,company_docs_json:w})),triggerVaultAlertSync(r),u.success("Document deleted successfully")}catch(r){console.error("Error deleting document:",r),u.error("Failed to delete document")}},Se=o.useMemo(()=>Array.isArray(i)?i.filter(s=>{if(!s)return!1;const t=S==="All"||s.category===S,r=A==="All"||s.financial_year===A,w=(s.title||s.file_name||"Document").toLowerCase(),C=(s.sub_category||"").toLowerCase(),j=(s.notes||"").toLowerCase(),U=v.trim().toLowerCase(),_=!U||w.includes(U)||C.includes(U)||j.includes(U),expInfo=getVaultDocExpiryInfo(s.expiry_date),ef=expiryFilter==="All"?!0:expiryFilter==="alerts"?(expInfo.hasExpiry&&expInfo.daysLeft<=60):expiryFilter==="expired"?expInfo.status==="expired":expiryFilter==="expiring30"?(expInfo.hasExpiry&&expInfo.daysLeft>=0&&expInfo.daysLeft<=30):expiryFilter==="has_expiry"?expInfo.hasExpiry:!expInfo.hasExpiry;return t&&r&&_&&ef}):[],[i,S,A,v,expiryFilter]),vaultExpiryAlerts=o.useMemo(()=>Array.isArray(i)?i.map(s=>({doc:s,exp:getVaultDocExpiryInfo(s?.expiry_date)})).filter(x=>x.doc&&x.exp.hasExpiry&&x.exp.daysLeft<=60).sort((a1,b1)=>a1.exp.daysLeft-b1.exp.daysLeft):[],[i]),Z=o.useMemo(()=>{if(!Array.isArray(i))return{total:0,itr:0,gst:0,reg:0,fin:0,expiring:0,expired:0};const s=i.length,t=i.filter(j=>j&&j.category==="Tax Returns (ITR)").length,r=i.filter(j=>j&&j.category==="Tax Returns (GST)").length,w=i.filter(j=>j&&j.category==="Registration & Identity").length,C=i.filter(j=>j&&j.category==="Financials & Banking").length,exp=i.filter(j=>{const f=getVaultDocExpiryInfo(j?.expiry_date);return f.hasExpiry&&f.daysLeft>=0&&f.daysLeft<=60}).length,expd=i.filter(j=>getVaultDocExpiryInfo(j?.expiry_date).status==="expired").length;return{total:s,itr:t,gst:r,reg:w,fin:C,expiring:exp,expired:expd}},[i]),pe=o.useMemo(()=>{let s=`🏢 *${a.company_name||"JAI BHAVANI CARGO"} - OFFICIAL COMPANY DOSSIER*
`;s+=`--------------------------------------------------
`,s+=`📍 *Registered Address*: ${a.company_address||"N/A"}
`,s+=`📧 *Email*: ${a.company_email||"N/A"} | 📞 *Phone*: ${a.company_phone||"N/A"}

`,s+=`📌 *REGISTRATION & TAX IDENTIFIER NUMBERS*:
`,s+=`• GSTIN: ${a.company_gstin||"N/A"}
`,s+=`• PAN Number: ${a.pan_number||"N/A"}
`,s+=`• TAN Number: ${a.tan_number||"N/A"}
`,s+=`• CIN / Reg No: ${a.cin_number||"N/A"}
`,s+=`• MSME / Udyam: ${a.udyam_number||a.msme_number||"N/A"}

`,s+=`🏦 *BANK ACCOUNT DETAILS (FOR PAYMENTS & LOANS)*:
`,s+=`• Bank Name: ${a.bank_name||"HDFC BANK"}
`,s+=`• Account Name: ${a.account_name||a.company_name}
`,s+=`• Account Number: ${a.account_number||"N/A"}
`,s+=`• IFSC Code: ${a.ifsc_code||"N/A"}
`,s+=`• Branch: ${a.branch_name||"N/A"}

`;const t=i.filter(r=>r&&P.has(r.id));return s+=`📁 *COMPANY VAULT DOCUMENTS (${t.length} ATTACHED)*:
`,t.length===0?s+=`(No files selected in shared dossier)
`:t.forEach((r,w)=>{s+=`${w+1}. [${r.category}] ${r.title} ${r.financial_year!=="N/A"?`(${r.financial_year})`:""}
`,r.file_url&&(F?s+=`   🔗 Direct Download Link: ${r.file_url}
`:s+=`   🔒 Download Access: Restricted / View Only
`)}),s+=`
--------------------------------------------------
`,s+="Generated via Jai Bhavani Cargo Corporate Vault System.",s},[a,i,P,F]),Xe=()=>{navigator.clipboard.writeText(pe),u.success("Company Dossier details & download links copied to clipboard!")},Ze=()=>{const s=encodeURIComponent(pe);window.open(`https://wa.me/?text=${s}`,"_blank")},Qe=()=>{const s=`<div style="font-family: monospace; white-space: pre-wrap; font-size: 13px; color: #1e293b; line-height: 1.5; background: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid #e2e8f0;">${pe}</div>`;b({recipient:a.company_email||"",subject:"Company Dossier Credentials - Jai Bhavani Cargo",body:`Dear Team,

Please find the Jai Bhavani Cargo official company dossier and active documents attached below.

Regards,
Vinod kumar Rathod`,html:s,label:"Company Vault Dossier"}),f(!0)};
const isAgreementDoc = (doc) => {
  if (!doc) return false;
  const cat = (doc.category || '').toLowerCase();
  const sub = (doc.sub_category || '').toLowerCase();
  const title = (doc.title || '').toLowerCase();
  return cat.includes('agreement') || cat.includes('contract') || cat.includes('legal') ||
         sub.includes('agreement') || sub.includes('contract') || sub.includes('lease') ||
         sub.includes('resolution') || sub.includes('mou') || sub.includes('nda') ||
         title.includes('agreement') || title.includes('contract') || title.includes('lease') ||
         title.includes('mou') || title.includes('sla');
};

const handle1ClickWhatsAppFinancier = () => {
  const t2 = a; // company info is stored in 'a' in this bundle
  let msg = "*JAI BHAVANI CARGO - OFFICIAL FINANCIER & TRUCK LOAN DOSSIER*\n";
  msg += "========================================\n";
  msg += "🏢 *Company:* " + (t2.company_name || 'JAI BHAVANI CARGO') + "\n";
  msg += "📋 *GSTIN:* " + (t2.company_gstin || '36DPXPR9171A1Z8') + "\n";
  msg += "💳 *PAN:* DPXPR9171A | *Udyam:* UDYAM-TS-02-0056912\n";
  msg += "📍 *Office:* " + (t2.company_address || 'Plot no 3, Patel nagar, Ghatkesar - 501301') + "\n";
  msg += "📞 *Contact:* " + (t2.company_phone || '+91 7794072244') + "\n\n";
  msg += "🏦 *BANKING COORDINATES:*\n";
  msg += "• Bank: " + (t2.bank_name || 'HDFC BANK') + " (" + (t2.branch_name || 'GHATKESAR BRANCH') + ")\n";
  msg += "• A/c Name: " + (t2.account_name || 'JAI BHAVANI CARGO') + "\n";
  msg += "• A/c No: *" + (t2.account_number || '50200117182677') + "*\n";
  msg += "• IFSC: *" + (t2.ifsc_code || 'HDFC0004480') + "*\n\n";
  msg += "📑 *DOCUMENTS (DIRECT DOWNLOAD):*\n";
  msg += "1. GST Certificate (GSTIN: " + (t2.company_gstin || '36DPXPR9171A1Z8') + ")\n";
  msg += "   https://www.jaibhavanicargo.com/assets/docs/gst_certificate_jaibhavanicargo.pdf\n\n";
  msg += "2. PAN Card (DPXPR9171A)\n";
  msg += "   https://www.jaibhavanicargo.com/assets/docs/pan_card_jaibhavanicargo.pdf\n\n";
  msg += "3. MSME / Udyam Certificate\n";
  msg += "   https://www.jaibhavanicargo.com/assets/docs/msme_certificate_jaibhavanicargo.pdf\n\n";
  msg += "4. HDFC Bank Verification Letter\n";
  msg += "   https://www.jaibhavanicargo.com/assets/docs/hdfc_bank_verification_letter.pdf\n\n";
  msg += "5. Cancelled Cheque\n";
  msg += "   https://www.jaibhavanicargo.com/assets/docs/hdfc_cancelled_cheque.pdf\n\n";
  msg += "6. Fleet RCs Batch (50+ Trucks)\n";
  msg += "   https://www.jaibhavanicargo.com/assets/docs/all_50_truck_rcs_batch.pdf\n\n";
  msg += "7. Director Heavy DL\n";
  msg += "   https://www.jaibhavanicargo.com/assets/docs/director_heavy_transport_dl.pdf\n\n";
  msg += "8. Director Aadhaar\n";
  msg += "   https://www.jaibhavanicargo.com/assets/docs/director_aadhaar_card.pdf\n";
  const url = 'https://wa.me/?text=' + encodeURIComponent(msg);
  window.open(url, '_blank');
  u.success('WhatsApp Financier Dossier opened!');
};

const handle1ClickEmailFinancier = () => {
  const subject = encodeURIComponent('JAI BHAVANI CARGO - Truck Loan & Equipment Finance Dossier');
  const bodyText = 'Please find our complete financier dossier at: https://www.jaibhavanicargo.com';
  const body = encodeURIComponent(bodyText);
  window.location.href = 'mailto:?subject=' + subject + '&body=' + body;
  u.success('Email client opened with financier dossier!');
};

const handle1ClickCopyFinancier = () => {
  const t2 = a;
  const text = 'JAI BHAVANI CARGO - Financier Docs\nGSTIN: ' + (t2.company_gstin || '36DPXPR9171A1Z8') + '\nBank A/c: ' + (t2.account_number || '50200117182677') + ' IFSC: ' + (t2.ifsc_code || 'HDFC0004480') + '\nGST: https://www.jaibhavanicargo.com/assets/docs/gst_certificate_jaibhavanicargo.pdf\nFleet RCs: https://www.jaibhavanicargo.com/assets/docs/all_50_truck_rcs_batch.pdf';
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => u.success('Financier dossier links copied!')).catch(() => u.error('Could not copy'));
  }
};

const handleOpenUploadAgreement = (doc = null) => {
  if (doc) {
    setEditingAgreement(doc);
    setAgreementForm({
      title: doc.title || '',
      counterparty: doc.counterparty_name || doc.counterparty || '',
      agreement_type: doc.sub_category || 'Client Freight Agreement / SLA',
      start_date: doc.effective_date || doc.start_date || '',
      expiry_date: doc.expiry_date || '',
      contract_value: doc.contract_value || '',
      notes: doc.notes || '',
      file_url: doc.file_url || ''
    });
  } else {
    setEditingAgreement(null);
    setAgreementForm({ title: '', counterparty: '', agreement_type: 'Client Freight Agreement / SLA', start_date: '', expiry_date: '', contract_value: '', notes: '', file_url: '' });
  }
  setIsAgreementModalOpen(true);
};

const handleSaveAgreement = async (ev) => {
  ev.preventDefault();
  if (!agreementForm.title || !agreementForm.title.trim()) {
    u.error('Please enter an agreement title');
    return;
  }
  V(true);
  try {
    let fileUrl = agreementForm.file_url ? agreementForm.file_url.trim() : "";
    let fileName = M ? M.name : (fileUrl ? "Document" : "N/A");
    let fileSize = M ? `${(M.size / (1024 * 1024)).toFixed(2)} MB` : "N/A";

    if (M) {
      try {
        const fd = new FormData();
        fd.append("file", M);
        fd.append("truck_id", "COMPANY_VAULT");
        fd.append("document_type", "Other");
        fd.append("document_name", agreementForm.title.trim());
        fd.append("notes", `Company Vault Agreement: ${agreementForm.title.trim()} (${agreementForm.counterparty || 'Company'})`);
        fd.append("status", "Active");
        fd.append("expiry_date", agreementForm.expiry_date ? new Date(agreementForm.expiry_date).toISOString() : "2099-12-31T00:00:00.000Z");
        
        const uploadRes = await B.collection("truck_documents").create(fd, { $autoCancel: false });
        if (uploadRes && uploadRes.file) {
          fileUrl = B.files.getURL(uploadRes, uploadRes.file);
        }
      } catch (uploadErr) {
        console.warn("Direct upload error, falling back:", uploadErr);
        if (!fileUrl && M) {
          fileUrl = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = () => resolve("");
            reader.readAsDataURL(M);
          });
        }
      }
    }

    let updatedList;
    if (editingAgreement && editingAgreement.id) {
      updatedList = i.map(doc => {
        if (doc.id === editingAgreement.id) {
          return {
            ...doc,
            title: agreementForm.title.trim(),
            category: "Agreements & Contracts",
            sub_category: agreementForm.agreement_type || "Other Legal Document",
            financial_year: "FY 2026-27",
            counterparty_name: agreementForm.counterparty ? agreementForm.counterparty.trim() : "",
            effective_date: agreementForm.start_date || "",
            expiry_date: agreementForm.expiry_date || "",
            contract_value: agreementForm.contract_value || "",
            file_url: fileUrl || doc.file_url || "",
            file_name: M ? fileName : (doc.file_name || fileName),
            file_size: M ? fileSize : (doc.file_size || fileSize),
            notes: agreementForm.notes || "",
            updated_at: new Date().toISOString()
          };
        }
        return doc;
      });
      u.success(`"${agreementForm.title.trim()}" updated successfully!`);
    } else {
      const newDoc = {
        id: "doc_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
        title: agreementForm.title.trim(),
        category: "Agreements & Contracts",
        sub_category: agreementForm.agreement_type || "Other Legal Document",
        financial_year: "FY 2026-27",
        counterparty_name: agreementForm.counterparty ? agreementForm.counterparty.trim() : "",
        effective_date: agreementForm.start_date || "",
        expiry_date: agreementForm.expiry_date || "",
        contract_value: agreementForm.contract_value || "",
        file_url: fileUrl,
        file_name: fileName,
        file_size: fileSize,
        notes: agreementForm.notes || "",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      updatedList = [newDoc, ...i];
      u.success(`"${newDoc.title}" saved to Company Vault!`);
    }

    const jsonStr = JSON.stringify(updatedList);
    try {
      await B.collection("company_settings").update(a?.id || "companysettings", { company_docs_json: jsonStr }, { $autoCancel: false });
    } catch (updErr) {
      const rList = await B.collection("company_settings").getList(1, 1, { $autoCancel: false });
      if (rList.items && rList.items.length > 0) {
        await B.collection("company_settings").update(rList.items[0].id, { company_docs_json: jsonStr }, { $autoCancel: false });
      }
    }

    H(updatedList);
    z(prev => ({ ...prev, company_docs_json: jsonStr }));
    try { localStorage.setItem("jbc_company_vault_docs", jsonStr); } catch (e) {}
    triggerVaultAlertSync(updatedList);

    try {
      await B.collection("contracts").create({
        contract_ref: agreementForm.title.trim(),
        counterparty: agreementForm.counterparty ? agreementForm.counterparty.trim() : "",
        client_name: agreementForm.counterparty ? agreementForm.counterparty.trim() : "",
        role: agreementForm.agreement_type || "Other Legal Document",
        contract_start: agreementForm.start_date || "",
        contract_end: agreementForm.expiry_date || "",
        status: "Active",
        notes: (agreementForm.notes || "") + (fileUrl ? ` | File: ${fileUrl}` : "")
      }, { $autoCancel: false });
    } catch (cErr) {}

    setIsAgreementModalOpen(false);
    setEditingAgreement(null);
    Ae(null);
  } catch (err) {
    console.error("Error saving agreement:", err);
    u.error("Failed to save: " + (err.message || "Unknown error"));
  } finally {
    V(false);
  }
};

const _createShareDossier=async(packType="CUSTOM",gstMonths=6)=>{try{const res=await fetch("/api/vault/shares",{method:"POST",headers:{"Content-Type":"application/json",...getVaultAuthHeaders()},body:JSON.stringify({label:packType==="LOAN_TAX_PACK"?`FY ${selectedFy} Loan Tax Pack`:"Jai Bhavani Cargo Corporate Dossier",financial_year:selectedFy,pack_type:packType,gst_months:gstMonths,expires_in_days:7,document_ids:packType==="CUSTOM"?(i||[]).map(x=>x.id):[]})}).then(r=>r.json());if(!res?.success)throw new Error(res?.error||"Failed to create share link");await navigator.clipboard?.writeText(res.shareUrl).catch(()=>{});u.success(`Time-limited dossier link copied (7-day expiry)!`);return res.shareUrl}catch(err){u.error(err.message||"Could not create share link");return null}};
const _openPrivateDoc=async(doc)=>{if(doc?.file_url){setActivePreviewTruckIdx(0);de(doc);setPreviewSide("front");return}try{const r=await fetch(`/api/vault/documents/${encodeURIComponent(doc.id)}/signed-url`,{headers:getVaultAuthHeaders()}).then(x=>x.json());if(r?.success&&r.url){setActivePreviewTruckIdx(0);de({...doc,file_url:r.url});setPreviewSide("front")}else u.error("No file attached")}catch(err){u.error(err.message||"Failed to load signed URL")}};
const _findTaxSlot=(rt,opts={})=>{const fyShort=selectedFy;const fyFull="FY "+fyShort;const allPool=[...(privateVaultDocs||[]),...(i||[])];const mNames={1:["jan","january"],2:["feb","february"],3:["mar","march"],4:["apr","april"],5:["may"],6:["jun","june"],7:["jul","july"],8:["aug","august"],9:["sep","sept","september"],10:["oct","october"],11:["nov","november"],12:["dec","december"]};return allPool.find(d=>{if(!d)return!1;const dfy=String(d.financial_year||"").replace(/^FY\s+/i,"");const matchFy=!dfy||dfy==="N/A"||dfy===fyShort||d.financial_year===fyFull;const drt=String(d.return_type||d.sub_category||d.title||"").toUpperCase();if(rt==="ITR-V")return matchFy&&(drt.includes("ITR-V")||drt.includes("ITR V"));if(rt==="COMPUTATION")return matchFy&&drt.includes("COMPUTATION");if(rt==="AUDIT_REPORT")return matchFy&&(drt.includes("AUDIT")||drt.includes("BALANCE SHEET"));if(rt==="FORM_26AS")return matchFy&&(drt.includes("26AS")||drt.includes("AIS"));const matchRt=drt.includes(rt)||(rt==="GSTR-1"&&drt.includes("GSTR1"))||(rt==="GSTR-3B"&&drt.includes("GSTR3B"));if(opts.periodType==="QUARTERLY")return matchFy&&matchRt&&String(d.period_type||"").toUpperCase()==="QUARTERLY"&&d.tax_quarter===opts.quarter;if(opts.month){if(!matchFy||!matchRt)return!1;if(d.tax_month)return Number(d.tax_month)===Number(opts.month);const hay=String((d.title||"")+" "+(d.notes||"")).toLowerCase();const tokens=mNames[Number(opts.month)]||[];return tokens.some(tok=>new RegExp("\\b"+tok+"\\b","i").test(hay))}return!1})};
return e.jsxs("div",{className:"space-y-3 sm:space-y-6 pb-24 sm:pb-12 p-2 sm:p-4 animate-in fade-in duration-300 overflow-x-hidden min-w-0",children:[e.jsxs("div",{className:"flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-card/60 backdrop-blur p-3 sm:p-6 rounded-xl sm:rounded-2xl border border-border",children:[e.jsx("div",{children:e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("div",{className:"p-2 bg-primary/10 rounded-xl text-primary",children:e.jsx(Te,{className:"w-6 h-6"})}),e.jsxs("div",{children:[e.jsxs("h1",{className:"text-lg sm:text-2xl font-bold tracking-tight text-foreground flex flex-wrap items-center gap-2",children:["Company Document Vault",e.jsx(K,{variant:"outline",className:"text-xs bg-emerald-500/10 text-emerald-500 border-emerald-500/20 font-mono",children:"🔒 Secure Corporate Hub"})]}),e.jsx("p",{className:"text-sm text-muted-foreground",children:"Centralized vault for loan applications, bank compliance, ITR returns & GST filings."})]})]})}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2.5",children:[
  e.jsxs("div",{className:"relative",children:[
    e.jsxs(n,{size:"sm",className:"h-8 sm:h-10 text-xs sm:text-sm bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg sm:rounded-xl px-3 sm:px-4 shadow-lg shadow-emerald-600/20",onClick:()=>setShareMenuOpen(v=>!v),children:[e.jsx(ve,{className:"w-4 h-4 mr-1.5"}),"Share Dossier ▾"]}),
    shareMenuOpen&&e.jsxs("div",{className:"absolute right-0 mt-2 w-64 rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl z-50 overflow-hidden divide-y divide-slate-800",children:[
      e.jsx("button",{type:"button",onClick:()=>{setShareMenuOpen(!1);xe({isOpen:!0,doc:null})},className:"w-full text-left px-4 py-2.5 text-xs font-bold text-emerald-300 hover:bg-slate-800 cursor-pointer",children:"💬 1-Click WhatsApp Financier Pack"}),
      e.jsx("button",{type:"button",onClick:()=>{setShareMenuOpen(!1);Ye()},className:"w-full text-left px-4 py-2.5 text-xs font-semibold text-blue-300 hover:bg-slate-800 cursor-pointer",children:"✉️ Email Vault Index"}),
      e.jsx("button",{type:"button",onClick:()=>{setShareMenuOpen(!1);_createShareDossier("CUSTOM")},className:"w-full text-left px-4 py-2.5 text-xs font-semibold text-amber-300 hover:bg-slate-800 cursor-pointer",children:"🔗 Copy Time-Limited Link (7d)"}),
      e.jsx("button",{type:"button",onClick:()=>{setShareMenuOpen(!1);k(!0)},className:"w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer",children:"⚡ Classic Dossier Preview"})
    ]})
  ]}),
  e.jsxs(n,{variant:"outline",size:"sm",className:"h-8 sm:h-10 text-xs sm:text-sm border-primary/30 text-primary hover:bg-primary/10 font-medium rounded-lg sm:rounded-xl px-2.5 sm:px-4",onClick:()=>{y({...a}),O(!0)},children:[e.jsx(W,{className:"w-4 h-4 mr-2"}),"Edit Company Info & Tax IDs"]}),
  e.jsxs(n,{size:"sm",className:"h-8 sm:h-10 font-bold bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 cursor-pointer rounded-lg sm:rounded-xl px-2.5 sm:px-3",onClick:()=>openBatchRcModal(),children:[e.jsx("span",{className:"mr-1.5"},"🚛"),"Truck RCs"]}),
  e.jsxs(n,{size:"sm",className:"h-8 sm:h-10 text-xs sm:text-sm font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25 rounded-lg sm:rounded-xl px-2.5 sm:px-4",onClick:()=>X(),children:[e.jsx(we,{className:"w-4 h-4 mr-2"}),"+ Upload Vault Document"]})
]})]}),
e.jsxs("div",{className:"bg-card/80 p-1.5 rounded-2xl border border-border flex flex-wrap items-center gap-2",children:[
  e.jsxs(n,{
    variant:activeVaultSpace==="financiers"?"default":"ghost",
    onClick:()=>setActiveVaultSpace("financiers"),
    className:"h-10 text-xs sm:text-sm font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer " + (activeVaultSpace==="financiers"?"bg-emerald-600 hover:bg-emerald-500 text-white shadow-md":"text-muted-foreground hover:text-foreground"),
    children:[
      e.jsx("span",{className:"text-base"},"🏦"),
      "Truck Loans & Financier Hub",
      e.jsx(K,{className:"bg-emerald-500/20 text-emerald-300 border-emerald-500/40 text-[10px] py-0 px-1.5 ml-1 font-mono",children:"⚡ 1-Click Share"})
    ]
  }),
  e.jsxs(n,{
    variant:activeVaultSpace==="contracts"?"default":"ghost",
    onClick:()=>setActiveVaultSpace("contracts"),
    className:"h-10 text-xs sm:text-sm font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer " + (activeVaultSpace==="contracts"?"bg-purple-600 hover:bg-purple-500 text-white shadow-md":"text-muted-foreground hover:text-foreground"),
    children:[
      e.jsx("span",{className:"text-base"},"📜"),
      "Agreements, Contracts & Legal Docs",
      e.jsxs(K,{className:"bg-purple-500/20 text-purple-200 border-purple-500/40 text-[10px] py-0 px-1.5 ml-1 font-mono",children:[
        (i||[]).filter(isAgreementDoc).length," Files"
      ]})
    ]
  }),
  e.jsxs(n,{
    variant:activeVaultSpace==="all"?"default":"ghost",
    onClick:()=>setActiveVaultSpace("all"),
    className:"h-10 text-xs sm:text-sm font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer " + (activeVaultSpace==="all"?"bg-primary text-primary-foreground shadow-md":"text-muted-foreground hover:text-foreground"),
    children:[
      e.jsx("span",{className:"text-base"},"📁"),
      "Corporate Records & Tax Filings",
      e.jsxs(K,{variant:"outline",className:"text-[10px] py-0 px-1.5 ml-1 border-border font-mono",children:[(i||[]).length," Total"]})
    ]
  }),
  vaultExpiryAlerts.length>0&&e.jsxs(n,{
    variant:"ghost",
    onClick:()=>{setActiveVaultSpace("all");setExpiryFilter("alerts")},
    className:"h-10 text-xs font-bold rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 flex items-center gap-1.5 cursor-pointer ml-auto",
    children:[e.jsx("span",{className:"animate-pulse"},"⚠️"),`${vaultExpiryAlerts.length} Expiry Alert${vaultExpiryAlerts.length>1?"s":""}`]
  })
]}),

vaultExpiryAlerts.length>0&&e.jsxs("div",{className:"p-4 rounded-2xl border border-rose-500/35 bg-gradient-to-r from-rose-950/35 via-amber-950/20 to-card/70 space-y-3 shadow-sm",children:[
  e.jsxs("div",{className:"flex flex-col sm:flex-row sm:items-center justify-between gap-2",children:[
    e.jsxs("div",{className:"flex items-center gap-2.5",children:[
      e.jsx("div",{className:"w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-base shrink-0",children:"⚠️"}),
      e.jsxs("div",{children:[
        e.jsxs("h3",{className:"text-sm font-extrabold text-rose-300 flex items-center gap-2",children:[
          "Company Vault Document Expiry Alerts",
          Z.expired>0&&e.jsx(K,{className:"bg-red-500/20 text-red-300 border-red-500/30 text-[10px] font-bold",children:`${Z.expired} Expired`}),
          Z.expiring>0&&e.jsx(K,{className:"bg-amber-500/20 text-amber-300 border-amber-500/30 text-[10px] font-bold",children:`${Z.expiring} Expiring <=60d`})
        ]}),
        e.jsx("p",{className:"text-[11px] text-slate-300",children:"Update renewal documents & expiry dates to clear active alerts across Reminders and Notification Center."})
      ]})
    ]}),
    e.jsx(n,{size:"sm",variant:"outline",onClick:()=>{setActiveVaultSpace("all");setExpiryFilter("alerts")},className:"h-8 text-xs font-bold border-rose-500/40 text-rose-300 hover:bg-rose-500/15 rounded-xl shrink-0",children:"Filter Expiring Docs →"})
  ]}),
  e.jsx("div",{className:"flex flex-wrap gap-2",children:vaultExpiryAlerts.slice(0,6).map(({doc,exp})=>e.jsxs("div",{className:"flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs",children:[
    e.jsx("span",{className:"font-bold text-white truncate max-w-[190px]",title:doc.title,children:doc.title}),
    e.jsx(K,{variant:"outline",className:`text-[10px] font-bold ${exp.badgeCls}`,children:exp.badgeText}),
    e.jsx("button",{type:"button",onClick:()=>isAgreementDoc(doc)?handleOpenUploadAgreement(doc):handleOpenEdit(doc),className:"text-[10px] font-bold text-cyan-400 hover:underline ml-1 cursor-pointer",children:"Renew / Edit"})
  ]},doc.id))})
]}),

activeVaultSpace==="financiers" ? (
  e.jsxs("div",{className:"space-y-6 animate-in fade-in duration-300",children:[
    e.jsxs("div",{className:"p-6 bg-gradient-to-r from-slate-900 via-slate-900/90 to-emerald-950/40 rounded-3xl border border-emerald-500/30 shadow-xl space-y-5",children:[
      e.jsxs("div",{className:"flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-slate-800/80 pb-5",children:[
        e.jsxs("div",{className:"flex items-center gap-2.5",children:[
          e.jsx("div",{className:"p-2.5 bg-emerald-500/10 text-emerald-400 rounded-2xl border border-emerald-500/20 text-xl",children:"🏦"}),
          e.jsxs("div",{children:[
            e.jsxs("h2",{className:"text-xl font-black text-white flex items-center gap-2",children:[
              "Truck Loan Financier & Bank Compliance Hub",
              e.jsx(K,{className:"bg-emerald-500/20 text-emerald-300 border-emerald-500/40 text-xs font-mono",children:"Ready for 1-Click Dispatch"})
            ]}),
            e.jsx("p",{className:"text-xs text-slate-300",children:"Instantly dispatch complete truck loan packages, banking coordinates, and vehicle RCs to loan officers."})
          ]})
        ]}),
        e.jsxs("div",{className:"flex flex-wrap items-center gap-2.5 w-full lg:w-auto",children:[
          e.jsxs(n,{
            onClick:handle1ClickWhatsAppFinancier,
            className:"h-10 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-lg shadow-emerald-600/30 flex items-center gap-2 cursor-pointer",
            children:[e.jsx("span",{className:"text-base"},"📲"),"1-Click WhatsApp to Financier"]
          }),
          e.jsxs(n,{
            variant:"outline",
            onClick:handle1ClickEmailFinancier,
            className:"h-10 px-4 border-blue-500/30 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer",
            children:[e.jsx("span",{className:"text-base"},"📧"),"1-Click Email Dossier"]
          }),
          e.jsxs(n,{
            variant:"outline",
            onClick:handle1ClickCopyFinancier,
            className:"h-10 px-3.5 border-slate-700 bg-slate-800/80 text-slate-200 hover:text-white hover:bg-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer",
            children:[e.jsx("span",{className:"text-sm"},"📋"),"Copy Links"]
          }),
          e.jsxs(n,{
            onClick:()=>openBatchRcModal(),
            className:"h-10 px-3.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer",
            children:[e.jsx("span",{className:"text-sm"},"🚛"),"+ Manage Fleet RCs"]
          })
        ]})
      ]}),
      e.jsxs("div",{className:"p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center gap-2 text-xs",children:[
        e.jsx("span",{className:"w-2 h-2 rounded-full bg-emerald-400 animate-pulse"}),
        e.jsx("span",{className:"text-slate-300 font-mono",children:"Bank Coordinates Pre-verified: HDFC Bank A/c 50200117182677 | IFSC HDFC0004480 | Ghatkesar Branch"})
      ]})
    ]}),
    e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4",children:[
      e.jsxs(T,{className:"border-slate-800 bg-slate-900/60 rounded-2xl shadow-md space-y-3 p-4",children:[
        e.jsxs("div",{className:"flex items-center justify-between border-b border-slate-800 pb-2.5",children:[
          e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("span",{className:"p-1.5 rounded-lg bg-blue-500/10 text-blue-400 text-sm"},"📑"),e.jsx("h3",{className:"font-bold text-xs text-white uppercase tracking-wider",children:"1. Company KYC & IDs"})]},),
          e.jsx(K,{className:"bg-blue-500/10 text-blue-400 border-blue-500/30 text-[9px]",children:"4 Verified"})
        ]}),
        e.jsxs("div",{className:"space-y-2 text-xs",children:[
          e.jsxs("div",{className:"p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between",children:[
            e.jsxs("div",{children:[e.jsx("span",{className:"text-slate-400 text-[10px] block",children:"GST Certificate"}),e.jsx("span",{className:"font-mono text-white text-xs font-bold",children:a.company_gstin||"36DPXPR9171A1Z8"})]}),
            e.jsx(n,{size:"sm",variant:"ghost",onClick:()=>openVaultDocView("gst",{id:"preset_gst",title:"GST Registration Certificate",category:"Company KYC & IDs",sub_category:"GST Certificate",financial_year:"N/A",file_url:"/assets/docs/jai_bhavani_cargo_gst_xt9lamef1x.pdf"}),className:"h-7 px-2 text-[10px] text-blue-400 hover:bg-blue-500/10",children:"View"})
          ]}),
          e.jsxs("div",{className:"p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between",children:[
            e.jsxs("div",{children:[e.jsx("span",{className:"text-slate-400 text-[10px] block",children:"PAN Card"}),e.jsx("span",{className:"font-mono text-white text-xs font-bold",children:"DPXPR9171A"})]}),
            e.jsx(n,{size:"sm",variant:"ghost",onClick:()=>openVaultDocView("pan",{id:"preset_pan",title:"Company PAN Card",category:"Company KYC & IDs",sub_category:"PAN Card",financial_year:"N/A",file_url:"/assets/docs/vinod_kumar_rathod_pan_card_y1fu4ohh15.jpeg"}),className:"h-7 px-2 text-[10px] text-blue-400 hover:bg-blue-500/10",children:"View"})
          ]}),
          e.jsxs("div",{className:"p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between",children:[
            e.jsxs("div",{children:[e.jsx("span",{className:"text-slate-400 text-[10px] block",children:"MSME / Udyam"}),e.jsx("span",{className:"font-mono text-white text-xs font-bold",children:"UDYAM-TS-02-0056912"})]}),
            e.jsx(n,{size:"sm",variant:"ghost",onClick:()=>openVaultDocView("udyam",{id:"preset_msme",title:"MSME / Udyam Certificate",category:"Company KYC & IDs",sub_category:"MSME / Udyam Registration",financial_year:"N/A",file_url:"/assets/docs/jai_bhavani_cargo_udhyam_annexure_70zsj9y030.pdf"}),className:"h-7 px-2 text-[10px] text-blue-400 hover:bg-blue-500/10",children:"View"})
          ]}),
          e.jsxs("div",{className:"p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between",children:[
            e.jsxs("div",{children:[e.jsx("span",{className:"text-slate-400 text-[10px] block",children:"Labour License"}),e.jsx("span",{className:"font-mono text-white text-[11px] font-bold",children:"R/10243/2026"})]}),
            e.jsx(n,{size:"sm",variant:"ghost",onClick:()=>openVaultDocView("labour",{id:"preset_labour",title:"Labour License Registration",category:"Company KYC & IDs",sub_category:"Labour License",financial_year:"N/A",file_url:"/assets/docs/jai_bhavani_cargo_labour_license.pdf"}),className:"h-7 px-2 text-[10px] text-blue-400 hover:bg-blue-500/10",children:"View"})
          ]})
        ]})
      ]}),
      e.jsxs(T,{className:"border-slate-800 bg-slate-900/60 rounded-2xl shadow-md space-y-3 p-4",children:[
        e.jsxs("div",{className:"flex items-center justify-between border-b border-slate-800 pb-2.5",children:[
          e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("span",{className:"p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 text-sm"},"🏦"),e.jsx("h3",{className:"font-bold text-xs text-white uppercase tracking-wider",children:"2. Banking & Cheques"})]},),
          e.jsx(K,{className:"bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-[9px]",children:"Current A/c"})
        ]}),
        e.jsxs("div",{className:"space-y-2 text-xs",children:[
          e.jsxs("div",{className:"p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1",children:[
            e.jsx("span",{className:"text-slate-400 text-[10px] block",children:"HDFC Bank Primary Coordinates"}),
            e.jsxs("div",{className:"font-mono text-emerald-400 font-bold text-xs",children:["A/c: ",a.account_number||"50200117182677"]}),
            e.jsxs("div",{className:"font-mono text-slate-300 text-[11px]",children:["IFSC: ",a.ifsc_code||"HDFC0004480"]}),
            e.jsx("div",{className:"text-slate-400 text-[10px]",children:a.branch_name||"Ghatkesar Branch"})
          ]}),
          e.jsxs("div",{className:"p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between",children:[
            e.jsxs("div",{children:[e.jsx("span",{className:"text-slate-400 text-[10px] block",children:"HDFC Bank Letter"}),e.jsx("span",{className:"font-mono text-white text-xs font-bold",children:"Official Confirmation"})]}),
            e.jsx(n,{size:"sm",variant:"ghost",onClick:()=>openVaultDocView("bank verif",{id:"preset_bank_letter",title:"HDFC Bank Verification Letter",category:"Banking & Cheques",sub_category:"Official Bank Confirmation Letter",financial_year:"N/A",file_url:"/assets/docs/hdfc_bank_verified_letter_t8xpih3tbq.jpeg"}),className:"h-7 px-2 text-[10px] text-emerald-400 hover:bg-emerald-500/10",children:"View"})
          ]}),
          e.jsxs("div",{className:"p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between",children:[
            e.jsxs("div",{children:[e.jsx("span",{className:"text-slate-400 text-[10px] block",children:"Cancelled Cheque"}),e.jsx("span",{className:"font-mono text-white text-xs font-bold",children:"Chq No: 000214"})]}),
            e.jsx(n,{size:"sm",variant:"ghost",onClick:()=>openVaultDocView("cheque",{id:"preset_cheque",title:"Cancelled Cheque (Chq No: 000214)",category:"Banking & Cheques",sub_category:"Cancelled Cheque",financial_year:"N/A",file_url:"/assets/docs/jai_bhavani_cargo_hdfc_cancelled_cheque_3gfuewnsk7.jpeg"}),className:"h-7 px-2 text-[10px] text-emerald-400 hover:bg-emerald-500/10",children:"View"})
          ]})
        ]})
      ]}),
      e.jsxs(T,{className:"border-slate-800 bg-slate-900/60 rounded-2xl shadow-md space-y-3 p-4",children:[
        e.jsxs("div",{className:"flex items-center justify-between border-b border-slate-800 pb-2.5",children:[
          e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("span",{className:"p-1.5 rounded-lg bg-amber-500/10 text-amber-400 text-sm"},"🚛"),e.jsx("h3",{className:"font-bold text-xs text-white uppercase tracking-wider",children:"3. Commercial Vehicle RCs"})]},),
          e.jsx(K,{className:"bg-amber-500/10 text-amber-400 border-amber-500/30 text-[9px]",children:"Batch PDF"})
        ]}),
        e.jsxs("div",{className:"space-y-2 text-xs",children:[
          e.jsxs("div",{className:"p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between",children:[
            e.jsxs("div",{children:[e.jsx("span",{className:"text-slate-400 text-[10px] block",children:"All Fleet RCs Compilation"}),e.jsx("span",{className:"font-mono text-white text-xs font-bold",children:"50+ Trucks PDF"})]}),
            e.jsx(n,{size:"sm",variant:"ghost",onClick:()=>{const comp=(i||[]).find(d=>d&&(d.is_multi_file||(d.attached_files&&d.attached_files.length>0)||d.title?.includes("ALL TRUCK")));setActivePreviewTruckIdx(0);setPreviewSide("front");de(comp||{id:"preset_batch_rc",title:"All Fleet Commercial Vehicle RCs",category:"Fleet Vehicle RCs",sub_category:"Consolidated RC Compilation",financial_year:"N/A",file_url:"/assets/docs/img_1909_7e4rqy1gf2_0arqs6jdqq.jpg"});},className:"h-7 px-2 text-[10px] text-amber-400 hover:bg-amber-500/10",children:"View"})
          ]}),
          e.jsx("div",{className:"p-2.5 rounded-xl bg-slate-950/50 border border-slate-700/40 text-slate-400 text-[11px] text-center",children:"Use 'Manage Fleet RCs' button above to attach individual truck RCs"})
        ]})
      ]}),
      e.jsxs(T,{className:"border-slate-800 bg-slate-900/60 rounded-2xl shadow-md space-y-3 p-4",children:[
        e.jsxs("div",{className:"flex items-center justify-between border-b border-slate-800 pb-2.5",children:[
          e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("span",{className:"p-1.5 rounded-lg bg-purple-500/10 text-purple-400 text-sm"},"👤"),e.jsx("h3",{className:"font-bold text-xs text-white uppercase tracking-wider",children:"4. Director KYC & Tax"})]},),
          e.jsx(K,{className:"bg-purple-500/10 text-purple-400 border-purple-500/30 text-[9px]",children:"Authenticated"})
        ]}),
        e.jsxs("div",{className:"space-y-2 text-xs",children:[
          e.jsxs("div",{className:"p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between",children:[
            e.jsxs("div",{children:[e.jsx("span",{className:"text-slate-400 text-[10px] block",children:"Director Heavy DL"}),e.jsx("span",{className:"font-mono text-white text-xs font-bold",children:"TS-07-2008-004312"})]}),
            e.jsx(n,{size:"sm",variant:"ghost",onClick:()=>openVaultDocView("driving",{id:"preset_dl",title:"Director Heavy Transport Driving License (TS-07-2008-004312)",category:"Director KYC & Tax",sub_category:"Commercial Transport Driving License",financial_year:"N/A",file_url:"/assets/docs/img_2729_yzytzryqf3.JPG.jpeg"}),className:"h-7 px-2 text-[10px] text-purple-400 hover:bg-purple-500/10",children:"View"})
          ]}),
          e.jsxs("div",{className:"p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between",children:[
            e.jsxs("div",{children:[e.jsx("span",{className:"text-slate-400 text-[10px] block",children:"Director Aadhaar"}),e.jsx("span",{className:"font-mono text-white text-xs font-bold",children:"7890 XXXX 4321"})]}),
            e.jsx(n,{size:"sm",variant:"ghost",onClick:()=>openVaultDocView("adhaar",{id:"preset_aadhaar",title:"Director Aadhaar Card",category:"Director KYC & Tax",sub_category:"Director Identity Proof",financial_year:"N/A",file_url:"/assets/docs/vinod_kumar_rathod_adhaar_b9x1626gke.pdf"}),className:"h-7 px-2 text-[10px] text-purple-400 hover:bg-purple-500/10",children:"View"})
          ]}),
          e.jsxs("div",{className:"p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between",children:[
            e.jsxs("div",{children:[e.jsx("span",{className:"text-slate-400 text-[10px] block",children:"Passport Photo"}),e.jsx("span",{className:"font-mono text-white text-xs font-bold",children:"Director Profile"})]}),
            e.jsx(n,{size:"sm",variant:"ghost",onClick:()=>openVaultDocView("passport",{id:"preset_passport",title:"Director Passport Photo",category:"Director KYC & Tax",sub_category:"Director Profile Photo",financial_year:"N/A",file_url:"/assets/docs/vinod_kumar_rathod_passport_size_photo_zbm84u58dk.jpeg"}),className:"h-7 px-2 text-[10px] text-purple-400 hover:bg-purple-500/10",children:"View"})
          ]})
        ]})
      ]})
    ]})
  ]})
) : activeVaultSpace==="contracts" ? (
  e.jsxs("div",{className:"space-y-6 animate-in fade-in duration-300",children:[
    e.jsxs("div",{className:"p-5 bg-card rounded-3xl border border-border shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4",children:[
      e.jsxs("div",{className:"flex items-center gap-3",children:[
        e.jsx("div",{className:"p-3 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xl font-bold",children:"📜"}),
        e.jsxs("div",{children:[
          e.jsxs("h3",{className:"text-lg font-bold text-foreground flex items-center gap-2",children:[
            "Agreements, Contracts & Legal Repository",
            e.jsxs(K,{className:"bg-purple-500/15 text-purple-400 border-purple-500/30 text-xs font-mono",children:[(i||[]).filter(isAgreementDoc).length," Saved"]})
          ]}),
          e.jsx("p",{className:"text-xs text-muted-foreground",children:"Manage client freight agreements, warehouse leases, transporter contracts, SLAs, and corporate resolutions."})
        ]})
      ]}),
      e.jsxs(n,{
        onClick:()=>handleOpenUploadAgreement(),
        className:"h-10 px-4 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-600/25 flex items-center gap-2 cursor-pointer transition-all shrink-0",
        children:[e.jsx("span",{className:"text-base"},"➕"),"Upload Agreement / Contract"]
      })
    ]}),
    e.jsxs("div",{className:"flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card/60 p-3 rounded-2xl border border-border/70",children:[
      e.jsxs("div",{className:"flex flex-wrap items-center gap-1.5",children:[
        ["All","Client Freight Agreement / SLA","Vendor & Transporter Agreement","Office / Yard Lease Deed","Partnership & Corporate Resolution","Insurance Policy & Coverage Deed","Non-Disclosure Agreement (NDA) / MoU"].map(cat=>e.jsx(n,{
          key:cat,
          size:"sm",
          variant:contractCategoryFilter===cat?"default":"outline",
          onClick:()=>setContractCategoryFilter(cat),
          className:"rounded-xl text-[11px] h-8 transition-all " + (contractCategoryFilter===cat?"bg-purple-600 hover:bg-purple-500 text-white":"text-muted-foreground hover:text-foreground"),
          children:cat==="All"?"All Legal Contracts":cat.split(" / ")[0]
        }))
      ]}),
      e.jsx(N,{
        type:"text",
        placeholder:"Search agreements by title or party...",
        value:contractSearchQuery,
        onChange:ev=>setContractSearchQuery(ev.target.value),
        className:"h-8 text-xs w-full sm:w-64 bg-background rounded-xl border border-border"
      })
    ]}),
    (()=>{
      const agreementDocs=(i||[]).filter(isAgreementDoc).filter(doc=>{
        if (contractCategoryFilter!=="All" && doc.sub_category!==contractCategoryFilter && doc.category!==contractCategoryFilter) return false;
        if (contractSearchQuery.trim()) {
          const q=contractSearchQuery.toLowerCase();
          if (!(doc.title||"").toLowerCase().includes(q) && !(doc.counterparty_name||"").toLowerCase().includes(q) && !(doc.notes||"").toLowerCase().includes(q)) return false;
        }
        return true;
      });
      if (agreementDocs.length===0) {
        return e.jsxs("div",{className:"p-12 text-center bg-card/40 rounded-3xl border border-dashed border-border/80 space-y-3",children:[
          e.jsx("div",{className:"text-4xl text-purple-400",children:"📜"}),
          e.jsx("h4",{className:"font-bold text-base text-foreground",children:"No Agreements or Contracts Found"}),
          e.jsx("p",{className:"text-xs text-muted-foreground max-w-md mx-auto",children:"Store client freight agreements, yard lease deeds, transporter NDAs, and corporate resolutions here."}),
          e.jsx(n,{onClick:()=>handleOpenUploadAgreement(),className:"bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl mt-2",children:"Upload First Agreement"})
        ]});
      }
      return e.jsx("div",{className:"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",children:agreementDocs.map(doc=>{
        const expInfo=getVaultDocExpiryInfo(doc.expiry_date);
        return e.jsxs(T,{key:doc.id,className:"bg-card/70 border-border/80 hover:border-purple-500/50 rounded-2xl p-4 shadow-sm space-y-3 transition-all flex flex-col justify-between",children:[
          e.jsxs("div",{className:"space-y-2",children:[
            e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[
              e.jsx(K,{variant:"outline",className:"bg-purple-500/10 text-purple-400 border-purple-500/20 text-[10px] font-mono",children:doc.sub_category||"Legal Contract"}),
              e.jsx(K,{variant:"outline",className:`text-[9px] font-bold ${expInfo.badgeCls}`,children:expInfo.badgeText})
            ]}),
            e.jsx("h4",{className:"font-bold text-sm text-foreground line-clamp-1",children:doc.title}),
            expInfo.hasExpiry&&e.jsxs("p",{className:"text-[11px] font-mono text-muted-foreground",children:["📅 Expiry: ",e.jsx("span",{className:"font-semibold text-foreground",children:expInfo.dateLabel})]}),
            doc.counterparty_name&&e.jsxs("p",{className:"text-xs font-semibold text-primary",children:["🤝 ",doc.counterparty_name]}),
            doc.contract_value&&e.jsxs("p",{className:"text-xs font-mono font-bold text-emerald-400",children:["💰 ",doc.contract_value]}),
            doc.notes&&e.jsxs("p",{className:"text-xs text-muted-foreground bg-muted/30 p-2 rounded-lg line-clamp-2 italic",children:['"',doc.notes,'"']})
          ]}),
          e.jsxs("div",{className:"space-y-2 pt-2 border-t border-border/50",children:[
            e.jsxs("div",{className:"grid grid-cols-4 gap-1.5 pt-1",children:[
              e.jsx(n,{size:"sm",variant:"outline",onClick:()=>{de(doc);setPreviewSide("front")},className:"h-7 text-[10px] font-bold text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/10",children:"👁️ View"}),
              e.jsx(n,{size:"sm",variant:"outline",onClick:()=>ye(doc),className:"h-7 text-[10px] font-bold text-blue-400 border-blue-500/30 hover:bg-blue-500/10",children:"⬇️ Download"}),
              e.jsx(n,{size:"sm",variant:"outline",onClick:()=>handleOpenUploadAgreement(doc),className:"h-7 text-[10px] font-bold text-amber-400 border-amber-500/30 hover:bg-amber-500/10",children:"✏️ Edit"}),
              e.jsx(n,{size:"sm",variant:"ghost",onClick:()=>qe(doc.id,doc.title),className:"h-7 text-[10px] text-destructive hover:bg-destructive/10",children:"🗑️ Delete"})
            ]})
          ]})
        ]});
      })});
    })()
  ]})
) : (
  e.jsxs("div",{className:"space-y-4 sm:space-y-6",children:[e.jsxs("div",{className:"grid grid-cols-2 md:grid-cols-5 gap-3.5",children:[e.jsx(T,{className:"bg-card/40 border-border/80",children:e.jsxs(L,{className:"p-4 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-muted-foreground font-medium",children:"Total Vault Files"}),e.jsx("h3",{className:"text-2xl font-bold font-mono text-foreground",children:Z.total})]}),e.jsx(te,{className:"w-7 h-7 text-primary/70"})]})}),e.jsx(T,{className:"bg-card/40 border-border/80",children:e.jsxs(L,{className:"p-4 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-muted-foreground font-medium",children:"ITR Returns"}),e.jsx("h3",{className:"text-2xl font-bold font-mono text-emerald-400",children:Z.itr})]}),e.jsx(rs,{className:"w-7 h-7 text-emerald-400/70"})]})}),e.jsx(T,{className:"bg-card/40 border-border/80",children:e.jsxs(L,{className:"p-4 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-muted-foreground font-medium",children:"GST Returns"}),e.jsx("h3",{className:"text-2xl font-bold font-mono text-cyan-400",children:Z.gst})]}),e.jsx(Re,{className:"w-7 h-7 text-cyan-400/70"})]})}),e.jsx(T,{className:"bg-card/40 border-border/80",children:e.jsxs(L,{className:"p-4 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-muted-foreground font-medium",children:"Certificates & PAN"}),e.jsx("h3",{className:"text-2xl font-bold font-mono text-purple-400",children:Z.reg})]}),e.jsx(W,{className:"w-7 h-7 text-purple-400/70"})]})}),e.jsx(T,{className:"bg-card/40 border-border/80 col-span-2 md:col-span-1",children:e.jsxs(L,{className:"p-4 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs text-muted-foreground font-medium",children:"Audited & Bank Docs"}),e.jsx("h3",{className:"text-2xl font-bold font-mono text-amber-400",children:Z.fin})]}),e.jsx(Ie,{className:"w-7 h-7 text-amber-400/70"})]})})]}),e.jsxs(T,{className:"bg-card/60 border-border/80",children:[e.jsx(Oe,{className:"pb-3 border-b border-border/60",children:e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsxs(cs,{className:"text-base font-bold text-foreground flex items-center gap-2",children:[e.jsx(W,{className:"w-4 h-4 text-primary"}),a.company_name," - Tax & Banking Profile"]}),e.jsx(ds,{className:"text-xs",children:"Official business identifiers ready for instant loan & client compliance."})]}),e.jsx(n,{variant:"ghost",size:"sm",className:"h-8 text-xs text-muted-foreground hover:text-foreground",onClick:()=>{y({...a}),O(!0)},children:"Edit Identifiers ✏️"})]})}),e.jsxs(L,{className:"pt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsx("span",{className:"text-muted-foreground",children:"GSTIN Number"}),e.jsx("p",{className:"font-mono font-bold text-foreground text-sm flex items-center gap-1",children:a.company_gstin||"Not Provided"})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("span",{className:"text-muted-foreground",children:"PAN Number"}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("p",{className:"font-mono font-bold text-foreground text-sm",children:revealedIds.pan?(a.pan_number||"Not Provided"):jbcMaskId(a.pan_number,3)}),a.pan_number&&e.jsx("button",{type:"button",onClick:()=>setRevealedIds(s=>({...s,pan:!s.pan})),className:"text-xs text-muted-foreground hover:text-foreground cursor-pointer",children:revealedIds.pan?"🙈":"👁"})]})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("span",{className:"text-muted-foreground",children:"TAN / CIN Number"}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("p",{className:"font-mono font-bold text-foreground text-sm",children:revealedIds.tan?(a.tan_number||a.cin_number||"Not Provided"):jbcMaskId(a.tan_number||a.cin_number,4)}),(a.tan_number||a.cin_number)&&e.jsx("button",{type:"button",onClick:()=>setRevealedIds(s=>({...s,tan:!s.tan})),className:"text-xs text-muted-foreground hover:text-foreground cursor-pointer",children:revealedIds.tan?"🙈":"👁"})]})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("span",{className:"text-muted-foreground",children:"MSME / Udyam Reg"}),e.jsx("p",{className:"font-mono font-bold text-foreground text-sm",children:a.udyam_number||a.msme_number||"Not Provided"})]}),e.jsxs("div",{className:"space-y-1 md:col-span-2",children:[e.jsx("span",{className:"text-muted-foreground",children:"Registered Address"}),e.jsx("p",{className:"font-medium text-foreground truncate",children:a.company_address||"Plot no 3, Patel nagar, Ghatkesar"})]}),e.jsxs("div",{className:"space-y-1 md:col-span-2",children:[e.jsx("span",{className:"text-muted-foreground",children:"Primary Bank Account"}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsxs("p",{className:"font-mono font-semibold text-foreground truncate",children:[a.bank_name," - A/C: ",revealedIds.bank?a.account_number:jbcMaskId(a.account_number,4)," (IFSC: ",a.ifsc_code,")"]}),a.account_number&&e.jsx("button",{type:"button",onClick:()=>setRevealedIds(s=>({...s,bank:!s.bank})),className:"text-xs text-muted-foreground hover:text-foreground cursor-pointer",children:revealedIds.bank?"🙈":"👁"})]})]})]})]}),
e.jsxs("div",{className:"rounded-2xl border border-slate-800 bg-card/60 p-4 space-y-4",children:[
  e.jsxs("div",{className:"flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3",children:[
    e.jsxs("div",{children:[
      e.jsxs("h3",{className:"text-sm font-extrabold text-foreground",children:["Tax Compliance Center — FY ",selectedFy," (",jbcAyFromFy(selectedFy),")"]}),
      e.jsx("p",{className:"text-[11px] text-muted-foreground",children:"ITR & Audited Financials + Monthly / Quarterly (QRMP) GST Returns Matrix"})
    ]}),
    e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[
      e.jsxs("select",{value:selectedFy,onChange:ev=>setSelectedFy(ev.target.value),className:"h-8 px-2.5 rounded-lg bg-background border border-border text-xs font-bold text-primary cursor-pointer",children:JBC_FY_OPTIONS.map(fy=>e.jsx("option",{value:fy,children:`FY ${fy}`},fy))}),
      e.jsx("button",{type:"button",onClick:()=>_createShareDossier("LOAN_TAX_PACK",6),className:"h-8 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer",children:"📦 1-Click Loan Tax Pack (6M)"}),
      e.jsxs("div",{className:"flex items-center gap-1 bg-background p-0.5 rounded-lg border border-border",children:["MONTHLY","QUARTERLY"].map(m=>e.jsx("button",{type:"button",onClick:()=>setGstMatrixMode(m),className:`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${gstMatrixMode===m?"bg-indigo-600 text-white":"text-muted-foreground hover:text-foreground"}`,children:m==="MONTHLY"?"Monthly":"Quarterly (QRMP)"},m))})
    ]})
  ]}),
  e.jsx("div",{className:"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3",children:JBC_ITR_CARDS.map(card=>{const doc=_findTaxSlot(card.key);return e.jsxs("div",{className:"rounded-xl border border-border/70 bg-background/60 p-3 flex flex-col justify-between gap-2",children:[e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[e.jsx("span",{className:"text-xs font-bold text-foreground",children:card.title}),e.jsx("span",{className:`px-2 py-0.5 rounded-full text-[10px] font-bold ${doc?"bg-emerald-500/15 text-emerald-400 border border-emerald-500/30":"bg-slate-800 text-slate-400"}`,children:doc?"✓ Filed":"Missing"})]}),doc?e.jsx("button",{type:"button",onClick:()=>_openPrivateDoc(doc),className:"w-full py-1 rounded-lg bg-blue-600/20 text-blue-300 text-xs font-bold cursor-pointer",children:"View PDF"}):e.jsx("button",{type:"button",onClick:()=>X(card.cat,card.sub,{financial_year:`FY ${selectedFy}`,return_type:card.key,suggestedTitle:`${card.title} (FY ${selectedFy})`}),className:"w-full py-1 rounded-lg bg-secondary/70 hover:bg-secondary text-xs font-semibold cursor-pointer",children:"+ Upload"})]},card.key)})}),
  gstMatrixMode==="MONTHLY"?e.jsx("div",{className:"grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3",children:JBC_QUARTERS.map(qtr=>e.jsxs("div",{className:"rounded-xl border border-border/70 bg-background/50 p-3 space-y-2",children:[e.jsx("div",{className:"text-xs font-extrabold text-indigo-300 border-b border-border/60 pb-1",children:qtr.label}),JBC_FY_MONTHS.filter(m=>m.quarter===qtr.id).map(m=>{const g1=_findTaxSlot("GSTR-1",{month:m.month});const g3b=_findTaxSlot("GSTR-3B",{month:m.month});const yrLabel=m.month>=4?selectedFy.slice(0,4):"20"+selectedFy.slice(5);return e.jsxs("div",{className:"rounded-lg border border-border/50 bg-card/50 p-2 space-y-1.5 text-[11px]",children:[e.jsx("div",{className:"font-bold text-foreground",children:`${m.label} ${yrLabel}`}),[{rt:"GSTR-1",doc:g1,sub:"GSTR-1 Monthly Return"},{rt:"GSTR-3B",doc:g3b,sub:"GSTR-3B Summary Return"}].map(sl=>e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[e.jsx("span",{className:"text-muted-foreground",children:sl.rt}),e.jsxs("div",{className:"flex items-center gap-1.5",children:[e.jsx("span",{className:`px-1.5 py-0.5 rounded text-[10px] font-bold ${sl.doc?"bg-emerald-500/15 text-emerald-400":"bg-slate-800 text-slate-400"}`,children:sl.doc?"✓ Filed":"Missing"}),sl.doc?e.jsx("button",{type:"button",onClick:()=>_openPrivateDoc(sl.doc),className:"text-blue-400 hover:underline font-bold cursor-pointer",children:"View"}):e.jsx("button",{type:"button",onClick:()=>X("Tax Returns (GST)",sl.sub,{financial_year:`FY ${selectedFy}`,tax_month:m.month,period_type:"MONTHLY",return_type:sl.rt,suggestedTitle:`${sl.rt} — ${m.label} ${yrLabel}`}),className:"text-cyan-400 hover:underline font-semibold cursor-pointer",children:"Upload"})]})]},sl.rt))]},m.month)})]},qtr.id))}):e.jsx("div",{className:"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3",children:JBC_QUARTERS.map(qtr=>{const g1=_findTaxSlot("GSTR-1",{periodType:"QUARTERLY",quarter:qtr.id});const g3b=_findTaxSlot("GSTR-3B",{periodType:"QUARTERLY",quarter:qtr.id});return e.jsxs("div",{className:"rounded-xl border border-border/70 bg-background/50 p-3 space-y-2",children:[e.jsx("div",{className:"text-xs font-extrabold text-indigo-300 border-b border-border/60 pb-1",children:`${qtr.label} (QRMP)`}),[{rt:"GSTR-1",doc:g1,sub:"GSTR-1 Monthly Return"},{rt:"GSTR-3B",doc:g3b,sub:"GSTR-3B Summary Return"}].map(sl=>e.jsxs("div",{className:"flex items-center justify-between text-[11px]",children:[e.jsx("span",{className:"font-semibold",children:sl.rt}),sl.doc?e.jsx("button",{type:"button",onClick:()=>_openPrivateDoc(sl.doc),className:"text-blue-400 hover:underline font-bold cursor-pointer",children:"✓ Filed · View"}):e.jsx("button",{type:"button",onClick:()=>X("Tax Returns (GST)",sl.sub,{financial_year:`FY ${selectedFy}`,tax_quarter:qtr.id,period_type:"QUARTERLY",return_type:sl.rt,suggestedTitle:`${sl.rt} — ${qtr.label}`}),className:"text-cyan-400 hover:underline font-semibold cursor-pointer",children:"+ Upload"})]},sl.rt))]},qtr.id)})})
]}),e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-3 gap-4",children:[e.jsx("div",{onClick:()=>X("Tax Returns (ITR)","ITR-V (Acknowledgement)"),className:"p-4 bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-500/20 hover:border-emerald-500/40 rounded-2xl cursor-pointer transition-all duration-200 group",children:e.jsxs("div",{className:"flex items-start justify-between",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsx("span",{className:"text-[10px] font-bold uppercase tracking-wider text-emerald-400 px-2 py-0.5 bg-emerald-500/10 rounded-full",children:"⚡ Quick Action"}),e.jsx("h4",{className:"font-bold text-foreground text-sm group-hover:text-emerald-400 transition-colors",children:"Upload ITR Return"}),e.jsx("p",{className:"text-xs text-muted-foreground",children:"Upload ITR-V, Computation Sheet, or Form 3CD Audit Report."})]}),e.jsx(ns,{className:"w-6 h-6 text-emerald-400 group-hover:scale-110 transition-transform"})]})}),e.jsx("div",{onClick:()=>X("Tax Returns (GST)","GSTR-3B Summary Return"),className:"p-4 bg-gradient-to-r from-cyan-500/10 via-cyan-500/5 to-transparent border border-cyan-500/20 hover:border-cyan-500/40 rounded-2xl cursor-pointer transition-all duration-200 group",children:e.jsxs("div",{className:"flex items-start justify-between",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsx("span",{className:"text-[10px] font-bold uppercase tracking-wider text-cyan-400 px-2 py-0.5 bg-cyan-500/10 rounded-full",children:"⚡ Quick Action"}),e.jsx("h4",{className:"font-bold text-foreground text-sm group-hover:text-cyan-400 transition-colors",children:"Upload GST Return"}),e.jsx("p",{className:"text-xs text-muted-foreground",children:"Upload Monthly GSTR-1, GSTR-3B, or Annual GSTR-9 filing."})]}),e.jsx(Re,{className:"w-6 h-6 text-cyan-400 group-hover:scale-110 transition-transform"})]})}),e.jsx("div",{onClick:()=>X("Registration & Identity","GST Registration Certificate"),className:"p-4 bg-gradient-to-r from-purple-500/10 via-purple-500/5 to-transparent border border-purple-500/20 hover:border-purple-500/40 rounded-2xl cursor-pointer transition-all duration-200 group",children:e.jsxs("div",{className:"flex items-start justify-between",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsx("span",{className:"text-[10px] font-bold uppercase tracking-wider text-purple-400 px-2 py-0.5 bg-purple-500/10 rounded-full",children:"⚡ Quick Action"}),e.jsx("h4",{className:"font-bold text-foreground text-sm group-hover:text-purple-400 transition-colors",children:"Upload Registration Certificate"}),e.jsx("p",{className:"text-xs text-muted-foreground",children:"Upload GST Cert, PAN, COI, MSME / Udyam, or Trade License."})]}),e.jsx(W,{className:"w-6 h-6 text-purple-400 group-hover:scale-110 transition-transform"})]})})]}),e.jsxs("div",{className:"flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-card/40 p-4 rounded-xl border border-border",children:[e.jsxs("div",{className:"relative flex-1",children:[e.jsx(os,{className:"w-4 h-4 absolute left-3 top-3 text-muted-foreground"}),e.jsx(N,{type:"text",placeholder:"Search by document title, category, or period...",value:v,onChange:s=>Ne(s.target.value),className:"pl-9 bg-background/80 h-10 text-xs"})]}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("div",{className:"w-44",children:e.jsxs(Q,{value:S,onValueChange:ce,children:[e.jsx(ee,{className:"bg-background/80 h-10 text-xs",children:e.jsx(se,{placeholder:"Category..."})}),e.jsx(ae,{children:Ee.map(s=>e.jsx(J,{value:s,className:"text-xs",children:s},s))})]})}),e.jsx("div",{className:"w-36",children:e.jsxs(Q,{value:A,onValueChange:q,children:[e.jsx(ee,{className:"bg-background/80 h-10 text-xs",children:e.jsx(se,{placeholder:"Financial Year..."})}),e.jsxs(ae,{children:[e.jsx(J,{value:"All",className:"text-xs",children:"All FYs"}),Ue.filter(s=>s!=="N/A").map(s=>e.jsx(J,{value:s,className:"text-xs",children:s},s))]})]})}),e.jsx("div",{className:"w-44",children:e.jsxs(Q,{value:expiryFilter,onValueChange:setExpiryFilter,children:[e.jsx(ee,{className:"bg-background/80 h-10 text-xs",children:e.jsx(se,{placeholder:"Expiry Status..."})}),e.jsxs(ae,{children:[e.jsx(J,{value:"All",className:"text-xs",children:"All Expiry Status"}),e.jsx(J,{value:"alerts",className:"text-xs text-rose-400 font-semibold",children:"⚠️ Expiring / Expired"}),e.jsx(J,{value:"expired",className:"text-xs text-red-400",children:"🔴 Expired Only"}),e.jsx(J,{value:"expiring30",className:"text-xs text-amber-400",children:"🟠 Expiring <= 30 Days"}),e.jsx(J,{value:"has_expiry",className:"text-xs text-emerald-400",children:"📅 Has Expiry Date"}),e.jsx(J,{value:"no_expiry",className:"text-xs",children:"No Expiry Set"})]})]})})]})]}),Se.length===0?e.jsx(T,{className:"bg-card/40 border-dashed border-2 border-border p-12 text-center",children:e.jsxs("div",{className:"max-w-md mx-auto space-y-4",children:[e.jsx("div",{className:"w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto",children:e.jsx(te,{className:"w-6 h-6"})}),e.jsxs("div",{className:"space-y-1",children:[e.jsx("h3",{className:"text-lg font-bold text-foreground",children:"No documents found"}),e.jsx("p",{className:"text-xs text-muted-foreground",children:v||S!=="All"||expiryFilter!=="All"?"No vault documents match your current filter query.":"Start uploading your company registration certificates, ITR returns, and GST filings."})]}),e.jsxs(n,{size:"sm",onClick:()=>X(),children:[e.jsx(we,{className:"w-4 h-4 mr-2"}),"Upload First Document"]})]})}):e.jsx("div",{className:"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",children:Se.map(s=>{const t=s.category==="Tax Returns (ITR)",r=s.category==="Tax Returns (GST)",w=s.category==="Registration & Identity",expInfo=getVaultDocExpiryInfo(s.expiry_date);return e.jsxs(T,{className:`bg-card/60 transition-all duration-200 group relative flex flex-col justify-between ${expInfo.status==="expired"?"border-red-500/45 hover:border-red-500":expInfo.status==="expiring"?"border-amber-500/45 hover:border-amber-500":"border-border/80 hover:border-primary/40"}`,children:[e.jsx(Oe,{className:"pb-3",children:e.jsxs("div",{className:"flex items-start justify-between gap-2",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsxs("div",{className:"flex items-center gap-1.5 flex-wrap",children:[e.jsx(K,{variant:"outline",className:`text-[10px] font-semibold ${t?"bg-emerald-500/10 text-emerald-400 border-emerald-500/20":r?"bg-cyan-500/10 text-cyan-400 border-cyan-500/20":w?"bg-purple-500/10 text-purple-400 border-purple-500/20":"bg-amber-500/10 text-amber-400 border-amber-500/20"}`,children:s.category}),s.financial_year&&s.financial_year!=="N/A"&&e.jsx(K,{variant:"secondary",className:"text-[10px] font-mono",children:s.financial_year}),
expInfo.hasExpiry&&e.jsx(K,{variant:"outline",className:`text-[10px] font-bold ${expInfo.badgeCls}`,children:expInfo.badgeText}),
(s.back_file_url||s.has_back_side)&&e.jsx(K,{variant:"outline",className:"text-[10px] font-bold text-cyan-400 bg-cyan-500/10 border-cyan-500/30",children:"🔄 Front + Back"}),
(s.is_multi_file||(s.attached_files&&s.attached_files.length>0))&&e.jsx(K,{variant:"outline",className:"text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border-emerald-500/30",children:`🚛 ${s.attached_files?.length||s.rc_count||1} Trucks Attached`})]}),e.jsx("h3",{className:"font-bold text-foreground text-sm line-clamp-1 group-hover:text-primary transition-colors",children:s.title}),e.jsxs("p",{className:"text-[11px] text-muted-foreground font-medium",children:["Type: ",s.sub_category]})]}),e.jsx("div",{className:"flex items-center gap-1",children:e.jsx(n,{variant:"ghost",size:"icon",className:"h-8 w-8 text-destructive hover:bg-destructive/10",onClick:()=>qe(s.id,s.title),title:"Delete Document",children:e.jsx(is,{className:"w-3.5 h-3.5"})})})]})}),e.jsxs(L,{className:"pt-0 space-y-3",children:[s.notes&&e.jsxs("p",{className:"text-xs text-muted-foreground bg-muted/20 p-2 rounded-lg line-clamp-2 italic",children:['"',s.notes,'"']}),e.jsxs("div",{className:"flex items-center justify-between gap-2 flex-wrap text-[11px] text-muted-foreground pt-2 border-t border-border/50",children:[e.jsxs("span",{children:["Uploaded: ",s.created_at?Fe(new Date(s.created_at),"dd MMM yyyy"):"Recently"]}),expInfo.hasExpiry&&e.jsxs("span",{className:`font-mono font-semibold ${expInfo.status==="expired"?"text-red-400":expInfo.status==="expiring"?"text-amber-400":"text-emerald-400"}`,children:["Exp: ",expInfo.dateLabel]}),e.jsx("span",{className:"font-mono",children:s.file_size||"File"})]}),e.jsxs("div",{className:"space-y-1.5 pt-2 border-t border-border/50",children:[
  (s.is_multi_file||(s.attached_files&&s.attached_files.length>0))&&e.jsxs(n,{size:"sm",className:"w-full h-8 text-xs font-black text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-emerald-600/20 transition-all",onClick:()=>openBatchRcModal(s),children:[
    e.jsx("span",{children:"➕"}),
    `Add / Manage Truck RCs (${s.attached_files?.length||s.rc_count||1} Trucks)`
  ]}),
  e.jsxs("div",{className:"grid grid-cols-2 gap-2",children:[
    e.jsxs(n,{variant:"outline",size:"sm",className:"h-8 text-xs font-bold text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/30 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-sm",onClick:()=>{setActivePreviewTruckIdx(0);de(s);setPreviewSide("front")},disabled:!s.file_url,title:"View & Preview Document",children:[e.jsx($e,{className:"w-3.5 h-3.5 mr-1"}),"View Document"]}),
    e.jsxs(n,{variant:"outline",size:"sm",className:"h-8 text-xs font-bold text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 border-blue-500/30 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-sm",onClick:()=>ye(s),disabled:!s.file_url,title:"Download Document",children:[e.jsx(ue,{className:"w-3.5 h-3.5 mr-1"}),"Download"]})
  ]}),
  e.jsxs("div",{className:"grid grid-cols-3 gap-1.5",children:[
    e.jsxs(n,{variant:"outline",size:"sm",className:"h-7 text-[11px] font-bold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition-all",onClick:()=>xe({isOpen:!0,doc:s}),title:"Share via WhatsApp",children:[e.jsx("span",{children:"💬"}),"WhatsApp"]}),
    e.jsxs(n,{variant:"outline",size:"sm",className:"h-7 text-[11px] font-bold text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition-all",onClick:()=>handleOpenEdit(s),title:"Edit Document Details",children:[e.jsx("span",{children:"✏️"}),"Edit"]}),
    e.jsxs(n,{variant:"outline",size:"sm",className:"h-7 text-[11px] font-bold text-slate-300 bg-slate-800/80 hover:bg-slate-700 hover:text-white border-slate-700/60 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition-all",onClick:()=>{s.file_url?(navigator.clipboard.writeText(s.file_url),u.success(`Link for "${s.title}" copied!`)):u.error("No URL available to copy")},title:"Copy Link",children:[e.jsx(De,{className:"w-3 h-3 mr-1"}),"Copy"]})
  ]})
]})]})]},s.id)})})]})
),
e.jsx(le,{open:I,onOpenChange:s=>{if(!s){setEditingDocId(null);setHasBackSide(!1);setSelectedBackFile(null)}Y(s)},children:e.jsxs(re,{className:"sm:max-w-lg max-h-[90vh] overflow-y-auto bg-card border-border",children:[e.jsx(ne,{children:e.jsxs(oe,{className:"text-lg font-bold text-foreground flex items-center gap-2",children:[e.jsx(we,{className:"w-5 h-5 text-primary"}),editingDocId?"Edit Company Vault Document":"Upload Company Vault Document"]})}),
editingDocId&&h.file_url&&e.jsxs("div",{className:"px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs flex items-center justify-between text-slate-300",children:[
  e.jsxs("span",{className:"truncate mr-2",children:["Current Front File: ",e.jsx("span",{className:"font-mono text-cyan-400 font-bold",children:h.file_url.split("/").pop().slice(0,35)})]}),
  e.jsx("a",{href:h.file_url,target:"_blank",rel:"noreferrer",className:"text-cyan-400 hover:underline font-bold text-[11px] shrink-0",children:"Preview Front ↗"})
]}),e.jsxs("form",{onSubmit:Ke,className:"space-y-4 py-2",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx(g,{className:"text-xs font-semibold",children:"Document Title *"}),e.jsx(N,{type:"text",placeholder:"e.g. ITR-V Acknowledgement FY 2024-25, GST Certificate",value:h.title,onChange:s=>E({...h,title:s.target.value}),className:"bg-background h-10 text-xs",required:!0})]}),e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 gap-3",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx(g,{className:"text-xs font-semibold",children:"Category *"}),e.jsxs(Q,{value:h.category,onValueChange:s=>{const t=Me[s]||[];E({...h,category:s,sub_category:t[0]||"General"})},children:[e.jsx(ee,{className:"bg-background h-10 text-xs",children:e.jsx(se,{placeholder:"Select Category"})}),e.jsx(ae,{children:Ee.filter(s=>s!=="All").map(s=>e.jsx(J,{value:s,className:"text-xs",children:s},s))})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(g,{className:"text-xs font-semibold",children:"Sub-Type / Filing Type"}),e.jsxs(Q,{value:h.sub_category,onValueChange:s=>E({...h,sub_category:s}),children:[e.jsx(ee,{className:"bg-background h-10 text-xs",children:e.jsx(se,{placeholder:"Select Sub-type"})}),e.jsx(ae,{children:(Me[h.category]||["General"]).map(s=>e.jsx(J,{value:s,className:"text-xs",children:s},s))})]})]})]}),e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 gap-3",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx(g,{className:"text-xs font-semibold",children:"Financial Year / Filing Period"}),e.jsxs(Q,{value:h.financial_year,onValueChange:s=>E({...h,financial_year:s}),children:[e.jsx(ee,{className:"bg-background h-10 text-xs",children:e.jsx(se,{placeholder:"Select Financial Year"})}),e.jsx(ae,{children:Ue.map(s=>e.jsx(J,{value:s,className:"text-xs",children:s},s))})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsxs(g,{className:"text-xs font-semibold flex items-center justify-between",children:[e.jsx("span",{children:"Expiry Date (Optional — Alert)"}),h.expiry_date&&e.jsx("button",{type:"button",onClick:()=>E({...h,expiry_date:""}),className:"text-[10px] text-rose-400 hover:underline font-bold cursor-pointer",children:"Clear"})]}),e.jsx(N,{type:"date",value:h.expiry_date||"",onChange:s=>E({...h,expiry_date:s.target.value}),className:"bg-background h-10 text-xs dark:[color-scheme:dark]"}),e.jsxs("div",{className:"flex items-center gap-1.5 flex-wrap",children:[e.jsx("button",{type:"button",onClick:()=>E({...h,expiry_date:addVaultExpiryOffset(6)}),className:"px-2 py-0.5 rounded-md bg-secondary/70 hover:bg-secondary text-[10px] font-semibold text-foreground cursor-pointer",children:"+6M"}),e.jsx("button",{type:"button",onClick:()=>E({...h,expiry_date:addVaultExpiryOffset(12)}),className:"px-2 py-0.5 rounded-md bg-secondary/70 hover:bg-secondary text-[10px] font-semibold text-foreground cursor-pointer",children:"+1 Yr"}),e.jsx("button",{type:"button",onClick:()=>E({...h,expiry_date:addVaultExpiryOffset(36)}),className:"px-2 py-0.5 rounded-md bg-secondary/70 hover:bg-secondary text-[10px] font-semibold text-foreground cursor-pointer",children:"+3 Yrs"})]})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(g,{className:"text-xs font-semibold",children:editingDocId?"Replace Front File (Optional)":"Select Front File (PDF, Image, Excel, Zip) *"}),e.jsx(N,{type:"file",onChange:s=>Ae(s.target.files[0]),className:"bg-background text-xs cursor-pointer"}),e.jsx("p",{className:"text-[11px] text-muted-foreground",children:"Supports PDF, PNG, JPG, XLSX, ZIP documents up to 50MB."})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(g,{className:"text-xs font-semibold",children:"Or Provide Direct File URL (Optional)"}),e.jsx(N,{type:"url",placeholder:"https://drive.google.com/... or https://...",value:h.file_url,onChange:s=>E({...h,file_url:s.target.value}),className:"bg-background h-10 text-xs font-mono"})]}),
e.jsxs("div",{className:"p-3.5 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-3",children:[
  e.jsxs("div",{className:"flex items-center justify-between cursor-pointer select-none",onClick:()=>setHasBackSide(!hasBackSide),children:[
    e.jsxs("div",{className:"flex items-center gap-2.5",children:[
      e.jsx("span",{className:"text-lg",children:"🔄"}),
      e.jsxs("div",{children:[
        e.jsx("p",{className:"text-xs font-bold text-slate-100",children:"Include Back Side (License / ID / RC)"}),
        e.jsx("p",{className:"text-[10px] text-slate-400",children:"Toggle ON to upload reverse side image or PDF"})
      ]})
    ]}),
    e.jsx("div",{className:`w-11 h-6 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${hasBackSide?"bg-emerald-600 justify-end":"bg-slate-800 justify-start border border-slate-700"}`,children:e.jsx("div",{className:"bg-white w-5 h-5 rounded-full shadow-md transition-transform"})})
  ]}),
  hasBackSide&&e.jsxs("div",{className:"pt-3 border-t border-slate-800/80 space-y-3",children:[
    editingDocId&&h.back_file_url&&e.jsxs("div",{className:"px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs flex items-center justify-between text-slate-300",children:[
      e.jsxs("span",{className:"truncate mr-2 text-[11px]",children:["Current Back File: ",e.jsx("span",{className:"font-mono text-cyan-400 font-bold",children:h.back_file_url.split("/").pop().slice(0,30)})]}),
      e.jsx("a",{href:h.back_file_url,target:"_blank",rel:"noreferrer",className:"text-cyan-400 hover:underline font-bold text-[11px] shrink-0",children:"Preview Back ↗"})
    ]}),
    e.jsxs("div",{className:"space-y-1.5",children:[
      e.jsx(g,{className:"text-xs font-semibold text-slate-200",children:editingDocId?"Replace Back Side File (Optional)":"Select Back Side File (Image, PDF) *"}),
      e.jsx(N,{type:"file",accept:"image/*,.pdf",onChange:s=>setSelectedBackFile(s.target.files[0]),className:"bg-background text-xs cursor-pointer"}),
      e.jsx("p",{className:"text-[10px] text-slate-400",children:"Upload reverse side of driving license, RC book, ID card, or certificate."})
    ]}),
    e.jsxs("div",{className:"space-y-1.5",children:[
      e.jsx(g,{className:"text-xs font-semibold text-slate-400",children:"Or Back Side Direct URL (Optional)"}),
      e.jsx(N,{type:"url",placeholder:"https://... (Back side file link)",value:h.back_file_url||"",onChange:s=>E({...h,back_file_url:s.target.value}),className:"bg-background h-9 text-xs font-mono"})
    ]})
  ]})
]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(g,{className:"text-xs font-semibold",children:"Notes / Filing Reference (Optional)"}),e.jsx(Ge,{placeholder:"e.g. Filed on 28th July 2026, ACK No: 123456789",value:h.notes,onChange:s=>E({...h,notes:s.target.value}),className:"bg-background text-xs resize-none",rows:2})]}),e.jsxs(ge,{className:"pt-2",children:[e.jsx(n,{type:"button",variant:"outline",onClick:()=>{setEditingDocId(null);setHasBackSide(!1);setSelectedBackFile(null);Y(!1)},children:"Cancel"}),e.jsx(n,{type:"submit",disabled:R,className:"font-bold",children:R?(editingDocId?"Saving Changes...":"Uploading to Vault..."):(editingDocId?"Save Changes":"Save & Store in Vault")})]})]})]})}),e.jsx(le,{open:je,onOpenChange:k,children:e.jsxs(re,{className:"sm:max-w-2xl bg-slate-900 border-slate-800 text-slate-100 rounded-3xl p-6 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col",children:[e.jsxs(ne,{className:"shrink-0 pb-3 border-b border-slate-800",children:[e.jsxs(oe,{className:"text-xl font-black text-white flex items-center gap-2",children:[e.jsx(ve,{className:"w-5 h-5 text-amber-400"}),"One-Click Company Dossier Share"]}),e.jsx(Ce,{className:"text-xs text-slate-400",children:"Share complete company identity, tax registrations, bank accounts, and direct download links for all vault documents in a single click."})]}),e.jsxs(Be,{defaultValue:"visual",className:"flex-1 overflow-hidden flex flex-col pt-3",children:[e.jsxs(Le,{className:"bg-slate-950 border border-slate-800 p-1 rounded-xl shrink-0 w-fit",children:[e.jsx(be,{value:"visual",className:"rounded-lg text-xs font-bold px-3 py-1.5",children:"📋 Visual Preview"}),e.jsx(be,{value:"raw",className:"rounded-lg text-xs font-bold px-3 py-1.5",children:"💬 WhatsApp Text"})]}),e.jsxs(Pe,{value:"visual",className:"flex-1 overflow-y-auto space-y-4 pt-3 pr-1 scrollbar-none",children:[e.jsxs("div",{className:"p-4 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-2",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsx("h3",{className:"text-base font-extrabold text-white",children:a.company_name}),e.jsx(K,{className:"bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-[10px] font-mono",children:"Verified Dossier"})]}),e.jsxs("p",{className:"text-xs text-slate-300 flex items-center gap-1.5",children:[e.jsx(W,{className:"w-3.5 h-3.5 text-rose-400 shrink-0"})," ",a.company_address]}),e.jsxs("div",{className:"flex items-center gap-4 text-xs text-slate-400 flex-wrap pt-1 border-t border-slate-800/60",children:[e.jsxs("span",{children:["📧 ",a.company_email]}),e.jsxs("span",{children:["📞 ",a.company_phone]})]})]}),e.jsxs("div",{className:"p-4 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-3",children:[e.jsxs("h4",{className:"text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5",children:[e.jsx(Te,{className:"w-4 h-4"})," Tax & Registration Identifiers"]}),e.jsxs("div",{className:"grid grid-cols-2 gap-2.5 text-xs",children:[e.jsxs("div",{className:"p-2.5 bg-slate-900 rounded-xl border border-slate-800 flex justify-between items-center",children:[e.jsxs("div",{children:[e.jsx("div",{className:"text-[10px] text-slate-500 font-mono",children:"GSTIN"}),e.jsx("div",{className:"font-mono font-bold text-white mt-0.5",children:a.company_gstin||"N/A"})]}),a.company_gstin&&e.jsx(n,{size:"sm",variant:"ghost",className:"h-6 w-6 p-0 text-slate-400 hover:text-white",onClick:()=>{navigator.clipboard.writeText(a.company_gstin),u.success("GSTIN Copied")},children:e.jsx(D,{className:"w-3 h-3"})})]}),e.jsxs("div",{className:"p-2.5 bg-slate-900 rounded-xl border border-slate-800 flex justify-between items-center",children:[e.jsxs("div",{children:[e.jsx("div",{className:"text-[10px] text-slate-500 font-mono",children:"PAN NUMBER"}),e.jsx("div",{className:"font-mono font-bold text-white mt-0.5",children:a.pan_number||"N/A"})]}),a.pan_number&&e.jsx(n,{size:"sm",variant:"ghost",className:"h-6 w-6 p-0 text-slate-400 hover:text-white",onClick:()=>{navigator.clipboard.writeText(a.pan_number),u.success("PAN Copied")},children:e.jsx(D,{className:"w-3 h-3"})})]}),e.jsxs("div",{className:"p-2.5 bg-slate-900 rounded-xl border border-slate-800",children:[e.jsx("div",{className:"text-[10px] text-slate-500 font-mono",children:"TAN NUMBER"}),e.jsx("div",{className:"font-mono font-bold text-slate-300 mt-0.5",children:a.tan_number||"N/A"})]}),e.jsxs("div",{className:"p-2.5 bg-slate-900 rounded-xl border border-slate-800",children:[e.jsx("div",{className:"text-[10px] text-slate-500 font-mono",children:"MSME / UDYAM"}),e.jsx("div",{className:"font-mono font-bold text-slate-300 mt-0.5",children:a.udyam_number||a.msme_number||"N/A"})]})]})]}),e.jsxs("div",{className:"p-4 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-3",children:[e.jsxs("h4",{className:"text-xs font-bold uppercase tracking-wider text-teal-400 flex items-center gap-1.5",children:[e.jsx(Ie,{className:"w-4 h-4"})," Bank Account Details (For Payments & Loans)"]}),e.jsxs("div",{className:"grid grid-cols-2 gap-2.5 text-xs font-mono",children:[e.jsxs("div",{className:"p-2.5 bg-slate-900 rounded-xl border border-slate-800",children:[e.jsx("div",{className:"text-[10px] text-slate-500",children:"BANK NAME"}),e.jsx("div",{className:"font-bold text-white mt-0.5",children:a.bank_name||"HDFC BANK"})]}),e.jsxs("div",{className:"p-2.5 bg-slate-900 rounded-xl border border-slate-800",children:[e.jsx("div",{className:"text-[10px] text-slate-500",children:"ACCOUNT NAME"}),e.jsx("div",{className:"font-bold text-white mt-0.5 truncate",children:a.account_name||a.company_name})]}),e.jsxs("div",{className:"p-2.5 bg-slate-900 rounded-xl border border-slate-800 flex justify-between items-center",children:[e.jsxs("div",{children:[e.jsx("div",{className:"text-[10px] text-slate-500",children:"ACCOUNT NUMBER"}),e.jsx("div",{className:"font-bold text-emerald-400 mt-0.5",children:a.account_number||"N/A"})]}),a.account_number&&e.jsx(n,{size:"sm",variant:"ghost",className:"h-6 w-6 p-0 text-slate-400 hover:text-white",onClick:()=>{navigator.clipboard.writeText(a.account_number),u.success("Account Number Copied")},children:e.jsx(D,{className:"w-3 h-3"})})]}),e.jsxs("div",{className:"p-2.5 bg-slate-900 rounded-xl border border-slate-800 flex justify-between items-center",children:[e.jsxs("div",{children:[e.jsx("div",{className:"text-[10px] text-slate-500",children:"IFSC CODE"}),e.jsx("div",{className:"font-bold text-emerald-400 mt-0.5",children:a.ifsc_code||"N/A"})]}),a.ifsc_code&&e.jsx(n,{size:"sm",variant:"ghost",className:"h-6 w-6 p-0 text-slate-400 hover:text-white",onClick:()=>{navigator.clipboard.writeText(a.ifsc_code),u.success("IFSC Code Copied")},children:e.jsx(D,{className:"w-3 h-3"})})]})]})]}),e.jsxs("div",{className:"p-3.5 bg-slate-950/90 border border-slate-800 rounded-2xl flex items-center justify-between",children:[e.jsxs("label",{className:"flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-200",children:[e.jsx("input",{type:"checkbox",checked:F,onChange:s=>Ve(s.target.checked),className:"w-4 h-4 rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500/50 cursor-pointer"}),e.jsx(ue,{className:"w-4 h-4 text-emerald-400"}),"Allow Shared Recipient to Download Files"]}),e.jsx(K,{variant:"outline",className:`text-[10px] font-bold ${F?"bg-emerald-500/10 text-emerald-400 border-emerald-500/30":"bg-rose-500/10 text-rose-400 border-rose-500/30"}`,children:F?"✓ Download Enabled":"🔒 Download Disabled"})]}),i.length>0&&e.jsxs("div",{className:"p-4 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-3",children:[e.jsxs("div",{className:"flex items-center justify-between",children:[e.jsxs("h4",{className:"text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5",children:[e.jsx(te,{className:"w-4 h-4"})," Select Documents to Include (",P.size,"/",i.length,")"]}),e.jsx(n,{variant:"ghost",size:"sm",className:"h-6 text-[10px] text-slate-400 hover:text-white px-2",onClick:He,children:P.size===i.length?"Deselect All":"Select All"})]}),e.jsx("div",{className:"space-y-1.5 max-h-48 overflow-y-auto pr-1",children:i.map(s=>{const t=P.has(s.id);return e.jsxs("div",{onClick:()=>ze(s.id),className:`p-2.5 rounded-xl border flex items-center justify-between text-xs cursor-pointer transition-all ${t?"bg-slate-900 border-purple-500/40 text-white":"bg-slate-950/40 border-slate-800 text-slate-400 opacity-60"}`,children:[e.jsxs("div",{className:"flex items-center gap-2.5 truncate pr-2",children:[e.jsx("input",{type:"checkbox",checked:t,onChange:()=>{},className:"w-3.5 h-3.5 rounded border-slate-700 text-purple-500 focus:ring-purple-500/50 cursor-pointer"}),e.jsxs("div",{className:"truncate",children:[e.jsx("span",{className:"font-bold",children:s.title}),e.jsxs("span",{className:"text-[10px] text-slate-400 block font-mono",children:[s.category," ",s.financial_year!=="N/A"?`(${s.financial_year})`:""]})]})]}),s.file_url&&F&&e.jsx("span",{className:"text-[10px] font-bold text-emerald-400 shrink-0 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20",children:"Downloadable"}),s.file_url&&!F&&e.jsx("span",{className:"text-[10px] font-bold text-slate-500 shrink-0 bg-slate-800 px-2 py-0.5 rounded",children:"View Only"})]},s.id)})})]})]}),e.jsx(Pe,{value:"raw",className:"flex-1 overflow-hidden pt-3 flex flex-col",children:e.jsx("div",{className:"p-4 bg-slate-950 rounded-2xl border border-slate-800 font-mono text-xs text-slate-300 whitespace-pre-wrap overflow-y-auto flex-1 select-all",children:pe})})]}),e.jsxs("div",{className:"flex flex-col sm:flex-row items-center gap-3 pt-4 border-t border-slate-800 shrink-0",children:[e.jsxs(n,{className:"w-full sm:flex-1 h-11 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-500/20",onClick:Ze,children:[e.jsx(ve,{className:"w-4 h-4 mr-2"})," Share via WhatsApp"]}),e.jsxs(n,{className:"w-full sm:flex-1 h-11 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-500/20 border-none",onClick:Qe,children:[e.jsx(De,{className:"w-4 h-4 mr-2"})," Share via Email"]}),e.jsxs(n,{variant:"outline",className:"w-full sm:flex-1 h-11 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs rounded-xl border-slate-700",onClick:Xe,children:[e.jsx(D,{className:"w-4 h-4 mr-2"})," Copy Full Dossier Text"]})]})]})}),e.jsx(le,{open:$,onOpenChange:O,children:e.jsxs(re,{className:"sm:max-w-xl bg-card border-border",children:[e.jsx(ne,{children:e.jsxs(oe,{className:"text-lg font-bold text-foreground flex items-center gap-2",children:[e.jsx(W,{className:"w-5 h-5 text-primary"}),"Edit Company Profile & Tax Identifiers"]})}),e.jsxs("form",{onSubmit:Je,className:"space-y-4 py-2",children:[e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 gap-3",children:[e.jsxs("div",{className:"space-y-1.5 sm:col-span-2",children:[e.jsx(g,{className:"text-xs",children:"Company Legal Name"}),e.jsx(N,{value:p.company_name,onChange:s=>y({...p,company_name:s.target.value}),className:"bg-background h-9 text-xs"})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(g,{className:"text-xs",children:"GSTIN Number"}),e.jsx(N,{value:p.company_gstin,onChange:s=>y({...p,company_gstin:s.target.value}),className:"bg-background h-9 text-xs font-mono"})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(g,{className:"text-xs",children:"PAN Number"}),e.jsx(N,{value:p.pan_number,onChange:s=>y({...p,pan_number:s.target.value}),className:"bg-background h-9 text-xs font-mono",placeholder:"e.g. ABCDE1234F"})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(g,{className:"text-xs",children:"TAN Number"}),e.jsx(N,{value:p.tan_number,onChange:s=>y({...p,tan_number:s.target.value}),className:"bg-background h-9 text-xs font-mono",placeholder:"e.g. HYDJ12345F"})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(g,{className:"text-xs",children:"CIN / LLPIN / Reg No"}),e.jsx(N,{value:p.cin_number,onChange:s=>y({...p,cin_number:s.target.value}),className:"bg-background h-9 text-xs font-mono",placeholder:"e.g. U60200TG2020PTC145000"})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(g,{className:"text-xs",children:"MSME / Udyam Reg No"}),e.jsx(N,{value:p.udyam_number,onChange:s=>y({...p,udyam_number:s.target.value,msme_number:s.target.value}),className:"bg-background h-9 text-xs font-mono",placeholder:"e.g. UDYAM-TS-02-0012345"})]}),e.jsxs("div",{className:"space-y-1.5 sm:col-span-2",children:[e.jsx(g,{className:"text-xs",children:"Registered Address"}),e.jsx(N,{value:p.company_address,onChange:s=>y({...p,company_address:s.target.value}),className:"bg-background h-9 text-xs"})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(g,{className:"text-xs",children:"Bank Name"}),e.jsx(N,{value:p.bank_name,onChange:s=>y({...p,bank_name:s.target.value}),className:"bg-background h-9 text-xs"})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(g,{className:"text-xs",children:"Account Number"}),e.jsx(N,{value:p.account_number,onChange:s=>y({...p,account_number:s.target.value}),className:"bg-background h-9 text-xs font-mono"})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(g,{className:"text-xs",children:"IFSC Code"}),e.jsx(N,{value:p.ifsc_code,onChange:s=>y({...p,ifsc_code:s.target.value}),className:"bg-background h-9 text-xs font-mono"})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(g,{className:"text-xs",children:"Branch Name"}),e.jsx(N,{value:p.branch_name,onChange:s=>y({...p,branch_name:s.target.value}),className:"bg-background h-9 text-xs"})]})]}),e.jsxs(ge,{className:"pt-2",children:[e.jsx(n,{type:"button",variant:"outline",onClick:()=>O(!1),children:"Cancel"}),e.jsx(n,{type:"submit",disabled:d,className:"font-bold",children:d?"Saving...":"Save Identifiers"})]})]})]})}),e.jsx(le,{open:!!c,onOpenChange:s=>{if(!s){de(null);setPreviewSide("front");setPdfViewerMode("auto");setActivePreviewTruckIdx(0)}},children:e.jsx(re,{className:"w-[96vw] sm:max-w-4xl bg-slate-900 border-slate-800 text-slate-100 rounded-2xl sm:rounded-3xl p-3 sm:p-6 shadow-2xl overflow-hidden max-h-[96vh] flex flex-col",children:c&&(()=>{
  const isMulti = Boolean(c.attached_files && c.attached_files.length > 0);
  const activeTruck = isMulti ? (c.attached_files[activePreviewTruckIdx] || c.attached_files[0]) : null;
  let curUrl = activeTruck ? activeTruck.url : ((previewSide==="back"&&c.back_file_url)?c.back_file_url:c.file_url); if ((!curUrl || curUrl.includes("ze8jw9s6n72jtxn") || c.title==="JAI BHAVANI CARGO - LABOUR LICENSE") && typeof JBC_VAULT_BACKUPS!=="undefined" && JBC_VAULT_BACKUPS[c.title]) { curUrl = JBC_VAULT_BACKUPS[c.title]; } else if (!curUrl && typeof JBC_VAULT_BACKUPS!=="undefined" && JBC_VAULT_BACKUPS[c.title]) { curUrl = JBC_VAULT_BACKUPS[c.title]; }
  const curTitle = activeTruck ? `${c.title} - ${activeTruck.truck_number}` : (previewSide==="back"?`${c.title}_Back`:`${c.title}_Front`);
  const isPdf = Boolean(curUrl && (curUrl.match(/\.(pdf)($|\?)/i) || (activeTruck?activeTruck.name:c.file_name)?.match(/\.pdf$/i) || c.title?.toLowerCase().includes("pdf") || c.sub_category?.toLowerCase().includes("statement")));
  const isMob = typeof navigator !== "undefined" && (/Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || (typeof window !== "undefined" && window.innerWidth < 768));
  const useGoogle = pdfViewerMode === "google" || (pdfViewerMode === "auto" && isMob);
  const pdfSrc = useGoogle ? ("https://docs.google.com/gview?embedded=true&url=" + encodeURIComponent(curUrl.startsWith("http") ? curUrl : ((typeof window !== "undefined" ? window.location.origin : "https://www.jaibhavanicargo.com") + curUrl))) : curUrl;

  return e.jsxs(e.Fragment,{children:[
    e.jsxs(ne,{className:"shrink-0 pb-2 sm:pb-3 border-b border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2",children:[
      e.jsxs("div",{children:[
        e.jsxs(oe,{className:"text-base sm:text-lg font-bold text-white flex items-center gap-2 flex-wrap",children:[e.jsx($e,{className:"w-5 h-5 text-primary"}),c.title,c.expiry_date&&(()=>{const ex=getVaultDocExpiryInfo(c.expiry_date);return ex.hasExpiry?e.jsx(K,{variant:"outline",className:`text-[10px] font-bold ${ex.badgeCls}`,children:ex.badgeText}):null})()]}),
        e.jsxs(Ce,{className:"text-xs text-slate-400 mt-0.5",children:["Category: ",e.jsx("span",{className:"text-primary font-semibold",children:c.category})," • Sub-type: ",c.sub_category,isMulti?` • ${c.attached_files.length} Trucks in Dossier`:` • Period: ${c.financial_year}`,c.expiry_date?` • Expires: ${getVaultDocExpiryInfo(c.expiry_date).dateLabel}`:""]})
      ]}),
      e.jsxs("div",{className:"flex items-center gap-1.5 flex-wrap",children:[
        c.back_file_url&&!isMulti&&e.jsxs("div",{className:"flex items-center gap-1 bg-slate-950 p-1 border border-slate-800 rounded-xl",children:[
          e.jsxs(n,{size:"sm",variant:"ghost",className:`h-7 sm:h-8 text-xs font-bold rounded-lg px-2 sm:px-3 transition-all cursor-pointer ${previewSide==="front"?"bg-emerald-600 text-white shadow-sm":"text-slate-400 hover:text-white"}`,onClick:()=>setPreviewSide("front"),children:[e.jsx("span",{className:"mr-1"},"📄"),"Front"]}),
          e.jsxs(n,{size:"sm",variant:"ghost",className:`h-7 sm:h-8 text-xs font-bold rounded-lg px-2 sm:px-3 transition-all cursor-pointer ${previewSide==="back"?"bg-emerald-600 text-white shadow-sm":"text-slate-400 hover:text-white"}`,onClick:()=>setPreviewSide("back"),children:[e.jsx("span",{className:"mr-1"},"🔄"),"Back"]})
        ]}),
        isPdf&&e.jsxs("div",{className:"flex items-center gap-1 bg-slate-950 p-1 border border-slate-800 rounded-xl",children:[
          e.jsxs(n,{size:"sm",variant:"ghost",className:`h-7 sm:h-8 text-xs font-bold rounded-lg px-2 sm:px-2.5 transition-all cursor-pointer ${useGoogle?"bg-blue-600 text-white shadow-sm":"text-slate-400 hover:text-white"}`,onClick:()=>setPdfViewerMode("google"),title:"Cloud Mobile Viewer",children:[e.jsx("span",{className:"mr-1"},"🌐"),"Cloud"]}),
          e.jsxs(n,{size:"sm",variant:"ghost",className:`h-7 sm:h-8 text-xs font-bold rounded-lg px-2 sm:px-2.5 transition-all cursor-pointer ${!useGoogle?"bg-blue-600 text-white shadow-sm":"text-slate-400 hover:text-white"}`,onClick:()=>setPdfViewerMode("native"),title:"Direct File",children:[e.jsx("span",{className:"mr-1"},"📄"),"Direct"]})
        ]})
      ]})
    ]}),

    /* ── Multi-Truck Selector Carousel ── */
    isMulti&&e.jsxs("div",{className:"w-full pt-2 pb-1 border-b border-slate-800/80 space-y-1.5",children:[
      e.jsxs("div",{className:"flex items-center justify-between text-[11px] text-slate-400",children:[
        e.jsxs("span",{className:"font-bold text-emerald-400 flex items-center gap-1",children:[e.jsx("span",{children:"🚛"}),`Select Truck to Preview (${activePreviewTruckIdx+1} of ${c.attached_files.length}):`]}),
        e.jsx(n,{size:"sm",variant:"outline",className:"h-6 text-[10px] font-bold text-emerald-400 border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-md cursor-pointer",onClick:()=>{de(null);openBatchRcModal(c)},children:"➕ Add / Manage Trucks in this Dossier"})
      ]}),
      e.jsx("div",{className:"flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-thin",children:c.attached_files.map((trk,tIdx)=>e.jsxs(n,{
        key:tIdx,
        size:"sm",
        variant:"ghost",
        className:`h-7 text-xs font-bold rounded-lg px-2.5 shrink-0 transition-all cursor-pointer ${activePreviewTruckIdx===tIdx?"bg-emerald-600 text-white shadow-sm":"bg-slate-950 text-slate-300 hover:text-white border border-slate-800"}`,
        onClick:()=>setActivePreviewTruckIdx(tIdx),
        children:[e.jsx("span",{className:"mr-1"},"🚚"),trk.truck_number||`Truck ${tIdx+1}`]
      }))})
    ]}),

    isPdf&&isMob&&e.jsxs("div",{className:"w-full mt-2 p-2 bg-blue-950/40 border border-blue-800/40 rounded-xl flex items-center justify-between gap-2 text-xs",children:[
      e.jsxs("div",{className:"flex items-center gap-1.5 text-blue-200 text-[11px] truncate",children:[
        e.jsx("span",{children:"📱"}),
        e.jsxs("span",{className:"truncate font-medium",children:[useGoogle?"Mobile Cloud Viewer Active":"Direct View Active",": Swipe & zoom pages below"]})
      ]}),
      e.jsxs("div",{className:"flex items-center gap-1 shrink-0",children:[
        e.jsxs(n,{size:"sm",variant:"outline",className:"h-6 text-[10px] font-bold text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/30 rounded-md cursor-pointer px-1.5",onClick:()=>window.open(curUrl,"_blank"),children:[e.jsx(_e,{className:"w-2.5 h-2.5 mr-1"}),"Fullscreen ↗"]})
      ]})
    ]}),

    e.jsx("div",{className:"flex-1 overflow-y-auto my-2 sm:my-3 bg-slate-950 p-1 sm:p-2 rounded-xl sm:rounded-2xl border border-slate-800 flex flex-col items-center justify-center min-h-[360px] sm:min-h-[420px]",children:curUrl?curUrl.match(/\.(jpeg|jpg|gif|png|webp)($|\?)/i)||(activeTruck?activeTruck.name:c.file_name)?.match(/\.(jpeg|jpg|gif|png|webp)$/i)?e.jsx("img",{src:curUrl,alt:curTitle,className:"max-h-[60vh] object-contain rounded-xl border border-slate-800 shadow-lg"}):isPdf?e.jsx("iframe",{src:pdfSrc,title:curTitle,className:"w-full h-[60vh] sm:h-[65vh] rounded-lg sm:rounded-xl border border-slate-800 bg-white"}):e.jsxs("div",{className:"text-center p-8 space-y-4",children:[e.jsx(te,{className:"w-16 h-16 text-primary mx-auto opacity-60"}),e.jsxs("div",{children:[e.jsx("p",{className:"text-sm font-bold text-white",children:curTitle}),e.jsxs("p",{className:"text-xs text-slate-400 mt-1",children:["This document is stored securely in Company Vault."]})]}),e.jsxs("div",{className:"flex items-center justify-center gap-3 pt-2",children:[e.jsxs(n,{onClick:()=>ye({file_url:curUrl,title:curTitle}),className:"bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl px-4 py-2 shadow-lg shadow-emerald-500/20",children:[e.jsx(ue,{className:"w-4 h-4 mr-2"})," Download This Document"]}),e.jsxs(n,{variant:"outline",onClick:()=>window.open(curUrl,"_blank"),className:"border-slate-700 text-slate-200 hover:bg-slate-800 text-xs rounded-xl",children:[e.jsx(_e,{className:"w-4 h-4 mr-2"})," Open in Browser"]})]})]}):e.jsx("p",{className:"text-xs text-slate-400",children:"No file URL available for preview"})}),
    e.jsxs(ge,{className:"shrink-0 pt-2 sm:pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3",children:[
      e.jsxs("div",{className:"text-xs text-slate-400 font-mono flex items-center gap-2 flex-wrap",children:[
        activeTruck?e.jsxs("span",{children:["Showing: ",e.jsx("strong",{className:"text-emerald-400 font-mono",children:activeTruck.truck_number})," (",activeTruck.name,")"]}):e.jsxs("span",{children:["Showing: ",e.jsx("strong",{className:"text-emerald-400",children:previewSide==="back"?"Back Side":"Front Side"})]}),
        c.back_file_url&&!isMulti&&e.jsx("span",{className:"text-[10px] bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded border border-cyan-500/20",children:"2-Sided Document"}),
        isPdf&&e.jsx("span",{className:"text-[10px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded border border-blue-500/20",children:useGoogle?"Cloud Viewer":"Native Viewer"})
      ]}),
      e.jsxs("div",{className:"flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end",children:[e.jsxs("label",{className:"border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold rounded-xl px-2.5 py-1.5 border flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors",title:"Upload new version of this document",children:[e.jsx("input",{type:"file",className:"hidden",onChange:async ev=>{const f=ev.target.files?.[0];if(f){try{u.loading("Uploading replacement file...");const fd=new FormData();fd.append("file",f);fd.append("document_name",c.title);fd.append("document_type",c.sub_category||"Other");fd.append("expiry_date","2099-12-31 00:00:00.000Z");const r=await B.collection("truck_documents").create(fd,{$autoCancel:!1});const newUrl=B.files.getURL(r,r.file);const curDocs=(p.company_docs_json?JSON.parse(p.company_docs_json):[]).map(d=>(d.id===c.id||d.title===c.title)?{...d,file_url:newUrl,file_name:f.name,file_size:f.size,updated_at:new Date().toISOString()}:d);await B.collection("company_settings").update(a.id,{company_docs_json:JSON.stringify(curDocs)},{$autoCancel:!1});z(prev=>({...prev,company_docs_json:JSON.stringify(curDocs)}));c.file_url=newUrl;u.success("Document updated successfully!");}catch(err){u.error("Upload failed: "+(err.message||err));}}}}),e.jsx("span",{children:"🔄"}),"Replace File"]}),
        e.jsxs(n,{variant:"outline",size:"sm",className:"border-slate-700 text-slate-200 hover:bg-slate-800 text-xs font-semibold rounded-xl",onClick:()=>{navigator.clipboard.writeText(curUrl),u.success("Document URL copied!")},children:[e.jsx(D,{className:"w-3.5 h-3.5 mr-1.5"})," Copy Link"]}),
        e.jsxs(n,{variant:"outline",size:"sm",className:"border-primary/40 text-primary hover:bg-primary/10 text-xs font-semibold rounded-xl",onClick:()=>window.open(curUrl,"_blank"),children:[e.jsx(_e,{className:"w-3.5 h-3.5 mr-1.5"})," Open Link"]}),
        e.jsxs(n,{size:"sm",className:"bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-500/20",onClick:()=>ye({file_url:curUrl,title:curTitle}),children:[e.jsx(ue,{className:"w-3.5 h-3.5 mr-1.5"}),activeTruck?`Download ${activeTruck.truck_number} RC`:"Download"]})
      ]})
    ]})
  ]});
})()})}),e.jsx(ms,{isOpen:x,onOpenChange:f,defaultRecipient:l.recipient,defaultSubject:l.subject,defaultBody:l.body,richHtmlContent:l.html,contextLabel:l.label,defaultAttachment:l.attachment}),e.jsx(xs,{isOpen:me.isOpen,onClose:()=>xe({isOpen:!1,doc:null}),companyInfo:a,document:me.doc,allDocuments:i,selectedDocIds:P}),

/* ── MODAL: 🚛 Bulk RC & Incremental Compilation Manager ── */
batchRcOpen&&e.jsx(le,{open:batchRcOpen,onOpenChange:setBatchRcOpen,children:e.jsxs(re,{className:"max-w-2xl max-h-[92vh] overflow-y-auto bg-slate-900 border-slate-800 text-white p-5 rounded-2xl shadow-2xl space-y-4",children:[
  e.jsxs(ne,{children:[
    e.jsxs(oe,{className:"text-lg font-black text-white flex items-center gap-2",children:[
      e.jsx("span",{className:"text-2xl"},"🚛"),
      batchRcTargetMode==="append"&&selectedCompilationId?"Manage & Append Fleet Truck RCs":"Upload Fleet RCs (Bulk Dossier)"
    ]}),
    e.jsx(Ce,{className:"text-xs text-slate-400",children:"Upload and bundle commercial vehicle registration certificates (RCs). Newly uploaded trucks will be appended without overwriting existing files."})
  ]}),

  /* Mode Switcher & Existing Compilation Selector */
  (()=>{
    const allCompilations=(i||[]).filter(d=>d&&(d.is_multi_file||(d.attached_files&&d.attached_files.length>0)));
    return e.jsxs("div",{className:"p-3 bg-slate-950/90 border border-slate-800 rounded-xl space-y-2.5",children:[
      allCompilations.length>0&&e.jsxs("div",{className:"flex items-center justify-between gap-2 flex-wrap",children:[
        e.jsx("span",{className:"text-xs font-bold text-slate-300",children:"Action Mode:"}),
        e.jsxs("div",{className:"flex items-center gap-1 bg-slate-900 p-1 border border-slate-800 rounded-lg",children:[
          e.jsxs("button",{
            type:"button",
            onClick:()=>{
              setBatchRcTargetMode("append");
              const target=allCompilations.find(c=>c.id===selectedCompilationId)||allCompilations[0];
              if(target){
                setSelectedCompilationId(target.id);
                setBatchRcTitle(target.title);
                setExistingAttachedRcs(Array.isArray(target.attached_files)?[...target.attached_files]:[]);
              }
            },
            className:`px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${batchRcTargetMode==="append"?"bg-emerald-600 text-white shadow-sm":"text-slate-400 hover:text-white"}`,
            children:[e.jsx("span",{className:"mr-1"},"➕"),"Append to Existing Dossier"]
          }),
          e.jsxs("button",{
            type:"button",
            onClick:()=>{
              setBatchRcTargetMode("new");
              setSelectedCompilationId(null);
              setBatchRcTitle("Fleet Commercial Vehicle RCs (New Batch)");
              setExistingAttachedRcs([]);
            },
            className:`px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${batchRcTargetMode==="new"?"bg-emerald-600 text-white shadow-sm":"text-slate-400 hover:text-white"}`,
            children:[e.jsx("span",{className:"mr-1"},"✨"),"Create New Dossier"]
          })
        ]})
      ]}),

      batchRcTargetMode==="append"&&allCompilations.length>1&&e.jsxs("div",{className:"space-y-1 pt-1",children:[
        e.jsx("label",{className:"text-[11px] font-bold text-slate-400",children:"Select Target Compilation to Append to:"}),
        e.jsx("select",{
          value:selectedCompilationId||"",
          onChange:evt=>{
            const sel=allCompilations.find(c=>c.id===evt.target.value);
            if(sel){
              setSelectedCompilationId(sel.id);
              setBatchRcTitle(sel.title);
              setExistingAttachedRcs(Array.isArray(sel.attached_files)?[...sel.attached_files]:[]);
            }
          },
          className:"w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs font-semibold text-white",
          children:allCompilations.map(c=>e.jsx("option",{key:c.id,value:c.id,children:`${c.title} (${c.attached_files?.length||c.rc_count||0} Trucks attached)`}))
        })
      ]}),

      e.jsxs("div",{className:"space-y-1 pt-1",children:[
        e.jsx("label",{className:"text-[11px] font-bold text-slate-300",children:"Compilation Dossier Title *"}),
        e.jsx(N,{value:batchRcTitle,onChange:evt=>setBatchRcTitle(evt.target.value),className:"bg-slate-900 border-slate-800 text-white text-xs h-9"})
      ]})
    ]});
  })(),

  /* Currently Attached Trucks List (Additive Preservation) */
  existingAttachedRcs.length>0&&e.jsxs("div",{className:"p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2",children:[
    e.jsxs("div",{className:"flex items-center justify-between text-xs font-bold text-emerald-400",children:[
      e.jsxs("span",{className:"flex items-center gap-1.5",children:[
        e.jsx("span",{className:"text-emerald-400"},"✓"),
        `${existingAttachedRcs.length} Trucks Currently Attached in Dossier`
      ]}),
      e.jsx("span",{className:"text-[10px] text-slate-400 font-normal",children:"(Existing files are preserved safely)"})
    ]}),
    e.jsx("div",{className:"max-h-40 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin",children:existingAttachedRcs.map((rc,rIdx)=>e.jsxs("div",{key:rIdx,className:"flex items-center justify-between text-xs text-slate-200 bg-slate-900/90 border border-slate-800/80 px-3 py-1.5 rounded-lg",children:[
      e.jsxs("div",{className:"flex items-center gap-2 truncate pr-2",children:[
        e.jsx("span",{className:"text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20",children:rc.truck_number||`Truck ${rIdx+1}`}),
        e.jsx("span",{className:"truncate text-[11px] text-slate-300 font-mono",children:rc.name}),
        e.jsx("span",{className:"text-slate-500 text-[10px]",children:rc.size})
      ]}),
      e.jsxs("div",{className:"flex items-center gap-1.5 shrink-0",children:[
        e.jsx("button",{type:"button",onClick:()=>window.open(rc.url,"_blank"),title:"Preview this RC",className:"h-6 px-1.5 text-[10px] text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 rounded border border-cyan-500/30 cursor-pointer",children:"👁️ View"}),
        e.jsx("button",{
          type:"button",
          onClick:()=>{
            const trkName = rc.truck_number || `Truck ${rIdx+1}`;
            setExistingAttachedRcs(prev=>prev.filter((_,idx)=>idx!==rIdx));
            u.info(`Removed ${trkName} from list. Click 'Save Changes' to update dossier.`);
          },
          title:"Remove this truck RC",
          className:"h-6 px-1.5 text-[10px] text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 rounded border border-red-500/30 cursor-pointer",
          children:"🗑️ Delete"
        })
      ]})
    ]}))})
  ]}),

  /* Dropzone: Add More Trucks */
  e.jsxs("div",{className:"space-y-2",children:[
    e.jsxs("div",{className:"border-2 border-dashed border-emerald-500/40 hover:border-emerald-400 bg-emerald-500/5 rounded-2xl p-5 text-center space-y-2 cursor-pointer relative",children:[
      e.jsx("input",{type:"file",multiple:!0,accept:"image/*,.pdf",onChange:evt=>{
        if(evt.target.files?.length){
          setBatchRcFiles(Array.from(evt.target.files));
          u.success(`${evt.target.files.length} new truck RCs selected to add!`);
        }
      },className:"absolute inset-0 opacity-0 cursor-pointer w-full h-full"}),
      e.jsx("div",{className:"text-3xl",children:"🚚"}),
      e.jsxs("span",{className:"text-xs font-bold text-emerald-400 block",children:[
        existingAttachedRcs.length>0?"Click or Drag & Drop Additional Truck RCs Here":"Click or Drag & Drop 1, 10 or 50+ Truck RC Files Here"
      ]}),
      e.jsx("span",{className:"text-[11px] text-slate-400 block",children:"Select multiple vehicle images or PDFs at once (PNG, JPG, WEBP, PDF)."})
    ]}),

    /* Queued Files List */
    batchRcFiles.length>0&&e.jsxs("div",{className:"p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2",children:[
      e.jsxs("div",{className:"flex items-center justify-between text-xs font-bold text-emerald-400",children:[
        e.jsxs("span",{children:[`+ ${batchRcFiles.length} New Truck RCs Queued to Upload`]}),
        e.jsx("button",{type:"button",onClick:()=>setBatchRcFiles([]),className:"text-red-400 hover:text-red-300 text-[11px] cursor-pointer",children:"Clear Queued Files"})
      ]}),
      e.jsx("div",{className:"max-h-36 overflow-y-auto space-y-1 bg-slate-900/60 p-2 rounded-lg border border-slate-800",children:batchRcFiles.map((f,fIdx)=>{
        const cleanName=f.name.replace(/\.[^/.]+$/,"");
        const truckMatch=cleanName.match(/([A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4})/i);
        const truckNum=truckMatch?truckMatch[1].toUpperCase():`Truck ${existingAttachedRcs.length+fIdx+1}`;
        const willReplace=existingAttachedRcs.some(e=>e.truck_number===truckNum);

        return e.jsxs("div",{key:fIdx,className:"flex items-center justify-between text-[11px] text-slate-300 bg-slate-900 px-2 py-1 rounded",children:[
          e.jsxs("div",{className:"flex items-center gap-1.5 truncate max-w-[340px]",children:[
            e.jsx("span",{className:"font-mono text-emerald-400 font-bold",children:truckNum}),
            e.jsx("span",{className:"truncate text-slate-400 font-mono",children:f.name}),
            willReplace&&e.jsx("span",{className:"text-[9px] bg-amber-500/20 text-amber-300 px-1 rounded border border-amber-500/30 shrink-0",children:"🔄 Updates existing"})
          ]}),
          e.jsxs("span",{className:"text-slate-500 text-[10px]",children:[(f.size/(1024*1024)).toFixed(2)," MB"]})
        ]});
      })})
    ]})
  ]}),

  batchRcProgress&&e.jsxs("div",{className:"p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-400 font-bold animate-pulse text-center",children:["⏳ ",batchRcProgress]}),

  /* Footer Controls */
  e.jsxs("div",{className:"pt-2 border-t border-slate-800 flex items-center justify-end gap-2",children:[
    e.jsx(n,{type:"button",variant:"outline",onClick:()=>setBatchRcOpen(!1),className:"text-xs",children:"Cancel"}),
    e.jsx(n,{
      type:"button",
      disabled:batchRcUploading||(!batchRcFiles.length&&!existingAttachedRcs.length),
      onClick:batchUpload50RCs,
      className:"bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs cursor-pointer shadow-lg shadow-emerald-600/30 px-4",
      children:batchRcUploading?"Uploading Truck RCs...":(batchRcFiles.length>0?`Upload & Append ${batchRcFiles.length} RCs (Total: ${existingAttachedRcs.length+batchRcFiles.length})`:`Save Changes (${existingAttachedRcs.length} Trucks)`)
    })
  ]})
]})})
,
isAgreementModalOpen && e.jsx(le,{open:isAgreementModalOpen,onOpenChange:setIsAgreementModalOpen,children:e.jsxs(re,{className:"max-w-lg w-[95vw] bg-card border border-border text-foreground p-5 rounded-3xl shadow-2xl space-y-4",children:[
  e.jsxs("div",{className:"flex items-center justify-between border-b border-border/60 pb-3",children:[
    e.jsxs("div",{className:"flex items-center gap-2",children:[
      e.jsx("div",{className:"p-2 bg-purple-500/10 text-purple-400 rounded-xl",children:"📜"}),
      e.jsx("h3",{className:"font-bold text-base text-foreground",children:editingAgreement?"Edit Agreement":"Upload New Agreement"})
    ]}),
    e.jsx("button",{type:"button",onClick:()=>setIsAgreementModalOpen(false),className:"text-muted-foreground hover:text-foreground p-1 rounded-lg text-sm",children:"✕"})
  ]}),
  e.jsxs("form",{onSubmit:handleSaveAgreement,className:"space-y-3.5 text-xs",children:[
    e.jsxs("div",{className:"space-y-1",children:[
      e.jsxs("label",{className:"block text-muted-foreground font-semibold",children:["Title: ",e.jsx("span",{className:"text-rose-500",children:"*"})]}),
      e.jsx(N,{type:"text",placeholder:"e.g. Annual Freight Contract - ITC Limited",value:agreementForm.title,onChange:ev=>setAgreementForm({...agreementForm,title:ev.target.value}),className:"w-full bg-background border border-border/80 rounded-xl px-3 py-2 text-foreground font-semibold focus:border-purple-500",required:true})
    ]}),
    e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 gap-3",children:[
      e.jsxs("div",{className:"space-y-1",children:[
        e.jsx("label",{className:"block text-muted-foreground font-semibold",children:"Category:"}),
        e.jsxs("select",{value:agreementForm.agreement_type,onChange:ev=>setAgreementForm({...agreementForm,agreement_type:ev.target.value}),className:"w-full bg-background border border-border/80 rounded-xl px-3 py-2 text-foreground font-semibold focus:border-purple-500",children:[
          e.jsx("option",{value:"Client Freight Agreement / SLA",children:"🏢 Client Freight Contract / SLA"}),
          e.jsx("option",{value:"Vendor & Transporter Agreement",children:"🚛 Vendor & Transporter Agreement"}),
          e.jsx("option",{value:"Office / Yard Lease Deed",children:"📍 Office / Yard Lease Deed"}),
          e.jsx("option",{value:"Partnership & Corporate Resolution",children:"⚖️ Corporate Legal Resolution"}),
          e.jsx("option",{value:"Insurance Policy & Coverage Deed",children:"🛡️ Insurance Policy"}),
          e.jsx("option",{value:"Non-Disclosure Agreement (NDA) / MoU",children:"📄 NDA / MoU"}),
          e.jsx("option",{value:"Other Legal Contract",children:"Other Legal Document"})
        ]})
      ]}),
      e.jsxs("div",{className:"space-y-1",children:[
        e.jsx("label",{className:"block text-muted-foreground font-semibold",children:"Counterparty:"}),
        e.jsx(N,{type:"text",placeholder:"e.g. ITC Ltd, Patel Properties",value:agreementForm.counterparty,onChange:ev=>setAgreementForm({...agreementForm,counterparty:ev.target.value}),className:"w-full bg-background border border-border/80 rounded-xl px-3 py-2 text-foreground focus:border-purple-500"})
      ]})
    ]}),
    e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-3 gap-3",children:[
      e.jsxs("div",{className:"space-y-1",children:[e.jsx("label",{className:"block text-muted-foreground font-semibold",children:"Start Date:"}),e.jsx("input",{type:"date",value:agreementForm.start_date,onChange:ev=>setAgreementForm({...agreementForm,start_date:ev.target.value}),className:"w-full bg-background border border-border/80 rounded-xl px-3 py-2 text-foreground focus:border-purple-500"})]}),
      e.jsxs("div",{className:"space-y-1",children:[e.jsx("label",{className:"block text-muted-foreground font-semibold",children:"Expiry Date:"}),e.jsx("input",{type:"date",value:agreementForm.expiry_date,onChange:ev=>setAgreementForm({...agreementForm,expiry_date:ev.target.value}),className:"w-full bg-background border border-border/80 rounded-xl px-3 py-2 text-foreground focus:border-purple-500"})]}),
      e.jsxs("div",{className:"space-y-1",children:[e.jsx("label",{className:"block text-muted-foreground font-semibold",children:"Value / Rent:"}),e.jsx(N,{type:"text",placeholder:"e.g. ₹50,000/month",value:agreementForm.contract_value,onChange:ev=>setAgreementForm({...agreementForm,contract_value:ev.target.value}),className:"w-full bg-background border border-border/80 rounded-xl px-3 py-2 text-foreground font-mono focus:border-purple-500"})]})
    ]}),
    e.jsxs("div",{className:"space-y-1",children:[
      e.jsx("label",{className:"block text-muted-foreground font-semibold",children:editingAgreement?"Replace File (Optional):":"Upload File (PDF, DOC, Images):"}),
      e.jsx(N,{type:"file",accept:".pdf,.doc,.docx,image/*",onChange:ev=>Ae(ev.target.files[0]),className:"w-full bg-background border border-border/80 rounded-xl px-3 py-2 text-foreground cursor-pointer"})
    ]}),
    e.jsxs("div",{className:"space-y-1",children:[
      e.jsx("label",{className:"block text-muted-foreground font-semibold",children:"Or Direct File URL:"}),
      e.jsx(N,{type:"url",placeholder:"https://...",value:agreementForm.file_url,onChange:ev=>setAgreementForm({...agreementForm,file_url:ev.target.value}),className:"w-full bg-background border border-border/80 rounded-xl px-3 py-2 text-foreground font-mono"})
    ]}),
    e.jsxs("div",{className:"space-y-1",children:[
      e.jsx("label",{className:"block text-muted-foreground font-semibold",children:"Notes / Renewal Clauses:"}),
      e.jsx("textarea",{rows:2,placeholder:"Contract terms, renewal conditions...",value:agreementForm.notes,onChange:ev=>setAgreementForm({...agreementForm,notes:ev.target.value}),className:"w-full bg-background border border-border/80 rounded-xl p-3 text-foreground placeholder-muted-foreground focus:border-purple-500"})
    ]}),
    e.jsxs("div",{className:"flex justify-end gap-2 pt-3 border-t border-border/60",children:[
      e.jsx(n,{type:"button",variant:"outline",onClick:()=>setIsAgreementModalOpen(false),className:"rounded-xl text-xs",children:"Cancel"}),
      e.jsx(n,{type:"submit",disabled:d,className:"rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-600/20",children:d?"Saving...":(editingAgreement?"Update Agreement":"Save Agreement")})
    ]})
  ]})
]})})]})}export{fs as default};
