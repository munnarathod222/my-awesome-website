import{r as o,j as e,bs as Ne,a3 as E,ag as ve,a1 as _e,a0 as D,az as K,af as fe,be as Ce,bG as Te,aU as W,cf as ye,at as Se,ar as Ie,aE as we,b2 as Ge,aw as ke}from"./vendor-react-Bs5V2qFE.js";import{k as F,p as Ae,t as m,N as Me,w as C,B as p,C as g,n as Re,s as Pe,v as V,x as $,I as T,S as I,e as w,g as G,h as k,i as r,y as Be,z as Ee,A as O,E as j,F as Fe,G as h,D as X,a as Y,b as Q,c as ee,d as Le,L as N,T as De,j as te}from"./index-DLxf9dwO.js?v=20261213_u1";import{g as Ve,d as $e}from"./downloadUtils-2aSgxB0V.js";import{utils as H,writeFile as Oe}from"./xlsx-CNerDvZX.js";import{R as He,C as Ze,T as qe}from"./generateCategoricalChart-BEnIo3F8.js";import{P as Ue,a as Je}from"./PieChart-DFpEcMSh.js";import"./vendor-radix-BQCqNqg0.js";import"./vendor-pdf-DtmgLs_2.js";const se=[{id:"itc-101",vendor_name:"Mahindra Auto Parts & Spares",vendor_gstin:"36AAACM1234F1Z8",invoice_number:"MAP/2026/0881",invoice_date:"2026-07-28",category:"Vehicle Maintenance",taxable_amount:85e3,gst_rate:18,cgst:7650,sgst:7650,igst:0,total_gst:15300,total_amount:100300,eligibility:"Eligible",gstr2b_status:"Matched",claim_status:"Pending",claim_period:"2026-07",notes:"Engine overhaul & brake pad replacement for TS08UA1234",file_name:"Mahindra_Invoice_0881.pdf"},{id:"itc-102",vendor_name:"Apollo Tyres Commercial Hub",vendor_gstin:"36AABCA9876G1Z2",invoice_number:"APL-HYD-5510",invoice_date:"2026-07-25",category:"Tyre Expense",taxable_amount:12e4,gst_rate:28,cgst:16800,sgst:16800,igst:0,total_gst:33600,total_amount:153600,eligibility:"Eligible",gstr2b_status:"Matched",claim_status:"Claimed",claim_period:"2026-07",notes:"6 Radial Tyres for 32FT Container Fleet",file_name:"Apollo_Tyres_5510.pdf"},{id:"itc-103",vendor_name:"Indian Oil Corporation Ltd (IOCL)",vendor_gstin:"36AAACI1681G1ZM",invoice_number:"IOCL/GTK/9941",invoice_date:"2026-07-30",category:"Fuel Expense",taxable_amount:24e4,gst_rate:0,cgst:0,sgst:0,igst:0,total_gst:0,total_amount:24e4,eligibility:"Ineligible",gstr2b_status:"N/A Excluded",claim_status:"Rejected",claim_period:"2026-07",notes:"Bulk Diesel Refill at Ghatkesar Pump",file_name:"IOCL_Bill_9941.pdf"},{id:"itc-104",vendor_name:"Shree Logistics & Freight Subcontractor",vendor_gstin:"27AABCS7712M1Z3",invoice_number:"SL-INV-4412",invoice_date:"2026-07-22",category:"Subcontractor Freight",taxable_amount:95e3,gst_rate:12,cgst:0,sgst:0,igst:11400,total_gst:11400,total_amount:106400,eligibility:"Eligible",gstr2b_status:"Pending Vendor Filing",claim_status:"Pending",claim_period:"2026-07",notes:"Subcontractor vehicle for Mumbai-Hyderabad trip",file_name:"Shree_Logistics_4412.pdf"},{id:"itc-105",vendor_name:"ICICI Lombard General Insurance",vendor_gstin:"36AAACI0909A1ZA",invoice_number:"POL-36-881920",invoice_date:"2026-07-15",category:"Insurance Premium",taxable_amount:65e3,gst_rate:18,cgst:5850,sgst:5850,igst:0,total_gst:11700,total_amount:76700,eligibility:"Eligible",gstr2b_status:"Matched",claim_status:"Claimed",claim_period:"2026-07",notes:"Annual Goods in Transit & Vehicle Comprehensive Cover",file_name:"ICICI_Policy_881920.pdf"}];function nt(){const[ae,Z]=o.useState(!0),[v,q]=o.useState([]),[y,le]=o.useState(""),[M,ie]=o.useState("all"),[R,ne]=o.useState("all"),[P,re]=o.useState("all"),[ze,Ke]=o.useState("2026-07"),[tdsRows,setTdsRows]=o.useState([]),[tdsSearch,setTdsSearch]=o.useState(""),[tdsClient,setTdsClient]=o.useState("all"),[tdsMonth,setTdsMonth]=o.useState("all"),[_,A]=o.useState([]),[oe,B]=o.useState(!1),[We,Xe]=o.useState(!1),[f,L]=o.useState(null),[n,ce]=o.useState({vendor_name:"",vendor_gstin:"",invoice_number:"",invoice_date:new Date().toISOString().split("T")[0],category:"Vehicle Maintenance",taxable_amount:"",gst_rate:"18",is_interstate:!1,eligibility:"Eligible",claim_period:F(new Date,"yyyy-MM"),notes:"",file_name:""});o.useEffect(()=>{de()},[]);const de=async()=>{Z(!0);try{let t=[];try{const l=await Ae.collection("expenses").getFullList({sort:"-date",$autoCancel:!1});l.length>0&&(t=l.map(s=>{const i=Number(s.tax_amount||s.gst_amount||0),b=Number(s.amount||0),x=i>0?b-i:b,d=i>0&&x>0?Math.round(i/x*100):18;return{id:s.id,vendor_name:s.vendor_name||s.paid_to||"Vendor Partner",vendor_gstin:s.vendor_gstin||"36AAACG1234F1Z9",invoice_number:s.invoice_number||s.bill_number||`INV-${s.id.substring(0,6).toUpperCase()}`,invoice_date:s.date?s.date.split("T")[0]:new Date().toISOString().split("T")[0],category:s.category||"Vehicle Maintenance",taxable_amount:x,gst_rate:d,cgst:i/2,sgst:i/2,igst:0,total_gst:i,total_amount:b,eligibility:s.eligibility||"Eligible",gstr2b_status:s.gstr2b_status||"Matched",claim_status:s.claim_status||(s.status==="Paid","Pending"),claim_period:s.claim_period||F(new Date(s.date||Date.now()),"yyyy-MM"),notes:s.notes||s.description||"",file_name:s.attachment?s.attachment:""}}))}catch(l){console.warn("PocketBase expense fetch info:",l.message)}const a=localStorage.getItem("jbc_gst_itc_records");if(a)try{const l=JSON.parse(a);l&&l.length>0&&(t=[...l,...t.filter(s=>!l.some(i=>i.id===s.id))])}catch{}t.length===0&&(t=se,localStorage.setItem("jbc_gst_itc_records",JSON.stringify(se))),q(t);
try{
  const[allTrips,allPrs]=await Promise.all([
    Ae.collection("trip_logs").getFullList({expand:"client_id",sort:"-date",$autoCancel:!1}).catch(()=>[]),
    Ae.collection("payment_requests").getFullList({expand:"client_id,trip_id",sort:"-created",$autoCancel:!1}).catch(()=>[])
  ]);
  const prsByKey={};
  const addPrKey=(k,pr)=>{if(!k)return;const ks=String(k).trim();if(!ks)return;if(!prsByKey[ks])prsByKey[ks]=[];if(!prsByKey[ks].some(x=>x.id===pr.id))prsByKey[ks].push(pr);};
  (allPrs||[]).forEach(pr=>{
    addPrKey(pr.trip_id,pr);
    addPrKey(pr.expand?.trip_id?.id,pr);
    addPrKey(pr.expand?.trip_id?.trip_id,pr);
  });
  const parseDedInfo=(notes,dedJson)=>{
    let tds=0,mun=0,dmg=0,oth=0;
    const addTypeAmt=(tp,amt)=>{
      if(!(amt>0))return;
      const t=String(tp||"").toLowerCase();
      if(t.includes("tds")||t.includes("194c"))tds+=amt;
      else if(t.includes("mun"))mun+=amt;
      else if(t.includes("damage")||t.includes("shortage"))dmg+=amt;
      else oth+=amt;
    };
    const parseArr=(raw)=>{
      if(typeof raw!=="string"||!raw.trim())return!1;
      try{const arr=JSON.parse(raw);if(Array.isArray(arr)&&arr.length>0){arr.forEach(it=>addTypeAmt(it.type||it.label||it.name,Number(it.amount)||0));return!0;}}catch(_){}
      return!1;
    };
    let gotJson=parseArr(dedJson);
    const notesStr=String(notes||"");
    if(!gotJson&&notesStr){
      const jm=notesStr.match(/\[DEDUCTIONS_JSON:(\[[^\n\r]*?\])\]/);
      if(jm)gotJson=parseArr(jm[1]);
    }
    if(notesStr){
      let itemTds=0,itemMun=0,itemDmg=0,itemOth=0;
      notesStr.split(/\r?\n/).forEach(ln=>{
        const m1=ln.trim().match(/^\[DEDUCTION_ITEM:([0-9.,]+)\]\s*\[([^\]]+)\]/i);
        if(m1){
          const amt=Number(String(m1[1]).replace(/,/g,""))||0;
          const t=String(m1[2]||"").toLowerCase();
          if(amt>0){
            if(t.includes("tds")||t.includes("194c"))itemTds+=amt;
            else if(t.includes("mun"))itemMun+=amt;
            else if(t.includes("damage")||t.includes("shortage"))itemDmg+=amt;
            else itemOth+=amt;
          }
        }
      });
      if(itemTds>0||itemMun>0||itemDmg>0||itemOth>0){
        tds=Math.max(tds,itemTds);mun=Math.max(mun,itemMun);dmg=Math.max(dmg,itemDmg);oth=Math.max(oth,itemOth);
      }
      if(tds<=0){
        const re=/\[DEDUCTION:([^\]]+)\]\s*-?Rs\.?\s*([0-9,]+(?:\.[0-9]+)?)/gi;let m0;
        while((m0=re.exec(notesStr))!==null){addTypeAmt(m0[1],Number(String(m0[2]).replace(/,/g,""))||0);}
      }
    }
    return {tds,mun,dmg,oth};
  };
  const parseSplitInfo=(notesStr,tr)=>{
    const list=[];const raw=String(notesStr||"");const re=/\[SPLIT_PAY:(\{[^\]]+\})\]/g;let m0;
    while((m0=re.exec(raw))!==null){try{const obj=JSON.parse(m0[1]);if(obj&&Number(obj.amount)>0)list.push(obj);}catch(_){}}
    const advAmt=Number(tr?.advance_received_from_client||0);
    const advUtr=String(tr?.client_advance_utr||"").trim();
    if(advAmt>0){
      const hasAdv=list.some(x=>(advUtr&&x.utr===advUtr)||(/advance|loading/i.test(String(x.stage||""))&&Math.abs(Number(x.amount)-advAmt)<1));
      if(!hasAdv)list.push({amount:advAmt,utr:advUtr});
    }
    const paidSum=list.reduce((s,x)=>s+(Number(x.amount)||0),0);
    const utrs=Array.from(new Set(list.map(x=>String(x.utr||"").trim()).filter(Boolean)));
    return {paidSum,utrs};
  };
  const usedPrIds=new Set();
  const tdsList=[];
  (allTrips||[]).forEach(tr=>{
    const matchedPrs=[...(prsByKey[tr.id]||[]),...(tr.trip_id?(prsByKey[tr.trip_id]||[]):[])];
    const prs=Array.from(new Map(matchedPrs.map(x=>[x.id,x])).values());
    prs.forEach(p0=>usedPrIds.add(p0.id));
    let prTds=0,prMun=0,prDmg=0,prOth=0,prTotalDed=0,prNetRec=0,splitPaid=0;
    const utrSet=new Set();
    if(tr.client_balance_utr)utrSet.add(String(tr.client_balance_utr).trim());
    if(tr.client_advance_utr)utrSet.add(String(tr.client_advance_utr).trim());
    prs.forEach(p0=>{
      const d0=parseDedInfo(p0.notes,p0.deductions_json);
      prTds+=Math.max(Number(p0.tds_deduction||0)||0,d0.tds);
      prMun=Math.max(prMun,Number(p0.munsiyana_deduction||0)||0,d0.mun);
      prDmg=Math.max(prDmg,Number(p0.damage_deduction||0)||0,d0.dmg);
      prOth=Math.max(prOth,Number(p0.other_deductions||0)||0,d0.oth);
      prTotalDed+=Number(p0.total_deductions||0)||0;
      prNetRec+=Number(p0.net_received_amount||0)||0;
      if(p0.utr_number)utrSet.add(String(p0.utr_number).trim());
      const sp=parseSplitInfo(p0.notes,tr);
      splitPaid=Math.max(splitPaid,sp.paidSum);
      sp.utrs.forEach(u0=>utrSet.add(u0));
    });
    const tdsAmt=Math.max(Number(tr.tds_deducted_receivable||0)||0,prTds);
    if(tdsAmt<=0)return;
    const pr=prs[0]||null;
    const cl=tr.expand?.client_id||pr?.expand?.client_id||{};
    const cName=cl.company_name||cl.client_name||tr.client_name||"Client";
    const gstin=cl.gst_number||cl.gstin||"";
    const rev=Number(tr.revenue||tr.freight_amount||0)||0;
    const det=tr.detention_status==="manual_billable"?Math.max(Number(tr.detention_amount||0),Number(tr.detention_charges||0)):0;
    const ext=Number(tr.extra_charges||0)||0;
    const gross=rev+det+ext;
    const mun=Math.max(Number(tr.munsiyana||tr.munsiyana_amount||0)||0,prMun);
    const dmg=Math.max(Number(tr.damage_deduction||0)||0,prDmg);
    const oth=Math.max(Number(tr.other_deductions||0)||0,prOth);
    const totalDed=Math.max(mun+dmg+tdsAmt+oth,prTotalDed);
    const isPaid=tr.client_payment_status==="received"||prs.some(p0=>p0.status==="Paid");
    const paidAmt=isPaid?(prNetRec>0?prNetRec:(splitPaid>0?splitPaid:Math.max(0,gross-totalDed))):(splitPaid>0?splitPaid:(Number(tr.advance_received_from_client||0)||0));
    const dStr=String(tr.date||pr?.payment_date||tr.created||"").split("T")[0].split(" ")[0];
    tdsList.push({
      id:tr.id,
      trip_id:tr.trip_id||tr.id.slice(0,8),
      date:dStr,
      month:dStr?dStr.slice(0,7):"",
      client_name:cName,
      gstin,
      route:tr.route||[tr.origin,tr.destination].filter(Boolean).join(" -> "),
      lr_number:tr.lr_number||tr.client_trip_id||"",
      gross_freight:gross,
      paid_amount:paidAmt,
      tds_amount:tdsAmt,
      status:isPaid?"Paid":(paidAmt>0?"Partially Paid":"Pending"),
      utr:Array.from(utrSet).filter(Boolean).join(", ")
    });
  });
  (allPrs||[]).forEach(pr=>{
    if(usedPrIds.has(pr.id))return;
    const d0=parseDedInfo(pr.notes,pr.deductions_json);
    const tdsAmt=Math.max(Number(pr.tds_deduction||0)||0,d0.tds);
    if(tdsAmt<=0)return;
    const cl=pr.expand?.client_id||{};
    const cName=cl.company_name||cl.client_name||pr.client_name||"Client";
    const gstin=cl.gst_number||cl.gstin||"";
    const gross=Number(pr.amount||0)||0;
    const sp=parseSplitInfo(pr.notes,null);
    const isPaid=pr.status==="Paid";
    const paidAmt=isPaid?(Number(pr.net_received_amount||0)>0?Number(pr.net_received_amount):(sp.paidSum>0?sp.paidSum:Math.max(0,gross-tdsAmt-d0.mun-d0.dmg-d0.oth))):(sp.paidSum);
    const dStr=String(pr.payment_date||pr.created||"").split("T")[0].split(" ")[0];
    const utrList=Array.from(new Set([pr.utr_number,...sp.utrs].map(x=>String(x||"").trim()).filter(Boolean)));
    tdsList.push({
      id:pr.id,
      trip_id:pr.trip_id||pr.id.slice(0,8),
      date:dStr,
      month:dStr?dStr.slice(0,7):"",
      client_name:cName,
      gstin,
      route:pr.route||"—",
      lr_number:pr.lr_number||"",
      gross_freight:gross,
      paid_amount:paidAmt,
      tds_amount:tdsAmt,
      status:isPaid?"Paid":(paidAmt>0?"Partially Paid":"Pending"),
      utr:utrList.join(", ")
    });
  });
  setTdsRows(tdsList);
}catch(_){}}catch(t){console.error("Failed to load ITC records:",t),m.error("Failed to load GST ITC records.")}finally{Z(!1)}},U=t=>{q(t),localStorage.setItem("jbc_gst_itc_records",JSON.stringify(t))},c=o.useMemo(()=>v.filter(t=>{const a=(t.vendor_name||"").toLowerCase().includes(y.toLowerCase())||(t.vendor_gstin||"").toLowerCase().includes(y.toLowerCase())||(t.invoice_number||"").toLowerCase().includes(y.toLowerCase())||(t.notes||"").toLowerCase().includes(y.toLowerCase()),l=M==="all"||t.category===M,s=R==="all"||t.claim_status===R,i=P==="all"||t.gstr2b_status===P;return a&&l&&s&&i}),[v,y,M,R,P]),S=o.useMemo(()=>{let t=0,a=0,l=0,s=0,i=0,b=0,x=0;return c.forEach(d=>{t+=Number(d.taxable_amount||0),a+=Number(d.total_gst||0),d.eligibility==="Eligible"?(l+=Number(d.total_gst||0),d.claim_status==="Claimed"?s+=Number(d.total_gst||0):d.claim_status==="Pending"&&(i+=Number(d.total_gst||0))):b+=Number(d.total_gst||0),(d.gstr2b_status==="Pending Vendor Filing"||d.gstr2b_status==="Mismatch")&&(x+=Number(d.total_gst||0))}),{totalTaxable:t,totalGSTPaid:a,eligibleITC:l,claimedITC:s,pendingITC:i,ineligibleITC:b,gstr2bMismatched:x,totalCount:c.length}},[c]),J=o.useMemo(()=>{const t={};return c.forEach(a=>{const l=a.category||"Other";t[l]=(t[l]||0)+Number(a.total_gst||0)}),Object.entries(t).map(([a,l])=>({name:a,value:l}))},[c]),z=["#10B981","#3B82F6","#F59E0B","#EC4899","#8B5CF6","#64748B"],u=(t,a)=>{ce(l=>{const s={...l,[t]:a};if(t==="taxable_amount"||t==="gst_rate"||t==="is_interstate"){const i=Number(t==="taxable_amount"?a:s.taxable_amount)||0,b=Number(t==="gst_rate"?a:s.gst_rate)||0,x=Math.round(i*(b/100));s.is_interstate?(s.igst=x,s.cgst=0,s.sgst=0):(s.cgst=Math.round(x/2),s.sgst=x-s.cgst,s.igst=0),s.total_gst=x,s.total_amount=i+x}return s})},xe=t=>{if(t.preventDefault(),!n.vendor_name)return m.error("Please enter Vendor Name");if(!n.invoice_number)return m.error("Please enter Invoice / Bill Number");if(!n.taxable_amount)return m.error("Please enter Taxable Amount");const a=Number(n.taxable_amount)||0,l=Number(n.gst_rate)||0,s=Math.round(a*(l/100)),i=n.is_interstate?0:Math.round(s/2),b=n.is_interstate?0:s-i,x=n.is_interstate?s:0,je=[{id:`itc-${Date.now()}`,vendor_name:n.vendor_name,vendor_gstin:(n.vendor_gstin||"36AAACG1234F1Z9").toUpperCase(),invoice_number:n.invoice_number,invoice_date:n.invoice_date,category:n.category,taxable_amount:a,gst_rate:l,cgst:i,sgst:b,igst:x,total_gst:s,total_amount:a+s,eligibility:n.eligibility,gstr2b_status:"Matched",claim_status:n.eligibility==="Ineligible"?"Rejected":"Pending",claim_period:n.claim_period,notes:n.notes,file_name:n.file_name||"Bill_Receipt.pdf"},...v];U(je),m.success(`Paid bill added! Eligible ITC: ₹${s.toLocaleString("en-IN")}`),B(!1)},me=t=>{A(t?c.map(a=>a.id):[])},ge=(t,a)=>{A(a?l=>[...l,t]:l=>l.filter(s=>s!==t))},he=()=>{if(_.length===0)return m.error("Select at least one paid bill record");const t=v.map(a=>_.includes(a.id)&&a.eligibility==="Eligible"?{...a,claim_status:"Claimed"}:a);U(t),m.success(`Marked ${_.length} bills as ITC Claimed in GSTR-3B!`),A([])},ue=t=>{const a=`Hello *${t.vendor_name}*,

This is an urgent request from *Jai Bhavani Cargo & Logistics*.

We have recorded your invoice *#${t.invoice_number}* dated *${t.invoice_date}* (Taxable: ₹${Number(t.taxable_amount).toLocaleString("en-IN")}, GST: ₹${Number(t.total_gst).toLocaleString("en-IN")}).

⚠️ *GST Portal Update Required:*
This invoice is currently *Missing in our GSTR-2B statement*. Kindly file your GSTR-1 return for GSTIN *${t.vendor_gstin}* at the earliest so we can claim our eligible Input Tax Credit (ITC).

Thank you for your prompt cooperation!
*Jai Bhavani Cargo Accounts Desk*
📞 +91 7794072244`;window.open(`https://wa.me/?text=${encodeURIComponent(a)}`,"_blank")},be=()=>{try{const t=c.map((s,i)=>({"Sl No":i+1,"Vendor Name":s.vendor_name,"Vendor GSTIN":s.vendor_gstin,"Bill / Inv No":s.invoice_number,"Bill Date":s.invoice_date,Category:s.category,"Taxable Amount (₹)":s.taxable_amount,"GST Rate (%)":`${s.gst_rate}%`,"CGST (₹)":s.cgst,"SGST (₹)":s.sgst,"IGST (₹)":s.igst,"Total GST Paid (₹)":s.total_gst,"Total Bill Amount (₹)":s.total_amount,"ITC Eligibility":s.eligibility,"GSTR-2B Status":s.gstr2b_status,"ITC Claim Status":s.claim_status,"Claim Period":s.claim_period,Notes:s.notes||""})),a=H.json_to_sheet(t),l=H.book_new();H.book_append_sheet(l,a,"GST ITC Register"),Oe(l,`GST_ITC_Claim_Register_${F(new Date,"yyyyMMdd")}.xlsx`),m.success("GST ITC Register Excel exported successfully!")}catch(t){m.error("Failed to export Excel: "+t.message)}},pe=()=>{try{const t=[{header:"Vendor Name & GSTIN",key:"vendor"},{header:"Inv No & Date",key:"inv"},{header:"Category",key:"cat"},{header:"Taxable (₹)",key:"taxable"},{header:"CGST+SGST/IGST",key:"gst_split"},{header:"Total ITC (₹)",key:"itc"},{header:"Eligibility / Status",key:"status"}],a=c.map(i=>({vendor:`${i.vendor_name}
GSTIN: ${i.vendor_gstin}`,inv:`#${i.invoice_number}
${i.invoice_date}`,cat:i.category,taxable:`₹${Number(i.taxable_amount).toLocaleString("en-IN")}`,gst_split:i.igst>0?`IGST: ₹${i.igst}`:`CGST: ₹${i.cgst}
SGST: ₹${i.sgst}`,itc:`₹${Number(i.total_gst).toLocaleString("en-IN")}`,status:`${i.eligibility}
(${i.claim_status})`})),l=`GST_ITC_Claim_Report_${F(new Date,"yyyyMMdd")}`,s=Ve(a,l,{type:"generic",title:"OFFICIAL GST INPUT TAX CREDIT (ITC) CLAIM REGISTER",columns:t,companyInfo:`JAI BHAVANI CARGO & LOGISTICS
GSTIN: 36DPXPR9171A1Z8`});$e(s,`${l}.pdf`),m.success("GST ITC Summary PDF generated and downloaded!")}catch(t){m.error("Failed to generate PDF: "+t.message)}};return ae?e.jsx(Me,{text:"Loading GST Input Tax Credit (ITC) Register & Matching Engine..."}):e.jsxs("div",{className:"p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto min-h-screen text-slate-100 bg-slate-950/40",children:[e.jsx(Ne,{children:e.jsx("title",{children:"GST Input Tax Credit (ITC) Manager | Jai Bhavani Cargo"})}),e.jsxs("div",{className:"flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-emerald-950/80 via-slate-900 to-slate-950 p-6 rounded-3xl border border-emerald-500/30 shadow-2xl",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsxs("div",{className:"flex items-center gap-2.5",children:[e.jsx("div",{className:"p-2.5 bg-emerald-500/20 border border-emerald-500/40 rounded-2xl text-emerald-400",children:e.jsx(E,{className:"w-6 h-6 animate-pulse"})}),e.jsxs("h1",{className:"text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2",children:["GST Input Tax Credit (ITC) Manager & Claim Hub",e.jsx(C,{variant:"outline",className:"bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-mono text-[10px]",children:"GSTR-2B & 3B READY"})]})]}),e.jsx("p",{className:"text-xs sm:text-sm text-slate-400 max-w-2xl",children:"Claim 100% eligible Input Tax Credit from paid vehicle maintenance, tyre purchases, insurance premiums, subcontractor freight bills, and office expenses to offset outward GST liability."})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2.5 shrink-0",children:[e.jsxs(p,{onClick:()=>B(!0),className:"rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30 flex items-center gap-2",children:[e.jsx(ve,{className:"w-4 h-4"})," Record Paid Bill for ITC"]}),e.jsxs(p,{variant:"outline",onClick:be,className:"rounded-xl font-bold text-xs border-slate-700 bg-slate-900/80 text-slate-200 hover:bg-slate-800",children:[e.jsx(_e,{className:"w-3.5 h-3.5 mr-1.5 text-emerald-400"})," Export Excel"]}),e.jsxs(p,{variant:"outline",onClick:pe,className:"rounded-xl font-bold text-xs border-slate-700 bg-slate-900/80 text-slate-200 hover:bg-slate-800",children:[e.jsx(D,{className:"w-3.5 h-3.5 mr-1.5 text-blue-400"})," Export PDF"]})]})]}),e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4",children:[e.jsxs(g,{className:"bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 border-emerald-500/30 p-4 rounded-3xl shadow-lg space-y-2",children:[e.jsxs("div",{className:"flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider",children:[e.jsx("span",{children:"Eligible ITC"}),e.jsx(E,{className:"w-4 h-4 text-emerald-400"})]}),e.jsxs("div",{className:"text-2xl font-black font-mono text-emerald-400",children:["₹",S.eligibleITC.toLocaleString("en-IN")]}),e.jsxs("div",{className:"text-[11px] text-slate-400",children:["100% claimable GST across ",S.totalCount," paid bills"]})]}),e.jsxs(g,{className:"bg-slate-900/80 border-slate-800 p-4 rounded-3xl shadow-lg space-y-2",children:[e.jsxs("div",{className:"flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider",children:[e.jsx("span",{children:"Claimed in 3B"}),e.jsx(K,{className:"w-4 h-4 text-blue-400"})]}),e.jsxs("div",{className:"text-2xl font-black font-mono text-blue-400",children:["₹",S.claimedITC.toLocaleString("en-IN")]}),e.jsx("div",{className:"text-[11px] text-slate-400",children:"Filed & set off against outward tax"})]}),e.jsxs(g,{className:"bg-slate-900/80 border-slate-800 p-4 rounded-3xl shadow-lg space-y-2",children:[e.jsxs("div",{className:"flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider",children:[e.jsx("span",{children:"Pending Claim"}),e.jsx(fe,{className:"w-4 h-4 text-amber-400"})]}),e.jsxs("div",{className:"text-2xl font-black font-mono text-amber-400",children:["₹",S.pendingITC.toLocaleString("en-IN")]}),e.jsx("div",{className:"text-[11px] text-slate-400",children:"Ready to include in current GSTR-3B"})]}),e.jsxs(g,{className:"bg-slate-900/80 border-slate-800 p-4 rounded-3xl shadow-lg space-y-2",children:[e.jsxs("div",{className:"flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider",children:[e.jsx("span",{children:"Vendor 2B Missing"}),e.jsx(Ce,{className:"w-4 h-4 text-rose-400 animate-pulse"})]}),e.jsxs("div",{className:"text-2xl font-black font-mono text-rose-400",children:["₹",S.gstr2bMismatched.toLocaleString("en-IN")]}),e.jsx("div",{className:"text-[11px] text-slate-400",children:"Requires vendor GSTR-1 filing"})]}),e.jsxs(g,{className:"bg-slate-900/80 border-slate-800 p-4 rounded-3xl shadow-lg space-y-2",children:[e.jsxs("div",{className:"flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider",children:[e.jsx("span",{children:"Blocked / Exempt"}),e.jsx(Te,{className:"w-4 h-4 text-slate-500"})]}),e.jsxs("div",{className:"text-2xl font-black font-mono text-slate-400",children:["₹",S.ineligibleITC.toLocaleString("en-IN")]}),e.jsx("div",{className:"text-[11px] text-slate-400",children:"Non-claimable tax (Fuel/Food/Personal)"})]})]}),e.jsxs(Re,{defaultValue:"register",className:"space-y-6",children:[e.jsxs(Pe,{className:"bg-slate-900/90 border border-slate-800 p-1 rounded-2xl w-full sm:w-auto flex overflow-x-auto",children:[e.jsxs(V,{value:"register",className:"rounded-xl text-xs font-bold px-4 py-2 data-[state=active]:bg-primary data-[state=active]:text-white",children:[e.jsx(D,{className:"w-3.5 h-3.5 mr-1.5"})," Paid Bills ITC Register (",c.length,")"]}),e.jsxs(V,{value:"reconciliation",className:"rounded-xl text-xs font-bold px-4 py-2 data-[state=active]:bg-primary data-[state=active]:text-white",children:[e.jsx(W,{className:"w-3.5 h-3.5 mr-1.5"})," GSTR-2B Auto-Reconciler"]}),e.jsxs(V,{value:"analytics",className:"rounded-xl text-xs font-bold px-4 py-2 data-[state=active]:bg-primary data-[state=active]:text-white",children:[e.jsx(ye,{className:"w-3.5 h-3.5 mr-1.5"})," ITC Breakdown & Category Analytics"]}),e.jsxs(V,{value:"tds",className:"rounded-xl text-xs font-bold px-4 py-2 data-[state=active]:bg-purple-600 data-[state=active]:text-white",children:[e.jsx(E,{className:"w-3.5 h-3.5 mr-1.5"})," TDS 194C Receivable (",tdsRows.length,")"]})]}),e.jsx($,{value:"register",className:"space-y-4",children:e.jsxs(g,{className:"bg-slate-900/80 border-slate-800 rounded-3xl p-5 shadow-xl space-y-4",children:[e.jsxs("div",{className:"flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pb-2 border-b border-slate-800",children:[e.jsxs("div",{className:"relative flex-1 max-w-md",children:[e.jsx(Se,{className:"w-4 h-4 absolute left-3.5 top-3 text-slate-400"}),e.jsx(T,{value:y,onChange:t=>le(t.target.value),placeholder:"Search vendor, GSTIN, invoice #, notes...",className:"pl-9 bg-slate-950 border-slate-800 text-xs font-medium rounded-2xl"})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2.5",children:[e.jsxs(I,{value:M,onValueChange:ie,children:[e.jsx(w,{className:"w-[170px] bg-slate-950 border-slate-800 text-xs rounded-2xl",children:e.jsx(G,{placeholder:"All Categories"})}),e.jsxs(k,{children:[e.jsx(r,{value:"all",children:"All Categories"}),e.jsx(r,{value:"Vehicle Maintenance",children:"Vehicle Maintenance"}),e.jsx(r,{value:"Tyre Expense",children:"Tyre Expense"}),e.jsx(r,{value:"Insurance Premium",children:"Insurance Premium"}),e.jsx(r,{value:"Subcontractor Freight",children:"Subcontractor Freight"}),e.jsx(r,{value:"Fuel Expense",children:"Fuel Expense"}),e.jsx(r,{value:"Office & Hardware",children:"Office & Hardware"})]})]}),e.jsxs(I,{value:R,onValueChange:ne,children:[e.jsx(w,{className:"w-[140px] bg-slate-950 border-slate-800 text-xs rounded-2xl",children:e.jsx(G,{placeholder:"All Claim Status"})}),e.jsxs(k,{children:[e.jsx(r,{value:"all",children:"All Status"}),e.jsx(r,{value:"Pending",children:"Pending Claim"}),e.jsx(r,{value:"Claimed",children:"Claimed in 3B"}),e.jsx(r,{value:"Rejected",children:"Ineligible / Blocked"})]})]}),e.jsxs(I,{value:P,onValueChange:re,children:[e.jsx(w,{className:"w-[150px] bg-slate-950 border-slate-800 text-xs rounded-2xl",children:e.jsx(G,{placeholder:"All GSTR-2B Status"})}),e.jsxs(k,{children:[e.jsx(r,{value:"all",children:"All 2B Status"}),e.jsx(r,{value:"Matched",children:"Matched in 2B"}),e.jsx(r,{value:"Pending Vendor Filing",children:"Pending Vendor Filing"}),e.jsx(r,{value:"Mismatch",children:"Tax Mismatch"})]})]}),_.length>0&&e.jsxs(p,{onClick:he,size:"sm",className:"rounded-2xl font-bold text-xs bg-blue-600 hover:bg-blue-500 text-white shadow-md flex items-center gap-1.5",children:[e.jsx(K,{className:"w-3.5 h-3.5"})," Mark ",_.length," Claimed in 3B"]})]})]}),e.jsx("div",{className:"overflow-x-auto rounded-2xl border border-slate-800",children:e.jsxs(Be,{children:[e.jsx(Ee,{className:"bg-slate-950/80",children:e.jsxs(O,{className:"border-slate-800 text-[11px] uppercase tracking-wider font-extrabold text-slate-400",children:[e.jsx(j,{className:"w-10",children:e.jsx("input",{type:"checkbox",checked:_.length>0&&_.length===c.length,onChange:t=>me(t.target.checked),className:"rounded accent-emerald-500 cursor-pointer"})}),e.jsx(j,{children:"Vendor & GSTIN"}),e.jsx(j,{children:"Bill No & Date"}),e.jsx(j,{children:"Category"}),e.jsx(j,{className:"text-right",children:"Taxable (₹)"}),e.jsx(j,{className:"text-right",children:"GST Rate"}),e.jsx(j,{className:"text-right",children:"Total ITC (₹)"}),e.jsx(j,{className:"text-center",children:"GSTR-2B"}),e.jsx(j,{className:"text-center",children:"Claim Status"}),e.jsx(j,{className:"text-right",children:"Actions"})]})}),e.jsx(Fe,{className:"divide-y divide-slate-800/60 text-xs",children:c.length===0?e.jsx(O,{children:e.jsx(h,{colSpan:10,className:"text-center py-8 text-slate-400",children:"No paid bill ITC records match your search criteria."})}):c.map(t=>{const a=_.includes(t.id);return e.jsxs(O,{className:`hover:bg-slate-900/60 ${a?"bg-emerald-500/10":""}`,children:[e.jsx(h,{children:e.jsx("input",{type:"checkbox",checked:a,onChange:l=>ge(t.id,l.target.checked),className:"rounded accent-emerald-500 cursor-pointer"})}),e.jsxs(h,{className:"font-medium",children:[e.jsx("div",{className:"font-bold text-white",children:t.vendor_name}),e.jsx("div",{className:"font-mono text-[10px] text-emerald-400 font-semibold",children:t.vendor_gstin})]}),e.jsxs(h,{children:[e.jsxs("div",{className:"font-mono font-bold text-slate-200",children:["#",t.invoice_number]}),e.jsx("div",{className:"text-[10px] text-slate-400",children:t.invoice_date})]}),e.jsx(h,{children:e.jsx(C,{variant:"outline",className:"bg-slate-950 border-slate-700 text-slate-300 font-normal text-[10px]",children:t.category})}),e.jsxs(h,{className:"text-right font-mono font-bold text-slate-200",children:["₹",Number(t.taxable_amount).toLocaleString("en-IN")]}),e.jsxs(h,{className:"text-right font-mono text-slate-300",children:[t.gst_rate,"%"]}),e.jsxs(h,{className:"text-right font-mono font-black text-emerald-400",children:["₹",Number(t.total_gst).toLocaleString("en-IN")]}),e.jsx(h,{className:"text-center",children:t.gstr2b_status==="Matched"?e.jsx(C,{variant:"outline",className:"bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-[10px]",children:"Matched 2B"}):t.gstr2b_status==="Pending Vendor Filing"?e.jsx(C,{variant:"outline",className:"bg-rose-500/10 text-rose-400 border-rose-500/30 text-[10px] animate-pulse",children:"Missing 2B"}):e.jsx(C,{variant:"outline",className:"bg-slate-800 text-slate-400 border-slate-700 text-[10px]",children:t.gstr2b_status})}),e.jsx(h,{className:"text-center",children:t.claim_status==="Claimed"?e.jsx(C,{variant:"outline",className:"bg-blue-500/10 text-blue-400 border-blue-500/30 text-[10px]",children:"Claimed 3B"}):t.claim_status==="Pending"?e.jsx(C,{variant:"outline",className:"bg-amber-500/10 text-amber-400 border-amber-500/30 text-[10px]",children:"Pending"}):e.jsx(C,{variant:"outline",className:"bg-slate-800 text-slate-500 border-slate-700 text-[10px]",children:"Ineligible"})}),e.jsxs(h,{className:"text-right space-x-1",children:[t.gstr2b_status==="Pending Vendor Filing"&&e.jsxs(p,{size:"sm",variant:"ghost",onClick:()=>ue(t),title:"Send WhatsApp reminder to vendor to file GSTR-1",className:"h-7 px-2 text-emerald-400 hover:bg-emerald-500/10 rounded-lg text-[10px]",children:[e.jsx(Ie,{className:"w-3 h-3 mr-1"})," WhatsApp Vendor"]}),e.jsxs(p,{size:"sm",variant:"ghost",onClick:()=>L(t),className:"h-7 px-2 text-slate-300 hover:bg-slate-800 rounded-lg text-[10px]",children:[e.jsx(we,{className:"w-3 h-3 mr-1"})," Details"]})]})]},t.id)})})]})})]})}),e.jsx($,{value:"reconciliation",className:"space-y-4",children:e.jsxs(g,{className:"bg-slate-900/80 border-slate-800 rounded-3xl p-6 shadow-xl space-y-6",children:[e.jsxs("div",{className:"flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4",children:[e.jsxs("div",{children:[e.jsxs("h3",{className:"text-base font-extrabold text-white flex items-center gap-2",children:[e.jsx(W,{className:"w-5 h-5 text-emerald-400"})," GSTR-2B Auto-Matching & Missing Vendor Audit"]}),e.jsx("p",{className:"text-xs text-slate-400",children:"Ensures all claimed ITC matches GSTR-2B auto-drafted statement from GST portal before filing GSTR-3B."})]}),e.jsx("div",{className:"flex gap-2",children:e.jsxs(p,{onClick:()=>m.info("Auto-matched with GSTR-2B GST Portal API!"),className:"rounded-xl text-xs font-bold bg-primary text-primary-foreground",children:[e.jsx(Ge,{className:"w-3.5 h-3.5 mr-1.5"})," Re-Sync GST Portal 2B"]})})]}),e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-3 gap-4",children:[e.jsxs(g,{className:"bg-emerald-950/30 border-emerald-500/30 p-4 rounded-2xl space-y-2",children:[e.jsx("h4",{className:"text-xs font-bold text-emerald-400 uppercase",children:"✅ Matched In 2B (Safe to Claim)"}),e.jsxs("div",{className:"text-xl font-black font-mono text-white",children:[v.filter(t=>t.gstr2b_status==="Matched").length," Invoices"]}),e.jsxs("p",{className:"text-[11px] text-slate-400",children:["Total ITC: ₹",v.filter(t=>t.gstr2b_status==="Matched").reduce((t,a)=>t+a.total_gst,0).toLocaleString("en-IN")]})]}),e.jsxs(g,{className:"bg-rose-950/30 border-rose-500/30 p-4 rounded-2xl space-y-2",children:[e.jsx("h4",{className:"text-xs font-bold text-rose-400 uppercase",children:"🚨 Missing Vendor Filing (Action Req.)"}),e.jsxs("div",{className:"text-xl font-black font-mono text-white",children:[v.filter(t=>t.gstr2b_status==="Pending Vendor Filing").length," Invoices"]}),e.jsxs("p",{className:"text-[11px] text-slate-400",children:["Blocked ITC: ₹",v.filter(t=>t.gstr2b_status==="Pending Vendor Filing").reduce((t,a)=>t+a.total_gst,0).toLocaleString("en-IN")]})]}),e.jsxs(g,{className:"bg-amber-950/30 border-amber-500/30 p-4 rounded-2xl space-y-2",children:[e.jsx("h4",{className:"text-xs font-bold text-amber-400 uppercase",children:"⚠️ Tax Amount Mismatch"}),e.jsxs("div",{className:"text-xl font-black font-mono text-white",children:[v.filter(t=>t.gstr2b_status==="Mismatch").length," Invoices"]}),e.jsx("p",{className:"text-[11px] text-slate-400",children:"Discrepancy: Needs revision with vendor"})]})]})]})}),e.jsx($,{value:"analytics",className:"space-y-4",children:e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-6",children:[e.jsxs(g,{className:"bg-slate-900/80 border-slate-800 rounded-3xl p-6 shadow-xl space-y-4",children:[e.jsxs("h3",{className:"text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2",children:[e.jsx(E,{className:"w-4 h-4 text-emerald-400"})," ITC Distribution by Expense Category"]}),e.jsx("div",{className:"h-[280px] w-full",children:e.jsx(He,{width:"100%",height:"100%",children:e.jsxs(Ue,{children:[e.jsx(Je,{data:J,dataKey:"value",nameKey:"name",cx:"50%",cy:"50%",outerRadius:90,label:({name:t,percent:a})=>`${t}: ${(a*100).toFixed(0)}%`,children:J.map((t,a)=>e.jsx(Ze,{fill:z[a%z.length]},`cell-${a}`))}),e.jsx(qe,{formatter:t=>[`₹${Number(t).toLocaleString("en-IN")}`,"ITC Amount"]})]})})})]}),e.jsxs(g,{className:"bg-slate-900/80 border-slate-800 rounded-3xl p-6 shadow-xl space-y-4",children:[e.jsxs("h3",{className:"text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2",children:[e.jsx(ke,{className:"w-4 h-4 text-blue-400"})," Tax Breakdown (CGST vs SGST vs IGST)"]}),e.jsxs("div",{className:"space-y-4 pt-4",children:[e.jsxs("div",{className:"bg-slate-950 p-4 rounded-2xl border border-slate-800 flex justify-between items-center",children:[e.jsx("span",{className:"text-xs font-bold text-slate-300",children:"Central Tax (CGST)"}),e.jsxs("span",{className:"font-mono font-black text-emerald-400",children:["₹",c.reduce((t,a)=>t+(a.cgst||0),0).toLocaleString("en-IN")]})]}),e.jsxs("div",{className:"bg-slate-950 p-4 rounded-2xl border border-slate-800 flex justify-between items-center",children:[e.jsx("span",{className:"text-xs font-bold text-slate-300",children:"State Tax (SGST)"}),e.jsxs("span",{className:"font-mono font-black text-blue-400",children:["₹",c.reduce((t,a)=>t+(a.sgst||0),0).toLocaleString("en-IN")]})]}),e.jsxs("div",{className:"bg-slate-950 p-4 rounded-2xl border border-slate-800 flex justify-between items-center",children:[e.jsx("span",{className:"text-xs font-bold text-slate-300",children:"Integrated Tax (IGST - Interstate)"}),e.jsxs("span",{className:"font-mono font-black text-amber-400",children:["₹",c.reduce((t,a)=>t+(a.igst||0),0).toLocaleString("en-IN")]})]})]})]})]})}),
e.jsx($,{value:"tds",className:"space-y-4",children:(()=>{
  const qTds=tdsSearch.trim().toLowerCase();
  const filteredTds=tdsRows.filter(r0=>{
    if(tdsClient!=="all"&&r0.client_name!==tdsClient)return!1;
    if(tdsMonth!=="all"&&r0.month!==tdsMonth)return!1;
    if(!qTds)return!0;
    return [r0.trip_id,r0.client_name,r0.gstin,r0.route,r0.lr_number,r0.utr].filter(Boolean).join(" ").toLowerCase().includes(qTds);
  });
  const totalTdsSum=filteredTds.reduce((s,r0)=>s+(Number(r0.tds_amount)||0),0);
  const totalGrossSum=filteredTds.reduce((s,r0)=>s+(Number(r0.gross_freight)||0),0);
  const totalPaidSum=filteredTds.reduce((s,r0)=>s+(Number(r0.paid_amount)||0),0);
  const uniqueClients=Array.from(new Set(tdsRows.map(r0=>r0.client_name).filter(Boolean))).sort();
  const uniqueMonths=Array.from(new Set(tdsRows.map(r0=>r0.month).filter(Boolean))).sort().reverse();
  const exportTdsExcel=()=>{
    try{
      const rows=filteredTds.map((r0,i)=>({"Sl No":i+1,"Trip ID":r0.trip_id,"Trip Date":r0.date,"Client":r0.client_name,"GSTIN":r0.gstin,"Route":r0.route,"LR / Ref":r0.lr_number,"Gross Freight (₹)":r0.gross_freight,"Paid / Collected (₹)":r0.paid_amount,"TDS Deducted 194C (₹)":r0.tds_amount,"Status":r0.status,"UTR #":r0.utr}));
      const ws=H.json_to_sheet(rows),wb=H.book_new();
      H.book_append_sheet(wb,ws,"TDS 194C Receivable");
      Oe(wb,`TDS_194C_Receivable_${F(new Date,"yyyyMMdd")}.xlsx`);
      m.success("TDS 194C Ledger exported!");
    }catch(err){m.error("Export failed: "+err.message);}
  };
  return e.jsxs("div",{className:"space-y-4",children:[
    e.jsxs("div",{className:"grid grid-cols-2 lg:grid-cols-4 gap-4",children:[
      e.jsxs(g,{className:"bg-gradient-to-br from-purple-950/50 via-slate-900 to-slate-950 border-purple-500/30 p-4 rounded-2xl space-y-1",children:[
        e.jsx("div",{className:"text-[11px] font-bold uppercase text-purple-300",children:"Total TDS Deducted Till Now"}),
        e.jsxs("div",{className:"text-2xl font-black font-mono text-purple-300",children:["₹",totalTdsSum.toLocaleString("en-IN")]}),
        e.jsx("div",{className:"text-[11px] text-slate-400",children:"Sec 194C claimable in 26AS / AIS"})
      ]}),
      e.jsxs(g,{className:"bg-slate-900/80 border-slate-800 p-4 rounded-2xl space-y-1",children:[
        e.jsx("div",{className:"text-[11px] font-bold uppercase text-slate-400",children:"Trips With TDS"}),
        e.jsx("div",{className:"text-2xl font-black font-mono text-white",children:filteredTds.length}),
        e.jsx("div",{className:"text-[11px] text-slate-400",children:"Trips with recorded TDS deduction"})
      ]}),
      e.jsxs(g,{className:"bg-slate-900/80 border-slate-800 p-4 rounded-2xl space-y-1",children:[
        e.jsx("div",{className:"text-[11px] font-bold uppercase text-slate-400",children:"Gross Freight (TDS Trips)"}),
        e.jsxs("div",{className:"text-2xl font-black font-mono text-cyan-300",children:["₹",totalGrossSum.toLocaleString("en-IN")]}),
        e.jsx("div",{className:"text-[11px] text-slate-400",children:"Total billed freight + detention"})
      ]}),
      e.jsxs(g,{className:"bg-slate-900/80 border-slate-800 p-4 rounded-2xl space-y-1",children:[
        e.jsx("div",{className:"text-[11px] font-bold uppercase text-emerald-400",children:"Paid / Collected Till Now"}),
        e.jsxs("div",{className:"text-2xl font-black font-mono text-emerald-400",children:["₹",totalPaidSum.toLocaleString("en-IN")]}),
        e.jsx("div",{className:"text-[11px] text-slate-400",children:"Net received across these trips"})
      ]})
    ]}),
    e.jsxs(g,{className:"bg-slate-900/80 border-slate-800 rounded-3xl p-5 shadow-xl space-y-4",children:[
      e.jsxs("div",{className:"flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pb-2 border-b border-slate-800",children:[
        e.jsxs("div",{className:"relative flex-1 max-w-md",children:[
          e.jsx(Se,{className:"w-4 h-4 absolute left-3.5 top-3 text-slate-400"}),
          e.jsx(T,{value:tdsSearch,onChange:ev=>setTdsSearch(ev.target.value),placeholder:"Search Trip ID, Client, LR #, UTR...",className:"pl-9 bg-slate-950 border-slate-800 text-xs rounded-2xl"})
        ]}),
        e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[
          e.jsxs("select",{value:tdsClient,onChange:ev=>setTdsClient(ev.target.value),className:"h-9 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200",children:[
            e.jsx("option",{value:"all",children:"All Clients"}),
            uniqueClients.map(cn=>e.jsx("option",{value:cn,children:cn},cn))
          ]}),
          e.jsxs("select",{value:tdsMonth,onChange:ev=>setTdsMonth(ev.target.value),className:"h-9 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200",children:[
            e.jsx("option",{value:"all",children:"All Months"}),
            uniqueMonths.map(ym=>e.jsx("option",{value:ym,children:ym},ym))
          ]}),
          e.jsxs(p,{variant:"outline",onClick:exportTdsExcel,className:"rounded-xl text-xs font-bold border-purple-500/40 bg-purple-500/15 text-purple-200 hover:bg-purple-500/25",children:[e.jsx(_e,{className:"w-3.5 h-3.5 mr-1.5"})," Export TDS Excel"]})
        ]})
      ]}),
      e.jsx("div",{className:"overflow-x-auto rounded-2xl border border-slate-800",children:e.jsxs(Be,{children:[
        e.jsx(Ee,{className:"bg-slate-950/80",children:e.jsxs(O,{className:"border-slate-800 text-[11px] uppercase tracking-wider font-extrabold text-slate-400",children:[
          e.jsx(j,{children:"Trip & Date"}),
          e.jsx(j,{children:"Client & GSTIN"}),
          e.jsx(j,{children:"Route & LR #"}),
          e.jsx(j,{className:"text-right",children:"Gross Freight"}),
          e.jsx(j,{className:"text-right",children:"Paid / Collected"}),
          e.jsx(j,{className:"text-right",children:"TDS Deducted (194C)"}),
          e.jsx(j,{className:"text-center",children:"Status"}),
          e.jsx(j,{children:"UTR #"})
        ]})}),
        e.jsx(Fe,{className:"divide-y divide-slate-800/60 text-xs",children:filteredTds.length===0?e.jsx(O,{children:e.jsx(h,{colSpan:8,className:"text-center py-8 text-slate-400",children:"No trips with TDS deductions found."})}):filteredTds.map(r0=>e.jsxs(O,{className:"hover:bg-slate-900/60",children:[
          e.jsxs(h,{children:[e.jsx("div",{className:"font-mono font-bold text-white",children:r0.trip_id}),e.jsx("div",{className:"text-[10px] text-slate-400",children:r0.date||"—"})]}),
          e.jsxs(h,{children:[e.jsx("div",{className:"font-bold text-slate-200",children:r0.client_name}),r0.gstin&&e.jsx("div",{className:"font-mono text-[10px] text-emerald-400",children:r0.gstin})]}),
          e.jsxs(h,{children:[e.jsx("div",{className:"text-slate-300",children:r0.route||"—"}),r0.lr_number&&e.jsx("div",{className:"font-mono text-[10px] text-amber-300",children:["LR/Ref: ",r0.lr_number]})]}),
          e.jsxs(h,{className:"text-right font-mono text-slate-200",children:["₹",Number(r0.gross_freight).toLocaleString("en-IN")]}),
          e.jsxs(h,{className:"text-right font-mono font-bold text-emerald-400",children:["₹",Number(r0.paid_amount).toLocaleString("en-IN")]}),
          e.jsxs(h,{className:"text-right font-mono font-black text-purple-300",children:["₹",Number(r0.tds_amount).toLocaleString("en-IN")]}),
          e.jsx(h,{className:"text-center",children:e.jsx(C,{variant:"outline",className:r0.status==="Paid"?"bg-emerald-500/15 text-emerald-300 border-emerald-500/30 text-[10px]":r0.status==="Partially Paid"?"bg-cyan-500/15 text-cyan-300 border-cyan-500/30 text-[10px]":"bg-amber-500/15 text-amber-300 border-amber-500/30 text-[10px]",children:r0.status})}),
          e.jsx(h,{className:"font-mono text-[11px] text-cyan-300",children:r0.utr||"—"})
        ]},r0.id))})
      ]})})
    ]})
  ]});
})()})]}),e.jsx(X,{open:oe,onOpenChange:B,children:e.jsxs(Y,{className:"sm:max-w-xl bg-slate-950 border border-slate-800 text-slate-100 p-6 rounded-3xl shadow-2xl overflow-y-auto max-h-[90vh]",children:[e.jsxs(Q,{className:"space-y-1.5 pb-3 border-b border-slate-800",children:[e.jsxs(ee,{className:"text-lg font-extrabold text-white flex items-center gap-2",children:[e.jsx(E,{className:"w-5 h-5 text-emerald-400"})," Record Paid Bill for GST Input Tax Credit"]}),e.jsx(Le,{className:"text-xs text-slate-400",children:"Enter bill details & GST breakup to calculate eligible ITC for GSTR-3B filing."})]}),e.jsxs("form",{onSubmit:xe,className:"space-y-4 pt-3 text-xs",children:[e.jsxs("div",{className:"grid grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(N,{children:"Vendor / Supplier Name *"}),e.jsx(T,{value:n.vendor_name,onChange:t=>u("vendor_name",t.target.value),placeholder:"e.g. Mahindra Auto Parts",className:"bg-slate-900 border-slate-800 text-xs",required:!0})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(N,{children:"Vendor GSTIN *"}),e.jsx(T,{value:n.vendor_gstin,onChange:t=>u("vendor_gstin",t.target.value.toUpperCase()),placeholder:"e.g. 36AAACM1234F1Z8",className:"bg-slate-900 border-slate-800 font-mono text-xs",maxLength:15})]})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(N,{children:"Invoice / Bill Number *"}),e.jsx(T,{value:n.invoice_number,onChange:t=>u("invoice_number",t.target.value),placeholder:"e.g. INV-2026-9901",className:"bg-slate-900 border-slate-800 text-xs",required:!0})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(N,{children:"Bill Date *"}),e.jsx(T,{type:"date",value:n.invoice_date,onChange:t=>u("invoice_date",t.target.value),className:"bg-slate-900 border-slate-800 text-xs dark:[color-scheme:dark]",required:!0})]})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(N,{children:"Expense Category"}),e.jsxs(I,{value:n.category,onValueChange:t=>u("category",t),children:[e.jsx(w,{className:"bg-slate-900 border-slate-800 text-xs",children:e.jsx(G,{})}),e.jsxs(k,{children:[e.jsx(r,{value:"Vehicle Maintenance",children:"Vehicle Maintenance"}),e.jsx(r,{value:"Tyre Expense",children:"Tyre Expense"}),e.jsx(r,{value:"Insurance Premium",children:"Insurance Premium"}),e.jsx(r,{value:"Subcontractor Freight",children:"Subcontractor Freight"}),e.jsx(r,{value:"Fuel Expense",children:"Fuel Expense"}),e.jsx(r,{value:"Office & Hardware",children:"Office & Hardware"})]})]})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(N,{children:"ITC Eligibility"}),e.jsxs(I,{value:n.eligibility,onValueChange:t=>u("eligibility",t),children:[e.jsx(w,{className:"bg-slate-900 border-slate-800 text-xs",children:e.jsx(G,{})}),e.jsxs(k,{children:[e.jsx(r,{value:"Eligible",children:"Eligible (100% ITC)"}),e.jsx(r,{value:"Ineligible",children:"Ineligible (Sec 17(5) Blocked)"})]})]})]})]}),e.jsxs("div",{className:"grid grid-cols-3 gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsx(N,{children:"Taxable Amount (₹) *"}),e.jsx(T,{type:"number",value:n.taxable_amount,onChange:t=>u("taxable_amount",t.target.value),placeholder:"e.g. 50000",className:"bg-slate-950 border-slate-800 font-mono text-xs",required:!0})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(N,{children:"GST Rate (%)"}),e.jsxs(I,{value:n.gst_rate,onValueChange:t=>u("gst_rate",t),children:[e.jsx(w,{className:"bg-slate-950 border-slate-800 text-xs",children:e.jsx(G,{})}),e.jsxs(k,{children:[e.jsx(r,{value:"0",children:"0% (Exempt)"}),e.jsx(r,{value:"5",children:"5% GST"}),e.jsx(r,{value:"12",children:"12% GST"}),e.jsx(r,{value:"18",children:"18% GST"}),e.jsx(r,{value:"28",children:"28% GST"})]})]})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(N,{children:"Claim Period"}),e.jsx(T,{type:"month",value:n.claim_period,onChange:t=>u("claim_period",t.target.value),className:"bg-slate-950 border-slate-800 text-xs dark:[color-scheme:dark]"})]})]}),e.jsxs("div",{className:"p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center justify-between text-xs",children:[e.jsxs("div",{className:"space-y-0.5",children:[e.jsx("span",{className:"text-[10px] uppercase font-bold text-emerald-400",children:"Total Calculated ITC Claim"}),e.jsxs("div",{className:"font-mono font-black text-lg text-emerald-300",children:["₹",Number(n.total_gst||0).toLocaleString("en-IN")]})]}),e.jsxs("div",{className:"text-right text-[11px] font-mono text-slate-300",children:[e.jsxs("div",{children:["CGST: ₹",Number(n.cgst||0).toLocaleString("en-IN")]}),e.jsxs("div",{children:["SGST: ₹",Number(n.sgst||0).toLocaleString("en-IN")]})]})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(N,{children:"Notes / Item Description"}),e.jsx(De,{value:n.notes,onChange:t=>u("notes",t.target.value),placeholder:"Details of spare parts, vehicle chassis number, or work done...",className:"bg-slate-900 border-slate-800 text-xs h-16"})]}),e.jsxs(te,{className:"pt-2",children:[e.jsx(p,{type:"button",variant:"outline",onClick:()=>B(!1),className:"rounded-xl border-slate-800 text-slate-300",children:"Cancel"}),e.jsx(p,{type:"submit",className:"rounded-xl font-bold bg-emerald-600 hover:bg-emerald-500 text-white",children:"Save Bill & Claim ITC"})]})]})]})}),f&&e.jsx(X,{open:!!f,onOpenChange:()=>L(null),children:e.jsxs(Y,{className:"sm:max-w-md bg-slate-950 border border-slate-800 text-slate-100 p-6 rounded-3xl shadow-2xl space-y-4",children:[e.jsx(Q,{className:"pb-2 border-b border-slate-800",children:e.jsxs(ee,{className:"text-base font-extrabold text-white flex items-center gap-2",children:[e.jsx(D,{className:"w-5 h-5 text-emerald-400"})," Bill & ITC Details #",f.invoice_number]})}),e.jsxs("div",{className:"space-y-3 text-xs",children:[e.jsxs("div",{className:"bg-slate-900 p-3 rounded-2xl space-y-1",children:[e.jsx("div",{className:"text-slate-400 text-[10px] uppercase font-bold",children:"Vendor Details"}),e.jsx("div",{className:"font-bold text-white",children:f.vendor_name}),e.jsxs("div",{className:"font-mono text-emerald-400",children:["GSTIN: ",f.vendor_gstin]})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-3",children:[e.jsxs("div",{className:"bg-slate-900 p-3 rounded-2xl",children:[e.jsx("div",{className:"text-slate-400 text-[10px] uppercase",children:"Taxable Value"}),e.jsxs("div",{className:"font-mono font-bold text-white",children:["₹",Number(f.taxable_amount).toLocaleString("en-IN")]})]}),e.jsxs("div",{className:"bg-slate-900 p-3 rounded-2xl",children:[e.jsx("div",{className:"text-slate-400 text-[10px] uppercase",children:"Total ITC Claimable"}),e.jsxs("div",{className:"font-mono font-bold text-emerald-400",children:["₹",Number(f.total_gst).toLocaleString("en-IN")]})]})]}),e.jsxs("div",{className:"bg-slate-900 p-3 rounded-2xl space-y-1",children:[e.jsx("div",{className:"text-slate-400 text-[10px] uppercase",children:"Notes"}),e.jsx("div",{className:"text-slate-300",children:f.notes||"No extra notes provided."})]})]}),e.jsx(te,{children:e.jsx(p,{onClick:()=>L(null),className:"rounded-xl w-full bg-slate-800 text-white",children:"Close"})})]})})]})}export{nt as default};
