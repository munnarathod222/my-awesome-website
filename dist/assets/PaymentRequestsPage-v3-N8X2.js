function getPrAuthHeaders(){const h={'Content-Type':'application/json'};try{const r=localStorage.getItem('pocketbase_auth');if(r){const p=JSON.parse(r);if(p.token&&p.model){h['Authorization']='Bearer '+btoa(unescape(encodeURIComponent(JSON.stringify({token:p.token,record:p.model}))));}else if(p.token){h['Authorization']='Bearer '+p.token;}if(p.model?.id)h['x-user-id']=p.model.id;if(p.model?.email)h['x-user-email']=p.model.email;}}catch{}return h;}
function formatPrBankText(acc){const origin=typeof window!=='undefined'?window.location.origin:'';const abs=(u)=>!u?'':u.startsWith('http')?u:origin+u;if(!acc)return '';return ['*JAI BHAVANI CARGO — Bank & UPI Details*',acc.account_holder?'Account Holder: '+acc.account_holder:'',acc.bank_name?'Bank: '+acc.bank_name+(acc.branch_name?' ('+acc.branch_name+')':''):'',acc.account_number?'A/C No: '+acc.account_number:'',acc.ifsc_code?'IFSC: '+acc.ifsc_code:'',acc.upi_id?'UPI ID: '+acc.upi_id:'',acc.upi_mobile?'Mobile: '+acc.upi_mobile:'',acc.phonepe_qr_url?'PhonePe QR: '+abs(acc.phonepe_qr_url):'',acc.cheque_leaf_url?'Cheque Leaf: '+abs(acc.cheque_leaf_url):''].filter(Boolean).join('\n');}
import{r as m,R as Qt,j as e,ak as ot,al as dt,ao as gs,an as fs,ar as $e,bG as jt,cq as bs,av as js,a6 as Ns,a5 as Mt,bs as Lt,a0 as je,ag as ys,a1 as qt,ce as vs,af as Ue,aj as Ne,ai as Et,aT as ht,a7 as _s,at as Ft,cf as Wt,ct as ws,aU as Ss,bu as Cs,cu as ks,E as Ds,g as Ps}from"./vendor-react-Bs5V2qFE.js";import{D as Re,a as Me,b as Le,c as qe,d as Ee,L as z,I as ue,S as De,e as Pe,g as Ie,h as Te,i as M,T as ct,j as Fe,B as u,t as f,p as T,k as R,ag as ke,an as Is,N as Ts,a3 as zt,a4 as Bt,a5 as Ut,a8 as Ve,a7 as Os,C as $,O as F,n as As,s as $s,v as He,x as Ge,o as ce,q as me,y as Je,z as Ke,A as Z,E as y,F as Xe,G as b,w as ne,X as Q,r as Vt}from"./index-DLxf9dwO.js";import{g as gt,d as lt,a as Rs}from"./downloadUtils-2aSgxB0V.js?v=20270102_w17";import{P as Ht}from"./PaymentRequestWhatsAppModal-ciYcWEmJ.js?v=20261227_wa1";import{e as Ms}from"./backupUtils-Dph0IUyQ.js";import{R as ft,T as bt,L as Gt,B as Jt,C as Ls}from"./generateCategoricalChart-BEnIo3F8.js";import{B as qs}from"./BarChart-DOVIJigh.js";import{C as Kt}from"./CartesianGrid-BCC_9QQg.js";import{X as Xt,Y as Yt}from"./YAxis-C3vl7O1m.js";import{P as Es,a as Fs}from"./PieChart-DFpEcMSh.js";import{L as Ws}from"./LineChart-DmZyY0rc.js";import{L as zs}from"./Line-D_9erwcV.js";import"./vendor-radix-BQCqNqg0.js";import"./vendor-pdf-DtmgLs_2.js";import"./xlsx-CNerDvZX.js";const _JbcInvMatchLazy=m.lazy(()=>import("./InvoiceMatchingPage-D1UvJ2B8.js")),_JbcPayAnalysisLazy=m.lazy(()=>import("./ClientPaymentAnalysisPage-CdcdPRHp.js"));
const jbcGetDeductionSummary=(reqObj,tripObj)=>{
  let mun=0,dmg=0,tds=0,oth=0;
  const notesStr=String(reqObj?.notes||"");
  let arr=null;
  const jsonLine=notesStr.split(/\r?\n/).find(ln=>ln.trim().startsWith("[DEDUCTIONS_JSON:"));
  if(jsonLine){
    try{const parsed=JSON.parse(jsonLine.trim().slice("[DEDUCTIONS_JSON:".length,-1));if(Array.isArray(parsed)&&parsed.length>0)arr=parsed;}catch(_){}
  }
  if(!arr&&reqObj?.deductions_json){
    try{const parsed=typeof reqObj.deductions_json==="string"?JSON.parse(reqObj.deductions_json):reqObj.deductions_json;if(Array.isArray(parsed)&&parsed.length>0)arr=parsed;}catch(_){}
  }
  if(arr){
    arr.forEach(it=>{
      const amt=parseFloat(it?.amount)||0;if(amt<=0)return;
      const tp=String(it?.type||"Other Deduction");
      if(tp==="Munsiyana")mun+=amt;
      else if(tp.toLowerCase().includes("damage"))dmg+=amt;
      else if(tp.toUpperCase().includes("TDS"))tds+=amt;
      else oth+=amt;
    });
  }else{
    notesStr.split(/\r?\n/).forEach(ln=>{
      const m1=ln.trim().match(/^\[DEDUCTION_ITEM:([0-9.]+)\]\s*\[([^\]]+)\]/);
      if(m1){
        const amt=parseFloat(m1[1])||0;const tp=m1[2]||"";
        if(amt>0){
          if(tp==="Munsiyana")mun+=amt;
          else if(tp.toLowerCase().includes("damage"))dmg+=amt;
          else if(tp.toUpperCase().includes("TDS"))tds+=amt;
          else oth+=amt;
        }
      }
    });
  }
  const munRes=Math.max(mun,Number(tripObj?.munsiyana||tripObj?.munsiyana_amount||0)||0,Number(reqObj?.munsiyana_deduction||0)||0);
  const dmgRes=Math.max(dmg,Number(tripObj?.damage_deduction||0)||0,Number(reqObj?.damage_deduction||0)||0);
  const tdsRes=Math.max(tds,Number(tripObj?.tds_deducted_receivable||0)||0,Number(reqObj?.tds_deduction||0)||0);
  const othRes=Math.max(oth,Number(tripObj?.other_deductions||0)||0,Number(reqObj?.other_deductions||0)||0);
  const total=Math.max(munRes+dmgRes+tdsRes+othRes,Number(reqObj?.total_deductions||0)||0);
  return {mun:munRes,dmg:dmgRes,tds:tdsRes,oth:othRes,total};
};
const jbcGetSplitPaidTotal=(notesStr,tripObj)=>{
  const list=[];
  const rawNotes=String(notesStr||"");
  const re=/\[SPLIT_PAY:(\{[^\]]+\})\]/g;
  let m0;
  while((m0=re.exec(rawNotes))!==null){
    try{const obj=JSON.parse(m0[1]);if(obj&&Number(obj.amount)>0)list.push(obj);}catch(_){}
  }
  if(list.length>0){
    return list.reduce((acc,sp)=>acc+(Number(sp.amount)||0),0);
  }
  return Number(tripObj?.advance_received_from_client||0);
};
const Bs=({isOpen:k,onClose:C,request:l,onSuccess:ee})=>{
  const[p,X]=m.useState(!1),[bsPayAccs,setBsPayAccs]=m.useState([]),[bsBankLabel,setBsBankLabel]=m.useState("");m.useEffect(()=>{if(!k)return;fetch("/api/user/payment-accounts",{headers:getPrAuthHeaders(),credentials:"include"}).then(r=>r.json()).then(d=>{if(d?.success&&Array.isArray(d.accounts)){setBsPayAccs(d.accounts);const def=d.accounts.find(a=>a.is_default)||d.accounts[0];if(def)setBsBankLabel(prev=>prev||(def.bank_name+" ("+(def.account_number||"").slice(-4)+")"));}}).catch(()=>{});},[k]);
  const[savingExp,setSavingExp]=m.useState(!1);
  const[savingDed,setSavingDed]=m.useState(!1);
  const jbcStripDeductionTagsFromNotes=(txt="")=>String(txt||"")
    .split(/\r?\n/)
    .filter(ln=>!ln.trim().startsWith("[DEDUCTION_ITEM:")&&!ln.trim().startsWith("[DEDUCTIONS_JSON:"))
    .join("\n")
    .trim();
  const jbcCategorizeDeductions=(list=[])=>{
    let munsiyanaSum=0,damageSum=0,tdsSum=0,otherDedSum=0;
    const cleanItems=[];
    const dedTagLines=[];
    (list||[]).forEach(d=>{
      const amt=parseFloat(d.amount)||0;
      if(amt<=0)return;
      const t=String(d.type||"Other Deduction");
      const r=String(d.reason||"").trim();
      cleanItems.push({type:t,amount:amt,reason:r});
      dedTagLines.push(`[DEDUCTION_ITEM:${amt}] [${t}] -Rs. ${amt.toLocaleString("en-IN")}${r?(" - "+r):""}`);
      if(t==="Munsiyana"){munsiyanaSum+=amt;}
      else if(t.toLowerCase().includes("damage")){damageSum+=amt;}
      else if(t.toUpperCase().includes("TDS")){tdsSum+=amt;}
      else{otherDedSum+=amt;}
    });
    const totalDedSum=munsiyanaSum+damageSum+tdsSum+otherDedSum;
    const serializedJson=JSON.stringify(cleanItems);
    if(cleanItems.length>0)dedTagLines.push(`[DEDUCTIONS_JSON:${serializedJson}]`);
    return {munsiyanaSum,damageSum,tdsSum,otherDedSum,totalDedSum,dedTagLines,serializedJson,cleanItems};
  };
  const jbcParseDeductionsFromRecord=(reqObj,tripObj)=>{
    const notesStr=String(reqObj?.notes||"");
    const jsonLine=notesStr.split(/\r?\n/).find(ln=>ln.trim().startsWith("[DEDUCTIONS_JSON:"));
    if(jsonLine){
      try{
        const raw=jsonLine.trim().slice("[DEDUCTIONS_JSON:".length,-1);
        const arr=JSON.parse(raw);
        if(Array.isArray(arr)&&arr.length>0){
          return arr.map((it,idx)=>({
            id:"ded_j_"+Date.now()+"_"+idx,
            type:it.type||"Other Deduction",
            amount:String(it.amount||""),
            reason:it.reason||""
          }));
        }
      }catch(_){}
    }
    if(reqObj?.deductions_json){
      try{
        const arr=typeof reqObj.deductions_json==="string"?JSON.parse(reqObj.deductions_json):reqObj.deductions_json;
        if(Array.isArray(arr)&&arr.length>0){
          return arr.map((it,idx)=>({
            id:"ded_f_"+Date.now()+"_"+idx,
            type:it.type||"Other Deduction",
            amount:String(it.amount||""),
            reason:it.reason||""
          }));
        }
      }catch(_){}
    }
    const items=[];
    let munParsed=0,dmgParsed=0,tdsParsed=0,othParsed=0;
    notesStr.split(/\r?\n/).forEach((ln,idx)=>{
      const m1=ln.trim().match(/^\[DEDUCTION_ITEM:([0-9.]+)\]\s*\[([^\]]+)\]\s*-?Rs\.\s*[0-9,]+(?:\s*-\s*(.*))?$/);
      if(m1){
        const amt=parseFloat(m1[1])||0;
        const tp=m1[2]||"Other Deduction";
        const rsn=m1[3]||"";
        if(amt>0){
          items.push({id:"ded_t_"+Date.now()+"_"+idx,type:tp,amount:String(amt),reason:rsn});
          if(tp==="Munsiyana")munParsed+=amt;
          else if(tp.toLowerCase().includes("damage"))dmgParsed+=amt;
          else if(tp.toUpperCase().includes("TDS"))tdsParsed+=amt;
          else othParsed+=amt;
        }
      }
    });
    const munStored=Number(reqObj?.munsiyana_deduction??tripObj?.munsiyana??0)||0;
    const dmgStored=Number(reqObj?.damage_deduction??tripObj?.damage_deduction??0)||0;
    const tdsStored=Number(reqObj?.tds_deduction??tripObj?.tds_deducted_receivable??0)||0;
    const othStored=Number(reqObj?.other_deductions??tripObj?.other_deductions??0)||0;
    if(munStored>munParsed+0.01)items.push({id:"ded_m_"+Date.now(),type:"Munsiyana",amount:String(Math.round((munStored-munParsed)*100)/100),reason:"Trip Munsiyana"});
    if(dmgStored>dmgParsed+0.01)items.push({id:"ded_d_"+Date.now(),type:"Goods Damage",amount:String(Math.round((dmgStored-dmgParsed)*100)/100),reason:"Goods Damage"});
    if(tdsStored>tdsParsed+0.01)items.push({id:"ded_tds_"+Date.now(),type:"TDS (194C)",amount:String(Math.round((tdsStored-tdsParsed)*100)/100),reason:"TDS 194C"});
    if(othStored>othParsed+0.01)items.push({id:"ded_o_"+Date.now(),type:"Other Deduction",amount:String(Math.round((othStored-othParsed)*100)/100),reason:"Other Deduction"});
    return items;
  };
  const[h,G]=m.useState({
    date:new Date().toISOString().split("T")[0],
    amount:l?.amount||"",
    payment_method:"Bank Transfer",
    notes:"",
    ref:""
  });
  const[deductions,setDeductions]=m.useState([]);const[additions,setAdditions]=m.useState([]);
  const[grossAmt,setGrossAmt]=m.useState(0);
  const[isManualAmt,setIsManualAmt]=m.useState(!1);const[forceSettle,setForceSettle]=m.useState(!1);
  const[revertReason,setRevertReason]=m.useState("");const[reverting,setReverting]=m.useState(!1);
  const[splitStage,setSplitStage]=m.useState("Final Balance / POD");
  const[localSplits,setLocalSplits]=m.useState([]);
  const[editingSplitIdx,setEditingSplitIdx]=m.useState(null);
  const[savingSplitOp,setSavingSplitOp]=m.useState(!1);
  const isEditingPaid=Boolean(l&&(l.calculatedStatus==="Paid"||l.status==="Paid"||l.calculatedStatus==="Partially Paid"||l.status==="Partially Paid"));

  const splitHistory=m.useMemo(()=>{
    if(!l)return[];
    const list=[];
    const rawNotes=String(l.notes||"");
    const re=/\[SPLIT_PAY:(\{[^\]]+\})\]/g;
    let m0;
    while((m0=re.exec(rawNotes))!==null){
      try{const obj=JSON.parse(m0[1]);if(obj&&Number(obj.amount)>0)list.push(obj);}catch(_){}
    }
    const tripObj=l.linkedTrip||l.expand?.trip_id;
    const advAmt=Number(tripObj?.advance_received_from_client||0);
    const advUtr=String(tripObj?.client_advance_utr||"").trim();
    if(advAmt>0&&list.length===0){
      const alreadyListed=!1;
      if(!alreadyListed){
        list.unshift({
          stage:"Advance / Loading",
          amount:advAmt,
          date:String(tripObj?.client_advance_date||tripObj?.date||"").split("T")[0],
          method:"Bank Transfer",
          utr:advUtr
        });
      }
    }
    return list;
  },[l]);

  Qt.useEffect(()=>{
    if(l&&k){
      const parsedExtras=jbcParseExtraListFromNotes(l.notes);
      const parsedExtraSum=parsedExtras.reduce((acc,it)=>acc+(parseFloat(it.amount)||0),0);
      const tripObj=l.linkedTrip||l.expand?.trip_id;
      const storedExtra=Number(l.extraCharges||tripObj?.extra_charges||0)||0;
      const initAdditions=[...parsedExtras];
      if(storedExtra>parsedExtraSum+0.01){
        initAdditions.push({
          id:"ext_rem_"+Date.now(),
          type:"Unloading Charges (Reimbursable)",
          amount:String(Math.round((storedExtra-parsedExtraSum)*100)/100),
          reason:"Added extra charge",
          source:"extra"
        });
      }
      const rawDet=tripObj?Math.max(Number(tripObj.detention_amount||0)||0,Number(tripObj.detention_charges||0)||0):0;
      const detAmt=(tripObj?(tripObj.detention_status==="manual_billable"&&rawDet>0?rawDet:0):(Number(l.detentionAmount||0)>0?Number(l.detentionAmount):0));
      if(detAmt>0){
        const detHrs=Number(tripObj?.detention_hours||0);
        const detRate=Number(tripObj?.detention_rate_per_hour||0);
        initAdditions.push({
          id:"det_"+Date.now(),
          type:"Detention / Halting Charges",
          amount:String(detAmt),
          reason:detHrs>0?(`${detHrs}h${detRate>0?` @ ₹${detRate}/hr`:""} (Trip Log Detention)`):"Trip Log Detention",
          source:"detention"
        });
      }
      const existingAddSum=initAdditions.reduce((acc,it)=>acc+(parseFloat(it.amount)||0),0);
      const initDeductions=jbcParseDeductionsFromRecord(l,tripObj);
      const existingDedSum=initDeductions.reduce((acc,it)=>acc+(parseFloat(it.amount)||0),0);
      const isPaidRec=l.calculatedStatus==="Paid"||l.status==="Paid";
      const splitPaidInit=jbcGetSplitPaidTotal(l.notes,tripObj);
      const tripFreightInit=Number(tripObj?.revenue||tripObj?.freight_amount||0);
      const totalReqAmt=Number(l.amount||l.revenue||0);
      const baseDue=tripFreightInit>0?Math.max(0,tripFreightInit-splitPaidInit):(isPaidRec?Math.max(0,totalReqAmt-existingAddSum):Math.max(0,totalReqAmt+existingDedSum-existingAddSum));
      setGrossAmt(baseDue);
      setDeductions(initDeductions);setAdditions(initAdditions);
      setIsManualAmt(Boolean(isPaidRec));setForceSettle(!1);setRevertReason("");
      setEditingSplitIdx(null);
      setSplitStage(isPaidRec?"Full Settlement":"Final Balance / POD");
      const initSplits=[];
      const rawNotesInit=String(l.notes||"");
      const reInit=/\[SPLIT_PAY:(\{[^\]]+\})\]/g;
      let mInit;
      while((mInit=reInit.exec(rawNotesInit))!==null){
        try{const obj=JSON.parse(mInit[1]);if(obj&&Number(obj.amount)>0)initSplits.push(obj);}catch(_){}
      }
      const advAmtInit=Number(tripObj?.advance_received_from_client||0);
      const advUtrInit=String(tripObj?.client_advance_utr||"").trim();
      if(advAmtInit>0&&initSplits.length===0){
        const alreadyListedInit=!1;
        if(!alreadyListedInit){
          initSplits.unshift({stage:"Advance / Loading",amount:advAmtInit,date:String(tripObj?.client_advance_date||tripObj?.date||"").split("T")[0],method:"Bank Transfer",utr:advUtrInit});
        }
      }
      setLocalSplits(initSplits);
      const rawNotesStr=String(l.notes||"");
      const splitTags=[...rawNotesStr.matchAll(/\[SPLIT_PAY:(\{[^\]]+\})\]/g)].map(m0=>{try{return JSON.parse(m0[1]);}catch(_){return null;}}).filter(Boolean);
      const lastSplit=splitTags.length>0?splitTags[splitTags.length-1]:null;
      const netMatch=rawNotesStr.match(/Net Amount Received:\s*Rs\.\s*([0-9,]+(?:\.[0-9]+)?)/i);
      const parsedNetNote=netMatch?parseFloat(netMatch[1].replace(/,/g,"")):0;
      const existingUtr=String(l.utr_number||tripObj?.client_balance_utr||(isPaidRec&&lastSplit?.utr?lastSplit.utr:"")||(rawNotesStr.match(/UTR[:\s#]*([A-Za-z0-9_-]+)/i)?.[1])||"").trim();
      const existingPayDate=(l.payment_date||tripObj?.client_balance_date||(isPaidRec&&lastSplit?.date?lastSplit.date:"")||"").split("T")[0]||new Date().toISOString().split("T")[0];
      const existingPaidAmt=isPaidRec?(Number(l.net_received_amount||0)>0?Number(l.net_received_amount):(parsedNetNote>0?parsedNetNote:Math.max(0,totalReqAmt-existingDedSum))):totalReqAmt;
      G({
        date:existingPayDate,
        amount:existingPaidAmt>0?String(existingPaidAmt):"",
        payment_method:l.payment_method||lastSplit?.method||"Bank Transfer",
        notes:"",
        ref:isPaidRec?existingUtr:""
      });
    }
  },[l,k]);

  const totalDeductions=deductions.reduce((sum,item)=>sum+(parseFloat(item.amount)||0),0);
  const totalAdditions=additions.reduce((sum,item)=>sum+(parseFloat(item.amount)||0),0);
  const tripObjForModalSync=l?.linkedTrip||l?.expand?.trip_id;
  const tripBaseFreightSync=Number(tripObjForModalSync?.revenue||tripObjForModalSync?.freight_amount||0);
  const paidSplitsSync=localSplits.reduce((acc,sp)=>acc+(Number(sp.amount)||0),0);
  const netExpected=tripBaseFreightSync>0?Math.max(0,tripBaseFreightSync+totalAdditions-paidSplitsSync-totalDeductions):Math.max(0,grossAmt+totalAdditions-totalDeductions);

  Qt.useEffect(()=>{
    if(!isManualAmt&&(grossAmt>0||totalAdditions>0)){
      G(prev=>({...prev,amount:String(netExpected)}));
    }
  },[netExpected,isManualAmt,grossAmt,totalAdditions]);

  const addDeduction=()=>{
    setDeductions(prev=>[...prev,{id:Date.now(),type:"Penalty - Late Delivery",amount:"",reason:""}]);
  };
  const removeDeduction=(id)=>{
    setDeductions(prev=>prev.filter(d=>d.id!==id));
  };
  const updateDeduction=(id,field,val)=>{
    setDeductions(prev=>prev.map(d=>d.id===id?{...d,[field]:val}:d));
  };

  const addAddition=()=>{setAdditions(prev=>[...prev,{id:Date.now(),type:"Unloading Charges (Reimbursable)",amount:"",reason:"",source:"extra"}]);};
  const removeAddition=(id)=>{setAdditions(prev=>prev.filter(a=>a.id!==id));};
  const updateAddition=(id,field,val)=>{setAdditions(prev=>prev.map(a=>a.id===id?{...a,[field]:val}:a));};
  const parsedReceived=parseFloat(h.amount)||0;
  const effectiveGross=tripBaseFreightSync>0?Math.max(0,tripBaseFreightSync+totalAdditions-paidSplitsSync):Math.max(0,grossAmt+totalAdditions);
  const editingSplitPrevAmt=editingSplitIdx!==null&&localSplits[editingSplitIdx]?(Number(localSplits[editingSplitIdx].amount)||0):0;
  const effectiveAvailableDue=effectiveGross+editingSplitPrevAmt;
  const isAmountFull=(Math.round((parsedReceived+totalDeductions)*100)>=Math.round(effectiveAvailableDue*100)&&(effectiveAvailableDue>0||grossAmt===0))||netExpected===0;
  const isFull=isAmountFull||forceSettle;
  const balanceRem=isFull?0:Math.max(0,effectiveAvailableDue-totalDeductions-parsedReceived);

  const buildNotesAndTripUpdates=()=>{
    const isDetItem=a=>a?.source==="detention"||/detention|halting/i.test(String(a?.type||""));
    const detItems=additions.filter(isDetItem);
    const extraItems=additions.filter(a=>!isDetItem(a));
    const detSum=detItems.reduce((s2,a)=>s2+(parseFloat(a.amount)||0),0);
    const extraSum=extraItems.reduce((s2,a)=>s2+(parseFloat(a.amount)||0),0);
    const cleanedBaseNotes=jbcStripExtraTagsFromNotes(l?.notes||"");
    const extraTagLines=extraItems
      .filter(a=>(parseFloat(a.amount)||0)>0)
      .map(a=>{
        const amt=parseFloat(a.amount)||0;
        return `[EXTRA_CHARGE:+${amt}] [${a.type}] +Rs. ${amt.toLocaleString("en-IN")}${a.reason?(" - "+a.reason):""}`;
      });
    return {detSum,extraSum,cleanedBaseNotes,extraTagLines};
  };

  const handleSaveDeductionsOnly=async()=>{
    if(!l)return;
    setSavingDed(!0);
    try{
      const ae=!l.id||String(l.id).startsWith("virt-"),
            g=l.linkedTrip?.id||l.expand?.trip_id?.id||(l.trip_id&&!String(l.trip_id).startsWith("TRIP-")&&!String(l.trip_id).startsWith("virt-")?l.trip_id:null),
            O=l.client_id||l.linkedTrip?.client_id||l.expand?.client_id?.id;
      const {detSum,extraSum,cleanedBaseNotes,extraTagLines}=buildNotesAndTripUpdates();
      const {munsiyanaSum,damageSum,tdsSum,otherDedSum,totalDedSum,dedTagLines,serializedJson}=jbcCategorizeDeductions(deductions);
      const cleanedBase=jbcStripDeductionTagsFromNotes(cleanedBaseNotes);
      const updatedNotes=[cleanedBase,...extraTagLines,...dedTagLines].filter(Boolean).join("\n");
      const newNetAmt=Math.max(0,grossAmt+totalAdditions-totalDedSum);
      if(g){
        try{
          await T.collection("trip_logs").update(g,{
            munsiyana:munsiyanaSum,
            tds_deducted_receivable:tdsSum,
            damage_deduction:damageSum,
            other_deductions:otherDedSum
          },{$autoCancel:!1});
        }catch(_){}
      }
      const prPatch={
        amount:Number(l.status==="Paid"?(effectiveGross||newNetAmt||1):(newNetAmt>0?newNetAmt:(effectiveGross||1))),
        notes:updatedNotes,
        munsiyana_deduction:munsiyanaSum,
        damage_deduction:damageSum,
        tds_deduction:tdsSum,
        other_deductions:otherDedSum,
        total_deductions:totalDedSum,
        deductions_json:serializedJson
      };
      if(ae){
        if(g){
          const reqBody={
            trip_id:g,
            request_date:l.request_date?new Date(l.request_date).toISOString():new Date().toISOString(),
            due_date:l.due_date?new Date(l.due_date).toISOString():new Date().toISOString(),
            status:l.status||"Pending",
            ...prPatch
          };
          if(O)reqBody.client_id=O;
          await T.collection("payment_requests").create(reqBody,{$autoCancel:!1});
        }
      }else{
        await T.collection("payment_requests").update(l.id,prPatch,{$autoCancel:!1});
      }
      f.success("Deductions saved! (Munsiyana: Rs. "+munsiyanaSum.toLocaleString("en-IN")+", Damage: Rs. "+damageSum.toLocaleString("en-IN")+", TDS: Rs. "+tdsSum.toLocaleString("en-IN")+")");
      ee&&ee();
      C();
    }catch(err){
      console.error("Save deductions error:",err);
      f.error("Failed to save deductions: "+(err?.message||"Unknown error"));
    }finally{
      setSavingDed(!1);
    }
  };
  const handleSaveExpensesOnly=async()=>{
    if(!l)return;
    setSavingExp(!0);
    try{
      const ae=!l.id||String(l.id).startsWith("virt-"),
            g=l.linkedTrip?.id||l.expand?.trip_id?.id||(l.trip_id&&!String(l.trip_id).startsWith("TRIP-")&&!String(l.trip_id).startsWith("virt-")?l.trip_id:null),
            O=l.client_id||l.linkedTrip?.client_id||l.expand?.client_id?.id;
      const {detSum,extraSum,cleanedBaseNotes,extraTagLines}=buildNotesAndTripUpdates();
      const {totalDedSum,dedTagLines:curDedTagLines}=jbcCategorizeDeductions(deductions);
      const cleanedBaseNotesNoDed=jbcStripDeductionTagsFromNotes(cleanedBaseNotes);
      const updatedNotes=[cleanedBaseNotesNoDed,...extraTagLines,...curDedTagLines].filter(Boolean).join("\n");
      const newNetAmt=Math.max(0,effectiveGross-totalDedSum);
      if(g){
        const tripPatch={
          detention_amount:detSum,
          detention_charges:detSum,
          detention_status:detSum>0?"manual_billable":"none",
          extra_charges:extraSum
        };
        await T.collection("trip_logs").update(g,tripPatch,{$autoCancel:!1});
      }
      if(ae){
        if(g){
          const reqBody={
            trip_id:g,
            amount:Number(newNetAmt>0?newNetAmt:(effectiveGross||1)),
            request_date:l.request_date?new Date(l.request_date).toISOString():new Date().toISOString(),
            due_date:l.due_date?new Date(l.due_date).toISOString():new Date().toISOString(),
            status:"Pending",
            notes:updatedNotes
          };
          if(O)reqBody.client_id=O;
          await T.collection("payment_requests").create(reqBody,{$autoCancel:!1});
        }
      }else{
        await T.collection("payment_requests").update(l.id,{
          amount:Number(l.status==="Paid"?(effectiveGross||newNetAmt||1):(newNetAmt>0?newNetAmt:(effectiveGross||1))),
          notes:updatedNotes
        },{$autoCancel:!1});
      }
      f.success("Added expenses & detention charges updated!");
      ee?.();
      C?.();
    }catch(err){
      console.error("Failed to update added expenses:",err);
      f.error("Failed to save added expenses");
    }finally{
      setSavingExp(!1);
    }
  };

  const te=async _=>{
    if(_.preventDefault(),!h.payment_method){
      f.error("Please select a payment method");
      return;
    }
    X(!0);
    try{
      const ae=!l.id||String(l.id).startsWith("virt-"),
            g=l.linkedTrip?.id||l.expand?.trip_id?.id||(l.trip_id&&!String(l.trip_id).startsWith("TRIP-")&&!String(l.trip_id).startsWith("virt-")?l.trip_id:null),
            O=l.client_id||l.linkedTrip?.client_id||l.expand?.client_id?.id;
      const {detSum,extraSum,cleanedBaseNotes,extraTagLines}=buildNotesAndTripUpdates();

      const {munsiyanaSum,damageSum,tdsSum,otherDedSum,totalDedSum,dedTagLines,serializedJson}=jbcCategorizeDeductions(deductions);
      let dedLines=[];
      if(totalDedSum>0){
        dedLines.push(`• Deductions & Penalties: -Rs. ${totalDedSum.toLocaleString("en-IN")}`);
        deductions.forEach(d=>{
          const a=parseFloat(d.amount)||0;
          if(a>0){
            dedLines.push(`  ↳ [${d.type}] Rs. ${a.toLocaleString("en-IN")}${d.reason?` - ${d.reason}`:""}`);
          }
        });
      }

      let addLines=[];
      if(totalAdditions>0){
        addLines.push(`• Additions & Reimbursements: +Rs. ${totalAdditions.toLocaleString("en-IN")}`);
        extraTagLines.forEach(t=>addLines.push("  ↳ "+t));
        if(detSum>0)addLines.push(`  ↳ [Detention / Halting Charges] Rs. ${detSum.toLocaleString("en-IN")}`);
      }
      const settlementNote=[
        `[SETTLEMENT RECORDED ${h.date}]`,
        `• Stage: ${splitStage}`,
        `• Base Freight Bill: Rs. ${grossAmt.toLocaleString("en-IN")}`,
        ...addLines,
        ...dedLines,
        `• Net Amount Received: Rs. ${parsedReceived.toLocaleString("en-IN")} via ${h.payment_method}`,
        h.ref?`• Reference / UTR: ${h.ref}`:null,
        `• Status: ${isFull?"Fully Settled":`Partially Paid (Rs. ${balanceRem.toLocaleString("en-IN")} balance)`}`,
        h.notes?`• Remarks: ${h.notes}`:null
      ].filter(Boolean).join("\n");
      const splitObj={stage:splitStage,amount:parsedReceived,date:h.date,method:h.payment_method,utr:h.ref?.trim()||"",bank:bsBankLabel||""};
      let nextSplitsList=[...localSplits];
      if(editingSplitIdx!==null&&editingSplitIdx>=0&&editingSplitIdx<nextSplitsList.length){
        nextSplitsList[editingSplitIdx]=splitObj;
      }else if(parsedReceived>0){
        if(l.calculatedStatus==="Paid"||l.status==="Paid"){
          const fullIdx=nextSplitsList.findIndex(x=>/full\s*settlement/i.test(String(x.stage||"")));
          if(fullIdx>=0)nextSplitsList[fullIdx]=splitObj;
          else nextSplitsList.push(splitObj);
        }else{
          nextSplitsList.push(splitObj);
        }
      }
      const nextPaidSum=nextSplitsList.reduce((acc,sp)=>acc+(Number(sp.amount)||0),0);
      const nextSplitTags=nextSplitsList.filter(sp=>Number(sp.amount)>0).map(sp=>`[SPLIT_PAY:${JSON.stringify(sp)}]`).join("\n");
      const splitTag=nextSplitTags;

      let anySaved=!1;
      if(g)try{
        const tripRec=l.linkedTrip||l.expand?.trip_id||{};
        const tripUpdate={
          client_payment_status:isFull?"received":"pending",
          detention_amount:detSum,
          detention_charges:detSum,
          detention_status:detSum>0?"manual_billable":"none",
          extra_charges:extraSum,
          advance_received_from_client:nextPaidSum
        };
        if(h.ref?.trim())tripUpdate.client_balance_utr=h.ref.trim();
        if(h.date)tripUpdate.client_balance_date=h.date;
        tripUpdate.munsiyana=munsiyanaSum;
        tripUpdate.damage_deduction=damageSum;
        tripUpdate.tds_deducted_receivable=tdsSum;
        tripUpdate.other_deductions=otherDedSum;
        await T.collection("trip_logs").update(g,tripUpdate,{$autoCancel:!1});
        anySaved=!0;
      }catch(W){console.warn("Trip log update notice:",W)}

      const xe=l.request_date?new Date(l.request_date).toISOString():new Date().toISOString(),
            pe=l.due_date?new Date(l.due_date).toISOString():new Date().toISOString();
      const nextPrStatus=isFull?"Paid":(l.status==="Overdue"?"Overdue":"Pending");
      const auditLine=`[AUDIT: ${isEditingPaid?"Edited Settlement":"Recorded Payment"} at ${new Date().toISOString()} | Rs.${parsedReceived} | ${h.payment_method}${h.ref?.trim()?` | UTR:${h.ref.trim()}`:""}]`;
      let prSaved=!1,prErrMsg="";
      const safePrAmt=isFull?Number(effectiveGross||parsedReceived||1):Math.max(0.01,Number(balanceRem||0));

      if(ae){
        if(g)try{
          const W={
            trip_id:g,
            amount:safePrAmt,
            request_date:xe,
            due_date:pe,
            status:nextPrStatus,
            payment_method:h.payment_method,
            payment_date:h.date,
            utr_number:h.ref?.trim()||"",
            munsiyana_deduction:munsiyanaSum,
            damage_deduction:damageSum,
            tds_deduction:tdsSum,
            other_deductions:otherDedSum,
            total_deductions:totalDedSum,
            deductions_json:serializedJson,
            net_received_amount:parsedReceived,
            notes:[settlementNote,splitTag,auditLine,...dedTagLines].filter(Boolean).join("\n")
          };
          O&&(W.client_id=O);
          await T.collection("payment_requests").create(W,{$autoCancel:!1});
          anySaved=!0;prSaved=!0;
        }catch(W){prErrMsg=W?.message||"Failed to create payment request";console.warn("Payment request create notice:",W)}
      }else try{
        let baseNoDed=jbcStripDeductionTagsFromNotes(cleanedBaseNotes).split(/\r?\n/).filter(ln=>!ln.trim().startsWith("[SPLIT_PAY:")).join("\n").trim();
        const combinedNotes=[baseNoDed,settlementNote,splitTag,auditLine,...dedTagLines].filter(Boolean).join("\n");
        const prPatch={
          status:nextPrStatus,
          payment_method:h.payment_method,
          payment_date:h.date,
          utr_number:h.ref?.trim()||"",
          munsiyana_deduction:munsiyanaSum,
          damage_deduction:damageSum,
          tds_deduction:tdsSum,
          other_deductions:otherDedSum,
          total_deductions:totalDedSum,
          deductions_json:serializedJson,
          net_received_amount:parsedReceived,
          notes:combinedNotes,
          amount:safePrAmt
        };
        await T.collection("payment_requests").update(l.id,prPatch,{$autoCancel:!1});
        anySaved=!0;prSaved=!0;
      }catch(W){prErrMsg=W?.message||"Failed to update payment request";console.warn("Payment request update notice:",W)}
      if((g||!ae)&&!prSaved)throw new Error(prErrMsg||"Could not save payment request to server");
      try{
        if(parsedReceived>0){
          const refKey=l.id&&!String(l.id).startsWith("virt-")?l.id:g;
          const cleanUtr=h.ref?.trim()||"";
          const cbDesc=`Client Collection (${splitStage}): ${l?.expand?.client_id?.client_name||l?.client_name||"Client"} - ${l?.expand?.trip_id?.trip_id||l?.trip_id||""}${cleanUtr?` (UTR: ${cleanUtr})`:""}`;
          const cbFilter=cleanUtr
            ?`reference_id = "${refKey}" && transaction_type = "cash_in" && description ~ "${cleanUtr.replace(/"/g,'\\"')}"`
            :`reference_id = "${refKey}" && transaction_type = "cash_in"`;
          const existingCb=refKey?await T.collection("cashbook").getFullList({filter:cbFilter,$autoCancel:!1}).catch(()=>[]):[];
          const cbPayload={transaction_type:"cash_in",amount:parsedReceived,category:"Freight Collection",description:cbDesc,payment_method:h.payment_method,reference_id:refKey||"",reference_type:"payment_requests",date:h.date?`${h.date} 12:00:00.000Z`:new Date().toISOString(),status:"Completed"};
          if(existingCb.length>0)await T.collection("cashbook").update(existingCb[0].id,cbPayload,{$autoCancel:!1});
          else await T.collection("cashbook").create(cbPayload,{$autoCancel:!1});
        }
      }catch(cbErr){console.warn("Cashbook sync notice:",cbErr);}
      if(!anySaved)throw new Error("Could not save payment status to server");

      const re=l?.expand?.client_id?.client_name||l?.client_name||"Valued Client",
            J=(l?.expand?.client_id?.phone||l?.phone||"").replace(/[^0-9]/g,""),
            d=J.length===10?`91${J}`:J,
            x=l?.trip_id||l?.id||"N/A",
            D=Number(parsedReceived||0).toLocaleString("en-IN"),
            I=h.payment_method||"Bank Transfer";

      let dedWaText="";
      if(deductions.length>0){
        dedWaText=`\n• *Deductions & Penalties:* -₹${totalDeductions.toLocaleString("en-IN")}\n`+
          deductions.filter(item=>(parseFloat(item.amount)||0)>0)
            .map(item=>`   ↳ ${item.type}: ₹${Number(item.amount).toLocaleString("en-IN")}${item.reason?` (${item.reason})`:""}`)
            .join("\n");
      }

      let addWaText="";
      if(additions.length>0&&totalAdditions>0){
        addWaText=`\n• *Additions & Reimbursements:* +₹${totalAdditions.toLocaleString("en-IN")}\n`+
          additions.filter(item=>(parseFloat(item.amount)||0)>0)
            .map(item=>`   ↳ ${item.type}: +₹${Number(item.amount).toLocaleString("en-IN")}${item.reason?` (${item.reason})`:""}`)
            .join("\n");
      }
      const ye=`✅ *JAI BHAVANI CARGO - PAYMENT RECEIPT & SETTLEMENT*\n\nDear *${re}*,\n\nWe have recorded payment for your freight shipment.\n\n📌 *Settlement Details:*\n• Trip / LR: *${x}*\n• Base Freight: *₹${grossAmt.toLocaleString("en-IN")}*${addWaText}${dedWaText}\n• *Net Amount Received: ₹${D}*\n• Payment Date: *${h.date}*\n• Payment Method: *${I}*\n`+(h.ref?`• Reference: *${h.ref}*\n`:"")+`• Settlement: *${isFull?"Fully Settled":`Partially Settled (Pending: ₹${balanceRem.toLocaleString("en-IN")})`}*\n\nThank you for your business!\n*Jai Bhavani Cargo & Logistics*\n📞 Support: +91 9876543210`;

      f.success(isFull?"Payment marked as received!":"Partial payment recorded!",{
        action:d?{
          label:"💬 Share Receipt",
          onClick:()=>{window.open(`https://wa.me/${d}?text=${encodeURIComponent(ye)}`,"_blank")}
        }:void 0
      });
      ee?.();
      C();
    }catch(ae){
      console.error("Error marking payment as paid:",ae);
      f.error("Failed to update payment status");
    }finally{
      X(!1);
    }
  };
  const handleRevertToUnpaid=async()=>{
    if(!l)return;
    const reason=(revertReason||"").trim()||"Payment entry reversed for correction";
    if(!window.confirm(`Revert this payment back to Unpaid/Pending? Reason: ${reason}\n\nThis will reverse the Cashbook credit and mark the trip unpaid.`))return;
    setReverting(!0);
    try{
      const g=l.linkedTrip?.id||l.expand?.trip_id?.id||(l.trip_id&&!String(l.trip_id).startsWith("TRIP-")&&!String(l.trip_id).startsWith("virt-")?l.trip_id:null);
      const isOverdue=l.due_date&&new Date(l.due_date)<new Date();
      const targetLabel=isOverdue?"Overdue":"Pending";
      const auditLine=`[AUDIT: Reverted from ${l.calculatedStatus||l.status} to ${targetLabel} at ${new Date().toISOString()} — Reason: ${reason}]`;
      const updatedNotes=[String(l.notes||"").trim(),auditLine].filter(Boolean).join("\n");
      if(l.id&&!String(l.id).startsWith("virt-")){
        await T.collection("payment_requests").update(l.id,{
          status:"Pending",
          net_received_amount:0,
          utr_number:"",
          amount:Number(effectiveGross||l.amount||0),
          notes:updatedNotes
        },{$autoCancel:!1});
      }
      if(g){
        await T.collection("trip_logs").update(g,{
          client_payment_status:"pending",
          client_balance_status:"Pending",
          client_balance_utr:""
        },{$autoCancel:!1}).catch(()=>{});
      }
      try{
        const ids=[l.id,g].filter(Boolean).map(x0=>`reference_id = "${x0}"`).join(" || ");
        if(ids){
          const cbRows=await T.collection("cashbook").getFullList({filter:`(${ids}) && transaction_type = "cash_in"`,$autoCancel:!1}).catch(()=>[]);
          for(const row of cbRows){
            if(/Collection|Payment|Balance|Advance/i.test(String(row.category||row.description||""))){
              await T.collection("cashbook").delete(row.id,{$autoCancel:!1}).catch(()=>{});
            }
          }
        }
      }catch{}
      f.success(`Reverted to ${targetLabel}! Cashbook & Trip Logs synced.`);
      ee?.();
      C();
    }catch(err){
      console.error("Revert error:",err);
      f.error(err?.message||"Failed to revert payment status");
    }finally{
      setReverting(!1);
    }
  };

  const ADD_TYPES=[
    {v:"Unloading Charges (Reimbursable)",l:"📦 Unloading / Hamali Charges (Reimbursable)"},
    {v:"Loading / Hamali Charges",l:"🏗️ Loading / Hamali Charges"},
    {v:"Detention / Halting Charges",l:"⏱️ Detention / Halting Charges"},
    {v:"Extra Drop / Multi-Point",l:"📍 Extra Drop / Route Deviation"},
    {v:"Toll / Permit / Misc",l:"🛣️ Toll / Border Permit / Misc"},
    {v:"Other Addition",l:"➕ Other Reimbursable Charge"}
  ];
  const DED_TYPES=[
    {v:"Munsiyana",l:"🧾 Munsiyana"},
    {v:"Goods Damage",l:"💥 Goods Damage"},
    {v:"Goods Shortage",l:"📦 Goods Shortage"},
    {v:"TDS (194C)",l:"📑 TDS Deduction (Sec 194C 1%/2%)"},
    {v:"Penalty - Late Delivery",l:"🚨 Penalty (Late Delivery / Delay)"},
    {v:"Detention / Halting",l:"⏱️ Detention / Unloading Deduction"},
    {v:"Fuel / Toll Adjustment",l:"⛽ Fuel / Toll Adjustment"},
    {v:"Other Deduction",l:"✏️ Other Custom Deduction"}
  ];

  const tripObjForModal=l?.linkedTrip||l?.expand?.trip_id||{};
  const tripCodeBadge=tripObjForModal?.trip_id||l?.trip_id||"-";
  const lrBadge=tripObjForModal?.lr_number||"";
  const clientRefBadge=tripObjForModal?.client_trip_id||"";
  const routeBadge=tripObjForModal?.origin?`${tripObjForModal.origin} ➔ ${tripObjForModal.destination||""}`:(tripObjForModal?.route||"");
  const advAlready=Number(tripObjForModal?.advance_received_from_client||0);
  const baseTripFreight=Number(tripObjForModal?.revenue||tripObjForModal?.freight_amount||0)||(grossAmt+advAlready);
  const totalFreightValue=baseTripFreight+totalAdditions;
  const priorPaidTotal=localSplits.reduce((acc,sp)=>acc+(Number(sp.amount)||0),0);
  const fullTripGross=totalFreightValue;

  const findSplitIdxByStage=(stageLabel)=>{
    if(/loading|advance/i.test(stageLabel))return localSplits.findIndex(sp=>/loading|advance/i.test(String(sp.stage||"")));
    if(/soft\s*pod/i.test(stageLabel))return localSplits.findIndex(sp=>/soft\s*pod/i.test(String(sp.stage||"")));
    if(/hard\s*pod/i.test(stageLabel))return localSplits.findIndex(sp=>/hard\s*pod/i.test(String(sp.stage||"")));
    if(/final\s*balance|full\s*settlement/i.test(stageLabel))return localSplits.findIndex(sp=>/final\s*balance|full\s*settlement/i.test(String(sp.stage||"")));
    return -1;
  };

  const startEditSplit=(idx)=>{
    const sp=localSplits[idx];
    if(!sp)return;
    setEditingSplitIdx(idx);
    setSplitStage(sp.stage||"Final Balance / POD");
    setIsManualAmt(!0);
    G({
      date:String(sp.date||"").split("T")[0]||new Date().toISOString().split("T")[0],
      amount:String(sp.amount||""),
      payment_method:sp.method||"Bank Transfer",
      notes:"",
      ref:sp.utr||""
    });
    if(sp.bank)setBsBankLabel(sp.bank);
  };

  const cancelEditSplit=()=>{
    setEditingSplitIdx(null);
    setIsManualAmt(!1);
    G(prev=>({...prev,amount:String(netExpected),ref:""}));
  };

  const handleDeleteSplit=async(idx)=>{
    if(!l||savingSplitOp)return;
    setSavingSplitOp(!0);
    try{
      const nextSplits=localSplits.filter((_,i2)=>i2!==idx);
      const nextPaidSum=nextSplits.reduce((acc,sp)=>acc+(Number(sp.amount)||0),0);
      const g=l.linkedTrip?.id||l.expand?.trip_id?.id||(l.trip_id&&!String(l.trip_id).startsWith("TRIP-")&&!String(l.trip_id).startsWith("virt-")?l.trip_id:null);
      const newPending=Math.max(0,totalFreightValue-nextPaidSum-totalDeductions);
      const isNowFull=totalFreightValue>0&&newPending<=0;
      if(g){
        const tripPatch={advance_received_from_client:nextPaidSum,client_payment_status:isNowFull?"received":"pending"};
        if(idx===0){tripPatch.client_advance_utr=nextSplits[0]?.utr||"";}
        await T.collection("trip_logs").update(g,tripPatch,{$autoCancel:!1});
      }
      if(l.id&&!String(l.id).startsWith("virt-")){
        const baseNotesClean=String(l.notes||"").split(/\r?\n/).filter(ln=>!ln.trim().startsWith("[SPLIT_PAY:")).join("\n").trim();
        const nextTags=nextSplits.filter(sp=>Number(sp.amount)>0).map(sp=>`[SPLIT_PAY:${JSON.stringify(sp)}]`).join("\n");
        const updatedNotes=[baseNotesClean,nextTags].filter(Boolean).join("\n");
        const nextPrAmt=isNowFull?Math.max(1,totalFreightValue):Math.max(0.01,newPending);
        const nextPrSt=isNowFull?"Paid":(l.status==="Overdue"?"Overdue":"Pending");
        await T.collection("payment_requests").update(l.id,{
          notes:updatedNotes,
          amount:nextPrAmt,
          status:nextPrSt
        },{$autoCancel:!1});
        l.notes=updatedNotes;
        l.amount=nextPrAmt;
        l.status=nextPrSt;
      }
      if(l.linkedTrip){l.linkedTrip.advance_received_from_client=nextPaidSum;l.linkedTrip.client_payment_status=isNowFull?"received":"pending";if(idx===0)l.linkedTrip.client_advance_utr=nextSplits[0]?.utr||"";}
      if(l.expand&&l.expand.trip_id){l.expand.trip_id.advance_received_from_client=nextPaidSum;l.expand.trip_id.client_payment_status=isNowFull?"received":"pending";if(idx===0)l.expand.trip_id.client_advance_utr=nextSplits[0]?.utr||"";}
      setLocalSplits(nextSplits);
      setGrossAmt(Math.max(0,baseTripFreight-nextPaidSum));
      if(editingSplitIdx===idx)cancelEditSplit();
      else if(editingSplitIdx!==null&&editingSplitIdx>idx)setEditingSplitIdx(editingSplitIdx-1);
      f.success("Payment entry deleted & balance recalculated");
      ee&&ee();
    }catch(err){
      console.error("Delete split error:",err);
      f.error("Failed to delete payment entry: "+(err?.message||"Error"));
    }finally{
      setSavingSplitOp(!1);
    }
  };

  const applySplitPreset=(stageLabel,pct)=>{
    const existingIdx=findSplitIdxByStage(stageLabel);
    if(existingIdx>=0){
      startEditSplit(existingIdx);
      return;
    }
    setEditingSplitIdx(null);
    setSplitStage(stageLabel);
    if(pct===null){
      setIsManualAmt(!1);
      G(prev=>({...prev,amount:String(netExpected),ref:""}));
    }else{
      const calc=Math.round(fullTripGross*pct);
      setIsManualAmt(!0);
      G(prev=>({...prev,amount:String(Math.min(calc,netExpected>0?netExpected:calc)),ref:""}));
    }
  };

  return e.jsx(Re,{open:k,onOpenChange:_=>!_&&!p&&!savingExp&&C(),children:e.jsxs(Me,{className:"w-[95vw] max-w-5xl max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 shadow-2xl",children:[
    /* Fixed Header (Edit Trip Log Style) */
    e.jsxs(Le,{className:"px-6 py-4 border-b border-slate-800 bg-slate-950/95 flex flex-row items-center justify-between gap-4 shrink-0 text-left",children:[
      e.jsxs("div",{className:"min-w-0 space-y-1",children:[
        e.jsx(qe,{className:"text-lg sm:text-xl font-extrabold font-heading text-white tracking-tight",children:"Receive Payment & Settlement"}),
        e.jsxs(Ee,{className:"text-xs text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5",children:[
          e.jsx("span",{className:"font-bold text-slate-200",children:l?.expand?.client_id?.client_name||l?.client_name||"Client"}),
          routeBadge&&e.jsxs("span",{className:"text-cyan-300 font-medium",children:["• ",routeBadge]}),
          lrBadge&&e.jsxs("span",{className:"font-mono text-amber-300",children:["• LR: ",lrBadge]}),
          clientRefBadge&&e.jsxs("span",{className:"font-mono text-sky-300",children:["• Client ID: ",clientRefBadge]})
        ]})
      ]}),
      e.jsxs("div",{className:"flex items-center gap-3 shrink-0",children:[
        e.jsxs("div",{className:"px-3.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-right",children:[
          e.jsx("span",{className:"block text-[9px] font-bold uppercase tracking-wider text-slate-400",children:"TRIP ID"}),
          e.jsx("span",{className:"font-mono font-extrabold text-sm text-white",children:tripCodeBadge})
        ]}),
        e.jsxs("div",{className:"hidden sm:block px-3.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-right",children:[
          e.jsx("span",{className:"block text-[9px] font-bold uppercase tracking-wider text-emerald-400",children:"NET DUE"}),
          e.jsxs("span",{className:"font-mono font-extrabold text-sm text-emerald-300",children:["₹",netExpected.toLocaleString("en-IN")]})
        ]})
      ]})
    ]}),

    /* Scrollable 2-Column Body */
    e.jsxs("form",{id:"mark-paid-form",onSubmit:te,className:"flex-1 overflow-y-auto p-5 sm:p-6 space-y-5",children:[
      /* Section 1: Simple Financial Breakdown & 1st Transaction History */
      e.jsxs("div",{className:"rounded-2xl border border-slate-800 bg-slate-900/50 p-4 sm:p-5 space-y-4",children:[
        e.jsxs("div",{className:"grid grid-cols-2 lg:grid-cols-4 gap-3",children:[
          e.jsxs("div",{className:"rounded-xl bg-slate-950/90 border border-slate-800 p-3",children:[
            e.jsx("p",{className:"text-[10px] font-bold uppercase tracking-wider text-slate-400",children:"Total Freight Value"}),
            e.jsxs("p",{className:"text-lg sm:text-xl font-black font-mono text-white mt-0.5",children:["₹",totalFreightValue.toLocaleString("en-IN")]}),
            totalAdditions>0&&e.jsxs("p",{className:"text-[10px] text-cyan-400 mt-0.5",children:["Base ₹",baseTripFreight.toLocaleString("en-IN")," + Charges ₹",totalAdditions.toLocaleString("en-IN")]})
          ]}),
          e.jsxs("div",{className:"rounded-xl bg-emerald-950/25 border border-emerald-500/25 p-3",children:[
            e.jsx("p",{className:"text-[10px] font-bold uppercase tracking-wider text-emerald-400",children:splitHistory.length>1?"Paid Earlier (Splits)":"1st Transaction (Paid)"}),
            e.jsxs("p",{className:"text-lg sm:text-xl font-black font-mono text-emerald-300 mt-0.5",children:["₹",priorPaidTotal.toLocaleString("en-IN")]}),
            e.jsx("p",{className:"text-[10px] text-slate-400 mt-0.5",children:localSplits.length>0?`${localSplits.length} recorded payment(s)`:"No prior payment"})
          ]}),
          e.jsxs("div",{className:"rounded-xl bg-rose-950/20 border border-rose-500/25 p-3",children:[
            e.jsx("p",{className:"text-[10px] font-bold uppercase tracking-wider text-rose-400",children:"Deductions"}),
            e.jsxs("p",{className:"text-lg sm:text-xl font-black font-mono text-rose-300 mt-0.5",children:["-₹",totalDeductions.toLocaleString("en-IN")]}),
            e.jsx("p",{className:"text-[10px] text-slate-400 mt-0.5",children:deductions.length>0?`${deductions.length} deduction(s)`:"None applied"})
          ]}),
          e.jsxs("div",{className:"rounded-xl bg-amber-950/25 border border-amber-500/30 p-3",children:[
            e.jsx("p",{className:"text-[10px] font-bold uppercase tracking-wider text-amber-400",children:"Pending Balance"}),
            e.jsxs("p",{className:"text-lg sm:text-xl font-black font-mono text-amber-300 mt-0.5",children:["₹",netExpected.toLocaleString("en-IN")]}),
            e.jsx("p",{className:"text-[10px] text-slate-400 mt-0.5",children:"Freight - Paid - Deductions"})
          ]})
        ]}),

        /* Recorded Transactions / 1st Transaction Details */
        localSplits.length>0&&e.jsxs("div",{className:"rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden",children:[
          e.jsx("div",{className:"px-3.5 py-2 bg-slate-900/90 border-b border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400",children:`1st & Prior Transaction Details (${localSplits.length})`}),
          e.jsx("div",{className:"divide-y divide-slate-800/60",children:localSplits.map((sp,idx)=>e.jsxs("div",{key:idx,className:"px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs "+(editingSplitIdx===idx?"bg-cyan-950/30 ring-1 ring-inset ring-cyan-500/40":""),children:[
            e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[
              e.jsxs("span",{className:"px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 font-mono font-bold text-[10px]",children:["#",idx+1]}),
              e.jsx("span",{className:"px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold text-[10px]",children:sp.stage||"1st Payment"}),
              e.jsx("span",{className:"text-slate-300 font-mono text-[11px]",children:sp.date||"—"}),
              e.jsx("span",{className:"text-slate-400 text-[11px]",children:sp.method||""})
            ]}),
            e.jsxs("div",{className:"flex items-center gap-2",children:[
              sp.utr?e.jsxs("span",{className:"px-2.5 py-0.5 rounded-md bg-slate-900 border border-cyan-500/30 font-mono text-[11px] text-cyan-300 font-semibold",children:["UTR: ",sp.utr]}):e.jsx("span",{className:"text-[11px] text-amber-400 font-semibold",children:"No UTR recorded"}),
              e.jsxs("span",{className:"font-mono font-extrabold text-sm text-emerald-400",children:["₹",Number(sp.amount||0).toLocaleString("en-IN")]}),
              e.jsx("button",{type:"button",onClick:()=>startEditSplit(idx),disabled:savingSplitOp,title:"Edit this payment / UTR",className:"px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold cursor-pointer",children:"✏️ Edit"}),
              e.jsx("button",{type:"button",onClick:()=>handleDeleteSplit(idx),disabled:savingSplitOp,title:"Delete this payment entry",className:"px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[10px] font-bold cursor-pointer",children:"🗑️"})
            ]})
          ]}))})
        ]}),

        /* Quick Split Stage Presets */
        e.jsxs("div",{className:"flex flex-wrap items-center gap-2 pt-1",children:[
          e.jsx("span",{className:"text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1",children:"Quick Split:"}),
          [
            {label:"Loading Advance (80%)",pct:0.80,cls:"bg-blue-500/15 border-blue-500/35 text-blue-300 hover:bg-blue-500/25"},
            {label:"Soft POD Upload (10%)",pct:0.10,cls:"bg-cyan-500/15 border-cyan-500/35 text-cyan-300 hover:bg-cyan-500/25"},
            {label:"Hard POD Receiving (10%)",pct:0.10,cls:"bg-purple-500/15 border-purple-500/35 text-purple-300 hover:bg-purple-500/25"},
            {label:"Final Balance / POD",pct:null,cls:"bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25"}
          ].map(opt=>{
            const hitIdx=findSplitIdxByStage(opt.label);
            const hitAmt=hitIdx>=0?(Number(localSplits[hitIdx]?.amount)||0):0;
            return e.jsxs("button",{
              type:"button",
              onClick:()=>applySplitPreset(opt.label,opt.pct),
              className:"px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer flex items-center gap-1.5 "+(splitStage===opt.label?"ring-2 ring-white/50 "+opt.cls:opt.cls+" opacity-85"),
              children:[opt.label,hitAmt>0&&e.jsxs("span",{className:"px-1.5 py-0.2 rounded bg-black/30 text-[10px] font-mono text-emerald-300",children:["✓ ₹",hitAmt.toLocaleString("en-IN")]})]
            },opt.label);
          })
        ]})
      ]}),

      /* Section 2: 2-Column Workspace */
      e.jsxs("div",{className:"grid grid-cols-1 lg:grid-cols-2 gap-5 items-start",children:[
        /* Left Card: Remittance & Unique UTR Details */
        e.jsxs("div",{className:"rounded-2xl border border-slate-800 bg-slate-900/50 p-4 sm:p-5 space-y-4",children:[
          e.jsxs("div",{className:"pb-2 border-b border-slate-800/80 flex items-center justify-between gap-2",children:[
            e.jsxs("div",{children:[
              e.jsx("h3",{className:"text-sm font-bold text-white",children:editingSplitIdx!==null?`✏️ Editing Payment #${editingSplitIdx+1} (${splitStage})`:"💰 Current Remittance & Unique UTR"}),
              e.jsx("p",{className:"text-[11px] text-slate-400",children:editingSplitIdx!==null?"Update the amount, UTR, or date for this entry without creating a duplicate.":"Enter the bank/UPI details and unique UTR for this split payment."})
            ]}),
            editingSplitIdx!==null&&e.jsx("button",{type:"button",onClick:cancelEditSplit,className:"px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer shrink-0",children:"Cancel Edit"})
          ]}),

          e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 gap-3",children:[
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx(z,{className:"text-xs font-semibold text-slate-300",children:"Payment Stage"}),
              e.jsx(ue,{type:"text",className:"h-9 text-xs bg-slate-950 border-slate-700 text-white font-semibold",value:splitStage,onChange:_=>setSplitStage(_.target.value),placeholder:"e.g. Soft POD Upload (10%)"})
            ]}),
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx(z,{htmlFor:"date",className:"text-xs font-semibold text-slate-300",children:"Payment Date"}),
              e.jsx(ue,{id:"date",type:"date",required:!0,className:"h-9 text-xs bg-slate-950 border-slate-700 text-white",value:h.date,onChange:_=>G({...h,date:_.target.value})})
            ]})
          ]}),

          e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 gap-3",children:[
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx(z,{className:"text-xs font-semibold text-slate-300",children:"Payment Method"}),
              e.jsxs(De,{required:!0,value:h.payment_method,onValueChange:_=>G({...h,payment_method:_}),children:[
                e.jsx(Pe,{className:"h-9 text-xs bg-slate-950 border-slate-700 text-white",children:e.jsx(Ie,{placeholder:"Select method"})}),
                e.jsxs(Te,{children:[
                  e.jsx(M,{value:"Bank Transfer",children:"Bank Transfer (NEFT/RTGS)"}),
                  e.jsx(M,{value:"UPI",children:"UPI / QR"}),
                  e.jsx(M,{value:"Cash",children:"Cash"}),
                  e.jsx(M,{value:"Check",children:"Cheque"}),
                  e.jsx(M,{value:"Card",children:"Card"})
                ]})
              ]})
            ]}),
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx(z,{htmlFor:"ref",className:"text-xs font-semibold text-cyan-300",children:"Unique UTR / Reference #"}),
              e.jsx(ue,{id:"ref",placeholder:"e.g. AXISCN1572518046",className:"h-9 text-xs font-mono bg-slate-950 border-cyan-500/40 text-white",value:h.ref,onChange:_=>G({...h,ref:_.target.value})})
            ]})
          ]}),

          bsPayAccs.length>0&&e.jsxs("div",{className:"space-y-1",children:[
            e.jsx(z,{className:"text-xs font-semibold text-slate-300",children:"Credited To (Our Bank / UPI Account)"}),
            e.jsx("select",{value:bsBankLabel,onChange:_=>setBsBankLabel(_.target.value),className:"w-full h-9 px-2.5 rounded-md border border-slate-700 bg-slate-950 text-xs font-semibold text-white",children:bsPayAccs.map(a=>{const lbl=a.bank_name+" ("+(a.account_number||"").slice(-4)+")"+(a.upi_id?" · "+a.upi_id:"");return e.jsx("option",{value:lbl,children:lbl},a.id);})})
          ]}),

          e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/90 border border-slate-800",children:[
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsx(z,{className:"text-[11px] font-bold text-amber-300",children:"TDS Deducted (194C) (₹)"}),
              e.jsx(ue,{type:"number",step:"0.01",min:"0",placeholder:"0",className:"h-9 text-xs font-mono font-bold bg-slate-900 border-slate-700 text-amber-300",value:(()=>{const td=deductions.find(d0=>String(d0.type||"").toUpperCase().includes("TDS"));return td?td.amount:"";})(),onChange:ev=>{
                const val=ev.target.value;
                setDeductions(prev=>{
                  const idx=prev.findIndex(d0=>String(d0.type||"").toUpperCase().includes("TDS"));
                  if(idx>=0)return prev.map((d0,i)=>i===idx?{...d0,amount:val}:d0);
                  return [...prev,{id:"ded_tds_"+Date.now(),type:"TDS (194C)",amount:val,reason:"TDS 194C"}];
                });
              }})
            ]}),
            e.jsxs("div",{className:"space-y-1",children:[
              e.jsxs("div",{className:"flex justify-between items-center",children:[
                e.jsx(z,{htmlFor:"amount",className:"text-[11px] font-bold text-emerald-300",children:"Amount Received Now (₹)"}),
                isManualAmt&&e.jsx("button",{type:"button",onClick:()=>{setIsManualAmt(!1);G(prev=>({...prev,amount:String(netExpected)}));},className:"text-[10px] text-amber-400 hover:underline cursor-pointer",children:"Reset"})
              ]}),
              e.jsxs("div",{className:"relative",children:[
                e.jsx("span",{className:"absolute left-2.5 top-2 text-xs text-slate-400 font-bold",children:"₹"}),
                e.jsx(ue,{id:"amount",type:"number",step:"0.01",required:!0,className:"h-9 pl-6 text-sm font-extrabold font-mono bg-slate-900 border-emerald-500/40 text-white",value:h.amount,onChange:_=>{setIsManualAmt(!0);G({...h,amount:_.target.value});}})
              ]})
            ]})
          ]}),

          e.jsxs("div",{className:"flex flex-wrap items-center justify-between gap-2",children:[
            isFull?
              e.jsx(ne,{className:"bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[11px] font-bold",children:"✅ Full Settlement (₹0 balance left)"}):
              e.jsxs(ne,{variant:"outline",className:"bg-amber-500/20 text-amber-300 border-amber-500/30 text-[11px] font-bold",children:["⚠️ Partial Split (₹",balanceRem.toLocaleString("en-IN")," remaining)"]}),
            !isAmountFull&&e.jsxs("label",{className:"inline-flex items-center gap-1.5 text-[11px] font-semibold text-cyan-300 cursor-pointer select-none",children:[
              e.jsx("input",{type:"checkbox",checked:forceSettle,onChange:ev=>setForceSettle(ev.target.checked),className:"rounded border-slate-600 accent-emerald-500"}),
              "Mark as Fully Paid (Close Balance)"
            ]})
          ]}),

          e.jsxs("div",{className:"space-y-1",children:[
            e.jsx(z,{htmlFor:"notes",className:"text-xs font-semibold text-slate-300",children:"Settlement Remarks (Optional)"}),
            e.jsx(ct,{id:"notes",placeholder:"Transaction remarks or POD notes...",className:"text-xs min-h-[54px] bg-slate-950 border-slate-700 text-white",value:h.notes,onChange:_=>G({...h,notes:_.target.value})})
          ]}),

          isEditingPaid&&e.jsxs("div",{className:"p-3 rounded-xl border border-rose-500/30 bg-rose-500/5 space-y-2",children:[
            e.jsx("div",{className:"text-xs font-bold text-rose-400",children:"↩️ Mistaken Entry? Revert Status to Unpaid / Pending"}),
            e.jsxs("div",{className:"flex items-center gap-2",children:[
              e.jsx(ue,{placeholder:"Reason for reverting (e.g. Wrong UTR / Amount)",value:revertReason,onChange:ev=>setRevertReason(ev.target.value),className:"h-8 text-xs bg-slate-950 border-slate-700 flex-1"}),
              e.jsx(u,{type:"button",variant:"destructive",size:"sm",disabled:reverting||p,onClick:handleRevertToUnpaid,className:"h-8 text-xs font-bold shrink-0",children:reverting?"Reverting...":"Revert"})
            ]})
          ]})
        ]}),

        /* Right Card: Added Expenses, Detention & Deductions */
        e.jsxs("div",{className:"space-y-4",children:[
          e.jsxs("div",{className:"rounded-2xl border border-cyan-500/30 bg-cyan-950/15 p-4 space-y-3",children:[
            e.jsxs("div",{className:"flex items-center justify-between gap-2 flex-wrap",children:[
              e.jsxs(z,{className:"text-xs font-bold text-cyan-300 flex items-center gap-1.5",children:[
                e.jsx(_s,{className:"w-3.5 h-3.5 text-cyan-400"}),
                "Added Expenses & Detention (",additions.length,")"
              ]}),
              e.jsxs("div",{className:"flex items-center gap-1.5",children:[
                e.jsx(u,{type:"button",variant:"outline",size:"sm",disabled:savingExp||p,onClick:handleSaveExpensesOnly,className:"h-7 text-[11px] font-bold text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/15 rounded-lg px-2.5",children:savingExp?"Saving...":"Save Changes"}),
                e.jsxs(u,{type:"button",variant:"outline",size:"sm",onClick:addAddition,className:"h-7 text-[11px] font-bold text-cyan-300 border-cyan-500/30 hover:bg-cyan-500/15 rounded-lg px-2.5",children:[
                  e.jsx(_s,{className:"w-3 h-3 mr-1"}),"Add Charge"
                ]})
              ]})
            ]}),
            additions.length===0?e.jsx("p",{className:"text-[11px] text-slate-400",children:"No added expenses or detention. Click '+ Add Charge' to add unloading, hamali, or detention."}):
            e.jsxs("div",{className:"space-y-2 max-h-52 overflow-y-auto pr-1",children:[
              additions.map((item,idx)=>e.jsxs("div",{key:item.id,className:"p-2.5 bg-slate-950/90 border border-cyan-500/20 rounded-xl space-y-1.5",children:[
                e.jsxs("div",{className:"flex items-center justify-between text-[11px] font-semibold text-slate-400",children:[
                  e.jsxs("div",{className:"flex items-center gap-1.5",children:[
                    e.jsxs("span",{children:["+",idx+1]}),
                    (item.source==="detention"||/detention|halting/i.test(item.type||""))?
                      e.jsx("span",{className:"px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[9px] font-bold",children:"⏱️ Trip Detention"}):
                      e.jsx("span",{className:"px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[9px] font-bold",children:"Added Expense"})
                  ]}),
                  e.jsx(u,{type:"button",variant:"ghost",size:"sm",onClick:()=>removeAddition(item.id),className:"h-5 w-5 p-0 text-destructive hover:bg-destructive/10",children:e.jsx(jt,{className:"w-3.5 h-3.5"})})
                ]}),
                e.jsxs("div",{className:"grid grid-cols-2 gap-2",children:[
                  e.jsxs(De,{value:item.type,onValueChange:val=>updateAddition(item.id,"type",val),children:[
                    e.jsx(Pe,{className:"h-8 text-xs bg-slate-900 border-slate-700",children:e.jsx(Ie,{})}),
                    e.jsx(Te,{children:ADD_TYPES.map(cat=>e.jsx(M,{value:cat.v,className:"text-xs",children:cat.l},cat.v))})
                  ]}),
                  e.jsxs("div",{className:"relative",children:[
                    e.jsx("span",{className:"absolute left-2 top-2 text-xs text-slate-400 font-bold",children:"₹"}),
                    e.jsx(ue,{type:"number",step:"0.01",placeholder:"Amount",className:"h-8 pl-5 text-xs font-bold text-cyan-300 bg-slate-900 border-slate-700",value:item.amount,onChange:_=>updateAddition(item.id,"amount",_.target.value)})
                  ]})
                ]}),
                e.jsx(ue,{placeholder:"Reason / notes",className:"h-7 text-[11px] bg-slate-900 border-slate-800",value:item.reason,onChange:_=>updateAddition(item.id,"reason",_.target.value)})
              ]}))
            ]})
          ]}),

          e.jsxs("div",{className:"rounded-2xl border border-slate-800 bg-slate-900/50 p-4 space-y-3",children:[
            e.jsxs("div",{className:"flex items-center justify-between gap-2 flex-wrap",children:[
              e.jsxs(z,{className:"text-xs font-bold text-white flex items-center gap-1.5",children:[
                e.jsx(dt,{className:"w-3.5 h-3.5 text-amber-500"}),
                "Deductions & Penalties (",deductions.length,")"
              ]}),
              e.jsxs("div",{className:"flex items-center gap-1.5",children:[
                e.jsx(u,{type:"button",variant:"outline",size:"sm",disabled:savingDed||p,onClick:handleSaveDeductionsOnly,className:"h-7 text-[11px] font-bold text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/15 rounded-lg px-2.5",children:savingDed?"Saving...":"Save Changes"}),
                e.jsxs(u,{type:"button",variant:"outline",size:"sm",onClick:addDeduction,className:"h-7 text-[11px] font-bold text-amber-400 border-amber-500/30 hover:bg-amber-500/10 rounded-lg px-2.5",children:[
                  e.jsx(_s,{className:"w-3 h-3 mr-1"}),"Add Deduction"
                ]})
              ]})
            ]}),
            deductions.length===0?e.jsx("p",{className:"text-[11px] text-slate-400",children:"No deductions applied. Click '+ Add Deduction' for Munsiyana, TDS, or damage."}):
            e.jsxs("div",{className:"space-y-2 max-h-52 overflow-y-auto pr-1",children:[
              deductions.map((item,idx)=>e.jsxs("div",{key:item.id,className:"p-2.5 bg-slate-950/90 border border-slate-800 rounded-xl space-y-1.5",children:[
                e.jsxs("div",{className:"flex items-center justify-between text-[11px] font-semibold text-slate-400",children:[
                  e.jsxs("span",{children:["#",idx+1]}),
                  e.jsx(u,{type:"button",variant:"ghost",size:"sm",onClick:()=>removeDeduction(item.id),className:"h-5 w-5 p-0 text-destructive",children:e.jsx(jt,{className:"w-3.5 h-3.5"})})
                ]}),
                e.jsxs("div",{className:"grid grid-cols-2 gap-2",children:[
                  e.jsxs(De,{value:item.type,onValueChange:val=>updateDeduction(item.id,"type",val),children:[
                    e.jsx(Pe,{className:"h-8 text-xs bg-slate-900 border-slate-700",children:e.jsx(Ie,{})}),
                    e.jsx(Te,{children:DED_TYPES.map(cat=>e.jsx(M,{value:cat.v,className:"text-xs",children:cat.l},cat.v))})
                  ]}),
                  e.jsxs("div",{className:"relative",children:[
                    e.jsx("span",{className:"absolute left-2 top-2 text-xs text-slate-400 font-bold",children:"₹"}),
                    e.jsx(ue,{type:"number",step:"0.01",placeholder:"Amount",className:"h-8 pl-5 text-xs font-bold text-rose-400 bg-slate-900 border-slate-700",value:item.amount,onChange:_=>updateDeduction(item.id,"amount",_.target.value)})
                  ]})
                ]}),
                e.jsx(ue,{placeholder:"Reason (e.g. 4hr late unloading penalty)",className:"h-7 text-[11px] bg-slate-900 border-slate-800",value:item.reason,onChange:_=>updateDeduction(item.id,"reason",_.target.value)})
              ]}))
            ]})
          ]})
        ]})
      ]})
    ]}),

    /* Sticky Footer (Edit Trip Log Style) */
    e.jsxs(Fe,{className:"px-6 py-3.5 border-t border-slate-800 bg-slate-950/95 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0",children:[
      e.jsxs("div",{className:"flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono",children:[
        e.jsxs("span",{className:"text-slate-400",children:["Net Bill: ",e.jsxs("strong",{className:"text-white",children:["₹",netExpected.toLocaleString("en-IN")]})]}),
        totalAdditions>0&&e.jsxs("span",{className:"text-cyan-400",children:["+Extra/Det: ₹",totalAdditions.toLocaleString("en-IN")]}),
        totalDeductions>0&&e.jsxs("span",{className:"text-rose-400",children:["-Ded: ₹",totalDeductions.toLocaleString("en-IN")]}),
        e.jsxs("span",{className:isFull?"text-emerald-400 font-bold":"text-amber-300 font-bold",children:[isFull?"Balance After: ₹0 (Settled)":`Balance After: ₹${balanceRem.toLocaleString("en-IN")}`]})
      ]}),
      e.jsxs("div",{className:"flex items-center justify-end gap-2.5",children:[
        e.jsx(u,{type:"button",variant:"ghost",onClick:C,disabled:p||savingExp||reverting,className:"text-xs font-semibold rounded-xl border border-slate-800 hover:bg-slate-900",children:"Cancel"}),
        e.jsxs(u,{type:"submit",form:"mark-paid-form",disabled:p||savingExp||reverting||!h.payment_method||!(Number(h.amount)>0||netExpected===0),className:"bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl px-5 shadow-md",children:[
          p&&e.jsx(ot,{className:"w-4 h-4 mr-1.5 animate-spin"}),
          isEditingPaid?`Update Settlement (₹${parsedReceived.toLocaleString("en-IN")})`:`Confirm Payment (₹${parsedReceived.toLocaleString("en-IN")})`
        ]})
      ]})
    ]})
  ]})});
};;
const _prDataUrlToBlob=u=>{const p=String(u).split(","),m0=(p[0]||"").match(/data:([^;]+);base64/),mime=m0?m0[1]:"image/png",b=atob(p[1]||""),bytes=new Uint8Array(b.length);for(let i=0;i<b.length;i++)bytes[i]=b.charCodeAt(i);return new Blob([bytes],{type:mime})},_prFetchQrBlob=async qrUrl=>{if(!qrUrl)return null;let raw=null;if(String(qrUrl).startsWith("data:"))raw=_prDataUrlToBlob(qrUrl);else{const r=await fetch(qrUrl);if(!r.ok)return null;raw=await r.blob()}if(!raw)return null;if(raw.type==="image/png")return raw;return await new Promise(res=>{const img=new Image;img.crossOrigin="anonymous";const ou=URL.createObjectURL(raw);img.onload=()=>{try{const c=document.createElement("canvas");c.width=img.naturalWidth||420;c.height=img.naturalHeight||420;const ctx=c.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0);c.toBlob(pb=>{URL.revokeObjectURL(ou);res(pb||raw)},"image/png")}catch{URL.revokeObjectURL(ou);res(raw)}};img.onerror=()=>{URL.revokeObjectURL(ou);res(raw)};img.src=ou})},_prGetQrUrl=acc=>{if(!acc)return"";if(acc.phonepe_qr_url&&String(acc.phonepe_qr_url).startsWith("data:"))return acc.phonepe_qr_url;if(acc.upi_id){const uri=`upi://pay?pa=${encodeURIComponent(String(acc.upi_id).trim())}&pn=${encodeURIComponent(String(acc.account_holder||"JAI BHAVANI CARGO").trim())}&cu=INR`;return`https://api.qrserver.com/v1/create-qr-code/?size=420x420&margin=12&data=${encodeURIComponent(uri)}`}return acc.phonepe_qr_url||""};
const Us=({isOpen:k,onClose:C,request:l,onSuccess:ee})=>{const[p,X]=m.useState(!1),[h,G]=m.useState("WhatsApp"),[te,_]=m.useState(""),[ae,g]=m.useState(""),[O,xe]=m.useState(""),[payAccs,setPayAccs]=m.useState([]),[selAccId,setSelAccId]=m.useState("");m.useEffect(()=>{if(!k)return;(async()=>{try{const hdrs={};try{const pbAuth=JSON.parse(localStorage.getItem("pocketbase_auth")||"{}");if(pbAuth?.token)hdrs.Authorization=`Bearer ${pbAuth.token}`}catch{}const r=await fetch("/api/user/payment-accounts",{headers:hdrs,credentials:"include"});if(r.ok){const d=await r.json();if(d?.success&&Array.isArray(d.accounts)){setPayAccs(d.accounts);const defId=d.defaultAccountId||d.accounts.find(a=>a.is_default)?.id||d.accounts[0]?.id||"";setSelAccId(prev=>prev||defId)}}}catch{}})()},[k]);const selAcc=m.useMemo(()=>payAccs.find(a=>a.id===selAccId)||payAccs[0]||null,[payAccs,selAccId]),qrUrl=m.useMemo(()=>_prGetQrUrl(selAcc),[selAcc]);m.useEffect(()=>{if(l&&k){const P=l.expand?.client_id?.client_name||"Valued Client",J=l.expand?.client_id?.contact_person||"",d=l.expand?.client_id?.phone||l.expand?.client_id?.contact_phone||"",x=l.due_date?R(new Date(l.due_date),"dd MMM yyyy"):"immediately";let D=String(d).replace(/\D/g,"");D.length===10&&(D="91"+D),_(D),g(J||P);const accName=selAcc?.account_holder||"Jai Bhavani Cargo & Logistics",accBank=selAcc?.bank_name||"HDFC Bank",accNo=selAcc?.account_number||"50200084729184",accIfsc=selAcc?.ifsc_code||"HDFC0000240",accUpi=selAcc?.upi_id||"jaibhavanicargo@icici";const I=`🔔 *PAYMENT REMINDER / NOTICE*
━━━━━━━━━━━━━━━━━━━━
🏢 *Carrier:* JAI BHAVANI CARGO & LOGISTICS
GSTIN: 36DPXPR9171A1Z8

Dear *${J||P}*,

This is a gentle payment reminder for the outstanding freight charges:

💰 *Amount Due:* ${ke(l.amount)}
📌 *Trip Reference:* ${l.trip_id||"N/A"}
📅 *Due Date:* ${x}

📲 *Please pay using the QR code above (or via UPI / Bank below):*

🏦 *BANK TRANSFER DETAILS:*
• Beneficiary: ${accName}
• Bank: ${accBank} | A/C: ${accNo}
• IFSC: ${accIfsc} | UPI: ${accUpi}

Please process the remittance and share the UTR reference for instant reconciliation.

Thank you!
📞 *Accounts Desk:* +91 77940 72244`;xe(I)}},[l,k,selAcc]);const copyQr=async(silent=!1)=>{if(!qrUrl){!silent&&f.error("No QR configured in Payment Settings");return !1}try{const b=await _prFetchQrBlob(qrUrl);if(b&&navigator.clipboard&&window.ClipboardItem){await navigator.clipboard.write([new ClipboardItem({"image/png":b})]);f.success("QR image copied! Paste (Ctrl+V) in WhatsApp.");return !0}}catch{}!silent&&f.error("Could not copy QR image");return !1},shareQrNative=async()=>{try{const files=[];if(qrUrl){const b=await _prFetchQrBlob(qrUrl);if(b)files.push(new File([b],"JBC_Payment_QR.png",{type:"image/png"}))}if(navigator.share&&files.length>0&&navigator.canShare&&navigator.canShare({files})){await navigator.share({title:"Jai Bhavani Cargo — Payment Reminder",text:O,files});return}if(navigator.share){await navigator.share({title:"Jai Bhavani Cargo — Payment Reminder",text:O});return}await copyQr(!1)}catch(e0){if(e0?.name!=="AbortError")await copyQr(!1)}},pe=async()=>{X(!0);try{if(h==="WhatsApp"){const x=String(te).replace(/\D/g,"");if(x.length>=10)try{const mediaObj=selAcc?.id?{url:`${window.location.origin}/api/user/payment-accounts/${selAcc.id}/qr.png`,filename:"JBC_Payment_QR.png"}:null;await fetch("/hcgi/api/whatsapp/send",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({phone:x.length===10?`91${x}`:x,recipientPhone:x.length===10?`91${x}`:x,recipientName:ae,userName:ae,templateName:"payment_reminder_general",campaignName:"payment_reminder_",messageText:O,text:O,rawText:O,media:mediaObj})})}catch(D){console.warn("API send warning:",D)}}const J=`[${R(new Date,"dd MMM yyyy HH:mm")}] Reminder sent via ${h} (${te||"N/A"})`,d=l.notes?`${l.notes}
${J}`:J;await T.collection("payment_requests").update(l.id,{notes:d},{$autoCancel:!1}),f.success(`Payment reminder sent to ${ae||"client"} via ${h}!`),ee?.(),C()}catch(P){console.error("Error sending reminder:",P),f.error("Failed to send reminder")}finally{X(!1)}},re=async()=>{await copyQr(!0);const P=String(te).replace(/\D/g,""),J=P.length===10?`91${P}`:P;window.open(`https://api.whatsapp.com/send?phone=${J}&text=${encodeURIComponent(O)}`,"_blank")};return e.jsx(Re,{open:k,onOpenChange:P=>!P&&!p&&C(),children:e.jsxs(Me,{className:"sm:max-w-[560px] rounded-2xl",children:[e.jsxs(Le,{children:[e.jsxs(qe,{className:"flex items-center gap-2",children:[e.jsx("div",{className:"p-2 rounded-xl bg-emerald-500/10 text-emerald-500",children:e.jsx(dt,{className:"w-5 h-5"})}),"Send Payment Reminder"]}),e.jsx(Ee,{children:"Dispatch official payment notice & QR code to client via WhatsApp."})]}),e.jsxs("div",{className:"space-y-3 py-3",children:[qrUrl&&e.jsxs("div",{className:"flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800",children:[e.jsx("img",{src:qrUrl,alt:"Payment QR",className:"w-16 h-16 rounded-lg bg-white p-1 object-contain shrink-0"}),e.jsxs("div",{className:"flex-1 min-w-0 space-y-1",children:[e.jsx("div",{className:"text-xs font-bold text-white",children:"Attached Payment QR (from Settings)"}),payAccs.length>1?e.jsx("select",{value:selAccId,onChange:ev=>setSelAccId(ev.target.value),className:"w-full h-7 px-2 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"},payAccs.map(a=>e.jsx("option",{value:a.id,children:`${a.bank_name} (${a.upi_id||a.account_number})`},a.id))):e.jsx("div",{className:"text-[11px] text-slate-400 truncate",children:`${selAcc?.bank_name||"HDFC"} · ${selAcc?.upi_id||""}`})]})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-3",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(z,{className:"text-xs font-semibold",children:"Send Channel"}),e.jsxs(De,{value:h,onValueChange:G,children:[e.jsx(Pe,{className:"rounded-xl",children:e.jsx(Ie,{})}),e.jsxs(Te,{children:[e.jsx(M,{value:"WhatsApp",children:"🟢 WhatsApp API (Aisensy)"}),e.jsx(M,{value:"Email",children:"📧 Official Email"}),e.jsx(M,{value:"SMS",children:"💬 SMS Notice"})]})]})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(z,{className:"text-xs font-semibold",children:"Recipient Mobile No"}),e.jsxs("div",{className:"relative",children:[e.jsx(gs,{className:"w-4 h-4 absolute left-3 top-3 text-muted-foreground"}),e.jsx(ue,{className:"pl-9 rounded-xl font-mono text-sm",placeholder:"e.g. 919876543210",value:te,onChange:P=>_(P.target.value)})]})]})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(z,{className:"text-xs font-semibold",children:"Message Preview"}),e.jsx(ct,{className:"min-h-[140px] font-mono text-xs rounded-xl",value:O,onChange:P=>xe(P.target.value)})]})]}),e.jsxs(Fe,{className:"flex flex-wrap items-center justify-between gap-2",children:[e.jsx(u,{variant:"ghost",onClick:C,disabled:p,children:"Cancel"}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[qrUrl&&e.jsx(u,{type:"button",variant:"outline",size:"sm",className:"rounded-xl text-xs",onClick:()=>copyQr(!1),disabled:p,children:"🖼️ Copy QR"}),qrUrl&&e.jsx(u,{type:"button",variant:"outline",size:"sm",className:"rounded-xl text-xs bg-blue-600/15 border-blue-500/30 text-blue-300",onClick:shareQrNative,disabled:p,children:"📤 Share QR + Text"}),h==="WhatsApp"&&e.jsxs(u,{variant:"outline",size:"sm",className:"rounded-xl text-xs",onClick:re,disabled:p,children:[e.jsx(fs,{className:"w-3.5 h-3.5 mr-1"})," WhatsApp Web"]}),e.jsxs(u,{className:"bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-600/20",onClick:pe,disabled:p||!O.trim(),children:[p?e.jsx(ot,{className:"w-4 h-4 mr-1.5 animate-spin"}):e.jsx($e,{className:"w-4 h-4 mr-1.5"}),"Send Reminder via ",h]})]})]})]})})},Vs=({isOpen:k,onClose:C,request:l,onSuccess:ee})=>{const[p,X]=m.useState(!1),[h,G]=m.useState(""),te=async()=>{X(!0);try{const _=h?l.notes?`${l.notes}
Cancel Reason: ${h}`:`Cancel Reason: ${h}`:l.notes;await T.collection("payment_requests").update(l.id,{status:"Cancelled",notes:_},{$autoCancel:!1}),f.success("Payment request cancelled"),ee?.(),C()}catch(_){console.error("Error cancelling request:",_),f.error("Failed to cancel payment request")}finally{X(!1)}};return e.jsx(Re,{open:k,onOpenChange:_=>!_&&!p&&C(),children:e.jsxs(Me,{children:[e.jsxs(Le,{children:[e.jsxs(qe,{className:"text-destructive flex items-center gap-2",children:[e.jsx(jt,{className:"w-5 h-5"})," Cancel Payment Request"]}),e.jsx(Ee,{children:"Are you sure you want to cancel this payment request? This action cannot be undone."})]}),e.jsx("div",{className:"space-y-4 py-2",children:e.jsxs("div",{className:"space-y-2",children:[e.jsx(z,{htmlFor:"reason",children:"Reason (Optional)"}),e.jsx(ct,{id:"reason",placeholder:"Why is this request being cancelled?",value:h,onChange:_=>G(_.target.value)})]})}),e.jsxs(Fe,{children:[e.jsx(u,{variant:"ghost",onClick:C,disabled:p,children:"Keep Request"}),e.jsxs(u,{variant:"destructive",onClick:te,disabled:p,children:[p&&e.jsx(ot,{className:"w-4 h-4 mr-2 animate-spin"}),"Confirm Cancellation"]})]})]})})},Hs=["Freight Invoice","Detention / Halting Charge","Loading & Unloading Charge","Toll Reimbursement","Damage / Shortage Claim Settlement","Custom Service Invoice"];function Gs({isOpen:k,onClose:C,onSuccess:l}){const[ee,p]=m.useState(!1),[X,h]=m.useState([]),[G,te]=m.useState([]),[_,ae]=m.useState([]),[g,O]=m.useState({client_id:"",trip_id:"",category:"Freight Invoice",amount:"",invoice_no:"",request_date:new Date().toISOString().split("T")[0],due_date:(()=>{const d=new Date;return d.setDate(d.getDate()+7),d.toISOString().split("T")[0]})(),notes:""});m.useEffect(()=>{k&&(xe(),O({client_id:"",trip_id:"",category:"Freight Invoice",amount:"",invoice_no:`INV-${Date.now().toString().substring(7)}`,request_date:new Date().toISOString().split("T")[0],due_date:(()=>{const d=new Date;return d.setDate(d.getDate()+7),d.toISOString().split("T")[0]})(),notes:""}))},[k]);const xe=async()=>{try{const[d,x]=await Promise.all([T.collection("clients").getFullList({sort:"client_name",$autoCancel:!1}),T.collection("trip_logs").getFullList({filter:'(client_payment_status = "pending" || client_payment_status = "delayed") && (trip_status = "Delivered" || trip_status = "")',sort:"-date",$autoCancel:!1})]);h(d),te(x)}catch(d){console.error("Failed to fetch modal master data:",d)}},pe=d=>{if(O(x=>({...x,client_id:d,trip_id:"",amount:""})),d){const x=G.filter(D=>D.client_id===d);ae(x)}else ae([])},re=d=>{const x=G.find(I=>I.id===d);let D=I=>I.amount;if(x){const I=Number(x.revenue||x.freight_amount)||0,ye=Number(x.advance_received_from_client)||0,mun=(Number(x.munsiyana||x.munsiyana_amount||0)||0)+(Number(x.damage_deduction||0)||0)+(Number(x.tds_deducted_receivable||0)||0)+(Number(x.other_deductions||0)||0),ex=Number(x.extra_charges||0)||0,rawDet=Math.max(Number(x.detention_amount||0)||0,Number(x.detention_charges||0)||0),det=(rawDet>0&&x.detention_status==="manual_billable")?rawDet:0,W=Math.max(0,I-ye-mun+ex+det);D=String(W>0||ye>0||mun>0||ex>0||det>0?W:I||"")}O(I=>({...I,trip_id:d,amount:D}))},P=d=>{const x=g.request_date?new Date(g.request_date):new Date;x.setDate(x.getDate()+d),O(D=>({...D,due_date:x.toISOString().split("T")[0]}))},J=async d=>{if(d.preventDefault(),!g.client_id){f.error("Please select a Client");return}if(!g.amount||Number(g.amount)<=0){f.error("Please enter a valid Amount");return}p(!0);try{const x={client_id:g.client_id,trip_id:g.trip_id||null,amount:Number(g.amount),request_date:new Date(g.request_date).toISOString(),due_date:g.due_date?new Date(g.due_date).toISOString():null,status:"Pending",invoice_no:g.invoice_no||`INV-${Date.now().toString().substring(7)}`,notes:`[${g.category}] ${g.notes}`.trim()};let D=null;try{D=await T.collection("payment_requests").create(x,{$autoCancel:!1})}catch(I){console.warn("PocketBase payment_requests create warning:",I)}if(g.trip_id)try{await T.collection("trip_logs").update(g.trip_id,{client_payment_status:"pending"},{$autoCancel:!1})}catch{}try{const I=JSON.parse(localStorage.getItem("jbc_payment_requests")||"[]"),ye=X.find(Ye=>Ye.id===g.client_id),W=G.find(Ye=>Ye.id===g.trip_id),Nt={id:D?.id||`pr_${Date.now()}`,client_id:g.client_id,trip_id:g.trip_id,amount:Number(g.amount),request_date:x.request_date,due_date:x.due_date,status:"Pending",calculatedStatus:"Pending",daysOverdue:0,invoice_no:x.invoice_no,notes:x.notes,created:new Date().toISOString(),expand:{client_id:ye,trip_id:W}};localStorage.setItem("jbc_payment_requests",JSON.stringify([Nt,...I])),window.dispatchEvent(new Event("storage"))}catch{}f.success(`Payment request of ₹${Number(g.amount).toLocaleString("en-IN")} created successfully!`),l&&l(),C()}catch(x){console.error("Failed to create payment request:",x),f.error("Failed to create payment request: "+(x.message||"Error occurred"))}finally{p(!1)}};return e.jsx(Re,{open:k,onOpenChange:C,children:e.jsxs(Me,{className:"sm:max-w-[580px] bg-card text-card-foreground border-border rounded-2xl shadow-2xl",children:[e.jsxs(Le,{children:[e.jsxs(qe,{className:"text-xl font-extrabold font-heading flex items-center gap-2",children:[e.jsx("div",{className:"p-2.5 bg-blue-500/10 rounded-xl text-blue-500",children:e.jsx(bs,{className:"w-5 h-5"})}),"Create New Payment Request"]}),e.jsx(Ee,{children:"Generate a formal payment request or freight invoice for any client."})]}),e.jsxs("form",{onSubmit:J,className:"space-y-4 py-2",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsxs(z,{className:"text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1",children:[e.jsx(js,{className:"w-3.5 h-3.5 text-primary"})," Select Client *"]}),e.jsxs(De,{value:g.client_id,onValueChange:pe,children:[e.jsx(Pe,{className:"bg-background border-border rounded-xl font-medium text-sm",children:e.jsx(Ie,{placeholder:"-- Choose Client --"})}),e.jsx(Te,{className:"max-h-60",children:X.map(d=>e.jsxs(M,{value:d.id,children:[e.jsx("span",{className:"font-semibold text-foreground",children:d.client_name||d.name}),d.company_name&&e.jsxs("span",{className:"text-xs text-muted-foreground ml-2",children:["(",d.company_name,")"]})]},d.id))})]})]}),g.client_id&&e.jsxs("div",{className:"space-y-1.5",children:[e.jsxs(z,{className:"text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1",children:[e.jsx(Ns,{className:"w-3.5 h-3.5 text-blue-500"})," Associated Trip Log (Optional)"]}),e.jsxs(De,{value:g.trip_id,onValueChange:re,children:[e.jsx(Pe,{className:"bg-background border-border rounded-xl text-sm",children:e.jsx(Ie,{placeholder:"-- Select Unpaid Trip (Optional) --"})}),e.jsxs(Te,{className:"max-h-60",children:[e.jsx(M,{value:"none",children:"No Trip (Standalone Invoice)"}),_.map(d=>e.jsxs(M,{value:d.id,children:[e.jsx("span",{className:"font-mono font-bold text-blue-500 mr-2",children:d.trip_id||d.id.substring(0,8)}),e.jsxs("span",{children:[d.origin||"Origin"," ➔ ",d.destination||"Destination"]}),e.jsxs("span",{className:"text-xs text-emerald-500 font-bold ml-2",children:["(₹",Number(d.revenue||0).toLocaleString("en-IN"),")"]})]},d.id))]})]})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(z,{className:"text-xs font-bold uppercase tracking-wider text-muted-foreground",children:"Request Category"}),e.jsxs(De,{value:g.category,onValueChange:d=>O(x=>({...x,category:d})),children:[e.jsx(Pe,{className:"bg-background border-border rounded-xl text-sm font-semibold",children:e.jsx(Ie,{})}),e.jsx(Te,{children:Hs.map(d=>e.jsx(M,{value:d,children:d},d))})]})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(z,{className:"text-xs font-bold uppercase tracking-wider text-muted-foreground",children:"Request Amount (₹) *"}),e.jsx(ue,{type:"number",required:!0,min:"1",placeholder:"e.g. 45000",value:g.amount,onChange:d=>O(x=>({...x,amount:d.target.value})),className:"bg-background border-border rounded-xl font-bold font-mono text-base text-emerald-500"})]})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-4",children:[e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(z,{className:"text-xs font-bold uppercase tracking-wider text-muted-foreground",children:"Request Date"}),e.jsx(ue,{type:"date",value:g.request_date,onChange:d=>O(x=>({...x,request_date:d.target.value})),className:"bg-background border-border rounded-xl text-sm font-mono"})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsxs("div",{className:"flex justify-between items-center",children:[e.jsx(z,{className:"text-xs font-bold uppercase tracking-wider text-muted-foreground",children:"Due Date"}),e.jsxs("div",{className:"flex gap-1",children:[e.jsx("button",{type:"button",onClick:()=>P(7),className:"text-[10px] px-1.5 py-0.5 bg-muted hover:bg-primary/20 hover:text-primary rounded font-bold",children:"7D"}),e.jsx("button",{type:"button",onClick:()=>P(15),className:"text-[10px] px-1.5 py-0.5 bg-muted hover:bg-primary/20 hover:text-primary rounded font-bold",children:"15D"}),e.jsx("button",{type:"button",onClick:()=>P(30),className:"text-[10px] px-1.5 py-0.5 bg-muted hover:bg-primary/20 hover:text-primary rounded font-bold",children:"30D"})]})]}),e.jsx(ue,{type:"date",value:g.due_date,onChange:d=>O(x=>({...x,due_date:d.target.value})),className:"bg-background border-border rounded-xl text-sm font-mono"})]})]}),e.jsxs("div",{className:"space-y-1.5",children:[e.jsx(z,{className:"text-xs font-bold uppercase tracking-wider text-muted-foreground",children:"Invoice Reference / Notes"}),e.jsx(ct,{placeholder:"Add payment terms, PO number, or specific instructions for client...",rows:3,value:g.notes,onChange:d=>O(x=>({...x,notes:d.target.value})),className:"bg-background border-border rounded-xl text-sm"})]}),e.jsxs(Fe,{className:"pt-3 gap-2",children:[e.jsx(u,{type:"button",variant:"outline",onClick:C,className:"rounded-xl font-semibold",children:"Cancel"}),e.jsx(u,{type:"submit",disabled:ee,className:"rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold px-6",children:ee?"Creating...":"Create Payment Request"})]})]})]})})}const Js={Paid:"hsl(var(--success))",Pending:"hsl(var(--warning))",Overdue:"hsl(var(--destructive))",Cancelled:"hsl(var(--muted-foreground))"},S=k=>{if(!k)return null;const C=typeof k=="string"&&k.includes(" ")&&!k.includes("T")?k.replace(" ","T"):k,l=new Date(C);return isNaN(l.getTime())?null:l},Zt=(k,C)=>{if(!k||!C)return 0;try{const l=k.getTime(),ee=C.getTime();return Math.max(0,Math.floor((l-ee)/(1e3*60*60*24)))}catch{return 0}},jbcParseExtraFromNotes=notes=>{
  if(!notes||typeof notes!=="string")return 0;
  let sum=0;const re=/\[EXTRA_CHARGE:\+([0-9]+(?:\.[0-9]+)?)\]/g;let m;
  while((m=re.exec(notes))!==null)sum+=Number(m[1])||0;
  return sum;
},jbcParseExtraListFromNotes=notes=>{
  if(!notes||typeof notes!=="string")return [];
  const items=[];
  const lines=notes.split(/\r?\n/);
  lines.forEach((line,idx)=>{
    const m=line.match(/\[EXTRA_CHARGE:\+([0-9]+(?:\.[0-9]+)?)\](?:\s*\[([^\]]+)\])?(?:\s*(?:\+?Rs\.?\s*[0-9,]+(?:\.[0-9]+)?))?(?:\s*-\s*(.*))?$/);
    if(m){
      items.push({
        id:`ext_${idx}_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
        type:(m[2]||"Unloading Charges (Reimbursable)").trim(),
        amount:String(Number(m[1])||0),
        reason:(m[3]||"").trim(),
        source:"extra"
      });
    }
  });
  return items;
},jbcStripExtraTagsFromNotes=notes=>{
  if(!notes||typeof notes!=="string")return "";
  return notes.split(/\r?\n/).filter(line=>{
    if(/\[EXTRA_CHARGE:\+[0-9]+(?:\.[0-9]+)?\]/.test(line))return false;
    if(/^\s*•\s*Additions & Reimbursements:/.test(line))return false;
    return true;
  }).join("\n").replace(/\n{3,}/g,"\n\n").trim();
},ca=()=>{const[k,C]=m.useState(!0),[l,ee]=m.useState(null),[p,X]=m.useState([]),[h,G]=m.useState([]),[te,_]=m.useState([]),[ae,g]=m.useState(!1),[O,xe]=m.useState("all"),[pe,re]=m.useState(null),[P,J]=m.useState(null),[d,x]=m.useState(null),[D,I]=m.useState(null),[ye,W]=m.useState(!1),[chargeReq,setChargeReq]=m.useState(null),[chargeForm,setChargeForm]=m.useState({type:"Unloading Charges (Reimbursable)",amount:"",reason:""}),[savingCharge,setSavingCharge]=m.useState(!1),[Nt,Ye]=m.useState("all"),[es,ts]=m.useState([]),[ve,ss]=m.useState(null),[as,Ze]=m.useState(!1),[yt,vt]=m.useState(""),[mt,_t]=m.useState(!1),[Qe,ns]=m.useState("all"),rs=t=>{ts(s=>s.includes(t)?s.filter(a=>a!==t):[...s,t])},[payAccounts,setPayAccounts]=m.useState([]),[activePayAccId,setActivePayAccId]=m.useState("");m.useEffect(()=>{fetch("/api/user/payment-accounts",{headers:getPrAuthHeaders(),credentials:"include"}).then(r=>r.json()).then(d=>{if(d?.success&&Array.isArray(d.accounts)){setPayAccounts(d.accounts);setActivePayAccId(prev=>prev||d.defaultAccountId||(d.accounts[0]?.id||""));}}).catch(()=>{});},[]);const activePayAcc=m.useMemo(()=>payAccounts.find(a=>a.id===activePayAccId)||payAccounts.find(a=>a.is_default)||payAccounts[0]||null,[payAccounts,activePayAccId]),[et,wt]=m.useState("all"),[_e,is]=m.useState("all"),[We,St]=m.useState(""),[we,ls]=m.useState({key:"request_date",direction:"desc"}),[v,L]=m.useState([]),[ut,Ct]=m.useState(!1),[xt,kt]=m.useState(!1),[agingFilter,setAgingFilter]=m.useState("all"),Y=async()=>{C(!0),L([]),ee(null);try{const[t,s,a]=await Promise.allSettled([T.collection("payment_requests").getFullList({expand:"trip_id,client_id",sort:"-created",$autoCancel:!1}),T.collection("clients").getFullList({sort:"client_name",$autoCancel:!1}),T.collection("trip_logs").getFullList({sort:"-date",$autoCancel:!1})]),n=t.status==="fulfilled"?t.value:[],r=s.status==="fulfilled"?s.value:[],o=a.status==="fulfilled"?a.value:[],c={},N=new Map;o.forEach(i=>{i.id&&(c[i.id]=i),i.trip_id&&(c[i.trip_id]=i,N.set(String(i.trip_id).trim().toLowerCase(),i))});const B={};r.forEach(i=>{i.id&&(B[i.id]=i)});const A=new Date;A.setHours(0,0,0,0);const j=new Set,K=n.map(i=>{let de=Number(i.amount)||0,w=i.expand?.trip_id||c[i.trip_id]||(i.trip_id?N.get(String(i.trip_id).trim().toLowerCase()):null);if(!w&&i.notes){for(const H of o)if(H.trip_id&&i.notes.includes(H.trip_id)||H.id&&i.notes.includes(H.id)){w=H;break}}const be=w?.date||i.request_date;i.trip_id&&(j.add(i.trip_id),c[i.trip_id]?.id&&j.add(c[i.trip_id].id),c[i.trip_id]?.trip_id&&j.add(c[i.trip_id].trip_id)),w?.id&&j.add(w.id),w?.trip_id&&j.add(w.trip_id);const ie=(i.status||"").trim().toLowerCase()==="paid",Ae=w&&((w.client_payment_status||"").trim().toLowerCase()==="received"||(w.client_payment_status||"").trim().toLowerCase()==="paid");const isDeliveredTrip=w?((w.trip_status||"").trim().toLowerCase()==="delivered"||(w.trip_status||"").trim().toLowerCase()==="completed"):!(i.notes||"").toLowerCase().includes("upcoming");let oe="Pending",Ce=0;if(ie||Ae)oe="Paid",Ce=0;else if(!isDeliveredTrip)oe="Upcoming",Ce=0;else if(i.due_date){const H=S(i.due_date);H&&(H.setHours(0,0,0,0),A>H&&(oe="Overdue",Ce=Zt(A,H)))}const extraCh=Math.max(Number(w?.extra_charges||0)||0,jbcParseExtraFromNotes(i.notes));const rawDet=w?Math.max(Number(w.detention_amount||0)||0,Number(w.detention_charges||0)||0):0;const detAmt=(w&&rawDet>0&&w.detention_status==="manual_billable")?rawDet:0;const dedSum=jbcGetDeductionSummary(i,w);if(w){const H=Number(w.revenue||w.freight_amount)||0,it=jbcGetSplitPaidTotal(i.notes,w),mun=dedSum.total,Rt=Math.max(0,H-it-mun+extraCh+detAmt);(Rt>0||mun>0||it>0||extraCh>0||detAmt>0)&&oe!=="Paid"&&(de=Rt);if(!ie&&!Ae&&isDeliveredTrip&&it>0&&Rt<=0){oe="Paid";Ce=0;}else if(!ie&&!Ae&&isDeliveredTrip&&Rt>0&&(it>0||/\[SPLIT_PAY:/.test(i.notes||""))&&oe==="Pending"){oe="Partially Paid";}if(oe!=="Paid"&&i.id&&de>0&&Math.abs((Number(i.amount)||0)-de)>0.01){T.collection("payment_requests").update(i.id,{amount:de},{$autoCancel:!1}).catch(()=>{});}}else if(extraCh>0&&oe!=="Paid"){de=Math.max(de,extraCh);}return{...i,amount:de,paidTotal:w?jbcGetSplitPaidTotal(i.notes,w):0,settledTotal:w?Math.max(0,(Number(w.revenue||w.freight_amount)||0)+extraCh+detAmt-dedSum.total):Number(i.net_received_amount||i.amount||0),extraCharges:extraCh,detentionAmount:detAmt,munAmount:dedSum.mun,tdsAmount:dedSum.tds,dmgAmount:dedSum.dmg,othAmount:dedSum.oth,status:oe,calculatedStatus:oe,daysOverdue:Ce,isUpcoming:!isDeliveredTrip,linkedTrip:w,actualTripDate:be,expand:{trip_id:w||i.expand?.trip_id,client_id:i.expand?.client_id||B[i.client_id]||(w?B[w.client_id]:null)}}}),U=[];o.forEach(i=>{const de=(i.client_payment_status||"").toLowerCase()==="received"||(i.client_payment_status||"").toLowerCase()==="paid",w=j.has(i.id)||i.trip_id&&j.has(i.trip_id);if(!de&&!w){const be=i.date?S(i.date)||new Date:new Date,ie=new Date(be);ie.setDate(ie.getDate()+7);const extraCh=Number(i.extra_charges||0)||0;const rawDet=Math.max(Number(i.detention_amount||0)||0,Number(i.detention_charges||0)||0);const detAmt=(rawDet>0&&i.detention_status==="manual_billable")?rawDet:0;const Ae=Number(i.revenue||i.freight_amount)||0,oe=Number(i.advance_received_from_client)||0,mun=(Number(i.munsiyana||i.munsiyana_amount||0)||0)+(Number(i.damage_deduction||0)||0)+(Number(i.tds_deducted_receivable||0)||0)+(Number(i.other_deductions||0)||0),Ce=Math.max(0,Ae-oe-mun+extraCh+detAmt);const isDelivered=(i.trip_status||"").trim().toLowerCase()==="delivered"||(i.trip_status||"").trim().toLowerCase()==="completed";let H=isDelivered?(A>ie?"Overdue":"Pending"):"Upcoming",it=isDelivered&&(A>ie)?Zt(A,ie):0;U.push({id:`virt-${i.id}`,trip_id:i.id,client_id:i.client_id,amount:(Ce>0||oe>0||mun>0||extraCh>0||detAmt>0)?Ce:Ae,extraCharges:extraCh,detentionAmount:detAmt,munAmount:Number(i.munsiyana||i.munsiyana_amount||0)||0,tdsAmount:Number(i.tds_deducted_receivable||0)||0,dmgAmount:Number(i.damage_deduction||0)||0,othAmount:Number(i.other_deductions||0)||0,request_date:be.toISOString(),due_date:ie.toISOString(),status:H,calculatedStatus:H,daysOverdue:it,isUpcoming:!isDelivered,linkedTrip:i,actualTripDate:i.date,notes:`Trip Log: ${i.trip_id||i.id}`,expand:{trip_id:i,client_id:B[i.client_id]}})}});const V=[...K,...U];X(V),G(r),_(o);try{localStorage.removeItem("jbc_payment_requests")}catch{}}catch(t){console.error("Fetch error in PaymentRequestsPage:",t),ee("Failed to load payment requests")}finally{C(!1)}},Se=m.useMemo(()=>h.map(t=>{const s=Is(t.id,te,t.billing_type||"Spot",t),a=Number(t.credit_limit||5e5),n=s.outstandingBalance||0,r=a-n,o=n>=a,c=!o&&r<=a*.2;return{...t,metrics:s,creditLimit:a,currentOutstanding:n,creditRemaining:r,isExceeded:o,isWarning:c,isApprovalRequired:o}}),[h,te]),ds=m.useMemo(()=>{const t={};return Se.forEach(s=>{t[s.id]=s}),t},[Se]),le=m.useMemo(()=>{let t=0,s=0,a=0,n=0;return Se.forEach(r=>{t+=r.creditLimit,s+=r.currentOutstanding,r.isExceeded?a++:r.isWarning&&n++}),{totalClients:Se.length,totalLimit:t,totalOutstanding:s,totalRemaining:Math.max(0,t-s),exceededCount:a,warningCount:n,utilizationPct:t>0?Math.min(100,Math.round(s/t*100)):0}},[Se]),os=t=>{ss(t),vt(t.creditLimit.toString()),Ze(!0)},cs=async t=>{if(t.preventDefault(),!ve||!ve.id){f.error("No valid client selected");return}const s=parseFloat(yt);if(isNaN(s)||s<0){f.error("Please enter a valid non-negative credit limit");return}_t(!0);try{await T.collection("clients").update(ve.id,{credit_limit:s},{$autoCancel:!1}),f.success(`Credit limit for ${ve.client_name||"Client"} updated to ₹${s.toLocaleString("en-IN")}`),Ze(!1),Y()}catch(a){console.error(a),f.error("Failed to update credit limit: "+a.message)}finally{_t(!1)}};m.useEffect(()=>{try{localStorage.removeItem("jbc_payment_requests")}catch{}Y()},[]);const tt=t=>{ls(s=>({key:t,direction:s.key===t&&s.direction==="desc"?"asc":"desc"}))},st=async t=>{try{const cl=t.expand?.client_id||{},s=String(cl.client_name||"Client"),a=String(cl.company_address||cl.address||"").trim(),n=String(cl.email||"").trim(),r=String(cl.phone||"").trim(),cgst=String(cl.gstin||cl.gst_number||"").trim(),cstate=String(cl.state||"").trim(),o=t.expand?.trip_id||t.linkedTrip||{},c=o.trip_id||t.trip_id||"",N=t.actualTripDate||o.date||t.request_date,ded=typeof jbcGetDeductionSummary==="function"?jbcGetDeductionSummary(t,o):{mun:Number(o.munsiyana||0),dmg:0,tds:Number(o.tds_deducted_receivable||0),oth:0,total:Number(o.munsiyana||0)},splitPaid=typeof jbcGetSplitPaidTotal==="function"?jbcGetSplitPaidTotal(t.notes,o):0,adv=Number(o.advance_received_from_client||o.client_advance_amount||0),det=Number(o.detention_amount||0),loadC=o.loading_paid_by==="reimburse"?Number(o.loading_charges||0):0,unloadC=o.unloading_paid_by==="reimburse"?Number(o.unloading_charges||0):0,lrC=o.lr_paid_by==="reimburse"?Number(o.lr_charges||0):0,brkC=o.broker_paid_by==="reimburse"?Number(o.broker_commission||0):0,baseFr=Number(o.revenue||t.amount||0),gross=baseFr+det+loadC+unloadC+lrC+brkC,hasBreakdown=Boolean(o.revenue||det||loadC||unloadC||lrC||brkC||adv||splitPaid||ded.total),netDue=hasBreakdown?Math.max(0,Math.round((gross-adv-splitPaid-ded.total)*100)/100):Number(t.amount||0),B={invoice_number:`INV-${t.id.substring(0,8).toUpperCase()}`,invoice_date:N,due_date:t.due_date||(()=>{const V=S(N),i=V?V.getTime():Date.now();return new Date(i+((Number(cl.credit_days)||7)*86400*1e3)).toISOString()})(),customer_name:s,customer_address:a,customer_gstin:cgst,customer_state:cstate,customer_email:n,customer_phone:r,status:t.calculatedStatus,subtotal:hasBreakdown?gross:Number(t.amount||0),tax_rate:0,tax_amount:0,total_amount:netDue,net_payable:netDue,trip_ref:c,route:o.route||(o.origin&&o.destination?`${o.origin} -> ${o.destination}`:""),truck_number:o.truck_number||"",lr_number:o.lr_number||"",eway_bill_number:o.eway_bill_number||o.eway_bill_no||"",weight:o.actual_weight||o.charged_weight||"",sac_code:"996511",advance_received:adv,advance_utr:o.client_advance_utr||"",split_paid:splitPaid,munsiyana:ded.mun,tds_deduction:ded.tds,damage_deduction:ded.dmg,other_deduction:ded.oth,credit_days:Number(cl.credit_days)||0},A=N&&S(N)?R(S(N),"dd MMM yyyy"):"-",j=[{header:"Date",key:"trip_date"},{header:"Description / SAC 996511",key:"description"},{header:"Trip / LR",key:"trip_id"},{header:"Amount (Rs.)",key:"amount"}],K=[];if(hasBreakdown){K.push({trip_date:A,description:`Freight Charges${B.route?" ("+B.route+")":""}${B.truck_number?" | Truck: "+B.truck_number:""}${B.lr_number?" | LR: "+B.lr_number:""}${B.eway_bill_number?" | EWB: "+B.eway_bill_number:""}`,trip_id:c,amount:`Rs. ${baseFr.toLocaleString("en-IN")}`});if(det>0)K.push({trip_date:A,description:"Detention Charges",trip_id:c,amount:`Rs. ${det.toLocaleString("en-IN")}`});if(loadC>0)K.push({trip_date:A,description:"Loading / Hamali Reimbursement (Out-of-Pocket, Paid w/ Receipt)",trip_id:c,amount:`Rs. ${loadC.toLocaleString("en-IN")}`});if(unloadC>0)K.push({trip_date:A,description:"Unloading / Hamali Reimbursement (Out-of-Pocket, Paid w/ Receipt)",trip_id:c,amount:`Rs. ${unloadC.toLocaleString("en-IN")}`});if(lrC>0)K.push({trip_date:A,description:"LR / Bilty Reimbursement (Out-of-Pocket, Paid w/ Receipt)",trip_id:c,amount:`Rs. ${lrC.toLocaleString("en-IN")}`});if(brkC>0)K.push({trip_date:A,description:"Broker Commission Reimbursement (Out-of-Pocket)",trip_id:c,amount:`Rs. ${brkC.toLocaleString("en-IN")}`});}else{K.push({trip_date:A,description:`Freight charges for trip: ${c}`,trip_id:c,amount:`Rs. ${Number(t.amount||0).toLocaleString("en-IN")}`});}const U=gt(K,`Invoice_${c}`,{type:"invoice",invoiceObj:B,columns:j});return lt(U,`Invoice_${c}.pdf`),f.success("Invoice PDF generated and downloaded"),!0}catch(s){return console.error("Invoice PDF generation failed:",s),f.error("Failed to generate Invoice PDF: "+s.message),!1}},Dt=async()=>{if(q.length===0)return null;try{const t=q[0],cl=t.expand?.client_id||{},s=cl.client_name||"Client",a=String(cl.company_address||cl.address||"").trim(),n=String(cl.email||"").trim(),r=String(cl.phone||"").trim(),o=q.find(K=>K.due_date)?.due_date||t?.due_date,c={invoice_number:`INV-B${Date.now().toString().substring(7)}`,invoice_date:new Date().toISOString(),due_date:o||new Date(Date.now()+((Number(cl.credit_days)||7)*86400*1e3)).toISOString(),customer_name:s,customer_address:a,customer_gstin:String(cl.gstin||cl.gst_number||"").trim(),customer_state:String(cl.state||"").trim(),customer_email:n,customer_phone:r,status:"Pending",subtotal:Oe,tax_rate:0,tax_amount:0,total_amount:Oe,sac_code:"996511",credit_days:Number(cl.credit_days)||0},N=[{header:"Sl",key:"sl_no"},{header:"Trip Date",key:"date"},{header:"Trip ID",key:"trip_id"},{header:"Pickup -> Drop Location",key:"route"},{header:"Vehicle",key:"vehicle"},{header:"Net Due (Rs.)",key:"amount"}],B=q.map((K,U)=>{const V=K.expand?.trip_id||K.linkedTrip||{},i=V.trip_id||K.trip_id||`TRIP-${U+1}`,de=K.actualTripDate||V.date||K.expand?.trip_id?.date||K.request_date,w=de&&S(de)?R(S(de),"dd MMM yyyy"):"-",be=V.origin&&V.destination?`${V.origin} -> ${V.destination}`:(V.route||"Freight Service"),ie=V.truck_number||"-";return{sl_no:String(U+1),date:w,trip_id:i,route:be,vehicle:ie,amount:`Rs. ${Number(K.amount||0).toLocaleString("en-IN")}`}}),A=`Statement_Unpaid_${s.replace(/\s+/g,"_")}_${R(new Date,"yyyyMMdd")}`,j=gt(B,A,{type:"invoice",invoiceObj:c,columns:N});return lt(j,`${A}.pdf`),f.success("Itemized Unpaid Statement PDF generated and downloaded"),`${A}.pdf`}catch(t){return console.error("Bulk Statement PDF generation failed:",t),f.error("Failed to generate Statement PDF: "+t.message),null}},at=async t=>{st(t).catch(()=>{}),I(t)},q=m.useMemo(()=>p.filter(t=>v.includes(t.id)),[p,v]),Oe=m.useMemo(()=>q.reduce((t,s)=>t+(s.amount||0),0),[q]),he=m.useMemo(()=>q.length===0?!1:new Set(q.map(s=>s.client_id)).size===1,[q]),ms=async()=>{if(q.length===0)return;const t=await Dt(),s=q[0],a=s.expand?.client_id?.client_name||"Valued Customer",n=s.expand?.client_id?.contact_person||"",r=s.expand?.client_id?.phone||"",o=n?`Dear ${n},`:`Dear ${a},`;let c="";q.forEach((U,V)=>{const i=U.expand?.trip_id||U.linkedTrip||{},de=i.trip_id||U.trip_id||`TRIP-${V+1}`,w=i.date||U.actualTripDate||U.expand?.trip_id?.date||U.request_date,be=w&&S(w)?R(S(w),"dd MMM yyyy"):"N/A",ie=i.origin&&i.destination?`${i.origin} ➡️ ${i.destination}`:i.route||"",Ae=i.truck_number?` | 🚛 ${i.truck_number}`:"",oe=U.amount?`₹${Number(U.amount).toLocaleString("en-IN")}`:"₹0";c+=`${V+1}️⃣ *Trip ID:* ${de} (Date: ${be})
   📍 *Route:* ${ie||"Freight Service"}${Ae}
   💵 *Freight Amount:* ${oe}

`});const N=`${o}

Here is the itemized summary of your outstanding payment dues with *Jai Bhavani Cargo*:

*OUTSTANDING DUES SUMMARY:*
• *Client:* ${a}
• *Total Unpaid Trips:* ${q.length}
• *Total Outstanding Amount:* *₹${Oe.toLocaleString("en-IN")}*

📋 *ITEMIZED TRIP BREAKDOWN:*
-----------------------------------------
${c}-----------------------------------------
💰 *TOTAL AMOUNT DUE:* *₹${Oe.toLocaleString("en-IN")}*
-----------------------------------------

${t?`_Note: The official Statement PDF [${t}] has been downloaded to your device. Please attach it to this message._

`:""}Please process the payment at your earliest convenience. Thank you for your continued business!

Best Regards,
*Jai Bhavani Cargo Team*`,B=encodeURIComponent(N),A=r.replace(/\D/g,"");let j=A;A.length===10&&(j=`91${A}`);const K=j?`https://wa.me/${j}?text=${B}`:`https://wa.me/?text=${B}`;window.open(K,"_blank")},Pt=async()=>{if(q.length!==0){if(!he){f.error("All selected trips must belong to the same client for a collective invoice");return}W(!0)}},It=async()=>{if(v.length===0||!window.confirm(`Are you sure you want to mark all ${v.length} selected requests as Paid?`))return;C(!0);let s=0;const a=[...v];try{for(const n of a){const r=p.find(j=>j.id===n);if(!r)continue;const o=!n||String(n).startsWith("virt-"),c=r.linkedTrip?.id||r.expand?.trip_id?.id||(r.trip_id&&!String(r.trip_id).startsWith("TRIP-")&&!String(r.trip_id).startsWith("virt-")?r.trip_id:null),N=r.client_id||r.linkedTrip?.client_id||r.expand?.client_id?.id||h&&h[0]?.id||"";if(c)try{await T.collection("trip_logs").update(c,{client_payment_status:"received"},{$autoCancel:!1})}catch(j){console.warn(`Trip log update warning for trip ${c}:`,j)}const B=r.request_date?new Date(r.request_date).toISOString():new Date().toISOString(),A=r.due_date?new Date(r.due_date).toISOString():new Date().toISOString();if(o){if(c)try{const j={trip_id:c,amount:Number(r.amount||0),request_date:B,due_date:A,status:"Paid",payment_method:"Bank Transfer",notes:r.notes||`Bulk marked paid for ${r.linkedTrip?.trip_id||r.trip_id||""}`};N&&(j.client_id=N),await T.collection("payment_requests").create(j,{$autoCancel:!1})}catch(j){console.warn(`Payment request create warning for virtual ${n}:`,j)}}else try{await T.collection("payment_requests").update(n,{status:"Paid",payment_method:"Bank Transfer"},{$autoCancel:!1})}catch(j){console.warn(`Payment request update warning for ${n}:`,j)}s++}X(n=>n.map(r=>a.includes(r.id)?{...r,status:"Paid",calculatedStatus:"Paid",daysOverdue:0}:r)),L([]),f.success(`Successfully marked ${s} request(s) as Paid`),await Y()}catch(n){console.error("Bulk pay error:",n),f.error("Encountered an issue marking some requests as Paid"),await Y()}finally{C(!1)}},[pt,Tt]=m.useState(""),[nt,rt]=m.useState(!1),[us,ze]=m.useState(!1),[Be,ge]=m.useState(""),[bulkUtrOpen,setBulkUtrOpen]=m.useState(!1),[bulkUtrForm,setBulkUtrForm]=m.useState({payment_method:"Bank Transfer",date:new Date().toISOString().split("T")[0],utr:""}),[savingBulkUtr,setSavingBulkUtr]=m.useState(!1),[auditModalReq,setAuditModalReq]=m.useState(null),
stripClientEmoji=v0=>String(v0||"").replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D\s]+$/gu,"").trim(),
handleSaveBulkUtr=async(ev)=>{
  ev?.preventDefault?.();
  if(v.length===0)return;
  setSavingBulkUtr(!0);
  let okCount=0;
  try{
    const utrStr=(bulkUtrForm.utr||"").trim();
    const payDate=bulkUtrForm.date||new Date().toISOString().split("T")[0];
    const payMode=bulkUtrForm.payment_method||"Bank Transfer";
    const audit=`[AUDIT: Bulk UTR Settlement at ${new Date().toISOString()} | ${payMode}${utrStr?` | UTR:${utrStr}`:""}]`;
    for(const n of v){
      const r=p.find(j=>j.id===n);
      if(!r)continue;
      const isVirt=!n||String(n).startsWith("virt-");
      const tripId=r.linkedTrip?.id||r.expand?.trip_id?.id||(r.trip_id&&!String(r.trip_id).startsWith("TRIP-")&&!String(r.trip_id).startsWith("virt-")?r.trip_id:null);
      const clientId=r.client_id||r.linkedTrip?.client_id||r.expand?.client_id?.id||"";
      const amt=Number(r.amount||0);
      if(tripId){
        await T.collection("trip_logs").update(tripId,{client_payment_status:"received",client_balance_status:"Received on POD",...(utrStr?{client_balance_utr:utrStr}:{}),client_balance_date:payDate},{$autoCancel:!1}).catch(()=>{});
      }
      if(isVirt){
        if(tripId){
          await T.collection("payment_requests").create({trip_id:tripId,...(clientId?{client_id:clientId}:{}),amount:amt,net_received_amount:amt,request_date:r.request_date||new Date().toISOString(),due_date:r.due_date||new Date().toISOString(),status:"Paid",payment_method:payMode,payment_date:payDate,utr_number:utrStr,notes:[r.notes,audit].filter(Boolean).join("\n")},{$autoCancel:!1}).catch(()=>{});
        }
      }else{
        await T.collection("payment_requests").update(n,{status:"Paid",payment_method:payMode,payment_date:payDate,utr_number:utrStr,net_received_amount:amt,notes:[r.notes,audit].filter(Boolean).join("\n")},{$autoCancel:!1}).catch(()=>{});
      }
      if(amt>0){
        const refKey=isVirt?tripId:n;
        const cbDesc=`Client Collection: ${stripClientEmoji(r.expand?.client_id?.client_name||"Client")} - ${r.expand?.trip_id?.trip_id||r.trip_id||""}${utrStr?` (UTR: ${utrStr})`:""}`;
        await T.collection("cashbook").create({transaction_type:"cash_in",amount:amt,category:"Freight Collection",description:cbDesc,payment_method:payMode,reference_id:refKey||"",reference_type:"payment_requests",date:`${payDate} 12:00:00.000Z`,status:"Completed"},{$autoCancel:!1}).catch(()=>{});
      }
      okCount++;
    }
    f.success(`Recorded Bulk ${payMode} settlement for ${okCount} trip(s)!`);
    setBulkUtrOpen(!1);
    setBulkUtrForm(prev=>({...prev,utr:""}));
    L([]);
    await Y();
  }catch(err){
    f.error(err?.message||"Bulk settlement failed");
  }finally{setSavingBulkUtr(!1);}
},_parseDueD=d=>{if(!d)return null;if(d instanceof Date&&!isNaN(d.getTime()))return d;let s=String(d).trim(),m=s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);if(m){let e=new Date(parseInt(m[3],10),parseInt(m[2],10)-1,parseInt(m[1],10),12,0,0);if(!isNaN(e.getTime()))return e}m=s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);if(m){let e=new Date(parseInt(m[1],10),parseInt(m[2],10)-1,parseInt(m[3],10),12,0,0);if(!isNaN(e.getTime()))return e}let e=new Date(s);return!isNaN(e.getTime())?e:null},_updateDueCore=async(itemOrId,dateVal)=>{const dObj=_parseDueD(dateVal);if(!dObj)return!1;const dueIso=dObj.toISOString(),dueYmd=dueIso.split("T")[0];let targetId=typeof itemOrId=="string"?itemOrId:itemOrId?.id,target=typeof itemOrId=="object"&&itemOrId!==null?itemOrId:(p.find(j=>j.id===targetId||j.trip_id===targetId)||E.find(j=>j.id===targetId||j.trip_id===targetId)),linkedTripId=target?.linkedTrip?.id||target?.expand?.trip_id?.id||(target?.trip_id&&String(target.trip_id).length===15&&!String(target.trip_id).startsWith("TRIP-")?target.trip_id:null);if(!linkedTripId&&targetId&&String(targetId).length===15&&!String(targetId).startsWith("virt-")&&!String(targetId).startsWith("req-"))linkedTripId=targetId;let clientId=target?.client_id;if(typeof clientId=="object"&&clientId?.id)clientId=clientId.id;if(!clientId)clientId=target?.expand?.client_id?.id||target?.linkedTrip?.client_id||"";let updated=!1;const isVirtual=!targetId||String(targetId).startsWith("virt-")||String(targetId).startsWith("req-auto");if(targetId&&!isVirtual){try{await T.collection("payment_requests").update(targetId,{due_date:dueIso},{$autoCancel:!1});updated=!0}catch{}}if(!updated&&linkedTripId){try{const existing=await T.collection("payment_requests").getFirstListItem(`trip_id="${linkedTripId}"`,{$autoCancel:!1}).catch(()=>null);if(existing){await T.collection("payment_requests").update(existing.id,{due_date:dueIso},{$autoCancel:!1});updated=!0}else{await T.collection("payment_requests").create({trip_id:linkedTripId,client_id:clientId,amount:Number(target?.amount||0),request_date:target?.request_date||target?.actualTripDate||new Date().toISOString(),due_date:dueIso,status:target?.status||"Pending",notes:target?.notes||(`Due date set for `+(target?.expand?.trip_id?.trip_id||target?.trip_id||linkedTripId))},{$autoCancel:!1});updated=!0}}catch(err){console.warn("Upsert notice:",err)}}if(linkedTripId){try{await T.collection("trip_logs").update(linkedTripId,{client_balance_date:dueYmd},{$autoCancel:!1})}catch{}}try{let localReqs=JSON.parse(localStorage.getItem("jbc_payment_requests")||"[]");const idx=localReqs.findIndex(lr=>lr.id===targetId||(linkedTripId&&lr.trip_id===linkedTripId));if(idx!==-1)localReqs[idx].due_date=dueIso;else if(target)localReqs.push({...target,due_date:dueIso});localStorage.setItem("jbc_payment_requests",JSON.stringify(localReqs))}catch{}return!0},Ot=async t=>{if(!t)return;const s=v.length>0?v:E.map(a=>a.id);if(s.length===0)return f.error("No trips available to set Due Date");rt(!0);try{let n=0;for(const r of s){try{await _updateDueCore(r,t);n++}catch(err){console.warn("Trip due date err:",err)}}const dObj=_parseDueD(t)||new Date();f.success(`Updated Due Date to ${R(dObj,"dd MMM yyyy")} for ${n} trips`);Tt("");ge("");ze(!1);await Y()}catch(err){console.error("Failed to update due dates:",err);f.error("Failed to update due dates")}finally{rt(!1)}},xs=async(t,s)=>{if(!s)return;try{await _updateDueCore(t,s);const dObj=_parseDueD(s)||new Date();f.success(`Due date updated to ${R(dObj,"dd MMM yyyy")}`);await Y()}catch(err){console.error("Failed to update single due date:",err);f.error("Failed to update due date")}},E=m.useMemo(()=>{let t=p.filter(s=>{const a=et==="all"?(s.isUpcoming!==true&&s.calculatedStatus!=="Upcoming"):s.calculatedStatus===et,n=_e==="all"||s.client_id===_e,r=We.trim().toLowerCase(),tripObj=s.expand?.trip_id||s.linkedTrip||{},clientObj=s.expand?.client_id||{},c=!r||[clientObj.client_name,clientObj.phone,clientObj.mobile,clientObj.client_code,s.client_id,tripObj.trip_id,s.trip_id,tripObj.lr_number,s.lr_number,tripObj.client_trip_id,s.client_trip_id,s.utr_number,tripObj.client_balance_utr,tripObj.truck_number].some(v=>v!=null&&String(v).toLowerCase().includes(r));return a&&n&&c});return t.sort((s,a)=>{let n=s[we.key],r=a[we.key];return we.key==="client_name"?(n=s.expand?.client_id?.client_name||"",r=a.expand?.client_id?.client_name||""):we.key==="status"&&(n=s.calculatedStatus,r=a.calculatedStatus),typeof n=="string"&&(n=n.toLowerCase()),typeof r=="string"&&(r=r.toLowerCase()),n<r?we.direction==="asc"?-1:1:n>r?we.direction==="asc"?1:-1:0}),t},[p,et,_e,We,we]),se=m.useMemo(()=>{let t=0,s=0,uAmt=0,uCount=0,pCount=0,paidCount=0,overdueAmt=0,overdueCount=0,a={Pending:0,Paid:0,Overdue:0,Cancelled:0,Upcoming:0};const n={};p.forEach(c=>{const isUpc=c.isUpcoming===true||c.calculatedStatus==="Upcoming"||c.calculatedStatus==="In Transit";if(isUpc){uAmt+=Number(c.amount||0);uCount++;a.Upcoming=(a.Upcoming||0)+1;return}if(c.calculatedStatus==="Pending"||c.calculatedStatus==="Overdue"){t+=Number(c.amount||0);pCount++;if(c.calculatedStatus==="Overdue"){overdueAmt+=Number(c.amount||0);overdueCount++}}if(c.calculatedStatus==="Paid"){s+=Number(c.amount||0);paidCount++}a[c.calculatedStatus]=(a[c.calculatedStatus]||0)+1;const N=(c?.request_date||"").split("T")[0];n[N]||(n[N]=0);n[N]++});const bookedRevenue=t+s;const colRate=bookedRevenue>0?Math.round((s/bookedRevenue)*100):100;const r=Object.keys(a).filter(c=>a[c]>0).map(c=>({name:c,value:a[c],color:Js[c]||"hsl(var(--primary))"}));const o=Object.keys(n).sort().map(c=>({date:R(S(c)||new Date,"dd MMM"),count:n[c]}));return{pendingAmt:t,paidAmt:s,bookedRevenue,upcomingAmt:uAmt,upcomingCount:uCount,deliveredPendingCount:pCount,deliveredPaidCount:paidCount,overdueAmt,overdueCount,collectionRate:colRate,statusCounts:a,statusPie:r,timeline:o}},[p]),fe=m.useMemo(()=>{let cur={count:0,amount:0,items:[]},b1_15={count:0,amount:0,items:[]},b16_30={count:0,amount:0,items:[]},b31p={count:0,amount:0,items:[]};p.forEach(o=>{if(o.calculatedStatus==="Paid"||o.calculatedStatus==="Cancelled")return;const c=o.daysOverdue||0,amt=Number(o.amount||0);if(c<=0){cur.count++;cur.amount+=amt;cur.items.push(o)}else if(c<=15){b1_15.count++;b1_15.amount+=amt;b1_15.items.push(o)}else if(c<=30){b16_30.count++;b16_30.amount+=amt;b16_30.items.push(o)}else{b31p.count++;b31p.amount+=amt;b31p.items.push(o)}});const r=cur.amount+b1_15.amount+b16_30.amount+b31p.amount,totOverdueCount=b1_15.count+b16_30.count+b31p.count,totOverdueAmt=b1_15.amount+b16_30.amount+b31p.amount;return{bucketCurrent:cur,bucket0_15:cur,bucket1_15:b1_15,bucket16_30:b16_30,bucket31_60:b31p,bucket60_plus:b31p,totalUnpaid:r,totalOverdueCount:totOverdueCount,totalOverdueAmt:totOverdueAmt}},[p]),At=m.useMemo(()=>{const t={};return p.forEach(s=>{if(s.isUpcoming===true||s.calculatedStatus==="Upcoming"||s.calculatedStatus==="In Transit")return;const a=s.client_id||"unknown",n=s.expand?.client_id?.client_name||"Unknown Client";t[a]||(t[a]={client_id:a,client_name:n,client_obj:s.expand?.client_id||{},totalInvoiced:0,totalPaid:0,totalOutstanding:0,overdueCount:0,requests:[]}),t[a].requests.push(s),t[a].totalInvoiced+=s.amount||0,s.calculatedStatus==="Paid"?t[a].totalPaid+=s.amount||0:(s.calculatedStatus==="Pending"||s.calculatedStatus==="Overdue")&&(t[a].totalOutstanding+=s.amount||0,s.calculatedStatus==="Overdue"&&t[a].overdueCount++)}),Object.values(t)},[p]),$t=()=>E.map(t=>{const s=t.expand?.trip_id?.date||t.request_date;return{"Trip ID":t.expand?.trip_id?.trip_id||t.trip_id,"Client Name":t.expand?.client_id?.client_name||"Unknown",Amount:t.amount,"Trip Date":s&&S(s)?R(S(s),"yyyy-MM-dd"):"","Due Date":t.due_date&&S(t.due_date)?R(S(t.due_date),"yyyy-MM-dd"):"",Status:t.calculatedStatus,"Days Overdue":t.daysOverdue||0,Notes:t.notes||""}}),ps=async()=>{Ct(!0);try{const t=$t(),s=[{header:"Client Name",key:"Client Name"},{header:"Trip ID",key:"Trip ID"},{header:"Amount (Rs.)",key:"Amount"},{header:"Request Date",key:"Request Date"},{header:"Due Date",key:"Due Date"},{header:"Status",key:"Status"}],n={"Client Name":"TOTAL","Trip ID":"",Amount:t.reduce((o,c)=>o+Number(c.Amount||0),0),"Request Date":"","Due Date":"",Status:""},r=gt(t,"Payment_Requests",{title:"Payment Requests Report",columns:s,totals:n});lt(r,`Payment_Requests_${R(new Date,"yyyyMMdd")}.pdf`),f.success("PDF report downloaded successfully")}catch(t){f.error(t.message||"Failed to export PDF")}finally{Ct(!1)}},hs=async()=>{kt(!0);try{const t=$t(),s=t.reduce((n,r)=>n+Number(r.Amount||0),0);t.push({"Trip ID":"","Client Name":"TOTAL",Amount:s,"Request Date":"","Due Date":"",Status:"","Days Overdue":"",Notes:""});const a=Rs(t,"Payment_Requests","Requests");lt(a,`Payment_Requests_${R(new Date,"yyyyMMdd")}.xlsx`),f.success("Excel report downloaded successfully")}catch(t){f.error(t.message||"Failed to export Excel")}finally{kt(!1)}};return k?e.jsx(Ts,{text:"Loading payment requests..."}):l?e.jsxs("div",{className:"flex flex-col items-center justify-center min-h-[60vh] w-full",children:[e.jsx(Mt,{className:"w-12 h-12 text-destructive mb-4"}),e.jsx("h2",{className:"text-2xl font-bold mb-2",children:"Failed to load data"}),e.jsx(u,{onClick:Y,children:"Try Again"})]}):!k&&p.length===0?e.jsxs(e.Fragment,{children:[e.jsx(Lt,{children:e.jsx("title",{children:"Payment Requests - Jai Bhavani Cargo"})}),e.jsxs("div",{className:"min-h-[calc(100dvh-4rem)] px-3 sm:px-5 lg:px-6 py-6 w-full flex flex-col items-center justify-center text-center space-y-6 bg-background animate-in fade-in",children:[e.jsx("div",{className:"w-20 h-20 bg-muted/40 rounded-3xl flex items-center justify-center",children:e.jsx(je,{className:"w-10 h-10 text-muted-foreground animate-pulse"})}),e.jsxs("div",{className:"space-y-2",children:[e.jsx("h1",{className:"text-3xl font-extrabold tracking-tight",children:"No Payment Requests Found"}),e.jsx("p",{className:"text-muted-foreground max-w-sm mx-auto",children:"Your payment request ledger is currently empty. Generated requests for unpaid completed trips will appear here automatically."})]}),e.jsx(u,{asChild:!0,className:"rounded-xl px-6 h-11 font-bold shadow-sm",children:e.jsx("a",{href:"/trip-logs",children:"Create Payment Request"})})]})]}):e.jsxs(e.Fragment,{children:[e.jsx(Lt,{children:e.jsx("title",{children:"Payment Requests & Collections - Jai Bhavani Cargo"})}),e.jsxs("div",{className:"min-h-[calc(100dvh-4rem)] px-3 sm:px-5 lg:px-6 py-5 w-full space-y-6 pb-36 md:pb-8 bg-background animate-in fade-in",children:[e.jsxs("div",{className:"flex flex-col md:flex-row justify-between items-start md:items-center gap-3.5",children:[e.jsxs("div",{children:[e.jsx("h1",{className:"text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground",style:{letterSpacing:"-0.02em"},children:"Payment Requests & Collections"}),e.jsx("p",{className:"text-muted-foreground mt-0.5 text-xs sm:text-sm",children:"Track client dues, generate GST invoices, and manage payment collections."})]}),e.jsxs("div",{className:"flex items-center gap-2 w-full md:w-auto",children:[e.jsxs("a",{href:"/invoice-matching",title:"Invoice Matching Audit (Trip → LR → POD → Invoice → Payment)",className:"h-10 px-3 inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-bold transition shadow-sm shrink-0",children:[e.jsx(Mt,{className:"w-3.5 h-3.5"}),"Audit"]}),e.jsxs(u,{onClick:()=>g(!0),className:"bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md rounded-xl gap-2 flex-1 md:flex-initial",children:[e.jsx(ys,{className:"w-4 h-4"})," Create Payment Request"]}),e.jsxs(zt,{children:[e.jsx(Bt,{asChild:!0,children:e.jsxs(u,{variant:"outline",disabled:ut||xt,className:"rounded-xl border-border",children:[ut||xt?e.jsx(ot,{className:"w-4 h-4 mr-2 animate-spin"}):e.jsx(qt,{className:"w-4 h-4 mr-2"}),"Export"]})}),e.jsxs(Ut,{align:"end",className:"w-64",children:[e.jsxs(Ve,{onClick:ps,disabled:ut,className:"cursor-pointer",children:[e.jsx(je,{className:"w-4 h-4 mr-2 text-destructive"})," Export as PDF"]}),e.jsxs(Ve,{onClick:hs,disabled:xt,className:"cursor-pointer",children:[e.jsx(vs,{className:"w-4 h-4 mr-2 text-success"})," Export as Excel"]}),e.jsx(Os,{}),e.jsxs(Ve,{onClick:Ms,className:"cursor-pointer font-bold text-primary",children:[e.jsx(qt,{className:"w-4 h-4 mr-2 text-primary"})," Download Database Backup (JSON)"]})]})]})]})]}),e.jsxs("div",{className:"grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4",children:[e.jsx($,{className:"border-l-4 border-l-amber-500 shadow-sm bg-card",children:e.jsxs(F,{className:"p-5",children:[e.jsxs("div",{className:"flex justify-between items-start",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs font-semibold uppercase tracking-wider text-muted-foreground",children:"Total Dues Outstanding"}),e.jsxs("h3",{className:"text-2xl font-extrabold mt-1 text-foreground",children:["₹",se.pendingAmt.toLocaleString("en-IN")]})]}),e.jsx("div",{className:"p-2.5 bg-amber-500/10 text-amber-500 rounded-xl",children:e.jsx(Ue,{className:"w-5 h-5"})})]}),e.jsxs("p",{className:"text-xs text-muted-foreground mt-3 flex items-center gap-1 font-medium",children:[e.jsx("span",{className:"text-amber-500 font-bold",children:se.deliveredPendingCount})," invoices pending (Delivered trips only)"]})]})}),e.jsx($,{className:"border-l-4 border-l-blue-500 shadow-sm bg-card",children:e.jsxs(F,{className:"p-5",children:[e.jsxs("div",{className:"flex justify-between items-start",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs font-semibold uppercase tracking-wider text-muted-foreground",children:"Booked Revenue (Delivered)"}),e.jsxs("h3",{className:"text-2xl font-extrabold mt-1 text-blue-600 dark:text-blue-400",children:["₹",se.bookedRevenue.toLocaleString("en-IN")]})]}),e.jsx("div",{className:"p-2.5 bg-blue-500/10 text-blue-500 rounded-xl",children:e.jsx(Et,{className:"w-5 h-5"})})]}),e.jsxs("p",{className:"text-xs text-muted-foreground mt-3 flex items-center gap-1 font-medium",children:[e.jsx("span",{className:"text-blue-500 font-bold",children:"100% Completed"})," & delivered work only"]})]})}),e.jsx($,{className:"border-l-4 border-l-emerald-500 shadow-sm bg-card",children:e.jsxs(F,{className:"p-5",children:[e.jsxs("div",{className:"flex justify-between items-start",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs font-semibold uppercase tracking-wider text-muted-foreground",children:"Total Revenue Collected"}),e.jsxs("h3",{className:"text-2xl font-extrabold mt-1 text-emerald-600 dark:text-emerald-400",children:["₹",se.paidAmt.toLocaleString("en-IN")]})]}),e.jsx("div",{className:"p-2.5 bg-emerald-500/10 text-emerald-500 rounded-xl",children:e.jsx(Ne,{className:"w-5 h-5"})})]}),e.jsxs("p",{className:"text-xs text-muted-foreground mt-3 flex items-center gap-1 font-medium",children:[e.jsxs("span",{className:"text-emerald-500 font-bold",children:[se.collectionRate,"%"]}),` collection rate (${se.deliveredPaidCount} trips paid)`]})]})}),e.jsx($,{className:"border-l-4 border-l-purple-500 shadow-sm bg-card cursor-pointer hover:border-l-purple-400 transition",onClick:()=>{wt("Upcoming"),xe("all")},children:e.jsxs(F,{className:"p-5",children:[e.jsxs("div",{className:"flex justify-between items-start",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs font-semibold uppercase tracking-wider text-purple-400",children:"Upcoming Pipeline"}),e.jsxs("h3",{className:"text-2xl font-extrabold mt-1 text-purple-400",children:["₹",se.upcomingAmt.toLocaleString("en-IN")]})]}),e.jsx("div",{className:"p-2.5 bg-purple-500/10 text-purple-400 rounded-xl",children:e.jsx(ht,{className:"w-5 h-5"})})]}),e.jsxs("p",{className:"text-xs text-muted-foreground mt-3 flex items-center gap-1 font-medium",children:[e.jsxs("span",{className:"text-purple-400 font-bold",children:[se.upcomingCount,se.upcomingCount===1?" Trip":" Trips"]})," (Not due • can cancel anytime)"]})]})})]}),e.jsxs(As,{value:O,onValueChange:xe,className:"w-full space-y-6",children:[e.jsxs($s,{className:"jbc-pr-tabs bg-muted/50 p-1 rounded-2xl grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1 w-full max-w-6xl h-auto",children:[e.jsxs(He,{value:"all",className:"rounded-xl font-bold text-xs gap-1.5 py-2.5",children:[e.jsx(je,{className:"w-4 h-4 text-blue-500"})," Active Requests"]}),e.jsxs(He,{value:"credit",className:"rounded-xl font-bold text-xs gap-1.5 py-2.5",children:[e.jsx(ht,{className:"w-4 h-4 text-rose-500"})," Credit Control"]}),e.jsxs(He,{value:"aging",className:"rounded-xl font-bold text-xs gap-1.5 py-2.5",children:[e.jsx(Ue,{className:"w-4 h-4 text-amber-500"})," Aging Workspace"]}),e.jsxs(He,{value:"ledger",className:"rounded-xl font-bold text-xs gap-1.5 py-2.5",children:[e.jsx(_s,{className:"w-4 h-4 text-emerald-500"})," Client Ledgers"]}),e.jsxs(He,{value:"analytics",className:"rounded-xl font-bold text-xs gap-1.5 py-2.5",children:[e.jsx(Et,{className:"w-4 h-4 text-purple-500"})," Analytics"]}),e.jsxs(He,{value:"invoice_matching",className:"rounded-xl font-bold text-xs gap-1.5 py-2.5",children:[e.jsx(je,{className:"w-4 h-4 text-amber-400"})," Invoice Matching"]}),e.jsxs(He,{value:"credit_analysis",className:"rounded-xl font-bold text-xs gap-1.5 py-2.5",children:[e.jsx(Et,{className:"w-4 h-4 text-cyan-400"})," Payment & Credit"]})]}),e.jsx(Ge,{value:"all",className:"space-y-6 m-0",children:e.jsxs($,{className:"shadow-sm",children:[e.jsxs(ce,{className:"flex flex-col md:flex-row justify-between items-start md:items-center gap-3.5 p-3.5 sm:p-6 pb-4",children:[e.jsxs("div",{className:"jbc-pr-status-rail flex flex-wrap items-center gap-2",children:[e.jsx(me,{className:"text-base sm:text-lg font-bold mr-1 shrink-0",children:"All Requests"}),[["all","All"],["Overdue","Overdue"],["Pending","Pending"],["Paid","Paid"]].map(([val,lbl])=>{const cnt=val==="all"?(se.statusCounts.Pending||0)+(se.statusCounts.Overdue||0)+(se.statusCounts.Paid||0):(se.statusCounts[val]||0);const act=et===val;return e.jsxs("button",{type:"button",onClick:()=>wt(val),className:`px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${act?(val==="Overdue"?"bg-rose-600 border-rose-500 text-white":"bg-blue-600 border-blue-500 text-white"):"bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white"}`,children:[lbl," (",cnt,")"]},val);})]}),e.jsxs("div",{className:"flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto",children:[e.jsxs("div",{className:"relative w-full sm:w-64",children:[e.jsx(Ft,{className:"absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"}),e.jsx(ue,{placeholder:"Search client, trip, LR, Client ID...",value:We,onChange:t=>St(t.target.value),className:"pl-9 h-9 text-xs rounded-xl"})]}),e.jsxs("div",{className:"grid grid-cols-2 gap-2 w-full sm:w-auto",children:[e.jsxs(De,{value:et,onValueChange:wt,children:[e.jsx(Pe,{className:"w-full sm:w-[130px] h-9 text-xs rounded-xl font-bold",children:e.jsx(Ie,{placeholder:"Status"})}),e.jsxs(Te,{children:[e.jsx(M,{value:"all",children:"All Status"}),e.jsx(M,{value:"Pending",children:"Pending"}),e.jsx(M,{value:"Paid",children:"Paid"}),e.jsx(M,{value:"Overdue",children:"Overdue"}),e.jsx(M,{value:"Cancelled",children:"Cancelled"})]})]}),e.jsxs(De,{value:_e,onValueChange:t=>{if(is(t),t!=="all"){const s=p.filter(a=>a.client_id===t&&(a.calculatedStatus==="Pending"||a.calculatedStatus==="Overdue")).map(a=>a.id);if(s.length>0){L(s);const a=h.find(n=>n.id===t);f.success(`Auto-selected ${s.length} unpaid dues for ${a?.client_name||"Client"}`)}}},children:[e.jsx(Pe,{className:"w-full sm:w-[180px] h-9 text-xs rounded-xl font-bold",children:e.jsx(Ie,{placeholder:"All Clients"})}),e.jsxs(Te,{children:[e.jsx(M,{value:"all",children:"All Clients"}),h.map(t=>e.jsx(M,{value:t.id,children:t.client_name},t.id))]})]})]}),e.jsxs(u,{variant:"default",size:"sm",onClick:()=>{ge(""),ze(!0)},className:"h-9 px-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-sm flex items-center justify-center gap-1.5 text-xs w-full sm:w-auto",children:[e.jsx(Ue,{className:"w-4 h-4"})," Mark Due Date ",v.length>0?`(${v.length})`:""]}),_e!=="all"&&e.jsxs(u,{variant:"default",size:"sm",className:"h-9 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-sm text-xs w-full sm:w-auto",onClick:()=>{const t=p.filter(s=>s.client_id===_e&&(s.calculatedStatus==="Pending"||s.calculatedStatus==="Overdue")).map(s=>s.id);if(t.length>0){L(t);const s=h.find(a=>a.id===_e);f.success(`Selected all ${t.length} unpaid dues for ${s?.client_name||"Client"}`)}else f.info("No unpaid dues found for this client")},children:[e.jsx(Ne,{className:"w-3.5 h-3.5 mr-1.5"})," Select All Unpaid"]})]})]}),e.jsxs(F,{className:"p-0",children:[v.length>0&&e.jsxs("div",{className:"p-3 px-6 bg-primary/10 border-b border-primary/20 flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-200",children:[e.jsxs("div",{className:"flex items-center gap-3",children:[e.jsxs("span",{className:"inline-flex items-center px-2.5 py-1 rounded-lg bg-primary text-primary-foreground font-bold text-xs",children:[v.length," Selected"]}),e.jsxs("span",{className:"text-xs font-semibold text-foreground",children:["Total: ",e.jsx("span",{className:"text-primary font-bold",children:ke(Oe)})]})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsxs("div",{className:"flex items-center gap-1.5 bg-background p-1 px-2 rounded-xl border border-border",children:[e.jsx(Ue,{className:"w-3.5 h-3.5 text-amber-500 shrink-0"}),e.jsx("span",{className:"text-xs font-semibold text-muted-foreground hidden sm:inline",children:"Set Due Date:"}),e.jsx("input",{type:"date",value:pt,onChange:t=>{const s=t.target.value;Tt(s),s&&Ot(s)},className:"bg-transparent text-xs font-medium focus:outline-none cursor-pointer"}),e.jsx(u,{type:"button",size:"sm",variant:"default",disabled:nt||!pt,onClick:()=>Ot(pt),className:"h-7 text-xs rounded-lg px-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold",children:nt?"Saving...":"Apply Date"})]}),e.jsxs(u,{type:"button",size:"sm",onClick:Pt,className:"h-8 text-xs rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold gap-1 shadow-sm",title:"Send Collective Invoice directly via Aisensy WhatsApp API",children:[e.jsx(dt,{className:"w-3.5 h-3.5 text-white fill-white/20"})," WhatsApp API"]}),e.jsxs(u,{type:"button",size:"sm",variant:"outline",onClick:It,className:"h-8 text-xs rounded-xl border-success/30 text-success hover:bg-success/10 font-semibold",children:[e.jsx(Ne,{className:"w-3.5 h-3.5 mr-1"})," Mark Paid"]}),e.jsx(u,{type:"button",size:"sm",variant:"ghost",onClick:()=>L([]),className:"h-8 text-xs rounded-xl text-muted-foreground hover:bg-muted",children:"Clear"})]})]}),e.jsx("div",{className:"hidden md:block overflow-x-auto",children:e.jsxs(Je,{children:[e.jsx(Ke,{className:"bg-muted/50",children:e.jsxs(Z,{children:[e.jsx(y,{className:"w-[50px] pl-6",children:e.jsx("input",{type:"checkbox",className:"rounded border-muted-foreground/30 text-primary focus:ring-primary w-4 h-4 cursor-pointer",checked:E.length>0&&v.length===E.length,onChange:t=>{t.target.checked?L(E.map(s=>s.id)):L([])}})}),e.jsx(y,{children:"Trip Date"}),e.jsx(y,{className:"cursor-pointer hover:text-foreground",onClick:()=>tt("client_name"),children:"Client"}),e.jsx(y,{className:"cursor-pointer hover:text-foreground",onClick:()=>tt("amount"),children:"Amount"}),e.jsx(y,{children:"Docs"}),e.jsx(y,{className:"cursor-pointer hover:text-foreground",onClick:()=>tt("due_date"),children:"Due Date"}),e.jsx(y,{className:"cursor-pointer hover:text-foreground",onClick:()=>tt("status"),children:"Status"}),e.jsx(y,{className:"text-right pr-6",children:"Actions"})]})}),e.jsx(Xe,{children:E.length===0?e.jsx(Z,{children:e.jsxs(b,{colSpan:8,className:"text-center py-12 text-muted-foreground",children:[e.jsx(je,{className:"w-12 h-12 mx-auto mb-3 opacity-20"}),"No payment requests found."]})}):E.map(t=>{const s=t.actualTripDate||t.expand?.trip_id?.date||t.linkedTrip?.date||t.request_date,a=s&&S(s)?R(S(s),"dd MMM yyyy"):"",tripObj=t.expand?.trip_id||t.linkedTrip||{},hasPod=Boolean(tripObj.pod_file||tripObj.pod_document||tripObj.pod_link||t.pod_file),utrText=String(t.utr_number||tripObj.client_balance_utr||(String(t.notes||"").match(/UTR[:\s#]*([A-Za-z0-9_-]+)/i)?.[1])||"").trim(),cleanClientName=stripClientEmoji(t.expand?.client_id?.client_name||"Unknown Client");return e.jsxs(Z,{className:"hover:bg-muted/30",children:[e.jsx(b,{className:"pl-6",children:e.jsx("input",{type:"checkbox",className:"rounded border-muted-foreground/30 text-primary focus:ring-primary w-4 h-4 cursor-pointer",checked:v.includes(t.id),onChange:n=>{n.target.checked?L(r=>[...r,t.id]):L(r=>r.filter(o=>o!==t.id))}})}),e.jsx(b,{className:"whitespace-nowrap text-sm text-foreground font-medium",children:a}),e.jsxs(b,{children:[e.jsxs("div",{className:"flex items-center gap-1.5 flex-wrap",children:[e.jsx("span",{className:"font-medium text-sm text-foreground",children:cleanClientName}),(()=>{const n=ds[t.client_id||t.expand?.client_id?.id];return n?n.isExceeded?e.jsx(ne,{variant:"destructive",className:"text-[9px] px-1.5 py-0 font-bold",title:"Client has exceeded approved credit limit",children:"🚨 Over Limit"}):n.isWarning?e.jsx(ne,{className:"bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[9px] px-1.5 py-0 font-bold",title:"Client is near credit limit threshold",children:"⚠️ Near Limit"}):null:null})()]}),e.jsxs("div",{className:"text-[11px] text-muted-foreground font-mono flex flex-wrap items-center gap-x-2 gap-y-0.5",children:[e.jsxs("span",{children:["Trip: ",tripObj.trip_id||t.trip_id]}),(tripObj.lr_number)?e.jsxs("span",{className:"text-cyan-400",children:["• LR: ",tripObj.lr_number]}):null,(tripObj.client_trip_id)?e.jsxs("span",{className:"text-indigo-400",children:["• Client ID: ",tripObj.client_trip_id]}):null]})]}),e.jsx(b,{className:"amount-display text-sm font-medium",children:e.jsxs("div",{className:"space-y-1",children:[t.calculatedStatus==="Paid"?e.jsxs("div",{className:"flex flex-wrap items-center gap-1.5",children:[e.jsx("span",{className:"font-bold text-sm text-emerald-400",children:ke(0)}),e.jsxs("span",{className:"text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 font-semibold",children:["Settled: ",ke(t.settledTotal||t.paidTotal||t.amount)]})]}):e.jsx("span",{className:"font-bold text-sm text-primary block",children:ke(t.amount)}),e.jsxs("div",{className:"flex flex-wrap gap-1",children:[(t.paidTotal>0||tripObj.advance_received_from_client>0)&&e.jsxs("span",{className:"text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold",children:["Adv -",ke(t.paidTotal||tripObj.advance_received_from_client)]}),Number(t.munAmount||tripObj.munsiyana||0)>0&&e.jsxs("span",{className:"text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-semibold",children:["Mun -",ke(Number(t.munAmount||tripObj.munsiyana))]}),Number(t.tdsAmount||tripObj.tds_deducted_receivable||0)>0&&e.jsxs("span",{className:"text-[9px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 font-semibold",children:["TDS -",ke(Number(t.tdsAmount||tripObj.tds_deducted_receivable))]}),Number(t.dmgAmount||tripObj.damage_deduction||0)>0&&e.jsxs("span",{className:"text-[9px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 font-semibold",children:["Dmg -",ke(Number(t.dmgAmount||tripObj.damage_deduction))]}),Number(t.othAmount||tripObj.other_deductions||0)>0&&e.jsxs("span",{className:"text-[9px] px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300 font-semibold",children:["Ded -",ke(Number(t.othAmount||tripObj.other_deductions))]}),Number(t.extraCharges||tripObj.extra_charges||0)>0&&e.jsxs("span",{className:"text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-semibold",children:["Ext +",ke(Number(t.extraCharges||tripObj.extra_charges))]}),Number(t.detentionAmount||0)>0&&e.jsxs("span",{className:"text-[9px] px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 font-semibold",children:["Det +",ke(Number(t.detentionAmount))]}),utrText?e.jsx("button",{type:"button",onClick:()=>re(t),className:"text-[9px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 font-mono font-bold cursor-pointer",children:`UTR: ${utrText}`}):((t.calculatedStatus==="Paid"||t.calculatedStatus==="Partially Paid")&&e.jsx("button",{type:"button",onClick:()=>re(t),className:"text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 border border-amber-500/30 font-semibold cursor-pointer",children:"+ Add UTR"}))]})]})}),e.jsx(b,{children:hasPod?e.jsx(ne,{variant:"outline",className:"bg-emerald-500/15 text-emerald-400 border-emerald-500/30 text-[10px] font-bold",children:"✓ POD"}):e.jsx(ne,{variant:"outline",className:"bg-rose-500/15 text-rose-400 border-rose-500/30 text-[10px] font-bold",children:"No POD"})}),e.jsx(b,{children:e.jsxs("div",{className:"flex items-center gap-1.5",children:[e.jsx("span",{className:Q("text-sm font-medium",t.calculatedStatus==="Overdue"&&"text-destructive font-bold"),children:t.due_date&&S(t.due_date)?R(S(t.due_date),"dd MMM yyyy"):"No Due Date"}),e.jsx("div",{className:"relative group/due inline-flex",children:e.jsxs("span",{className:"relative inline-flex items-center justify-center w-6 h-6 rounded-md bg-slate-800/80 hover:bg-blue-600/30 border border-slate-700 text-[11px] cursor-pointer shrink-0",title:"Change Due Date",children:["📅",e.jsx("input",{type:"date",className:"absolute inset-0 w-full h-full opacity-0 cursor-pointer",value:t.due_date&&S(t.due_date)?S(t.due_date).toISOString().split("T")[0]:"",onChange:n=>xs(t.id,n.target.value)})]})})]})}),e.jsx(b,{children:e.jsxs("div",{className:"flex flex-col items-start gap-1",children:[e.jsx(ne,{variant:"outline",className:Q("border uppercase tracking-wider text-[10px]",t.calculatedStatus==="Paid"?"bg-success/10 text-success border-success/20":t.calculatedStatus==="Partially Paid"?"bg-cyan-500/15 text-cyan-400 border-cyan-500/30":t.calculatedStatus==="Overdue"?"bg-destructive/10 text-destructive border-destructive/20":t.calculatedStatus==="Pending"?"bg-warning/10 text-warning border-warning/20":"bg-muted text-muted-foreground border-border"),children:t.calculatedStatus}),t.calculatedStatus==="Overdue"&&e.jsxs("span",{className:"text-[10px] text-destructive font-medium",children:[t.daysOverdue," days late"]})]})}),e.jsxs(b,{className:"text-right pr-6",children:[e.jsxs("div",{className:"inline-flex items-center justify-end gap-1",children:[e.jsxs(u,{variant:"outline",size:"sm",className:"h-8 px-2 text-[11px] border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10",onClick:()=>{setChargeReq(t);setChargeForm({type:"Unloading Charges (Reimbursable)",amount:"",reason:""});},title:"Add Unloading / Extra Reimbursable Charge",children:["+ Charge"]}),e.jsxs(u,{variant:"outline",size:"sm",className:"h-8 px-2.5 text-[11px] font-bold",onClick:()=>re(t),children:[e.jsx(Ne,{className:"w-3.5 h-3.5 mr-1 text-success"}),t.calculatedStatus==="Paid"?"Edit Paid":t.calculatedStatus==="Partially Paid"?"Settle Bal":"Record Pay"]}),e.jsx(u,{variant:"ghost",size:"sm",className:"h-8 w-8 p-0 text-primary",onClick:()=>st(t),title:"Download PDF Invoice",children:e.jsx(je,{className:"w-3.5 h-3.5"})}),e.jsx(u,{variant:"ghost",size:"sm",className:"h-8 w-8 p-0 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10",onClick:()=>at(t),title:"WhatsApp Reminder",children:e.jsx($e,{className:"w-3.5 h-3.5"})}),e.jsxs(zt,{children:[e.jsx(Bt,{asChild:!0,children:e.jsx(u,{variant:"ghost",size:"sm",className:"h-8 w-8 p-0",children:e.jsx(ws,{className:"w-3.5 h-3.5"})})}),e.jsxs(Ut,{align:"end",className:"w-44",children:[e.jsx(Ve,{onClick:()=>window.open(`/invoice-matching?tripId=${t.trip_id}`,"_blank"),className:"text-xs cursor-pointer",children:"Invoice Matching"}),e.jsx(Ve,{onClick:()=>setAuditModalReq(t),className:"text-xs cursor-pointer",children:"Audit History"}),(t.calculatedStatus==="Paid"||t.calculatedStatus==="Partially Paid")&&e.jsx(Ve,{onClick:()=>re(t),className:"text-xs text-rose-400 font-bold cursor-pointer",children:"Revert to Unpaid"}),(t.calculatedStatus==="Pending"||t.calculatedStatus==="Overdue")&&e.jsx(Ve,{onClick:()=>x(t),className:"text-xs text-destructive cursor-pointer",children:"Cancel Request"})]})]})]})]})]},t.id)})})]})}),e.jsx("div",{className:"block md:hidden space-y-3.5 p-3 sm:p-4",children:E.length===0?e.jsxs("div",{className:"text-center py-12 text-sm text-muted-foreground p-6 bg-card rounded-2xl border border-border/60",children:[e.jsx(je,{className:"w-10 h-10 mb-3 opacity-20 mx-auto text-primary"}),e.jsx("p",{className:"font-bold text-foreground",children:"No payment requests found."})]}):E.map(t=>{const s=t.calculatedStatus==="Overdue",a=t.calculatedStatus==="Pending"||t.calculatedStatus==="Overdue",tripObj=t.linkedTrip||t.expand?.trip_id||{},hasPod=Boolean(tripObj?.pod_file||tripObj?.pod_link||["received","verified"].includes(String(tripObj?.pod_status||"").toLowerCase())),utrText=String(t.utr_number||tripObj?.client_balance_utr||(String(t.notes||"").match(/UTR[:\s#]*([A-Za-z0-9_-]+)/i)?.[1])||"").trim();return e.jsxs("div",{className:"p-3.5 rounded-2xl bg-card border border-border/70 space-y-3 relative shadow-md hover:border-primary/25 transition-all",children:[e.jsxs("div",{className:"flex justify-between items-start gap-2 border-b border-border/40 pb-2.5",children:[e.jsxs("div",{className:"flex items-start gap-2.5 min-w-0",children:[a&&e.jsx("input",{type:"checkbox",className:"rounded border-slate-700 accent-primary w-4 h-4 mt-0.5 cursor-pointer shrink-0",checked:v.includes(t.id),onChange:n=>{n.target.checked?L(r=>[...r,t.id]):L(r=>r.filter(o=>o!==t.id))}}),e.jsxs("div",{className:"min-w-0",children:[e.jsx("p",{className:"font-extrabold text-sm text-foreground truncate",children:t.expand?.client_id?.client_name||"Unknown Client"}),e.jsxs("div",{className:"flex flex-wrap items-center gap-1 mt-0.5",children:[e.jsxs("span",{className:"text-[10px] font-mono text-primary bg-primary/10 border border-primary/20 px-1.5 py-0.2 rounded mt-0.5 inline-block",children:["Trip: ",t.expand?.trip_id?.trip_id||t.trip_id]}),(t.expand?.trip_id?.lr_number||t.linkedTrip?.lr_number)?e.jsxs("span",{className:"text-[10px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-1.5 py-0.2 rounded inline-block",children:["LR: ",t.expand?.trip_id?.lr_number||t.linkedTrip?.lr_number]}):null,(t.expand?.trip_id?.client_trip_id||t.linkedTrip?.client_trip_id)?e.jsxs("span",{className:"text-[10px] font-mono text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.2 rounded inline-block",children:["Client ID: ",t.expand?.trip_id?.client_trip_id||t.linkedTrip?.client_trip_id]}):null]})]})]}),e.jsxs("div",{className:"text-right shrink-0",children:[e.jsx("p",{className:"font-black text-sm text-emerald-400 tabular-nums",children:t.calculatedStatus==="Paid"?`${ke(0)} (Settled: ${ke(t.settledTotal||t.paidTotal||t.amount)})`:ke(t.amount)}),(Number(t.extraCharges||t.linkedTrip?.extra_charges||0)>0)&&e.jsxs("p",{className:"text-[9px] text-cyan-400 font-semibold",children:["(Extra: +",ke(Number(t.extraCharges||t.linkedTrip?.extra_charges||0)),")"]}),(Number(t.detentionAmount||0)>0)&&e.jsxs("p",{className:"text-[9px] text-rose-400 font-semibold",children:["(Detention: +",ke(Number(t.detentionAmount||0)),")"]}),e.jsx("p",{className:"text-[10px] text-muted-foreground mt-0.5",children:t.request_date&&S(t.request_date)?R(S(t.request_date),"dd MMM yyyy"):""})]})]}),e.jsxs("div",{className:"flex flex-wrap gap-1.5",children:[
          (t.paidTotal>0||tripObj.advance_received_from_client>0)&&e.jsxs("span",{className:"text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 font-semibold",children:["Adv -",ke(t.paidTotal||tripObj.advance_received_from_client)]}),
          Number(t.munAmount||tripObj.munsiyana||0)>0&&e.jsxs("span",{className:"text-[10px] px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-400 font-semibold",children:["Mun -",ke(Number(t.munAmount||tripObj.munsiyana))]}),
          Number(t.tdsAmount||tripObj.tds_deducted_receivable||0)>0&&e.jsxs("span",{className:"text-[10px] px-1.5 py-0.5 rounded-md bg-purple-500/15 text-purple-300 font-semibold",children:["TDS -",ke(Number(t.tdsAmount||tripObj.tds_deducted_receivable))]}),
          Number(t.dmgAmount||tripObj.damage_deduction||0)>0&&e.jsxs("span",{className:"text-[10px] px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-300 font-semibold",children:["Dmg -",ke(Number(t.dmgAmount||tripObj.damage_deduction))]}),
          Number(t.othAmount||tripObj.other_deductions||0)>0&&e.jsxs("span",{className:"text-[10px] px-1.5 py-0.5 rounded-md bg-slate-700/60 text-slate-300 font-semibold",children:["Ded -",ke(Number(t.othAmount||tripObj.other_deductions))]}),
          Number(t.extraCharges||tripObj.extra_charges||0)>0&&e.jsxs("span",{className:"text-[10px] px-1.5 py-0.5 rounded-md bg-cyan-500/10 text-cyan-400 font-semibold",children:["Ext +",ke(Number(t.extraCharges||tripObj.extra_charges))]}),
          Number(t.detentionAmount||0)>0&&e.jsxs("span",{className:"text-[10px] px-1.5 py-0.5 rounded-md bg-rose-500/10 text-rose-400 font-semibold",children:["Det +",ke(Number(t.detentionAmount))]}),
          e.jsx("span",{className:hasPod?"text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 font-bold":"text-[10px] px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-400 border border-rose-500/25 font-bold",children:hasPod?"✓ POD":"No POD"}),
          utrText?e.jsx("button",{type:"button",onClick:()=>re(t),className:"text-[10px] px-1.5 py-0.5 rounded-md bg-blue-500/15 text-blue-300 font-mono font-bold",children:`UTR: ${utrText}`}):((t.calculatedStatus==="Paid"||t.calculatedStatus==="Partially Paid")&&e.jsx("button",{type:"button",onClick:()=>re(t),className:"text-[10px] px-1.5 py-0.5 rounded-md bg-slate-800 text-amber-300 border border-amber-500/30 font-semibold",children:"+ Add UTR"}))
        ]}),
        e.jsxs("div",{className:"grid grid-cols-2 gap-2 p-2 rounded-xl bg-muted/20 border border-border/40 text-xs",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-[10px] text-muted-foreground uppercase font-bold",children:"Due Date"}),e.jsx("p",{className:Q("font-bold mt-0.5 text-[11px]",s&&"text-destructive font-black"),children:t.due_date&&S(t.due_date)?R(S(t.due_date),"dd MMM yyyy"):"—"})]}),e.jsxs("div",{children:[e.jsx("p",{className:"text-[10px] text-muted-foreground uppercase font-bold",children:"Status"}),e.jsxs("div",{className:"flex items-center gap-1.5 mt-0.5",children:[e.jsx(ne,{variant:"outline",className:Q("border uppercase tracking-wider text-[9px] px-2 py-0.5 rounded-lg font-extrabold",t.calculatedStatus==="Paid"?"bg-emerald-500/10 text-emerald-400 border-emerald-500/25":t.calculatedStatus==="Partially Paid"?"bg-cyan-500/15 text-cyan-400 border-cyan-500/30":t.calculatedStatus==="Overdue"?"bg-rose-500/10 text-rose-400 border-rose-500/25":t.calculatedStatus==="Pending"?"bg-amber-500/10 text-amber-400 border-amber-500/25":"bg-muted text-muted-foreground border-border"),children:t.calculatedStatus}),s&&e.jsxs("span",{className:"text-[9px] text-rose-400 font-bold",children:["(",t.daysOverdue,"d late)"]})]})]})]}),
        e.jsxs("div",{className:"space-y-2 pt-1.5 border-t border-border/40",children:[
          e.jsxs("div",{className:"grid grid-cols-3 gap-1.5",children:[
            e.jsxs(u,{variant:"default",size:"sm",className:"col-span-2 h-8 px-3 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm",onClick:()=>re(t),children:[e.jsx(Ne,{className:"w-3.5 h-3.5 mr-1"}),t.calculatedStatus==="Paid"?"Edit Paid":t.calculatedStatus==="Partially Paid"?"Settle Bal":"Record Pay"]}),
            e.jsx(u,{variant:"outline",size:"sm",className:"h-8 px-2 text-xs font-bold rounded-xl border-cyan-500/30 text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20",onClick:()=>{setChargeReq(t);setChargeForm({type:"Unloading Charges (Reimbursable)",amount:"",reason:""});},children:"+ Charge"})
          ]}),
          e.jsxs("div",{className:"flex items-center gap-1.5",children:[
            e.jsxs(u,{variant:"outline",size:"sm",className:"h-8 px-3 text-xs font-bold rounded-xl text-emerald-400 border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 flex-1",onClick:()=>at(t),children:[e.jsx($e,{className:"w-3.5 h-3.5 mr-1"})," WhatsApp"]}),
            e.jsxs(u,{variant:"outline",size:"sm",className:"h-8 px-2.5 text-xs text-foreground font-bold rounded-xl border-border bg-muted/30 hover:bg-muted",onClick:()=>st(t),title:"Invoice PDF",children:[e.jsx(je,{className:"w-3.5 h-3.5 mr-1"}),"PDF"]}),
            e.jsxs(zt,{children:[e.jsx(Bt,{asChild:!0,children:e.jsx(u,{variant:"outline",size:"sm",className:"h-8 w-8 p-0 rounded-xl text-muted-foreground hover:text-foreground border-border bg-muted/30",children:e.jsx(ws,{className:"w-3.5 h-3.5"})})}),e.jsxs(Ut,{align:"end",className:"bg-card border-border shadow-2xl z-50 text-foreground w-44",children:[
              e.jsxs(Ve,{onClick:()=>window.open(`/invoice-matching?tripId=${t.trip_id}`,"_blank"),className:"text-xs font-semibold text-emerald-400 cursor-pointer",children:[e.jsx(Wt,{className:"w-3.5 h-3.5 mr-2"})," Invoice Matching"]}),
              e.jsx(Ve,{onClick:()=>setAuditModalReq(t),className:"text-xs font-semibold cursor-pointer",children:"Audit History"}),
              (t.calculatedStatus==="Paid"||t.calculatedStatus==="Partially Paid")&&e.jsx(Ve,{onClick:()=>re(t),className:"text-xs text-rose-400 font-bold cursor-pointer",children:"Revert to Unpaid"}),
              a&&e.jsxs(Ve,{onClick:()=>x(t),className:"text-xs font-semibold text-rose-400 cursor-pointer focus:text-rose-400 focus:bg-rose-500/10",children:[e.jsx(jt,{className:"w-3.5 h-3.5 mr-2"})," Cancel Request"]})
            ]})]})
          ]})
        ]})]},t.id)})})]})]})}),e.jsxs(Ge,{value:"credit",className:"space-y-6 m-0",children:[e.jsx("div",{className:"rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/40 via-slate-900/90 to-slate-900/90 p-3.5 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-sm",children:[e.jsxs("div",{className:"flex flex-wrap items-center gap-2.5 text-xs",children:[e.jsx("span",{className:"px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold",children:"🏦 Receiving Account"}),activePayAcc?e.jsxs(e.Fragment,{children:[e.jsx("span",{className:"font-extrabold text-white",children:activePayAcc.bank_name}),e.jsx("span",{className:"font-mono text-cyan-300",children:"A/C: "+activePayAcc.account_number}),activePayAcc.ifsc_code&&e.jsx("span",{className:"font-mono text-slate-300",children:"IFSC: "+activePayAcc.ifsc_code}),activePayAcc.upi_id&&e.jsx("span",{className:"px-2 py-0.5 rounded-md bg-blue-500/15 border border-blue-500/30 text-blue-300 font-mono font-semibold",children:"UPI: "+activePayAcc.upi_id})]}):e.jsx("span",{className:"text-amber-300 font-semibold",children:"No bank account configured yet — add in Settings → Payment Settings"})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[payAccounts.length>1&&e.jsx("select",{value:activePayAccId,onChange:ev=>setActivePayAccId(ev.target.value),className:"h-8 px-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-white cursor-pointer",children:payAccounts.map(a=>e.jsx("option",{value:a.id,children:a.bank_name+" ("+(a.account_number||"").slice(-4)+")"},a.id))}),activePayAcc&&e.jsx("button",{type:"button",onClick:()=>{navigator.clipboard.writeText(formatPrBankText(activePayAcc)).then(()=>f.success("Bank, UPI & QR links copied!")).catch(()=>{});},className:"h-8 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer",children:"📋 Copy Bank & QR"}),activePayAcc&&e.jsx("button",{type:"button",onClick:()=>{window.open("https://wa.me/?text="+encodeURIComponent(formatPrBankText(activePayAcc)),"_blank","noopener,noreferrer");},className:"h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer",children:"💬 Share Bank & QR"}),e.jsx("a",{href:"/dashboard/profile",className:"h-8 px-3 inline-flex items-center rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-300",children:"⚙️ Settings"})]})]}),e.jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",children:[e.jsx($,{className:"border-border/60 bg-card shadow-sm rounded-2xl",children:e.jsxs(F,{className:"p-5 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs font-bold uppercase tracking-wider text-muted-foreground",children:"Total Credit Limit"}),e.jsxs("p",{className:"text-2xl font-black text-foreground mt-1 font-mono",children:["₹",le.totalLimit.toLocaleString("en-IN")]}),e.jsxs("p",{className:"text-[11px] text-muted-foreground mt-0.5 font-medium",children:["Across ",le.totalClients," corporate clients"]})]}),e.jsx("div",{className:"p-3 bg-primary/10 text-primary rounded-2xl border border-primary/20 shrink-0",children:e.jsx(Ss,{className:"w-6 h-6"})})]})}),e.jsx($,{className:"border-border/60 bg-card shadow-sm rounded-2xl",children:e.jsxs(F,{className:"p-5 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs font-bold uppercase tracking-wider text-muted-foreground",children:"Current Exposure"}),e.jsxs("p",{className:"text-2xl font-black text-amber-500 mt-1 font-mono",children:["₹",le.totalOutstanding.toLocaleString("en-IN")]}),e.jsxs("div",{className:"flex items-center gap-1.5 mt-1",children:[e.jsx("div",{className:"w-16 h-1.5 bg-muted rounded-full overflow-hidden",children:e.jsx("div",{className:"bg-amber-500 h-full rounded-full",style:{width:`${le.utilizationPct}%`}})}),e.jsxs("span",{className:"text-[10px] text-muted-foreground font-semibold",children:[le.utilizationPct,"% Utilized"]})]})]}),e.jsx("div",{className:"p-3 bg-amber-500/10 text-amber-500 rounded-2xl border border-amber-500/20 shrink-0",children:e.jsx(Cs,{className:"w-6 h-6"})})]})}),e.jsx($,{className:"border-border/60 bg-card shadow-sm rounded-2xl",children:e.jsxs(F,{className:"p-5 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs font-bold uppercase tracking-wider text-muted-foreground",children:"Exceeded Limit"}),e.jsxs("p",{className:Q("text-2xl font-black mt-1 font-mono",le.exceededCount>0?"text-rose-500":"text-foreground"),children:[le.exceededCount," Clients"]}),e.jsx("p",{className:"text-[11px] text-muted-foreground mt-0.5 font-medium",children:"Hold new bookings / collect dues"})]}),e.jsx("div",{className:"p-3 bg-rose-500/10 text-rose-500 rounded-2xl border border-rose-500/20 shrink-0",children:e.jsx(ht,{className:"w-6 h-6"})})]})}),e.jsx($,{className:"border-border/60 bg-card shadow-sm rounded-2xl",children:e.jsxs(F,{className:"p-5 flex items-center justify-between",children:[e.jsxs("div",{children:[e.jsx("p",{className:"text-xs font-bold uppercase tracking-wider text-muted-foreground",children:"Available Credit"}),e.jsxs("p",{className:"text-2xl font-black text-emerald-500 mt-1 font-mono",children:["₹",le.totalRemaining.toLocaleString("en-IN")]}),e.jsx("p",{className:"text-[11px] text-muted-foreground mt-0.5 font-medium",children:"Safe buffer for dispatch"})]}),e.jsx("div",{className:"p-3 bg-emerald-500/10 text-emerald-500 rounded-2xl border border-emerald-500/20 shrink-0",children:e.jsx(Ne,{className:"w-6 h-6"})})]})})]}),e.jsxs($,{className:"shadow-sm border-border bg-card rounded-2xl overflow-hidden",children:[e.jsx("div",{className:"p-4 border-b border-border/40 flex flex-wrap justify-between items-center bg-muted/20 gap-3",children:e.jsxs("div",{className:"flex flex-1 flex-wrap gap-2.5 items-center min-w-[280px]",children:[e.jsxs("div",{className:"relative flex-1 min-w-[200px] max-w-sm",children:[e.jsx(Ft,{className:"absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground"}),e.jsx(ue,{placeholder:"Search client by name, company, contact...",value:We,onChange:t=>St(t.target.value),className:"pl-8 h-8 text-xs rounded-xl bg-background border-border/40"})]}),e.jsx("div",{className:"flex items-center bg-background rounded-xl p-0.5 border border-border/40",children:[{id:"all",label:`All (${Se.length})`},{id:"exceeded",label:`🚨 Exceeded (${le.exceededCount})`},{id:"warning",label:`⚠️ Warning (${le.warningCount})`},{id:"safe",label:"🟢 Safe"}].map(t=>e.jsx("button",{onClick:()=>ns(t.id),className:Q("px-2.5 py-1 rounded-lg text-xs font-semibold transition-all",Qe===t.id?"bg-muted text-foreground font-bold shadow-xs":"text-muted-foreground hover:text-foreground"),children:t.label},t.id))})]})}),e.jsx("div",{className:"overflow-x-auto",children:e.jsxs(Je,{children:[e.jsx(Ke,{className:"bg-muted/40 border-b border-border/30",children:e.jsxs(Z,{children:[e.jsx(y,{className:"text-xs font-black uppercase tracking-wider",children:"Client & Category"}),e.jsx(y,{className:"text-right text-xs font-black uppercase tracking-wider",children:"Approved Credit Limit"}),e.jsx(y,{className:"text-right text-xs font-black uppercase tracking-wider",children:"Current Outstanding"}),e.jsx(y,{className:"text-right text-xs font-black uppercase tracking-wider",children:"Available Buffer"}),e.jsx(y,{className:"text-center text-xs font-black uppercase tracking-wider",children:"Exposure Risk"}),e.jsx(y,{className:"text-right pr-6 text-xs font-black uppercase tracking-wider",children:"Actions"})]})}),e.jsx(Xe,{children:Se.filter(t=>{const s=We.toLowerCase().trim(),a=!s||(t.client_name||t.company_name||"").toLowerCase().includes(s)||(t.phone||"").includes(s);let n=!0;return Qe==="exceeded"?n=t.isExceeded:Qe==="warning"?n=t.isWarning:Qe==="safe"&&(n=!t.isExceeded&&!t.isWarning),a&&n}).map(t=>{const s=t.creditLimit>0?Math.min(100,Math.round(t.currentOutstanding/t.creditLimit*100)):0;return e.jsxs(Z,{className:Q("hover:bg-muted/30 transition-colors",t.isExceeded?"bg-rose-500/[0.03]":t.isWarning?"bg-amber-500/[0.03]":""),children:[e.jsx(b,{children:e.jsxs("div",{children:[e.jsx("p",{className:"font-bold text-sm text-foreground",children:t.client_name}),t.company_name&&e.jsx("p",{className:"text-xs text-muted-foreground",children:t.company_name}),e.jsx("div",{className:"flex items-center gap-1.5 mt-1",children:e.jsx(ne,{variant:"outline",className:"text-[9px] px-1.5 py-0 font-semibold border-border/70",children:t.client_type||t.billing_type||"Direct Client"})})]})}),e.jsxs(b,{className:"text-right font-mono text-xs font-bold text-foreground",children:["₹",t.creditLimit.toLocaleString("en-IN")]}),e.jsxs(b,{className:"text-right",children:[e.jsxs("span",{className:Q("font-mono text-xs font-bold",t.isExceeded?"text-rose-500 font-black":t.isWarning?"text-amber-500 font-black":"text-foreground"),children:["₹",t.currentOutstanding.toLocaleString("en-IN")]}),e.jsx("div",{className:"w-24 h-1.5 bg-muted rounded-full overflow-hidden ml-auto mt-1",children:e.jsx("div",{className:Q("h-full rounded-full",t.isExceeded?"bg-rose-500":t.isWarning?"bg-amber-500":"bg-emerald-500"),style:{width:`${s}%`}})})]}),e.jsx(b,{className:"text-right font-mono text-xs font-bold",children:e.jsxs("span",{className:t.creditRemaining<0?"text-rose-500":"text-emerald-600",children:["₹",Math.max(0,t.creditRemaining).toLocaleString("en-IN")]})}),e.jsx(b,{className:"text-center",children:t.isExceeded?e.jsxs(ne,{variant:"destructive",className:"text-[10px] font-bold px-2 py-0.5",children:["🚨 EXCEEDED (",s,"%)"]}):t.isWarning?e.jsxs(ne,{className:"bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-bold px-2 py-0.5",children:["⚠️ WARNING (",s,"%)"]}):e.jsxs(ne,{variant:"outline",className:"bg-emerald-500/10 text-emerald-600 border-emerald-500/30 text-[10px] font-bold px-2 py-0.5",children:["🟢 SAFE (",s,"%)"]})}),e.jsx(b,{className:"text-right pr-6",children:e.jsxs("div",{className:"flex justify-end items-center gap-1",children:[e.jsxs(u,{size:"sm",variant:"outline",onClick:()=>os(t),className:"h-7 px-2 text-[10px] font-bold rounded-lg border-primary/40 text-primary hover:bg-primary/10",children:[e.jsx(ks,{className:"w-3 h-3 mr-1"})," Edit Limit"]}),t.currentOutstanding>0&&e.jsxs(u,{size:"sm",variant:"outline",onClick:()=>I({client_id:t.id,expand:{client_id:t},amount:t.currentOutstanding,trip_id:"All Pending Invoices"}),className:"h-7 px-2 text-[10px] font-bold rounded-lg border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10",children:[e.jsx(dt,{className:"w-3 h-3 mr-1"})," Reminder"]})]})})]},t.id)})})]})})]})]}),e.jsxs(Ge,{value:"aging",className:"space-y-6 m-0",children:[
  // Top 4 Interactive Aging Cards
  e.jsxs("div",{className:"grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4",children:[
    // Card 1: Current / On Schedule
    e.jsxs($,{onClick:()=>setAgingFilter(agingFilter==="current"?"all":"current"),className:Q("border-t-4 border-t-emerald-500 bg-card shadow-sm cursor-pointer transition hover:border-emerald-400",agingFilter==="current"&&"ring-2 ring-emerald-500 bg-emerald-500/5"),children:[
      e.jsx(ce,{className:"pb-2",children:e.jsx(me,{className:"text-xs font-bold uppercase tracking-wider text-emerald-500",children:"Current (On Schedule)"})}),
      e.jsxs(F,{children:[
        e.jsxs("h3",{className:"text-2xl font-extrabold text-foreground",children:["Rs. ",fe.bucketCurrent.amount.toLocaleString("en-IN")]}),
        e.jsxs("p",{className:"text-xs text-muted-foreground mt-1 font-medium",children:[fe.bucketCurrent.count," Invoices (Not Due)"]})
      ]})
    ]}),

    // Card 2: 1 - 15 Days Overdue
    e.jsxs($,{onClick:()=>setAgingFilter(agingFilter==="1_15"?"all":"1_15"),className:Q("border-t-4 border-t-amber-500 bg-card shadow-sm cursor-pointer transition hover:border-amber-400",agingFilter==="1_15"&&"ring-2 ring-amber-500 bg-amber-500/5"),children:[
      e.jsx(ce,{className:"pb-2",children:e.jsx(me,{className:"text-xs font-bold uppercase tracking-wider text-amber-500",children:"1 - 15 Days Overdue"})}),
      e.jsxs(F,{children:[
        e.jsxs("h3",{className:"text-2xl font-extrabold text-foreground",children:["Rs. ",fe.bucket1_15.amount.toLocaleString("en-IN")]}),
        e.jsxs("p",{className:"text-xs text-muted-foreground mt-1 font-medium",children:[fe.bucket1_15.count," Invoices (Grace Period)"]})
      ]})
    ]}),

    // Card 3: 16 - 30 Days Overdue
    e.jsxs($,{onClick:()=>setAgingFilter(agingFilter==="16_30"?"all":"16_30"),className:Q("border-t-4 border-t-orange-500 bg-card shadow-sm cursor-pointer transition hover:border-orange-400",agingFilter==="16_30"&&"ring-2 ring-orange-500 bg-orange-500/5"),children:[
      e.jsx(ce,{className:"pb-2",children:e.jsx(me,{className:"text-xs font-bold uppercase tracking-wider text-orange-500",children:"16 - 30 Days Overdue"})}),
      e.jsxs(F,{children:[
        e.jsxs("h3",{className:"text-2xl font-extrabold text-foreground",children:["Rs. ",fe.bucket16_30.amount.toLocaleString("en-IN")]}),
        e.jsxs("p",{className:"text-xs text-muted-foreground mt-1 font-medium",children:[fe.bucket16_30.count," Invoices (Follow-up)"]})
      ]})
    ]}),

    // Card 4: 31+ Days Overdue (Critical)
    e.jsxs($,{onClick:()=>setAgingFilter(agingFilter==="31_plus"?"all":"31_plus"),className:Q("border-t-4 border-t-rose-500 bg-card shadow-sm cursor-pointer transition hover:border-rose-400",agingFilter==="31_plus"&&"ring-2 ring-rose-500 bg-rose-500/5"),children:[
      e.jsx(ce,{className:"pb-2",children:e.jsx(me,{className:"text-xs font-bold uppercase tracking-wider text-rose-500",children:"31+ Days (High Risk)"})}),
      e.jsxs(F,{children:[
        e.jsxs("h3",{className:"text-2xl font-extrabold text-foreground",children:["Rs. ",fe.bucket31_60.amount.toLocaleString("en-IN")]}),
        e.jsxs("p",{className:"text-xs text-muted-foreground mt-1 font-medium",children:[fe.bucket31_60.count," Invoices (Escalation)"]})
      ]})
    ]})
  ]}),

  // Aging Breakdown Table Card
  e.jsxs($,{className:"shadow-sm",children:[
    e.jsxs(ce,{className:"flex flex-col md:flex-row justify-between items-start md:items-center gap-3.5 pb-4",children:[
      e.jsxs("div",{children:[
        e.jsx(me,{className:"text-base sm:text-lg font-bold",children:"Aging Invoice Breakdown"}),
        e.jsxs(Vt,{className:"text-xs text-muted-foreground mt-0.5",children:[
          "Full receivables schedule • ",
          e.jsxs("span",{className:"text-rose-500 font-bold",children:[fe.totalOverdueCount," Overdue (Rs. ",fe.totalOverdueAmt.toLocaleString("en-IN"),")"]}),
          " • ",
          e.jsxs("span",{className:"text-emerald-500 font-bold",children:[fe.bucketCurrent.count," On Schedule (Rs. ",fe.bucketCurrent.amount.toLocaleString("en-IN"),")"]})
        ]})
      ]}),
      e.jsxs("div",{className:"flex items-center gap-1.5 flex-wrap",children:[
        e.jsxs("button",{type:"button",onClick:()=>setAgingFilter("all"),className:Q("px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer",agingFilter==="all"?"bg-primary text-primary-foreground shadow-sm":"bg-muted/50 text-muted-foreground hover:text-foreground"),children:["All Unpaid (",p.filter(t=>t.calculatedStatus==="Pending"||t.calculatedStatus==="Overdue").length,")"]}),
        e.jsxs("button",{type:"button",onClick:()=>setAgingFilter("overdue"),className:Q("px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer",agingFilter==="overdue"?"bg-rose-600 text-white shadow-sm":"bg-rose-500/10 text-rose-400 hover:bg-rose-500/20"),children:["Overdue (",fe.totalOverdueCount,")"]}),
        e.jsxs("button",{type:"button",onClick:()=>setAgingFilter("current"),className:Q("px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer",agingFilter==="current"?"bg-emerald-600 text-white shadow-sm":"bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"),children:["On Schedule (",fe.bucketCurrent.count,")"]}),
        e.jsxs("button",{type:"button",onClick:()=>setAgingFilter("1_15"),className:Q("px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer",agingFilter==="1_15"?"bg-amber-600 text-white shadow-sm":"bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"),children:["1-15d Late (",fe.bucket1_15.count,")"]}),
        e.jsxs("button",{type:"button",onClick:()=>setAgingFilter("16_30"),className:Q("px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer",agingFilter==="16_30"?"bg-orange-600 text-white shadow-sm":"bg-orange-500/10 text-orange-400 hover:bg-orange-500/20"),children:["16-30d Late (",fe.bucket16_30.count,")"]})
      ]})
    ]}),
    e.jsx(F,{className:"p-0",children:e.jsx("div",{className:"overflow-x-auto",children:e.jsxs(Je,{children:[
      e.jsx(Ke,{className:"bg-muted/30",children:e.jsxs(Z,{children:[
        e.jsx(y,{children:"Client"}),
        e.jsx(y,{children:"Trip ID"}),
        e.jsx(y,{children:"Amount"}),
        e.jsx(y,{children:"Due Date & Aging Status"}),
        e.jsx(y,{children:"Aging Bucket"}),
        e.jsx(y,{className:"text-right",children:"Actions"})
      ]})}),
      e.jsx(Xe,{children:(()=>{
        const items = p.filter(t => {
          if (t.calculatedStatus !== "Pending" && t.calculatedStatus !== "Overdue") return false;
          const days = t.daysOverdue || 0;
          if (agingFilter === "overdue") return days > 0;
          if (agingFilter === "current") return days <= 0;
          if (agingFilter === "1_15") return days > 0 && days <= 15;
          if (agingFilter === "16_30") return days > 15 && days <= 30;
          if (agingFilter === "31_plus") return days > 30;
          return true;
        }).sort((t1, t2) => (t2.daysOverdue || 0) - (t1.daysOverdue || 0));

        if (items.length === 0) {
          return e.jsx(Z,{children:e.jsx(b,{colSpan:6,className:"text-center py-8 text-muted-foreground",children:"No invoices matching this aging filter."})});
        }

        return items.map(t => {
          const s = t.daysOverdue || 0;
          let a = "Current (Not Due)", n = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20", daysLabel = "✓ On Schedule", daysColor = "text-emerald-400";
          if (s > 60) {
            a = "60+ Days (High Risk)";
            n = "bg-rose-500/10 text-rose-400 border-rose-500/30";
            daysLabel = s + " Days Late";
            daysColor = "text-rose-400";
          } else if (s > 30) {
            a = "31-60 Days Late";
            n = "bg-orange-500/10 text-orange-400 border-orange-500/30";
            daysLabel = s + " Days Late";
            daysColor = "text-orange-400";
          } else if (s > 15) {
            a = "16-30 Days Late";
            n = "bg-amber-500/10 text-amber-400 border-amber-500/30";
            daysLabel = s + " Days Late";
            daysColor = "text-amber-400";
          } else if (s > 0) {
            a = "1-15 Days Late";
            n = "bg-yellow-500/10 text-yellow-400 border-yellow-500/30";
            daysLabel = s + " Days Late";
            daysColor = "text-yellow-400";
          }

          const dueDateStr = t.due_date ? new Date(t.due_date).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }) : "-";

          return e.jsxs(Z,{className:"hover:bg-muted/30 transition",children:[
            e.jsx(b,{className:"font-bold text-white",children:t.expand?.client_id?.client_name||"Unknown Client"}),
            e.jsx(b,{className:"font-mono text-xs text-muted-foreground",children:t.expand?.trip_id?.trip_id||t.trip_id||"-"}),
            e.jsxs(b,{className:"font-bold text-sm font-mono text-white",children:["Rs. ",Number(t.amount||0).toLocaleString("en-IN")]}),
            e.jsxs(b,{children:[
              e.jsx("div",{className:Q("font-bold text-xs", daysColor),children:daysLabel}),
              e.jsxs("div",{className:"text-[10px] text-muted-foreground mt-0.5",children:["Due: ", dueDateStr]})
            ]}),
            e.jsx(b,{children:e.jsx(ne,{variant:"outline",className:Q("font-bold text-[10px] px-2 py-0.5 rounded-full",n),children:a})}),
            e.jsxs(b,{className:"text-right space-x-2",children:[
              e.jsxs(u,{variant:"ghost",size:"sm",className:"h-8 text-emerald-600 dark:text-emerald-400 cursor-pointer",onClick:()=>at(t),children:[
                e.jsx("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round",className:"w-3.5 h-3.5 mr-1 inline",children:e.jsx("path",{d:"M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"})}),
                " WhatsApp"
              ]}),
              e.jsxs(u,{variant:"outline",size:"sm",className:"h-8 cursor-pointer",onClick:()=>re(t),children:[
                e.jsx("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round",className:"w-3.5 h-3.5 mr-1 text-emerald-500 inline",children:e.jsx("path",{d:"M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3"})}),
                " Mark Paid"
              ]})
            ]})
          ]}, t.id);
        });
      })()})
    ]})})})
  ]})
]}),e.jsx(Ge,{value:"ledger",className:"space-y-6 m-0",children:e.jsxs($,{className:"shadow-sm",children:[e.jsx(ce,{className:"flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4",children:e.jsxs("div",{children:[e.jsx(me,{className:"text-xl",children:"Client Account Ledgers"}),e.jsx(Vt,{children:"Comprehensive invoice and collection summary per client"})]})}),e.jsx(F,{className:"p-0",children:e.jsx("div",{className:"overflow-x-auto",children:e.jsxs(Je,{children:[e.jsx(Ke,{className:"bg-muted/30",children:e.jsxs(Z,{children:[e.jsx(y,{children:"Client Name"}),e.jsx(y,{children:"Total Invoiced"}),e.jsx(y,{children:"Total Paid"}),e.jsx(y,{children:"Outstanding Dues"}),e.jsx(y,{children:"Overdue Count"}),e.jsx(y,{className:"text-right",children:"Actions"})]})}),e.jsx(Xe,{children:At.length===0?e.jsx(Z,{children:e.jsx(b,{colSpan:6,className:"text-center py-8 text-muted-foreground",children:"No client ledgers found."})}):At.map(t=>{const s=es.includes(t.client_id);return e.jsxs(Qt.Fragment,{children:[e.jsxs(Z,{className:"hover:bg-muted/30 cursor-pointer",onClick:()=>rs(t.client_id),children:[e.jsx(b,{className:"font-bold text-sm",children:e.jsxs("div",{className:"flex items-center gap-2",children:[s?e.jsx(Ds,{className:"w-4 h-4 text-muted-foreground"}):e.jsx(Ps,{className:"w-4 h-4 text-muted-foreground"}),e.jsxs("div",{children:[t.client_name,t.client_obj?.phone&&e.jsxs("span",{className:"block text-xs font-normal text-muted-foreground mt-0.5",children:["📞 ",t.client_obj.phone]})]})]})}),e.jsxs(b,{className:"font-semibold text-sm",children:["₹",t.totalInvoiced.toLocaleString("en-IN")]}),e.jsxs(b,{className:"font-semibold text-sm text-emerald-600 dark:text-emerald-400",children:["₹",t.totalPaid.toLocaleString("en-IN")]}),e.jsxs(b,{className:"font-extrabold text-sm text-amber-600 dark:text-amber-400",children:["₹",t.totalOutstanding.toLocaleString("en-IN")]}),e.jsx(b,{children:t.overdueCount>0?e.jsxs(ne,{variant:"outline",className:"bg-rose-500/10 text-rose-500 border-rose-500/20 font-bold",children:[t.overdueCount," Overdue"]}):e.jsx(ne,{variant:"outline",className:"bg-emerald-500/10 text-emerald-500 border-emerald-500/20",children:"Clean Record"})}),e.jsx(b,{className:"text-right space-x-2",onClick:a=>a.stopPropagation(),children:e.jsxs(u,{variant:"outline",size:"sm",className:"h-8 border-emerald-600/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 font-bold",onClick:()=>{const a=t.requests.filter(n=>n.calculatedStatus==="Pending"||n.calculatedStatus==="Overdue");a.length>0?(L(a.map(n=>n.id)),f.success(`Selected ${a.length} unpaid trips for ${t.client_name}`),W(!0)):f.info(`No unpaid dues for ${t.client_name}`)},children:[e.jsx($e,{className:"w-3.5 h-3.5 mr-1"})," Share Statement"]})})]}),s&&e.jsx(Z,{className:"bg-muted/10 hover:bg-muted/10 border-b border-border/60",children:e.jsx(b,{colSpan:6,className:"p-4 pl-10",onClick:a=>a.stopPropagation(),children:e.jsxs("div",{className:"rounded-xl border border-border/40 bg-card p-4 space-y-3 shadow-inner",children:[e.jsx("h4",{className:"text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 mb-2",children:"📋 Detailed Statement Breakdown"}),e.jsx("div",{className:"overflow-x-auto rounded-lg border border-border/40",children:e.jsxs(Je,{children:[e.jsx(Ke,{className:"bg-muted/30",children:e.jsxs(Z,{className:"hover:bg-transparent",children:[e.jsx(y,{className:"text-[11px] font-bold h-8 py-1",children:"Trip Date"}),e.jsx(y,{className:"text-[11px] font-bold h-8 py-1",children:"Trip ID / LR"}),e.jsx(y,{className:"text-[11px] font-bold h-8 py-1",children:"Route / Description"}),e.jsx(y,{className:"text-[11px] font-bold h-8 py-1",children:"Amount"}),e.jsx(y,{className:"text-[11px] font-bold h-8 py-1",children:"Status"}),e.jsx(y,{className:"text-[11px] font-bold h-8 py-1 text-right",children:"Actions"})]})}),e.jsx(Xe,{children:t.requests.map(a=>{const n=a.expand?.trip_id||a.linkedTrip||{},r=a.actualTripDate||n.date||a.request_date,o=r&&S(r)?R(S(r),"dd MMM yyyy"):"-",c=n.origin&&n.destination?`${n.origin} ➔ ${n.destination}`:a.description||"Freight Service";return e.jsxs(Z,{className:"hover:bg-muted/40 text-xs",children:[e.jsx(b,{className:"py-2",children:o}),e.jsx(b,{className:"font-mono text-[11px] py-2",children:n.trip_id||a.trip_id||"-"}),e.jsx(b,{className:"py-2",children:c}),e.jsxs(b,{className:"font-bold py-2",children:["₹",Number(a.amount||0).toLocaleString("en-IN")]}),e.jsx(b,{className:"py-2",children:e.jsx(ne,{variant:"outline",className:Q("border uppercase tracking-wider text-[9px] px-1 py-0",a.calculatedStatus==="Paid"?"bg-success/10 text-success border-success/20":a.calculatedStatus==="Overdue"?"bg-destructive/10 text-destructive border-destructive/20":a.calculatedStatus==="Pending"?"bg-warning/10 text-warning border-warning/20":"bg-muted text-muted-foreground border-border"),children:a.calculatedStatus})}),e.jsx(b,{className:"text-right space-x-1.5 py-2",children:(a.calculatedStatus==="Pending"||a.calculatedStatus==="Overdue")&&e.jsxs(e.Fragment,{children:[e.jsx(u,{variant:"ghost",size:"sm",className:"h-7 text-[10px] text-emerald-600 px-2",onClick:N=>{N.stopPropagation(),re(a)},children:"Mark Paid"}),e.jsx(u,{variant:"ghost",size:"sm",className:"h-7 text-[10px] text-primary px-2",onClick:N=>{N.stopPropagation(),st(a)},children:"Invoice"}),e.jsx(u,{variant:"ghost",size:"sm",className:"h-7 text-[10px] text-emerald-600 px-2",onClick:N=>{N.stopPropagation(),at(a)},children:"WhatsApp"})]})})]},a.id)})})]})})]})})})]},t.client_id)})})]})})})]})}),e.jsx(Ge,{value:"analytics",className:"space-y-6 m-0",children:e.jsxs("div",{className:"grid grid-cols-1 md:grid-cols-3 gap-6",children:[e.jsxs($,{className:"shadow-sm",children:[e.jsx(ce,{className:"pb-2",children:e.jsx(me,{className:"text-sm font-medium text-muted-foreground uppercase tracking-wider",children:"Pending vs Paid Value"})}),e.jsx(F,{className:"h-[250px]",children:e.jsx(ft,{width:"100%",height:"100%",children:e.jsxs(qs,{data:[{name:"Amounts",pending:se.pendingAmt,paid:se.paidAmt}],margin:{top:20},children:[e.jsx(Kt,{strokeDasharray:"3 3",vertical:!1}),e.jsx(Xt,{dataKey:"name",hide:!0}),e.jsx(Yt,{tickFormatter:t=>t>=1e3?`₹${(t/1e3).toFixed(0)}k`:`₹${t}`}),e.jsx(bt,{formatter:t=>ke(t)}),e.jsx(Gt,{}),e.jsx(Jt,{dataKey:"paid",name:"Paid",fill:"hsl(var(--success))",radius:[4,4,0,0]}),e.jsx(Jt,{dataKey:"pending",name:"Pending",fill:"hsl(var(--warning))",radius:[4,4,0,0]})]})})})]}),e.jsxs($,{className:"shadow-sm",children:[e.jsx(ce,{className:"pb-2",children:e.jsx(me,{className:"text-sm font-medium text-muted-foreground uppercase tracking-wider",children:"Status Distribution"})}),e.jsx(F,{className:"h-[250px]",children:se.statusPie.length>0?e.jsx(ft,{width:"100%",height:"100%",children:e.jsxs(Es,{children:[e.jsx(Fs,{data:se.statusPie,cx:"50%",cy:"50%",innerRadius:50,outerRadius:80,dataKey:"value",children:se.statusPie.map((t,s)=>e.jsx(Ls,{fill:t.color},s))}),e.jsx(bt,{}),e.jsx(Gt,{})]})}):e.jsx("div",{className:"h-full flex items-center justify-center text-sm text-muted-foreground",children:"No requests"})})]}),e.jsxs($,{className:"shadow-sm",children:[e.jsx(ce,{className:"pb-2",children:e.jsx(me,{className:"text-sm font-medium text-muted-foreground uppercase tracking-wider",children:"Requests Over Time"})}),e.jsx(F,{className:"h-[250px]",children:e.jsx(ft,{width:"100%",height:"100%",children:e.jsxs(Ws,{data:se.timeline,margin:{top:20,right:10,left:-20},children:[e.jsx(Kt,{strokeDasharray:"3 3",vertical:!1}),e.jsx(Xt,{dataKey:"date",tick:{fontSize:10}}),e.jsx(Yt,{tickCount:4}),e.jsx(bt,{}),e.jsx(zs,{type:"monotone",dataKey:"count",stroke:"hsl(var(--primary))",strokeWidth:2,dot:{r:3}})]})})})]})]})}),e.jsx(Ge,{value:"invoice_matching",className:"space-y-4 m-0",children:e.jsx(m.Suspense,{fallback:e.jsx("div",{className:"p-12 text-center text-sm text-muted-foreground",children:"Loading Invoice Matching..."}),children:e.jsx(_JbcInvMatchLazy,{})})}),e.jsx(Ge,{value:"credit_analysis",className:"space-y-4 m-0",children:e.jsx(m.Suspense,{fallback:e.jsx("div",{className:"p-12 text-center text-sm text-muted-foreground",children:"Loading Payment & Credit Analysis..."}),children:e.jsx(_JbcPayAnalysisLazy,{})})})]})]}),e.jsx(Bs,{isOpen:!!pe,onClose:()=>re(null),request:pe,onSuccess:Y}),e.jsx(Us,{isOpen:!!P,onClose:()=>J(null),request:P,onSuccess:Y}),e.jsx(Vs,{isOpen:!!d,onClose:()=>x(null),request:d,onSuccess:Y}),e.jsx(Gs,{isOpen:ae,onClose:()=>g(!1),onSuccess:Y}),e.jsx(Ht,{isOpen:!!D,onClose:()=>I(null),paymentRequest:D,client:D?.expand?.client_id,trip:D?.expand?.trip_id||D?.linkedTrip,onSuccess:Y}),e.jsx(Ht,{isOpen:ye,onClose:()=>W(!1),selectedRequests:q,client:q[0]?.expand?.client_id,onSuccess:()=>{Y(),L([])}}),v.length>0&&e.jsxs("div",{className:"fixed bottom-3 sm:bottom-6 left-1/2 -translate-x-1/2 bg-slate-950 text-white dark:bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl p-3 sm:px-6 sm:py-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 z-50 animate-in slide-in-from-bottom duration-300 w-[92%] max-w-2xl font-heading",children:[e.jsxs("div",{className:"flex items-center gap-3",children:[e.jsx("div",{className:"w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-sm",children:v.length}),e.jsxs("div",{children:[e.jsxs("p",{className:"font-extrabold text-sm text-white",children:[v.length," Unpaid Trip",v.length>1?"s":""," Selected ",he&&q[0]?.expand?.client_id?.client_name?`(${q[0].expand.client_id.client_name})`:""]}),e.jsxs("p",{className:"text-xs text-emerald-400 font-semibold tabular-nums",children:["Total Amount: ₹",Oe.toLocaleString("en-IN")]})]})]}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsxs(u,{variant:"outline",size:"sm",className:"h-9 border-slate-700 bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold rounded-xl",onClick:Dt,title:"Download Itemized Statement PDF with Pickup & Drop Details",children:[e.jsx(je,{className:"w-3.5 h-3.5 mr-1.5 text-primary"})," Itemized PDF"]}),e.jsxs(u,{size:"sm",className:Q("h-9 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-900/30 gap-1.5",!he&&"opacity-50 cursor-not-allowed"),onClick:Pt,disabled:!he,title:he?"Send Collective Invoice directly via Aisensy WhatsApp API":"All selected trips must belong to the same client",children:[e.jsx(dt,{className:"w-3.5 h-3.5 text-white fill-white/20"})," WhatsApp API"]}),e.jsxs(u,{variant:"outline",size:"sm",className:Q("h-9 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 font-bold text-xs rounded-xl",!he&&"opacity-50 cursor-not-allowed"),onClick:ms,disabled:!he,title:he?"Open WhatsApp Web with downloaded PDF":"All selected trips must belong to the same client",children:[e.jsx($e,{className:"w-3.5 h-3.5 mr-1.5"})," WhatsApp Request"]}),e.jsxs(u,{variant:"outline",size:"sm",className:"h-9 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 text-xs font-bold rounded-xl",onClick:()=>setBulkUtrOpen(!0),children:[e.jsx(Ne,{className:"w-3.5 h-3.5 mr-1"})," Bulk NEFT/UTR Settle"]}),e.jsx(u,{variant:"ghost",size:"sm",className:"h-9 text-slate-400 hover:text-white rounded-xl text-xs",onClick:()=>L([]),children:"Clear"})]})]}),e.jsx(Re,{open:us,onOpenChange:ze,children:e.jsxs(Me,{className:"max-w-xl rounded-2xl p-6",children:[e.jsxs(Le,{children:[e.jsxs(qe,{className:"text-xl font-bold flex items-center gap-2",children:[e.jsx(Ue,{className:"w-5 h-5 text-amber-500"}),"Set Due Date for Multiple Trips (",v.length>0?v.length:E.length," Selected)"]}),e.jsx(Ee,{children:"Select multiple trip requests and pick a due date to update them in bulk."})]}),e.jsxs("div",{className:"space-y-4 py-2",children:[e.jsxs("div",{className:"space-y-2",children:[e.jsx(z,{className:"font-semibold text-xs text-muted-foreground uppercase",children:"Target Due Date"}),e.jsx(ue,{type:"date",value:Be,onChange:t=>ge(t.target.value),className:"font-bold text-sm bg-background"}),e.jsxs("div",{className:"flex flex-wrap gap-1.5 pt-1",children:[e.jsx("span",{className:"text-xs text-muted-foreground font-semibold self-center mr-1",children:"Presets:"}),e.jsx(u,{type:"button",variant:"outline",size:"sm",className:"h-7 text-xs rounded-lg",onClick:()=>{const t=new Date;t.setDate(t.getDate()+7),ge(t.toISOString().split("T")[0])},children:"+7 Days"}),e.jsx(u,{type:"button",variant:"outline",size:"sm",className:"h-7 text-xs rounded-lg",onClick:()=>{const t=new Date;t.setDate(t.getDate()+10),ge(t.toISOString().split("T")[0])},children:"+10 Days"}),e.jsx(u,{type:"button",variant:"outline",size:"sm",className:"h-7 text-xs rounded-lg",onClick:()=>{const t=new Date;t.setDate(t.getDate()+15),ge(t.toISOString().split("T")[0])},children:"+15 Days"}),e.jsx(u,{type:"button",variant:"outline",size:"sm",className:"h-7 text-xs rounded-lg",onClick:()=>{const t=new Date;t.setDate(t.getDate()+30),ge(t.toISOString().split("T")[0])},children:"+30 Days"}),e.jsx(u,{type:"button",variant:"outline",size:"sm",className:"h-7 text-xs rounded-lg",onClick:()=>{const t=new Date;t.setMonth(t.getMonth()+1,10),ge(t.toISOString().split("T")[0])},children:"10th Next Month"})]})]}),e.jsxs("div",{className:"border border-border/50 rounded-xl overflow-hidden max-h-56 overflow-y-auto",children:[e.jsxs("div",{className:"p-2 px-3 bg-muted/40 font-bold text-xs flex justify-between items-center border-b border-border/40",children:[e.jsxs("span",{children:["Trips (",v.length>0?v.length:E.length,")"]}),e.jsx(u,{type:"button",variant:"ghost",size:"sm",className:"h-6 text-[11px] font-semibold text-primary p-0 hover:bg-transparent",onClick:()=>{v.length===E.length?L([]):L(E.map(t=>t.id))},children:v.length===E.length?"Deselect All":"Select All"})]}),e.jsx("div",{className:"divide-y divide-border/20",children:E.map(t=>{const s=v.includes(t.id);return e.jsxs("div",{onClick:()=>{L(s?a=>a.filter(n=>n!==t.id):a=>[...a,t.id])},className:Q("p-2.5 px-3 flex items-center justify-between text-xs cursor-pointer transition-colors",s?"bg-primary/5":"hover:bg-muted/30"),children:[e.jsxs("div",{className:"flex items-center gap-2.5",children:[e.jsx("input",{type:"checkbox",checked:s,onChange:()=>{},className:"rounded text-primary cursor-pointer"}),e.jsxs("div",{children:[e.jsx("span",{className:"font-bold",children:t.expand?.client_id?.client_name||"Client"}),e.jsxs("span",{className:"text-muted-foreground ml-2 font-mono text-[11px]",children:["Trip: ",t.expand?.trip_id?.trip_id||t.trip_id,(t.expand?.trip_id?.lr_number||t.linkedTrip?.lr_number)?(" • LR: "+(t.expand?.trip_id?.lr_number||t.linkedTrip?.lr_number)):"",(t.expand?.trip_id?.client_trip_id||t.linkedTrip?.client_trip_id)?(" • Client ID: "+(t.expand?.trip_id?.client_trip_id||t.linkedTrip?.client_trip_id)):""]})]})]}),e.jsx("span",{className:"font-bold font-mono",children:ke(t.amount)})]},t.id)})})]})]}),e.jsxs(Fe,{className:"flex flex-row justify-between sm:justify-between items-center gap-2 pt-3 border-t border-border/40",children:[e.jsx(u,{variant:"ghost",size:"sm",onClick:()=>ze(!1),children:"Cancel"}),e.jsx(u,{variant:"default",disabled:nt||!Be||v.length===0&&E.length===0,onClick:async()=>{if(!Be)return f.error("Please pick a Due Date");await Ot(Be)},className:"bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl",children:nt?"Updating...":`Apply Due Date to ${v.length>0?v.length:E.length} Trips`})]})]})}),e.jsx(Re,{open:as,onOpenChange:Ze,children:e.jsxs(Me,{className:"sm:max-w-[425px] rounded-3xl bg-card border border-border p-6 shadow-2xl",children:[e.jsxs(Le,{children:[e.jsxs(qe,{className:"flex items-center gap-2 text-base font-bold text-foreground",children:[e.jsx(ht,{className:"w-5 h-5 text-primary"}),"Adjust Credit Limit: ",ve?.client_name]}),e.jsx(Ee,{className:"text-xs",children:"Set the maximum approved credit exposure limit for this client."})]}),e.jsxs("form",{onSubmit:cs,className:"space-y-4 pt-2",children:[e.jsxs("div",{className:"p-3 rounded-xl bg-muted/40 border border-border/40 space-y-1.5 text-xs",children:[e.jsxs("div",{className:"flex justify-between",children:[e.jsx("span",{className:"text-muted-foreground",children:"Current Outstanding:"}),e.jsxs("span",{className:"font-bold font-mono text-foreground",children:["₹",(ve?.currentOutstanding||0).toLocaleString("en-IN")]})]}),e.jsxs("div",{className:"flex justify-between",children:[e.jsx("span",{className:"text-muted-foreground",children:"Active Credit Limit:"}),e.jsxs("span",{className:"font-bold font-mono text-primary",children:["₹",(ve?.creditLimit||0).toLocaleString("en-IN")]})]})]}),e.jsxs("div",{className:"space-y-2",children:[e.jsx(z,{className:"text-xs font-bold text-foreground",children:"New Approved Credit Limit (₹) *"}),e.jsx(ue,{type:"number",step:"1000",min:"0",value:yt,onChange:t=>vt(t.target.value),placeholder:"e.g. 500000",required:!0,className:"font-mono text-sm bg-background rounded-xl"})]}),e.jsxs(Fe,{className:"flex gap-2 pt-2 border-t border-border/30",children:[e.jsx(u,{type:"button",variant:"outline",onClick:()=>Ze(!1),disabled:mt,className:"rounded-xl text-xs flex-1",children:"Cancel"}),e.jsx(u,{type:"submit",disabled:mt,className:"rounded-xl text-xs font-bold bg-primary text-primary-foreground flex-1",children:mt?"Saving...":"Update Credit Limit"})]})]})]})}),e.jsx(Re,{open:bulkUtrOpen,onOpenChange:setBulkUtrOpen,children:e.jsxs(Me,{className:"max-w-md rounded-2xl p-5",children:[e.jsxs(Le,{children:[e.jsx(qe,{className:"text-lg font-bold",children:`Record Bulk NEFT / UTR Settlement (${v.length})`}),e.jsx(Ee,{className:"text-xs",children:`Total Selected: ${ke(Oe)}`})]}),e.jsxs("form",{onSubmit:handleSaveBulkUtr,className:"space-y-3 py-2",children:[
  e.jsxs("div",{className:"grid grid-cols-2 gap-2.5",children:[
    e.jsxs("div",{className:"space-y-1",children:[e.jsx(z,{className:"text-xs font-semibold",children:"Payment Date"}),e.jsx(ue,{type:"date",value:bulkUtrForm.date,onChange:ev=>setBulkUtrForm(p0=>({...p0,date:ev.target.value})),required:!0,className:"h-9 text-xs"})]}),
    e.jsxs("div",{className:"space-y-1",children:[e.jsx(z,{className:"text-xs font-semibold",children:"Payment Mode"}),e.jsxs("select",{value:bulkUtrForm.payment_method,onChange:ev=>setBulkUtrForm(p0=>({...p0,payment_method:ev.target.value})),className:"w-full h-9 rounded-lg border border-border bg-background px-2.5 text-xs",children:[e.jsx("option",{value:"Bank Transfer",children:"NEFT / RTGS"}),e.jsx("option",{value:"UPI",children:"UPI"}),e.jsx("option",{value:"Check",children:"Cheque"}),e.jsx("option",{value:"Cash",children:"Cash"})]})]})
  ]}),
  e.jsxs("div",{className:"space-y-1",children:[e.jsx(z,{className:"text-xs font-semibold",children:"UTR / Transaction Reference #"}),e.jsx(ue,{value:bulkUtrForm.utr,onChange:ev=>setBulkUtrForm(p0=>({...p0,utr:ev.target.value})),placeholder:"e.g. HDFCR52026120699812",className:"h-9 text-xs font-mono"})]}),
  e.jsxs(Fe,{className:"flex gap-2 pt-2",children:[e.jsx(u,{type:"button",variant:"ghost",onClick:()=>setBulkUtrOpen(!1),disabled:savingBulkUtr,className:"flex-1 text-xs",children:"Cancel"}),e.jsx(u,{type:"submit",disabled:savingBulkUtr,className:"flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl",children:savingBulkUtr?"Settling...":"Confirm Bulk Settlement"})]})
]})]})}),
e.jsx(Re,{open:!!auditModalReq,onOpenChange:o0=>!o0&&setAuditModalReq(null),children:e.jsxs(Me,{className:"max-w-lg rounded-2xl p-5",children:[e.jsxs(Le,{children:[e.jsx(qe,{className:"text-base font-bold",children:"Settlement & Audit History"}),e.jsx(Ee,{className:"text-xs",children:`${stripClientEmoji(auditModalReq?.expand?.client_id?.client_name||"Client")} • Trip: ${auditModalReq?.expand?.trip_id?.trip_id||auditModalReq?.trip_id||""}`})]}),e.jsx("div",{className:"max-h-64 overflow-y-auto p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 whitespace-pre-wrap",children:auditModalReq?.notes||"No audit notes recorded yet."})]})}),
e.jsx(Re,{open:!!chargeReq,onOpenChange:o=>{if(!o&&!savingCharge)setChargeReq(null);},children:e.jsxs(Me,{className:"max-w-md w-[95vw] rounded-2xl p-5",children:[e.jsxs(Le,{children:[e.jsx(qe,{className:"text-lg font-bold",children:"➕ Add Extra Charge / Reimbursement"}),e.jsxs(je,{className:"text-xs text-muted-foreground",children:["Add unloading, hamali, or detention charges paid upfront for ",e.jsx("strong",{children:chargeReq?.expand?.trip_id?.trip_id||chargeReq?.trip_id||"this trip"})," so it is added to the client's pending payment."]})]}),e.jsxs("form",{onSubmit:async ev=>{ev.preventDefault();const addAmt=parseFloat(chargeForm.amount)||0;if(addAmt<=0){f.error("Enter a valid charge amount");return;}setSavingCharge(!0);try{const isVirt=!chargeReq.id||String(chargeReq.id).startsWith("virt-");const tripId=chargeReq.linkedTrip?.id||chargeReq.expand?.trip_id?.id||(chargeReq.trip_id&&!String(chargeReq.trip_id).startsWith("TRIP-")&&!String(chargeReq.trip_id).startsWith("virt-")?chargeReq.trip_id:null);const clientId=chargeReq.client_id||chargeReq.linkedTrip?.client_id||chargeReq.expand?.client_id?.id;const tag=`[EXTRA_CHARGE:+${addAmt}] [${chargeForm.type}] +Rs. ${addAmt.toLocaleString("en-IN")}${chargeForm.reason?(" - "+chargeForm.reason):""}`;const newAmt=(Number(chargeReq.amount)||0)+addAmt;const newNotes=chargeReq.notes?(chargeReq.notes+"\n"+tag):tag;if(tripId){try{const prevEx=Number(chargeReq.linkedTrip?.extra_charges||chargeReq.expand?.trip_id?.extra_charges||0)||0;await T.collection("trip_logs").update(tripId,{extra_charges:prevEx+addAmt},{$autoCancel:!1});}catch(_){}}if(isVirt){const reqBody={trip_id:tripId,amount:newAmt,request_date:chargeReq.request_date||new Date().toISOString(),due_date:chargeReq.due_date||new Date().toISOString(),status:"Pending",notes:newNotes};if(clientId)reqBody.client_id=clientId;await T.collection("payment_requests").create(reqBody,{$autoCancel:!1});}else{await T.collection("payment_requests").update(chargeReq.id,{amount:newAmt,notes:newNotes},{$autoCancel:!1});}f.success(`Added ₹${addAmt.toLocaleString("en-IN")} (${chargeForm.type}) to payment request!`);setChargeReq(null);Y();}catch(err){console.error(err);f.error("Failed to add extra charge");}finally{setSavingCharge(!1);}},className:"space-y-3 py-2",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsx(z,{className:"text-xs font-semibold",children:"Charge Type"}),e.jsxs("select",{value:chargeForm.type,onChange:ev=>setChargeForm(p=>({...p,type:ev.target.value})),className:"w-full h-9 rounded-lg border border-border bg-background px-3 text-xs",children:[e.jsx("option",{value:"Unloading Charges (Reimbursable)",children:"Unloading / Hamali Charges (Reimbursable)"}),e.jsx("option",{value:"Loading / Hamali Charges",children:"Loading / Hamali Charges"}),e.jsx("option",{value:"Detention / Halting Charges",children:"Detention / Halting Charges"}),e.jsx("option",{value:"Extra Drop / Multi-Point",children:"Extra Drop / Multi-Point"}),e.jsx("option",{value:"Toll / Permit / Misc",children:"Toll / Border Permit / Misc"}),e.jsx("option",{value:"Other Addition",children:"Other Extra Charge"})]})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(z,{className:"text-xs font-semibold",children:"Amount to Add (₹) *"}),e.jsx(ue,{type:"number",step:"0.01",min:"1",required:!0,placeholder:"e.g. 500",value:chargeForm.amount,onChange:ev=>setChargeForm(p=>({...p,amount:ev.target.value})),className:"h-9 text-sm font-bold"})]}),e.jsxs("div",{className:"space-y-1",children:[e.jsx(z,{className:"text-xs font-semibold",children:"Notes / POD Reference (Optional)"}),e.jsx(ue,{placeholder:"e.g. Unloading paid after POD submission",value:chargeForm.reason,onChange:ev=>setChargeForm(p=>({...p,reason:ev.target.value})),className:"h-9 text-xs"})]}),e.jsxs(Fe,{className:"flex gap-2 pt-2",children:[e.jsx(u,{type:"button",variant:"ghost",onClick:()=>setChargeReq(null),disabled:savingCharge,className:"flex-1 text-xs",children:"Cancel"}),e.jsx(u,{type:"submit",disabled:savingCharge,className:"flex-1 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs rounded-xl",children:savingCharge?"Saving...":"Add to Pending Bill"})]})]})]})})]})};export{ca as default};
